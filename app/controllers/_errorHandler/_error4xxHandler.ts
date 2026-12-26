import type { ErrorRequestHandler, RequestHandler } from "express";

/* -----------------------------------------------
 * 4xx系 エラーハンドラー
 * ----------------------------------------------- */

// express.json() によるリクエストボディの解析エラー
export const jsonErrorHandler: ErrorRequestHandler = (
  err: Error & { status?: number },
  _req,
  res,
  next,
) => {
  if (res.headersSent) return next(err);
  if (err.status === 400) {
    return res.status(400).json({
      error: { code: "BAD_REQUEST", message: "JSON の形式が不正です。" },
    });
  }
  if (err.status === 413) {
    return res.status(413).json({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "リクエストボディが大きすぎます。",
      },
    });
  }
  if (err.status === 415) {
    return res.status(415).json({
      error: {
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "未対応のエンコーディングです。",
      },
    });
  }
  next(err);
};

// 404 Not Found
export const error404Handler: RequestHandler = (_req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "対象が見つかりません。" },
  });
};
