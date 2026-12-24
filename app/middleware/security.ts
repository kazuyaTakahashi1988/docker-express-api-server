import { rateLimit } from "express-rate-limit";
import createError from "http-errors";

import type { Request, RequestHandler } from "express";

// 開発用の React (Vite) と API は同じホストの別ポートで動作する。
const clientOrigin = ["development", "test"].includes(
  process.env.NODE_ENV || "development",
)
  ? "http://localhost:3000"
  : undefined;

export const allowClient: RequestHandler = (req, res, next) => {
  res.vary("Origin");
  if (clientOrigin && req.get("Origin") === clientOrigin) {
    res.set({
      "Access-Control-Allow-Origin": clientOrigin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, HEAD, POST, PUT, PATCH, DELETE",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    });
    if (req.method === "OPTIONS") return res.status(204).end();
  }
  if (req.method === "OPTIONS") return next(createError(403));
  next();
};

function isSameOrigin(req: Request) {
  const source = URL.parse(req.get("Origin") ?? req.get("Referer") ?? "");
  return source?.protocol === req.protocol + ":" && source.host === req.host;
}

// Cookie 認証の間は書き込み元を検証する。CORS だけでは POST 自体を防げない。
export const csrfProtection: RequestHandler = (req, _res, next) => {
  if (["GET", "HEAD"].includes(req.method)) return next();
  const site = req.get("Sec-Fetch-Site");
  if (site === "cross-site") return next(createError(403));
  const origin = req.get("Origin");
  if (clientOrigin && origin === clientOrigin) return next();
  if (site === "same-site") return next(createError(403));
  if (!origin && site === "same-origin") return next();
  if (isSameOrigin(req)) {
    return next();
  }
  next(createError(403));
};

export function createAuthRateLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: {
        code: "TOO_MANY_REQUESTS",
        message: "時間をおいてから再度お試しください。",
      },
    },
  });
}
