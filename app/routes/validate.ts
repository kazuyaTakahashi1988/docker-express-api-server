import { body, validationResult } from "express-validator";

import type { RequestHandler } from "express";

export const validate: RequestHandler = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  // 入力値（特にパスワード）をレスポンスに含めない。
  const fields = errors.array({ onlyFirstError: true }).map((error) => ({
    field: error.type === "field" ? error.path : undefined,
    message: error.msg,
  }));
  res.status(422).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "入力内容を確認してください。",
      fields,
    },
  });
};

export const profileRules = [
  body("name")
    .isString()
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage("名前を入力してください。"),
  body("email")
    .isString()
    .trim()
    .isEmail()
    .withMessage("有効なメールアドレスを入力してください。"),
];

export const passwordRules = [
  body("password")
    .isString()
    .isLength({ min: 8, max: 25 })
    .withMessage("パスワードは8文字から25文字にしてください。"),
  body("passwordConfirmation")
    .custom((value, { req }) => {
      const input: { password?: string } | undefined = req.body;
      return value === input?.password;
    })
    .withMessage("パスワード（確認）と一致しません。"),
];
