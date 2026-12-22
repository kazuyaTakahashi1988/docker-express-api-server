import { rateLimit } from "express-rate-limit";

import type { Request, RequestHandler } from "express";

// 認証操作ごとにカウンターを分ける。登録後のログインも別枠で数える。
export function createAuthRateLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: "時間をおいてから再度お試しください。",
  });
}

function isSameOrigin(req: Request) {
  const source = URL.parse(req.get("Origin") ?? req.get("Referer") ?? "");
  return source?.protocol === req.protocol + ":" && source.host === req.host;
}

// ブラウザの送信元を検証する。Fetch Metadata がない場合は Origin / Referer を使う。
export const csrfProtection: RequestHandler = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const site = req.get("Sec-Fetch-Site");
  if (site === "cross-site" || site === "same-site") {
    return res.sendStatus(403);
  }
  if (site === "same-origin" && !req.get("Origin")) {
    return next();
  }
  if (isSameOrigin(req)) {
    return next();
  }
  return res.sendStatus(403);
};
