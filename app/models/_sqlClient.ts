import { createPool } from "mysql2";

import config from "../config/config";

import type { RowDataPacket } from "mysql2";

/* -----------------------------------------------
 * SQL Client モジュール
 * ----------------------------------------------- */

type Params = (string | number | null)[];

/*
 * MySQL への接続プールの作成
 */
const options = config[process.env.NODE_ENV || "development"];
if (!options) throw new Error("Unknown NODE_ENV");

const connections = createPool(options);
connections.on("connection", (connection) => {
  // NOW() と mysql2 が読み書きする DATETIME のタイムゾーンを揃える。
  connection.query("SET time_zone = ?", [options.timezone]);
});

const pool = connections.promise();

/*
 * SQL 実行処理 - SELECT クエリ用
 */
export async function select<T>(
  sql: string,
  params: Params = [],
): Promise<T[]> {
  if (process.env.DB_LOGGING === "true") console.info(sql);
  const [rows] = await pool.execute<(RowDataPacket & T)[]>(sql, params);
  return rows;
}

/*
 * SQL 実行処理 - INSERT / UPDATE / DELETE クエリ用（現状ダミー）
 */
// export async function execute(
//   sql: string,
//   params: Params = [],
// ): Promise<void> {
//   if (process.env.DB_LOGGING === "true") console.info(sql);
//   await pool.execute(sql, params);
// }
