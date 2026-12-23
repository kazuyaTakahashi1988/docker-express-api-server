import { Router } from "express";
import createError from "http-errors";

import * as Category from "../models/category";
import * as Comment from "../models/comment";
import * as Post from "../models/post";
import * as User from "../models/user";

const router = Router();

const perPage = 6; // 表示ページ数

/* --------------------------------------
    ▽ 記事一覧 ▽
-------------------------------------- */

/* GET 一覧（Q & A） */
router.get("/", async (req, res) => {
  const page = req.query.page || 1; // ?page= のクエリ情報

  const result = await Post.list(perPage, (Number(page) - 1) * perPage);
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
  const userOne = await User.findById(req.params.id);
  if (!userOne) throw createError(404);

  const page = req.query.page || 1;
  const result = await Post.list(perPage, (Number(page) - 1) * perPage, {
    userId: req.params.id,
  });
  res.render("posts", {
    user: req.user,
    posts: result.rows,
    count: Math.ceil(result.count / perPage),
    pegePath: `/posts/user/${userOne.id}`,
    pageTitle: `ユーザー：${userOne.name}`,
    page,
  });
});

/* GET 一覧（カテゴリー） */
router.get("/category/:id", async (req, res) => {
  const categoryOne = await Category.findById(req.params.id);
  if (!categoryOne) throw createError(404);

  const page = req.query.page || 1;
  const result = await Post.list(perPage, (Number(page) - 1) * perPage, {
    categoryId: req.params.id,
  });
  res.render("posts", {
    user: req.user,
    posts: result.rows,
    count: Math.ceil(result.count / perPage),
    pegePath: `/posts/category/${categoryOne.id}`,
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

  const postResult = await Post.detail(req.params.id, req.user?.id);
  if (!postResult) throw createError(404);

  const result = await Comment.list(
    req.params.id,
    perPage,
    (Number(page) - 1) * perPage,
  );
  res.render("posts/detail", {
    user: req.user,
    post: postResult,
    comments: result.rows,
    count: Math.ceil(result.count / perPage),
    pegePath: `/posts/detail/${postResult.id}`,
    page,
    judge: Boolean(postResult.liked),
  });
});

export = router;
