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
  async function request(path, status = 200, method = "GET", input) {
    const response = await fetch(origin + "/api/v1" + path, {
      method,
      body: input && JSON.stringify(input),
      redirect: "manual",
      headers: { origin, cookie, "content-type": "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, status, path);
    assert.match(response.headers.get("content-type"), /^application\/json/);
    const json = await response.json();
    if (status >= 400) assert.ok(json.error.code);
    return { ...json, cookies: response.headers.getSetCookie() };
  }

  function getCookie(result, name = "connect.sid") {
    return result.cookies.find((c) => c.startsWith(name + "=")).split(";")[0];
  }

  const posts = await request("/posts");
  assert.deepEqual(posts.meta, {
    page: 1,
    perPage: 6,
    total: 11,
    totalPages: 2,
  });
  assert.ok(posts.data.some((p) => p.title.includes("海外に長く住んで")));
  assert.ok(
    (await request("/posts?page=2")).data.some((p) =>
      p.title.includes("メーカ製PC"),
    ),
  );
  assert.equal((await request("/categories")).data.length, 13);
  const account = {
    name: "新規",
    email: "new@example.com",
    password: "test-password",
    passwordConfirmation: "test-password",
  };
  const registration = await request("/auth/register", 201, "POST", account);
  cookie = getCookie(registration);
  assert.equal((await request("/me")).data.name, account.name);
  await request("/auth/logout", 200, "POST");
  await request("/me", 401);
  cookie = "";
  await request("/auth/register", 409, "POST", {
    ...account,
    email: "taro@example.com",
  });
  const login = await request("/auth/login", 200, "POST", {
    email: "taro@example.com",
    password: "secretsecret",
    remember: true,
  });
  cookie = getCookie(login, "remember_me");
  const me = await request("/me");
  assert.equal(me.data.email, "taro@example.com");
  assert.equal(me.data.password, undefined);
  cookie = getCookie(me);

  const post = {
    title: "SQL テスト",
    content: "It's a test 🐬",
    category_id: 1,
    user_id: 2,
  };
  const created = await request("/posts", 201, "POST", post);
  const path = "/posts/" + created.data.id;
  for (const filter of ["userId=1", "categoryId=1"]) {
    assert.equal((await request("/posts?" + filter)).data[0].title, post.title);
  }
  let commentId;
  for (let i = 1; i <= 7; i++) {
    const comment = await request(path + "/comments", 201, "POST", {
      comment: "コメント番号" + i,
    });
    commentId = comment.data.id;
  }
  for (const reply of ["返信Ａ", "返信Ｂ"]) {
    await request("/comments/" + commentId + "/replies", 201, "POST", {
      reply,
    });
  }
  const comments = await request(path + "/comments");
  assert.equal(comments.meta.total, 7);
  assert.equal(comments.data.length, 6);
  assert.deepEqual(
    comments.data[0].replies.map((r) => r.reply),
    ["返信Ａ", "返信Ｂ"],
  );
  assert.equal(
    (await request(path + "/comments?page=2")).data[0].comment,
    "コメント番号1",
  );

  for (let i = 0; i < 2; i++) {
    const like = await request(path + "/like", 200, "PUT");
    assert.deepEqual(like.data, { likeCount: 1, liked: true });
  }
  assert.equal((await request("/me/likes")).data[0].title, post.title);
  const detail = await request(path);
  assert.equal(detail.data.content, post.content);
  assert.equal(detail.data.author.id, me.data.id);
  assert.equal(detail.data.liked, true);
  const unlike = await request(path + "/like", 200, "DELETE");
  assert.deepEqual(unlike.data, { likeCount: 0, liked: false });
  await request(path + "/like", 404, "DELETE");

  const profile = { name: "変更後", email: "edited@example.com" };
  await request("/me", 200, "PATCH", profile);
  await request("/me/password", 200, "PATCH", {
    currentpassword: "secretsecret",
    password: "new-password",
    passwordConfirmation: "new-password",
  });
  await request("/auth/logout", 200, "POST");
  cookie = getCookie(login, "remember_me");
  await request("/me", 401);
  cookie = "";
  const updated = await request("/auth/login", 200, "POST", {
    email: profile.email,
    password: "new-password",
  });
  cookie = getCookie(updated);
  assert.equal((await request("/me")).data.name, profile.name);
  await request("/me", 200, "DELETE");
  await request(path, 404);
  await request("/auth/login", 200, "POST", {
    email: account.email,
    password: account.password,
  });
}
