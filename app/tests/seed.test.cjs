"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { test } = require("node:test");

const mysql = require("mysql2/promise");

test("シード履歴の有無にかかわらず、既存データを保って不足分だけ登録する", async (t) => {
  const database = "seed_test_" + randomUUID().replaceAll("-", "");
  const env = {
    ...process.env,
    NODE_ENV: "test",
    DB_NAME: database,
    DB_TEST_NAME: database,
  };
  process.env.NODE_ENV = "test";
  process.env.DB_TEST_NAME = database;
  const config = require("../dist/config/config.js").test;
  assert.equal(config.database, database);
  assert.equal(config.timezone, "+09:00");
  const db = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
  });
  let created = false;
  t.after(async () => {
    try {
      // CREATE に成功した今回専用の DB だけを削除する。
      if (created) await db.query("DROP DATABASE ??", [database]);
    } finally {
      await db.end();
    }
  });
  await db.query("CREATE DATABASE ??", [database]);
  created = true;
  await db.query("USE ??", [database]);

  function run(command) {
    return execFileSync(process.execPath, ["scripts/db.cjs", command], {
      env,
      encoding: "utf8",
      stdio: "pipe",
    });
  }

  async function snapshot() {
    const rows = {};
    for (const table of ["Users", "Categories", "Posts"]) {
      [rows[table]] = await db.query("SELECT * FROM ?? ORDER BY id", [table]);
    }
    return rows;
  }

  run("migrate");
  assert.equal(run("migrate"), "");
  const [migrations] = await db.query("SELECT name FROM SequelizeMeta");
  assert.equal(migrations.length, 6);
  // 最後の INSERT が失敗したとき、ユーザー、カテゴリー、履歴もまとめて戻す。
  await db.query(
    "ALTER TABLE Posts ADD CONSTRAINT reject_seed CHECK (title IS NULL)",
  );
  assert.throws(() => run("seed"), /reject_seed/);
  assert.deepEqual(await snapshot(), { Users: [], Categories: [], Posts: [] });
  const [emptyHistory] = await db.query("SELECT name FROM SequelizeData");
  assert.deepEqual(emptyHistory, []);
  await db.query("ALTER TABLE Posts DROP CHECK reject_seed");

  // 以前のシードで登録済みの行と、アプリから作成した行が共存する状態。
  await db.query(`INSERT INTO Users (id, name, email, password, createdAt, updatedAt)
    VALUES (1, '既存', 'other@example.com', 'original', NOW(), NOW()),
           (42, '変更済み', 'taro@example.com', 'unchanged', NOW(), NOW())`);
  await db.query(`INSERT INTO Categories (id, category_name, createdAt, updatedAt)
    VALUES (1, '既存カテゴリー', NOW(), NOW()),
           (51, 'エンターテインメントと趣味', NOW(), NOW())`);
  await db.query(`INSERT INTO Posts (user_id, category_id, title, content, createdAt, updatedAt)
    VALUES (42, 51, 'メーカ製PC、自作PC、ショップブランドPC', '編集済み', NOW(), NOW())`);
  const before = await snapshot();

  run("seed");
  const first = await snapshot();
  for (const table of Object.keys(before)) {
    assert.deepEqual(
      first[table].slice(0, before[table].length),
      before[table],
    );
  }
  assert.equal(first.Users.length, 6);
  assert.equal(first.Categories.length, 14);
  assert.equal(first.Posts.length, 11);
  const post = first.Posts.find(
    (row) => row.title === "授業参観に行きたくありません…",
  );
  assert.equal(post.user_id, 42);
  assert.equal(post.category_id, 51);
  const [history] = await db.query("SELECT name FROM SequelizeData");
  assert.equal(history.length, 3);

  assert.match(run("seed"), /No seeders found/);
  assert.deepEqual(await snapshot(), first);
  await db.query("DELETE FROM SequelizeData");
  assert.deepEqual(await snapshot(), first);
  run("seed");
  assert.deepEqual(await snapshot(), first);

  // 旧 CLI の履歴があっても再適用せず、reset では正しく巻き戻せる。
  await db.query(
    "UPDATE SequelizeMeta SET name = REPLACE(name, '.sql', '.js')",
  );
  await db.query(
    "UPDATE SequelizeData SET name = REPLACE(name, '.sql', '.js')",
  );
  assert.equal(run("migrate"), "");
  assert.match(run("seed"), /No seeders found/);

  // 初期化時に古い履歴が残り、空のテーブルへの投入が飛ばされないこと。
  execFileSync("npm", ["run", "db:reset"], { env });
  const fresh = await snapshot();
  assert.equal(fresh.Users.length, 5);
  assert.equal(fresh.Categories.length, 13);
  assert.equal(fresh.Posts.length, 11);
  assert.match(run("seed"), /No seeders found/);
  assert.deepEqual(await snapshot(), fresh);

  await t.test(
    "シードした DB で認証、投稿、コメント、返信、お気に入りを操作する",
    testApp,
  );
});

