import { Router } from "express";
import { body } from "express-validator";
import createError from "http-errors";

import { saveImage, upload } from "./_image-upload";
import { auth } from "./auth";
import { getUser, requireUser } from "./get-user";
import me from "./me";
import { positiveInt } from "./pagination";
import posts from "./posts";
import { validate } from "./validate";
import * as Category from "../models/category";
import * as Comment from "../models/comment";
import * as Reply from "../models/reply";
import * as User from "../models/user";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.use("/auth", auth);
router.use("/me", me);
router.use("/posts", posts);

router.get("/categories", async (_req, res) => {
  res.json({ data: await Category.findAll() });
});

// 公開プロフィールは投稿者と同じ3項目に限定する。
// eslint-disable-next-line express-security/require-route-authentication
router.get("/users/:id", async (req, res) => {
  const user = await User.findById(positiveInt(req.params.id));
  if (!user) throw createError(404);
  const { id, name, image } = user;
  res.json({ data: { id, name, image } });
});

router.post(
  "/comments/:id/replies",
  requireUser,
  body("reply").isString().trim().notEmpty(),
  validate,
  async (req, res) => {
    const commentId = positiveInt(req.params.id);
    if (!(await Comment.findById(commentId))) throw createError(404);
    const { reply }: { reply: string } = req.body;
    const result = await Reply.create({
      comment_id: commentId,
      reply,
      user_id: getUser(req).id,
    });
    res.status(201).json({ data: { id: result.insertId } });
  },
);

router.post(
  "/images",
  requireUser,
  upload.single("image"),
  async (req, res) => {
    if (!req.file) throw createError(400);
    const file = await saveImage(req.file, "ContentImage");
    res.status(201).json({ data: { url: "/uploads/" + file } });
  },
);

export = router;
