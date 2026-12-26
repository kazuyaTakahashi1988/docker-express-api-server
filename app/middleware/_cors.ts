import { corsConfig } from "../config";

import type { RequestHandler } from "express";

/* -----------------------------------------------
 * "/api" 配下の CORS 設定
 * ----------------------------------------------- */

const { clientOrigin, allowedMethods, allowedHeaders } = corsConfig;

export const cors: RequestHandler = (req, res, next) => {
  res.vary("Origin");
  if (clientOrigin && req.get("Origin") === clientOrigin) {
    res.set({
      "Access-Control-Allow-Origin": clientOrigin,
      "Access-Control-Allow-Methods": allowedMethods,
      "Access-Control-Allow-Headers": allowedHeaders,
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
