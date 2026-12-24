import cookieParser from "cookie-parser";
import express, { json, static as serveStatic } from "express";
import session from "express-session";
import helmet from "helmet";
import createError from "http-errors";
import logger from "morgan";
import { MulterError } from "multer";

import passport from "./auth";
import { allowClient, csrfProtection } from "./middleware/security";
import api from "./routes";
import { cookieOptions, restoreLogin } from "./routes/auth";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
if (app.get("env") !== "test") app.use(logger("dev"));
app.use(allowClient);
app.use(csrfProtection);
app.get("/health", (_req, res) => res.json({ data: { status: "ok" } }));
app.use(
  "/uploads",
  serveStatic("public/uploads", { index: false, redirect: false }),
);

app.use(json({ limit: "100kb" }));
app.use(cookieParser());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "change-me-in-local-env",
    cookie: cookieOptions,
    resave: false,
    saveUninitialized: false,
  }),
);
app.use(passport.initialize());
app.use(passport.session());
app.use("/api/v1", restoreLogin, api);
app.use((_req, _res, next) => next(createError(404)));

const errors = new Map([
  [400, ["BAD_REQUEST", "リクエストが不正です。"]],
  [401, ["UNAUTHORIZED", "認証が必要です。ログイン情報を確認してください。"]],
  [403, ["FORBIDDEN", "この操作は許可されていません。"]],
  [404, ["NOT_FOUND", "対象が見つかりません。"]],
  [409, ["CONFLICT", "すでに登録済みです。"]],
  [413, ["PAYLOAD_TOO_LARGE", "送信データが大きすぎます。"]],
  [415, ["UNSUPPORTED_MEDIA_TYPE", "未対応のデータ形式です。"]],
  [422, ["INVALID_IMAGE", "画像を読み込めません。"]],
]);

const errorHandler: express.ErrorRequestHandler = (
  err: NodeJS.ErrnoException & { status?: number },
  _req,
  res,
  next,
) => {
  if (res.headersSent) return next(err);
  let status = err.status;
  if (err instanceof MulterError) {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  }
  if (err.code === "ER_DUP_ENTRY") status = 409;
  const error = status && errors.get(status);
  if (!error || !status) {
    console.error("API request failed", err.code ?? err.name);
    return res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "サーバー内部でエラーが発生しました。",
      },
    });
  }
  const [code, message] = error;
  res.status(status).json({ error: { code, message } });
};
app.use(errorHandler);

export = app;
