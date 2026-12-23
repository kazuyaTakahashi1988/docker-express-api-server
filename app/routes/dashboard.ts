import bcrypt from "bcryptjs";
import { Router } from "express";
import { check, validationResult } from "express-validator";
import createError from "http-errors";

import { saveImage, upload } from "./_image-upload";
import { getUser } from "./get-user";
import { createAuthRateLimiter, csrfProtection } from "../middleware/security";
import * as User from "../models/user";

import type { Request, Response } from "express";

const router = Router();
router.use(csrfProtection);

async function findUser(id: Express.User["id"]) {
  const user = await User.findById(id);
  if (!user) throw createError(404);
  return user;
}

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

    const saveImageName = await saveImage(req.file, "UserImage", 80);

    const user = getUser(req);
    const { name, email } = req.body;
    const result = await User.updateProfile(
      user.id,
      name,
      email,
      saveImageName,
    );
    if (!result.affectedRows) throw createError(404);
    user.name = name;
    user.email = email;
    if (saveImageName) user.image = saveImageName;
    return res.redirect(302, "/dashboard");
  },
);

/* post パスワード更新 */
router.post(
  "/password",
  createAuthRateLimiter(),
  passwordValidRules,
  async (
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
    const result = await findUser(user.id);
    if (
      result.password &&
      bcrypt.compareSync(req.body.currentpassword, result.password)
    ) {
      const password = bcrypt.hashSync(
        req.body.password,
        bcrypt.genSaltSync(8),
      );
      await User.updatePassword(user.id, password);
      user.password = password;
    }
    return res.redirect(302, "/dashboard");
  },
);

/* post アカウントを削除 */
router.post("/deleat", async (req, res) => {
  const result = await User.remove(getUser(req).id);
  if (!result.affectedRows) throw createError(404);
  if (req.session.passport) {
    req.session.passport.user = undefined;
  }
  res.clearCookie("remember_me");
  return res.redirect(302, "/");
});

export = router;
