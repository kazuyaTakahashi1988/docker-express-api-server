"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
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
  process.env.DB_TEST_NAME = database;
  const config = require("../dist/config/config.js").test;
  assert.equal(config.database, database);
  assert.equal(config.timezone, "+09:00");
  const db = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.username,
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
    return execFileSync(
      "sequelize-cli",
      ["--config", "dist/config/config.js", "--env", "test", command],
      { env, encoding: "utf8" },
    );
  }

  async function snapshot() {
    const rows = {};
    for (const table of ["Users", "Categories", "Posts"]) {
      [rows[table]] = await db.query("SELECT * FROM ?? ORDER BY id", [table]);
    }
    return rows;
  }

  run("db:migrate");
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

  run("db:seed:all");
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

  assert.match(run("db:seed:all"), /No seeders found/);
  assert.deepEqual(await snapshot(), first);
  run("db:seed:undo:all");
  assert.deepEqual(await snapshot(), first);
  run("db:seed:all");
  assert.deepEqual(await snapshot(), first);

  // 初期化時に古い履歴が残り、空のテーブルへの投入が飛ばされないこと。
  execFileSync("npm", ["run", "db:reset"], { env });
  const fresh = await snapshot();
  assert.equal(fresh.Users.length, 5);
  assert.equal(fresh.Categories.length, 13);
  assert.equal(fresh.Posts.length, 11);
  assert.match(run("db:seed:all"), /No seeders found/);
  assert.deepEqual(await snapshot(), fresh);
});
