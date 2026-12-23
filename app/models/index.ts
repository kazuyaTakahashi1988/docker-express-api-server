import { createPool } from "mysql2";

import config from "../config/config";

import type { ResultSetHeader, RowDataPacket } from "mysql2";

const options = config[process.env.NODE_ENV || "development"];
if (!options) throw new Error("Unknown NODE_ENV");

const connections = createPool(options);
connections.on("connection", (connection) => {
  // NOW() と mysql2 が読み書きする DATETIME のタイムゾーンを揃える。
  connection.query("SET time_zone = ?", [options.timezone]);
});

export const pool = connections.promise();

// mysql2 は number を DOUBLE で送るため、LIMIT / OFFSET は各 SQL で文字列として渡す。
type Params = (string | number | null)[];

export async function select<T>(
  sql: string,
  params: Params = [],
): Promise<T[]> {
  if (process.env.DB_LOGGING === "true") console.info(sql);
  const [rows] = await pool.execute<(RowDataPacket & T)[]>(sql, params);
  return rows;
}

export async function execute(sql: string, params: Params) {
  if (process.env.DB_LOGGING === "true") console.info(sql);
  const [result] = await pool.execute<ResultSetHeader>(sql, params);
  return result;
}