async function testApp(t) {
  const app = require("../dist/app");
  const { pool } = require("../dist/models");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  async function request(path, status, form) {
    const response = await fetch(origin + path, {
      method: form ? "POST" : "GET",
      body: form && new URLSearchParams(form),
      redirect: "manual",
      headers: { origin, cookie },
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, status, path);
    return response;
  }

  async function page(path) {
    const response = await request(path, 200);
    return response.text();
  }

  assert.match(await page("/"), /海外に長く住んで/);
  assert.match(await page("/posts?page=2"), /メーカ製PC/);
  await request("/posts/detail/1", 200);
  // 同一メールの再登録ではシード済みのパスワードを上書きしない。
  for (const email of ["new@example.com", "taro@example.com"]) {
    await request("/register", 307, {
      name: "新規",
      email,
      password: "test-password",
      passwordConfirmation: "test-password",
    });
  }
  const login = await request("/login", 302, {
    email: "taro@example.com",
    password: "secretsecret",
    remember: "on",
  });
  cookie = login.headers
    .getSetCookie()
    .find((c) => c.startsWith("remember_me="))
    .split(";")[0];
  const dashboard = await request("/dashboard", 200);
  cookie = dashboard.headers
    .getSetCookie()
    .find((c) => c.startsWith("connect.sid="))
    .split(";")[0];

  await request("/create/post", 200);
  const created = await request("/create/post", 302, {
    title: "SQL テスト",
    content: "It's a test 🐬",
    category_id: "1",
  });
  const detail = created.headers.get("location");
  const id = detail.split("/").pop();
  for (const url of [
    "/posts/user/1",
    "/posts/category/1",
    "/create/comment/" + id,
  ]) {
    assert.match(await page(url), /SQL テスト/);
  }
  for (let i = 1; i <= 7; i++) {
    await request("/create/comment/" + id, 302, {
      comment: "コメント番号" + i,
    });
  }
  await request("/create/reply/7", 200);
  for (const reply of ["返信Ａ", "返信Ｂ"]) {
    await request("/create/reply/7", 302, { post_id: id, reply });
  }
  for (let i = 0; i < 2; i++) {
    const like = await request("/create/like/" + id, 200, {});
    assert.deepEqual(await like.json(), { likeCount: 1 });
  }
  assert.match(await page("/likes"), /SQL テスト/);
  const html = await page(detail);
  assert.match(html, /It's a test 🐬/);
  assert.match(html, /likeOn/);
  assert.match(html, /返信Ａ[\s\S]*返信Ｂ/);
  assert.match(html, /コメント番号2/);
  assert.doesNotMatch(html, /コメント番号1/);
  assert.match(await page(detail + "?page=2"), /コメント番号1/);
  const unlike = await request("/create/unlike/" + id, 200, {});
  assert.deepEqual(await unlike.json(), { likeCount: 0 });

  await request("/dashboard/profile", 302, {
    name: "変更後",
    email: "edited@example.com",
  });
  await request("/dashboard/password", 302, {
    currentpassword: "secretsecret",
    password: "new-password",
    passwordConfirmation: "new-password",
  });
  await request("/logout", 302, {});
  cookie = "";
  const updated = await request("/login", 302, {
    email: "edited@example.com",
    password: "new-password",
  });
  assert.equal(updated.headers.get("location"), "/dashboard");
  cookie = updated.headers
    .getSetCookie()
    .find((c) => c.startsWith("connect.sid="))
    .split(";")[0];
  assert.match(await page("/dashboard"), /変更後/);
  await request("/dashboard/deleat", 302, {});
  await request(detail, 404);
  const registered = await request("/login", 302, {
    email: "new@example.com",
    password: "test-password",
  });
  assert.equal(registered.headers.get("location"), "/dashboard");
}
