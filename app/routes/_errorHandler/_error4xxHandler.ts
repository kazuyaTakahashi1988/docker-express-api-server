import type { RequestHandler } from "express";

/* -----------------------------------------------
 * 4xx系 エラーハンドラー
 * ----------------------------------------------- */

// 404 Not Found
export const error404Handler: RequestHandler = (_req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "対象が見つかりません。" },
  });
};
