import { rateLimit } from "express-rate-limit";
import { contentSecurityPolicy } from "helmet";

import type { Request, RequestHandler } from "express";

export const cspDirectives = {
  scriptSrc: [
    "'self'",
    "https://ajax.googleapis.com",
    "https://www.googletagmanager.com",
  ],
  connectSrc: ["'self'", "https://*.google-analytics.com"],
  upgradeInsecureRequests: process.env.NODE_ENV === "production" ? [] : null,
};

// CKEditor 4 は編集・画像用の iframe とツールバーでインライン JS を生成する。
// nonce と併記すると unsafe-inline が無効になるため、編集画面だけ別のポリシーを使う。
const inlineScripts = ["'unsafe-inline'"];
const editorDirectives = {
  ...cspDirectives,
  scriptSrc: [...cspDirectives.scriptSrc, ...inlineScripts],
  scriptSrcAttr: inlineScripts,
};
export const editorCsp = contentSecurityPolicy({
  directives: editorDirectives,
});

// アップロード後に CKEditor が同じ iframe 内のファイル欄を再作成する。
// このフレームは外部スクリプトやイベント属性を必要としない。
export const editorUploadCsp = contentSecurityPolicy({
  directives: {
    ...cspDirectives,
    scriptSrc: inlineScripts,
  },
});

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
  // no-referrer のフォームでは同一オリジンの POST でも Origin: null が届く。
  const origin = req.get("Origin");
  if (site === "same-origin" && (origin === undefined || origin === "null")) {
    return next();
  }
  if (isSameOrigin(req)) {
    return next();
  }
  return res.sendStatus(403);
};
