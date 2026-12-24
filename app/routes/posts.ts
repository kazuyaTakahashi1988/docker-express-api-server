import { Router } from "express";
import { body } from "express-validator";
import createError from "http-errors";

import { saveImage, upload } from "./_image-upload";
import { getUser, requireUser } from "./get-user";
import { pageOf, paginate, positiveInt } from "./pagination";
import { validate } from "./validate";
import * as Category from "../models/category";
import * as Comment from "../models/comment";
import * as Like from "../models/like";
import * as Post from "../models/post";
import * as User from "../models/user";

const router = Router();

router.get("/", async (req, res) => {
  const page = pageOf(req);
  const { userId, categoryId } = req.query;
  if (userId !== undefined && categoryId !== undefined) throw createError(400);
  let filter: { userId: string } | { categoryId: string } | undefined;
  if (userId !== undefined) {
    filter = { userId: positiveInt(userId) };
    if (!(await User.findById(filter.userId))) throw createError(404);
  }
  if (categoryId !== undefined) {
    filter = { categoryId: positiveInt(categoryId) };
    if (!(await Category.findById(filter.categoryId))) throw createError(404);
  }
  const result = await Post.list(page.limit, page.offset, filter);
  res.json(paginate(result, page));
});

router.get("/:id", async (req, res) => {
  const post = await Post.detail(positiveInt(req.params.id), req.user?.id);
  if (!post) throw createError(404);
  const { User: author, Category: category, liked, ...fields } = post;
  res.json({ data: { ...fields, author, category, liked: Boolean(liked) } });
});

router.post(
  "/",
  requireUser,
  upload.single("image"),
  body("title").isString().trim().isLength({ min: 1, max: 255 }),
  body("category_id").isInt({ min: 1, max: 2147483647 }),
  body("content").isString().trim().notEmpty(),
  validate,
  async (req, res) => {
    const {
      title,
      category_id,
      content,
    }: { title: string; category_id: string | number; content: string } =
      req.body;
    const categoryId = String(category_id);
    if (!(await Category.findById(categoryId))) throw createError(404);
    const id = await Post.create({
      title,
      content,
      category_id: categoryId,
      user_id: getUser(req).id,
      image: await saveImage(req.file, "PostImage", 340),
    });
    res.status(201).json({ data: { id } });
  },
);

async function checkPost(id: string) {
  if (!(await Post.findById(id))) throw createError(404);
}

router.get("/:id/comments", async (req, res) => {
  const page = pageOf(req);
  const postId = positiveInt(req.params.id);
  await checkPost(postId);
  const result = await Comment.list(postId, page.limit, page.offset);
  const rows = result.rows.map(({ User: author, Replies, ...comment }) => ({
    ...comment,
    author,
    replies: Replies.map(({ User: writer, ...reply }) => ({
      ...reply,
      author: writer,
    })),
  }));
  res.json(paginate({ ...result, rows }, page));
});

router.post(
  "/:id/comments",
  requireUser,
  body("comment").isString().trim().notEmpty(),
  validate,
  async (req, res) => {
    const postId = positiveInt(req.params.id);
    await checkPost(postId);
    const { comment }: { comment: string } = req.body;
    const result = await Comment.create({
      post_id: postId,
      comment,
      user_id: getUser(req).id,
    });
    res.status(201).json({ data: { id: result.insertId } });
  },
);

router.put("/:id/like", requireUser, async (req, res) => {
  const id = positiveInt(req.params.id);
  await checkPost(id);
  await Like.add(id, getUser(req).id);
  res.json({ data: { likeCount: await Like.count(id), liked: true } });
});

router.delete("/:id/like", requireUser, async (req, res) => {
  const id = positiveInt(req.params.id);
  if (!(await Like.remove(id, getUser(req).id))) throw createError(404);
  res.json({ data: { likeCount: await Like.count(id), liked: false } });
});

export = router;
