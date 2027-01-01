"use strict";

const fs = require("node:fs");
const path = require("node:path");

const mysql = require("mysql2/promise");

const { databaseConfig } = require("../dist/config");

/* -----------------------------------------------
 * npm run migrate コマンド時に実行される migrate 処理
 * ----------------------------------------------- */

// 履歴テーブルがなければ作成し、適用済みのマイグレーションのファイル名を取得する処理
async function history(db) {
  await db.query(
    "CREATE TABLE IF NOT EXISTS SequelizeMeta (name VARCHAR(255) PRIMARY KEY) ENGINE=InnoDB",
  );
  const [rows] = await db.query("SELECT name FROM SequelizeMeta");
  return new Set(rows.map(({ name }) => name));
}

// ロールバック用の .down.sql を除外し、SQL ファイルを名前の昇順に並べる処理
function files() {
  return fs
    .readdirSync(__dirname)
    .filter((file) => file.endsWith(".sql") && !file.endsWith(".down.sql"))
    .sort();
}

// 実行するファイル名をログに出力し、ファイルから読み込んだ SQL を実行する処理
async function runFile(db, file) {
  console.info(file);
  const sql = fs.readFileSync(path.join(__dirname, file), "utf8");
  await db.query(sql);
}

/*
 * migrate 処理
 */
async function migrate(db) {
  const applied = await history(db);
  for (const file of files()) {
    if (applied.has(file)) continue;
    await runFile(db, file);
    await db.execute("INSERT INTO SequelizeMeta (name) VALUES (?)", [file]);
  }
}

/*
 * npm run migrate コマンド時に実行される関数
 */
async function main() {
  const db = await mysql.createConnection(databaseConfig);
  try {
    await db.query("SET time_zone = ?", [databaseConfig.timezone]);
    // 同じ DB に対する同時実行を防ぐ。接続終了時にロックは解放される。
    const [[lock]] = await db.query(
      "SELECT GET_LOCK(DATABASE(), 10) AS acquired",
    );
    if (!lock.acquired) throw new Error("DB のロックを取得できませんでした。");

    /* migrate 処理 */
    await migrate(db);
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
