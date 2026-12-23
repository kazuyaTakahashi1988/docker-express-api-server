import { Router } from "express";

import { getUser } from "./get-user";
import * as Like from "../models/like";

const router = Router();

const perPage = 6; // 表示ページ数

/* GET 一覧（お気に入り） */
router.get("/", async (req, res) => {
  const page = req.query.page || 1; // ?page= のクエリ情報

  const result = await Like.list(
    getUser(req).id,
    perPage,
    (Number(page) - 1) * perPage,
  );
  res.render("posts", {
    user: req.user, // 認証ユーザー情報
    posts: result.rows, // 取得記事情報
    count: Math.ceil(result.count / perPage), // ページ総数（ページャー生成用）
    pegePath: "/likes", // ページのパス（ページャー生成用）
    pageTitle: "お気に入り 一覧", // ページのタイトル
    page, // ページ総数から何件目（ページャー生成用）
  });
});

export = router;
