import * as fs from "fs";

import bcrypt from "bcryptjs";
import { Router } from "express";
import { check, validationResult } from "express-validator";
import multer, { diskStorage } from "multer";
import sharp from "sharp";

import db from "../models";
import { getUser } from "./get-user";

import type { Request, Response } from "express";

const router = Router();
const User = db.User;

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

type Profile = { name: string; email: string };
type PasswordChange = {
  currentpassword: string;
  password: string;
  passwordConfirmation: string;
};

const profileValidRules = [
  check("name").not().isEmpty().withMessage("名前の項目は必須入力です。"),
  check("email")
    .not()
    .isEmpty()
    .withMessage("メールアドレスの項目は必須入力です。")
    .isEmail()
    .withMessage("有効なメールアドレス形式で指定してください。"),
]; // profile

const passwordValidRules = [
  check("currentpassword")
    .not()
    .isEmpty()
    .withMessage("現在のパスワードの項目は必須入力です。")
    .custom((value, { req }) => {
      const body: PasswordChange = req.body;
      const user: Express.User | undefined = req.user;
      if (
        !user?.password ||
        !bcrypt.compareSync(body.currentpassword, user.password)
      ) {
        throw new Error("現在のパスワードが一致しません。");
      }
      return true;
    }),
  check("password")
    .not()
    .isEmpty()
    .withMessage("新しいパスワードの項目は必須入力です。")
    .isLength({ min: 8, max: 25 })
    .withMessage("パスワードは8文字から25文字にしてください。")
    .custom((value, { req }) => {
      const body: PasswordChange = req.body;
      if (body.password !== body.passwordConfirmation) {
        throw new Error("新しいパスワード（確認）と一致しません。");
      }
      return true;
    }),
]; // password

/* --------------------------------------
    ▽ ダッシュボード ▽
-------------------------------------- */

/* GET /dashboard/ page. */
router.get("/", (req, res) => {
  res.render("dashboard", { user: req.user, errors: "" });
});

/* post プロフィール更新 */
router.post(
  "/profile",
  upload.single("image"),
  profileValidRules,
  async (
    req: Request<Record<string, never>, unknown, Profile>,
    res: Response,
  ) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // バリデーション失敗
      return res.render("dashboard", {
        user: req.user,
        errors: errors.array(),
      });
    }

    /* ▽ 保存画像ネーミング ▽  */
    const now = new Date();
    let saveImageName = `UserImage-${now.getFullYear()}${now.getMonth()}${now.getDate()}${now.getHours()}${now.getMinutes()}${now.getSeconds()}${Math.random().toString(36).slice(-10)}.jpg`;

    /* ▽ 画像圧縮処理 ▽  */
    const file = req.file;
    if (file) {
      await sharp(destDir + file.originalname)
        .resize(80)
        .toFormat("jpg")
        .jpeg({ quality: 20 }) // 圧縮率 0〜100
        .toFile(destDir + saveImageName, () => {
          fs.unlinkSync(destDir + file.originalname); // 元の画像を削除
        });
    } else {
      saveImageName = "";
    }

    const user = getUser(req);
    User.findOne({ where: { id: user.id } }).then((result) => {
      result.name = req.body.name;
      user.name = result.name;
      result.email = req.body.email;
      user.email = result.email;
      if (saveImageName) {
        result.image = saveImageName;
        user.image = result.image;
      }
      result.save();
      return res.redirect(302, "/dashboard");
    });
  },
);

/* post パスワード更新 */
router.post(
  "/password",
  passwordValidRules,
  (
    req: Request<Record<string, never>, unknown, PasswordChange>,
    res: Response,
  ) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // バリデーション失敗
      return res.render("dashboard", {
        user: req.user,
        errors: errors.array(),
      });
    }

    const user = getUser(req);
    User.findOne({ where: { id: user.id } }).then((result) => {
      if (
        result?.password &&
        bcrypt.compareSync(req.body.currentpassword, result.password)
      ) {
        result.password = bcrypt.hashSync(
          req.body.password,
          bcrypt.genSaltSync(8),
        );
        user.password = result.password;
        result.save();
        return res.redirect(302, "/dashboard");
      }
      return res.redirect(302, "/dashboard");
    });
  },
);

/* post アカウントを削除 */
router.post("/deleat", (req, res) => {
  const userId = getUser(req).id;
  if (req.session.passport) {
    req.session.passport.user = undefined;
  }
  res.clearCookie("remember_me");
  User.findOne({ where: { id: userId } }).then((user) => {
    user.destroy();
    return res.redirect(302, "/");
  });
});

export = router;
