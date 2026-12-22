import * as fs from "fs";

import { Router } from "express";
import { check, validationResult } from "express-validator";
import multer, { diskStorage } from "multer";
import sharp from "sharp";

import db from "../models";
import { getUser } from "./get-user";

import type { Request, Response } from "express";

const router = Router();
const User = db.User;
const Post = db.Post;
const Category = db.Category;
const Comment = db.Comment;
const Reply = db.Reply;
const Like = db.Like;

/* --------------------------------------
    ▽ 画像UPロード ▽
-------------------------------------- */

const destDir = "public/uploads/";
const storage = diskStorage({
  destination: destDir,
  filename: function (req, file, cb) {
    cb(null, file.originalname);
  },
});

const upload = multer({ storage: storage });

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
router.get("/post", (req, res) => {
  Category.findAll({ order: [["id", "DESC"]] }).then((result) => {
    res.render("create/post", {
      user: req.user,
      categories: result,
      errors: "",
      value: "",
    });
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
      return res.render("create/post", {
        user: req.user,
        categories: categoryResult,
        errors: errors.array(),
        value,
      });
    }

    /* ▽ 保存画像ネーミング ▽  */
    const now = new Date();
    let saveImageName = `PostImage-${now.getFullYear()}${now.getMonth()}${now.getDate()}${now.getHours()}${now.getMinutes()}${now.getSeconds()}${Math.random().toString(36).slice(-10)}.jpg`;

    /* ▽ 画像圧縮処理 ▽  */
    const file = req.file;
    if (file) {
      await sharp(destDir + file.originalname)
        .resize(340)
        .toFormat("jpg")
        .jpeg({ quality: 20 }) // 圧縮率 0〜100
        .toFile(destDir + saveImageName, () => {
          fs.unlinkSync(destDir + file.originalname); // 元の画像を削除
        });
    } else {
      saveImageName = "";
    }

    /* ▽ 記事クリエイト処理 ▽  */
    Post.create({
      image: saveImageName,
      title: req.body.title,
      content: req.body.content,
      user_id: getUser(req).id,
      category_id: req.body.category_id,
    }).then((result) => {
      res.redirect(302, `/posts/detail/${result.id}`);
    });
  },
);

/* --------------------------------------
    ▽ コメント作成 ▽
-------------------------------------- */

/* GET 作成ページ */
router.get("/comment/:id", (req, res) => {
  Post.findOne({ where: { id: req.params["id"] } }).then((result) => {
    if (result) {
      res.render("create/comment", {
        user: req.user,
        post: result,
        errors: "",
      });
    } else {
      res.redirect(302, "/posts/");
    }
  });
});

/* POST 作成処理 */
router.post(
  "/comment/:id",
  commentValidRules,
  async (
    req: Request<{ id: string }, unknown, { comment: string }>,
    res: Response,
  ) => {
    /* ▽ バリデーション エラー時 ▽  */
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const postResult = await Post.findOne({
        where: { id: req.params["id"] },
      });
      return res.render("create/comment", {
        user: req.user,
        post: postResult,
        errors: errors.array(),
      });
    }

    /* ▽ コメントクリエイト処理 ▽  */
    Comment.create({
      post_id: req.params["id"],
      comment: req.body.comment,
      user_id: getUser(req).id,
    }).then((result) => {
      res.redirect(302, `/posts/detail/${result.post_id}`);
    });
  },
);

/* --------------------------------------
    ▽ リプライ作成 ▽
-------------------------------------- */

/* GET 作成ページ */
router.get("/reply/:id", (req, res) => {
  Comment.findOne({
    where: { id: req.params["id"] },
    include: [{ model: User }],
  }).then((result) => {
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
    Reply.create({
      comment_id: req.params["id"],
      reply: req.body.reply,
      user_id: getUser(req).id,
    }).then(() => {
      res.redirect(302, `/posts/detail/${req.body.post_id}`);
    });
  },
);

/* --------------------------------------
    ▽ お気に入り作成 ▽
-------------------------------------- */

/* POST お気に入り登録 処理 */
router.post("/like/:id", (req, res) => {
  /* ▽ お気に入り登録処理 ▽  */
  const userId = getUser(req).id;
  Like.findOrCreate({
    where: { post_id: req.params["id"], user_id: userId },
    defaults: { post_id: req.params["id"], user_id: userId },
  }).then((created) => {
    if (created) {
      // データが新規作成された場合
      Like.findAndCountAll({ where: { post_id: req.params["id"] } }).then(
        (result) => {
          return res.json({ likeCount: result.count });
        },
      );
    } else {
      return res.json({ likeCount: "erroor" });
    }
  });
});

/* POST お気に入り削除 処理 */
router.post("/unlike/:id", (req, res) => {
  /* ▽ お気に入り削除処理 ▽  */
  Like.findOne({
    where: { post_id: req.params["id"], user_id: getUser(req).id },
  })
    .then(async (resolt) => {
      await resolt.destroy();
      Like.findAndCountAll({ where: { post_id: req.params["id"] } }).then(
        (result) => {
          return res.json({ likeCount: result.count });
        },
      );
    })
    .catch(() => {
      res.status(404).json({ likeCount: "erroor" });
    });
});

/* --------------------------------------
    ▽ CKEditor 画像アップロード処理 ▽
-------------------------------------- */

/* POST */
router.post("/CKEditorUpload", upload.single("upload"), async (req, res) => {
  /* ▽ 保存画像ネーミング ▽  */
  const now = new Date();
  let saveImageName = `CKEditorImage-${now.getFullYear()}${now.getMonth()}${now.getDate()}${now.getHours()}${now.getMinutes()}${now.getSeconds()}${Math.random().toString(36).slice(-10)}.jpg`;

  /* ▽ 画像圧縮処理 ▽  */
  const file = req.file;
  if (file) {
    await sharp(destDir + file.originalname)
      .toFormat("jpg")
      .jpeg({ quality: 20 }) // 圧縮率 0〜100
      .toFile(destDir + saveImageName, () => {
        fs.unlinkSync(destDir + file.originalname); // 元の画像を削除
      });
  } else {
    saveImageName = "";
  }

  /* ▽ ckeditor.jsに返却するデータを生成する ▽ */
  const CKEditorFuncNum = req.query.CKEditorFuncNum;
  const imagePath = `/uploads/${saveImageName}`;
  const sendText = `<script>window.parent.CKEDITOR.tools.callFunction(${CKEditorFuncNum}, '${imagePath}', 'アップロード成功')</script>`;

  /* ▽ HTMLを返す ▽ */
  res.header("Content-Type", "text/html;charset=utf-8");
  res.send(sendText);
});

export = router;
