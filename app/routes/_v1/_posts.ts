import { Router } from "express";

import * as Post from "../../models/post";

/* -----------------------------------------------
 * "/api/v1/posts" 配下のルート
 * ----------------------------------------------- */

const router = Router();
const perPage = 6;
const clientOrigin = process.env.CLIENT_ORIGIN?.trim();

// 環境ごとに指定した React クライアントから投稿一覧を取得できるようにする。
router.all("/", (req, res, next) => {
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
});

router.get("/", async (req, res) => {
  const input = req.query.page ?? "1";
  if (
    typeof input !== "string" ||
    !/^[1-9]\d*$/.test(input) ||
    Number(input) > 2147483647
  ) {
    return res.status(400).json({
      error: { code: "BAD_REQUEST", message: "ページ番号が不正です。" },
    });
  }

  const page = Number(input);
  const { rows, count } = await Post.list(perPage, (page - 1) * perPage);
  res.set("Cache-Control", "no-store");
  res.json({
    data: rows,
    meta: {
      page,
      perPage,
      total: count,
      totalPages: Math.ceil(count / perPage),
    },
  });
});

export const posts = router;
