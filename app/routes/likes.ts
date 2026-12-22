import { Router } from "express";

import db from "../models";
import { getUser } from "./get-user";

const router = Router();
const Like = db.Like;
const Post = db.Post;
const User = db.User;

const perPage = 6; // 表示ページ数

/* GET 一覧（お気に入り） */
router.get("/", (req, res) => {
  const page = req.query.page || 1; // ?page= のクエリ情報

  Like.findAndCountAll({
    where: { user_id: getUser(req).id },
    order: [["id", "DESC"]],
    offset: (Number(page) - 1) * perPage,
    limit: perPage,
    include: [{ model: Post, include: [{ model: User }] }],
  }).then((result) => {
    const postsResult: unknown[] = []; // 取得記事
    result.rows.forEach((post) => {
      postsResult.push(post.Post);
    });
    res.render("posts", {
      user: req.user, // 認証ユーザー情報
      posts: postsResult, // 取得記事情報
      count: Math.ceil(result.count / perPage), // ページ総数（ページャー生成用）
      pegePath: "/likes", // ページのパス（ページャー生成用）
      pageTitle: "お気に入り 一覧", // ページのタイトル
      page, // ページ総数から何件目（ページャー生成用）
    });
  });
});

export = router;
