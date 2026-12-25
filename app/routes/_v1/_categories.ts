import { Router } from "express";

import * as Category from "../../models/category";

/* -----------------------------------------------
 * "/api/v1/categories" 配下のルート
 * ----------------------------------------------- */

const router = Router();
const clientOrigin = process.env.CLIENT_ORIGIN?.trim();

// 環境ごとに指定した React クライアントからカテゴリー一覧を取得できるようにする。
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

router.get("/", async (_req, res) => {
  const categories = await Category.findAll();
  res.set("Cache-Control", "no-store");
  res.json({ data: categories });
});

export const categories = router;
