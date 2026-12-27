/* -----------------------------------------------
 * MySQL 接続設定
 * ----------------------------------------------- */

const nodeEnv = process.env.NODE_ENV || "development";
if (!["development", "staging", "test", "production"].includes(nodeEnv)) {
  throw new Error("Unknown NODE_ENV");
}

const database = process.env.DB_NAME || "express_db";

export const databaseConfig = {
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database:
    nodeEnv === "test"
      ? process.env.DB_TEST_NAME || `${database}_test`
      : database,
  host: process.env.DB_HOST || "mysql",
  port: Number(process.env.DB_PORT || 3306),
  // ローカルの Docker Compose では TCP より Unix ソケットを優先
  socketPath: process.env.DB_SOCKET_PATH || undefined,
  timezone: "+09:00",
  charset: "utf8mb4",
};

export const dbLogging = process.env.DB_LOGGING === "true";
