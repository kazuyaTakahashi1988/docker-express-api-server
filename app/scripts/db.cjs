"use strict";

const fs = require("node:fs");
const path = require("node:path");

const mysql = require("mysql2/promise");

const config = require("../dist/config/config")[
  process.env.NODE_ENV || "development"
];

// 既存 DB の適用履歴を引き継ぐため、履歴テーブル名と旧 .js ファイル名も認識する。
async function history(db, table) {
  await db.query(
    "CREATE TABLE IF NOT EXISTS ?? (name VARCHAR(255) PRIMARY KEY) ENGINE=InnoDB",
    [table],
  );
  const [rows] = await db.query("SELECT name FROM ??", [table]);
  return new Set(rows.map(({ name }) => name.replace(/\.js$/, ".sql")));
}

function files(directory) {
  return fs
    .readdirSync(path.join(__dirname, "..", directory))
    .filter((file) => file.endsWith(".sql") && !file.endsWith(".down.sql"))
    .sort();
}

async function runFile(db, directory, file) {
  console.info(directory + "/" + file);
  const sql = fs.readFileSync(
    path.join(__dirname, "..", directory, file),
    "utf8",
  );
  await db.query(sql);
}

async function migrate(db) {
  const applied = await history(db, "SequelizeMeta");
  for (const file of files("migrations")) {
    if (applied.has(file)) continue;
    await runFile(db, "migrations", file);
    await db.execute("INSERT INTO SequelizeMeta (name) VALUES (?)", [file]);
  }
}

async function seed(db) {
  const applied = await history(db, "SequelizeData");
  const pending = files("seeders").filter((file) => !applied.has(file));
  if (!pending.length) return console.info("No seeders found");
  await db.beginTransaction();
  try {
    for (const file of pending) {
      await runFile(db, "seeders", file);
      await db.execute("INSERT INTO SequelizeData (name) VALUES (?)", [file]);
    }
    await db.commit();
  } catch (error) {
    await db.rollback();
    throw error;
  }
}

async function reset(db) {
  const applied = await history(db, "SequelizeMeta");
  await history(db, "SequelizeData");
  await db.query("DELETE FROM SequelizeData");
  for (const file of files("migrations").reverse()) {
    if (!applied.has(file)) continue;
    await runFile(db, "migrations", file.replace(/\.sql$/, ".down.sql"));
    await db.execute("DELETE FROM SequelizeMeta WHERE name IN (?, ?)", [
      file,
      file.replace(/\.sql$/, ".js"),
    ]);
  }
  await migrate(db);
  await seed(db);
}

async function main(command) {
  if (!config) throw new Error("Unknown NODE_ENV");
  const db = await mysql.createConnection(config);
  try {
    await db.query("SET time_zone = ?", [config.timezone]);
    // 同じ DB に対する同時実行を防ぐ。接続終了時にロックは解放される。
    const [[lock]] = await db.query(
      "SELECT GET_LOCK(DATABASE(), 10) AS acquired",
    );
    if (!lock.acquired) throw new Error("DB のロックを取得できませんでした。");
    if (command === "migrate") await migrate(db);
    else if (command === "seed") await seed(db);
    else if (command === "reset") await reset(db);
    else throw new Error("Specify migrate, seed or reset");
  } finally {
    await db.end();
  }
}

main(process.argv[2]).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
