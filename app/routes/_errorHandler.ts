import type { ErrorRequestHandler, RequestHandler } from "express";

/*
 * 404 Not Found ハンドラー
 */
export const error404Handler: RequestHandler = (_req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "対象が見つかりません。" },
  });
};

/*
 * 500 Internal Server Error ハンドラー
 */
export const error500Handler: ErrorRequestHandler = (
  err: Error,
  _req,
  res,
  next,
) => {
  if (res.headersSent) return next(err);
  console.error("API request failed", err.name);
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "サーバー内部でエラーが発生しました。",
    },
  });
};
