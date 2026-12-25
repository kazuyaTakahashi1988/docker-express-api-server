import type { RequestHandler } from "express";

/* -----------------------------------------------
 * "/api" 配下の CORS 設定
 * ----------------------------------------------- */

const clientOrigin = process.env.CLIENT_ORIGIN?.trim();

export const cors: RequestHandler = (req, res, next) => {
  res.vary("Origin");
  if (clientOrigin && req.get("Origin") === clientOrigin) {
    res.set({
      "Access-Control-Allow-Origin": clientOrigin,
      "Access-Control-Allow-Methods": "GET, HEAD",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    });
    if (req.method === "OPTIONS") return res.status(204).end();
  }
  if (req.method === "OPTIONS") {
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "許可されていない送信元です。" },
    });
  }
  next();
};
