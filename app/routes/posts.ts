import { Router } from "express";
import createError from "http-errors";

import db from "../models";

const router = Router();

const User = db.User;
const Post = db.Post;
const Category = db.Category;
const Comment = db.Comment;
const Reply = db.Reply;
const Like = db.Like;

const perPage = 6; // 表示ページ数

/* --------------------------------------
    ▽ 記事一覧 ▽
-------------------------------------- */

/* GET 一覧（Q & A） */
router.get("/", async (req, res) => {
  const page = req.query.page || 1; // ?page= のクエリ情報

  const result = await Post.findAndCountAll({
    order: [["id", "DESC"]],
    offset: (Number(page) - 1) * perPage,
    limit: perPage,
  });
  res.render("posts", {
    user: req.user, // 認証ユーザー情報
    posts: result.rows, // 取得記事情報
    count: Math.ceil(result.count / perPage), // ページ総数（ページャー生成用）
    pegePath: "/posts", // ページのパス（ページャー生成用）
    pageTitle: "Q & A 一覧", // ページのタイトル
    page, // ?page= のクエリ情報（ページャー生成用）
  });
});

/* GET 一覧（ユーザー） */
router.get("/user/:id", async (req, res) => {
  const userOne = await User.findOne({ where: { id: req.params["id"] } });
  if (!userOne) throw createError(404);

  const page = req.query.page || 1;
  const result = await Post.findAndCountAll({
    order: [["id", "DESC"]],
    where: { user_id: req.params["id"] },
    offset: (Number(page) - 1) * perPage,
    limit: perPage,
  });
  res.render("posts", {
    user: req.user,
    posts: result.rows,
    count: Math.ceil(result.count / perPage),
    pegePath: `/posts/user/${req.params["id"]}`,
    pageTitle: `ユーザー：${userOne.name}`,
    page,
  });
});

/* GET 一覧（カテゴリー） */
router.get("/category/:id", async (req, res) => {
  const categoryOne = await Category.findOne({
    where: { id: req.params["id"] },
  });
  if (!categoryOne) throw createError(404);

  const page = req.query.page || 1;
  const result = await Post.findAndCountAll({
    order: [["id", "DESC"]],
    where: { category_id: req.params["id"] },
    offset: (Number(page) - 1) * perPage,
    limit: perPage,
  });
  res.render("posts", {
    user: req.user,
    posts: result.rows,
    count: Math.ceil(result.count / perPage),
    pegePath: `/posts/category/${req.params["id"]}`,
    pageTitle: `カテゴリー：${categoryOne.category_name}`,
    page,
  });
});

/* --------------------------------------
    ▽ 記事詳細 ▽
-------------------------------------- */

/* GET 詳細 */
router.get("/detail/:id", async (req, res) => {
  const page = req.query.page || 1; // ?page= のクエリ情報

  const postResult = await Post.findOne({
    where: { id: req.params["id"] },
    include: [{ model: User }, { model: Category }, { model: Like }],
  });
  if (!postResult) throw createError(404);

  const result = await Comment.findAndCountAll({
    order: [["id", "DESC"]],
    where: { post_id: req.params["id"] },
    offset: (Number(page) - 1) * perPage,
    limit: perPage,
    include: [{ model: User }, { model: Reply, include: [{ model: User }] }],
  });
  let judge: unknown = false; // Likeしたかの判定
  if (req.user) {
    judge = await Like.findOne({
      where: { post_id: req.params["id"], user_id: req.user.id },
    });
  }
  res.render("posts/detail", {
    user: req.user,
    post: postResult,
    comments: result.rows,
    count: Math.ceil(result.count / perPage),
    pegePath: `/posts/detail/${req.params["id"]}`,
    page,
    judge,
  });
});

export = router;
