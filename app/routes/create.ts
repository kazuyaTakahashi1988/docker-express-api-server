import { Router } from "express";
import { check, validationResult } from "express-validator";

import {
  csrfProtection,
  editorCsp,
  editorUploadCsp,
} from "../middleware/security";
import db from "../models";
import { saveImage, upload } from "./_image-upload";
import { getUser } from "./get-user";

import type { NextFunction, Request, Response } from "express";

const router = Router();
router.use(csrfProtection);

const User = db.User;
const Post = db.Post;
const Category = db.Category;
const Comment = db.Comment;
const Reply = db.Reply;
const Like = db.Like;

// 入力エラーで再表示する場合も、エディターを描画するレスポンスだけに適用する。
function renderEditor(
  res: Response,
  next: NextFunction,
  view: "create/post" | "create/comment",
  locals: Record<string, unknown>,
) {
  res.render(view, locals, (renderError, html) => {
    if (renderError) return next(renderError);
    editorCsp(res.req, res, (policyError) => {
      if (policyError) return next(policyError);
      res.send(html);
    });
  });
}

/* --------------------------------------
    ▽ バリデーション・ルール ▽
-------------------------------------- */

const postValidRules = [
  check("title").not().isEmpty().withMessage("タイトルの項目は必須入力です。"),
  check("category_id")
    .not()
    .isEmpty()
    .withMessage("カテゴリーの項目は必須入力です。"),
  check("content").not().isEmpty().withMessage("内容の項目は必須入力です。"),
]; // post

const commentValidRules = [
  check("comment").not().isEmpty().withMessage("内容の項目は必須入力です。"),
]; // comment

const replyValidRules = [
  check("reply").not().isEmpty().withMessage("内容の項目は必須入力です。"),
]; // reply

/* --------------------------------------
    ▽ Q & A 記事作成 ▽
-------------------------------------- */

/* GET 作成ページ */
router.get("/post", async (req, res, next) => {
  const result = await Category.findAll({ order: [["id", "DESC"]] });
  renderEditor(res, next, "create/post", {
    user: req.user,
    categories: result,
    errors: "",
    value: "",
  });
});

/* POST 作成処理 */
router.post(
  "/post",
  upload.single("image"),
  postValidRules,
  async (
    req: Request<
      Record<string, never>,
      unknown,
      { title: string; category_id: string; content: string }
    >,
    res: Response,
    next: NextFunction,
  ) => {
    /* ▽ バリデーション エラー時 ▽  */
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const categoryResult = await Category.findAll({
        order: [["id", "DESC"]],
      });
      const value = {
        title: req.body.title,
        category: req.body.category_id,
        content: req.body.content,
      };
      return renderEditor(res, next, "create/post", {
        user: req.user,
        categories: categoryResult,
        errors: errors.array(),
        value,
      });
    }

    const saveImageName = await saveImage(req.file, "PostImage", 340);

    /* ▽ 記事クリエイト処理 ▽  */
    const result = await Post.create({
      image: saveImageName,
      title: req.body.title,
      content: req.body.content,
      user_id: getUser(req).id,
      category_id: req.body.category_id,
    });
    res.redirect(302, `/posts/detail/${result.id}`);
  },
);

/* --------------------------------------
    ▽ コメント作成 ▽
-------------------------------------- */

/* GET 作成ページ */
router.get("/comment/:id", async (req, res, next) => {
  const result = await Post.findOne({ where: { id: req.params["id"] } });
  if (result) {
    renderEditor(res, next, "create/comment", {
      user: req.user,
      post: result,
      errors: "",
    });
  } else {
    res.redirect(302, "/posts/");
  }
});

/* POST 作成処理 */
router.post(
  "/comment/:id",
  commentValidRules,
  async (
    req: Request<{ id: string }, unknown, { comment: string }>,
    res: Response,
    next: NextFunction,
  ) => {
    /* ▽ バリデーション エラー時 ▽  */
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const postResult = await Post.findOne({
        where: { id: req.params["id"] },
      });
      return renderEditor(res, next, "create/comment", {
        user: req.user,
        post: postResult,
        errors: errors.array(),
      });
    }

    /* ▽ コメントクリエイト処理 ▽  */
    const result = await Comment.create({
      post_id: req.params["id"],
      comment: req.body.comment,
      user_id: getUser(req).id,
    });
    res.redirect(302, `/posts/detail/${result.post_id}`);
  },
);

/* --------------------------------------
    ▽ リプライ作成 ▽
-------------------------------------- */

/* GET 作成ページ */
router.get("/reply/:id", async (req, res) => {
  const result = await Comment.findOne({
    where: { id: req.params["id"] },
    include: [{ model: User }],
  });
  if (result) {
    res.render("create/reply", {
      user: req.user,
      comment: result,
      errors: "",
    });
  } else {
    res.redirect(302, "/posts/");
  }
});

/* POST 作成処理 */
router.post(
  "/reply/:id",
  replyValidRules,
  async (
    req: Request<{ id: string }, unknown, { reply: string; post_id: string }>,
    res: Response,
  ) => {
    /* ▽ バリデーション エラー時 ▽  */
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const commentResult = await Comment.findOne({
        where: { id: req.params["id"] },
        include: [{ model: User }],
      });
      return res.render("create/reply", {
        user: req.user,
        comment: commentResult,
        errors: errors.array(),
      });
    }

    /* ▽ リプライクリエイト処理 ▽  */
    await Reply.create({
      comment_id: req.params["id"],
      reply: req.body.reply,
      user_id: getUser(req).id,
    });
    res.redirect(302, `/posts/detail/${req.body.post_id}`);
  },
);

/* --------------------------------------
    ▽ お気に入り作成 ▽
-------------------------------------- */

function countLikes(postId: string) {
  return Like.count({ where: { post_id: postId } });
}

/* POST お気に入り登録 処理 */
router.post("/like/:id", async (req, res) => {
  const postId = req.params.id;
  await Like.findOrCreate({
    where: { post_id: postId, user_id: getUser(req).id },
  });
  res.json({ likeCount: await countLikes(postId) });
});

/* POST お気に入り削除 処理 */
router.post("/unlike/:id", async (req, res) => {
  const postId = req.params.id;
  const like = await Like.findOne({
    where: { post_id: postId, user_id: getUser(req).id },
  });
  if (!like) {
    return res.status(404).json({ likeCount: "erroor" });
  }
  await like.destroy();
  res.json({ likeCount: await countLikes(postId) });
});

/* --------------------------------------
    ▽ CKEditor 画像アップロード処理 ▽
-------------------------------------- */

/* POST */
router.post(
  "/CKEditorUpload",
  upload.single("upload"),
  async (req, res, next) => {
    const CKEditorFuncNum = req.query.CKEditorFuncNum;
    if (typeof CKEditorFuncNum !== "string" || !/^\d+$/.test(CKEditorFuncNum)) {
      return res.sendStatus(400);
    }
    const saveImageName = await saveImage(req.file, "CKEditorImage");

    /* ▽ ckeditor.jsに返却するデータを生成する ▽ */
    const imagePath = `/uploads/${saveImageName}`;
    const sendText = `<script nonce="${res.locals.cspNonce}">window.parent.CKEDITOR.tools.callFunction(${CKEditorFuncNum}, '${imagePath}', 'アップロード成功')</script>`;

    /* ▽ HTMLを返す ▽ */
    if (req.get("Sec-Fetch-Dest") === "iframe") {
      return editorUploadCsp(req, res, (error) => {
        if (error) return next(error);
        res.send(sendText);
      });
    }
    res.send(sendText);
  },
);

export = router;
