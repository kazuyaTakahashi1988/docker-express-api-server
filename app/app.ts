import express from "express";
import helmet from "helmet";
import logger from "morgan";

import { error404Handler, error500Handler } from "./controllers";
import { cors } from "./middleware";
import {
  routesV1,
  // routesV2 ← 現状ダミー："/api/v2" 配下のルートに使用
} from "./routes";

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
app.use("/api", cors); // "/api" 配下のルートに対して CORS 設定

/*
 * 各API ルート設定
 */
app.use("/api/v1", routesV1); // "/api/v1" 配下のルート
// app.use("/api/v2", routesV2);

/*
 * エラーハンドラー
 */
app.use(error404Handler); // 404 Not Found
app.use(error500Handler); // 500 Internal Server Error

export = app;
