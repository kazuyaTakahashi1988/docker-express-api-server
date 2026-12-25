import express from "express";
import helmet from "helmet";
import logger from "morgan";

import { error404Handler, error500Handler, routes } from "./routes";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(logger("dev"));

/*
 * 各API ルートの設定
 */
app.use("/api/v1", routes); // ルート/api/v1 以下のリクエスト
app.use(error404Handler); // 404 Not Found
app.use(error500Handler); // 500 Internal Server Error

export = app;
