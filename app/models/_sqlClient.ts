import { createPool } from "mysql2";

import { databaseConfig, dbLogging } from "../config";

import type { RowDataPacket } from "mysql2";

/* -----------------------------------------------
 * SQL Client モジュール
 * ----------------------------------------------- */

type Params = (string | number | null)[];

/*
 * MySQL への接続プールの作成
 */
const connections = createPool(databaseConfig);
connections.on("connection", (connection) => {
  // NOW() と mysql2 が読み書きする DATETIME のタイムゾーンを揃える。
  connection.query("SET time_zone = ?", [databaseConfig.timezone]);
});

const pool = connections.promise();

/*
 * SQL 実行処理 - SELECT クエリ用
 */
export async function select<T>(
  sql: string,
  params: Params = [],
): Promise<T[]> {
  if (dbLogging) console.info(sql);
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
//   if (dbLogging) console.info(sql);
//   await pool.execute(sql, params);
// }
