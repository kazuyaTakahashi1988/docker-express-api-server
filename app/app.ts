import express, { json } from "express";
import helmet from "helmet";
import logger from "morgan";

import {
  error404Handler,
  error500Handler,
  jsonErrorHandler,
} from "./controllers";
import { cors } from "./middleware";
import { routes } from "./routes";

/* -----------------------------------------------
 * Express 設定
 * ----------------------------------------------- */

const app = express();

/*
 * 基本設定・ミドルウェア設定
 */
app.disable("x-powered-by");
app.use(helmet());
app.use(logger("dev"));

/*
 * API 設定
 */
app.use("/api", cors); // CORS 設定
app.use("/api", json({ limit: "100kb" }), jsonErrorHandler); // JSON パース設定（リクエストボディ 100KB 超過時エラー）
app.use("/api", routes); // ルート追加設定

/*
 * 404, 500 時のエラーハンドラー
 */
app.use(error404Handler); // 404 Not Found
app.use(error500Handler); // 500 Internal Server Error

export = app;
