import type { ErrorRequestHandler } from "express";

/* -----------------------------------------------
 * 5xx系 エラーハンドラー
 * ----------------------------------------------- */

// 500 Internal Server Error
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
