import { createHmac, randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";
import { Router } from "express";
import { body } from "express-validator";
import createError from "http-errors";

import { getUser, profile } from "./get-user";
import { passwordRules, profileRules, validate } from "./validate";
import passport from "../auth";
import { createAuthRateLimiter } from "../middleware/security";
import * as User from "../models/user";

import type { NextFunction, Request, RequestHandler, Response } from "express";

export const auth = Router();

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
} as const;

function signature(id: number, token: string) {
  return createHmac("sha256", process.env.APP_KEY || "change-me-in-local-env")
    .update(id + "-" + token)
    .digest("hex");
}

export const restoreLogin: RequestHandler = async (req, _res, next) => {
  const cookies: Record<string, unknown> = req.cookies;
  const cookie = cookies.remember_me;
  if (req.user || typeof cookie !== "string") return next();
  const [token, hash] = cookie.split("|");
  if (!token || !hash) return next();
  const users = await User.findByRememberToken(token);
  const user = users.find(
    (candidate) => signature(candidate.id, token) === hash,
  );
  if (user) return req.login(user, next);
  next();
};

const guestOnly: RequestHandler = (req, _res, next) => {
  if (req.user) return next(createError(403));
  next();
};

auth.post(
  "/register",
  createAuthRateLimiter(),
  guestOnly,
  profileRules,
  passwordRules,
  validate,
  async (req: Request, res: Response, next: NextFunction) => {
    const {
      name,
      email,
      password,
    }: { name: string; email: string; password: string } = req.body;
    const result = await User.register(
      name,
      email,
      await bcrypt.hash(password, 8),
    );
    const user = await User.findById(result.insertId);
    if (!user) throw createError(500);
    req.login(user, (error) => {
      if (error) return next(error);
      res.clearCookie("remember_me");
      res.status(201).json({ data: profile(user) });
    });
  },
);

auth.post(
  "/login",
  createAuthRateLimiter(),
  guestOnly,
  body("email").isString().trim().isEmail(),
  body("password").isString().notEmpty(),
  body("remember").optional().isBoolean({ strict: true }),
  validate,
  passport.authenticate("local", { failWithError: true }),
  async (req, res) => {
    const user = getUser(req);
    const input: { remember?: boolean } = req.body;
    if (input.remember) {
      const token = randomBytes(20).toString("hex");
      await User.updateRememberToken(user.id, token);
      res.cookie("remember_me", token + "|" + signature(user.id, token), {
        ...cookieOptions,
        maxAge: 5 * 365 * 24 * 60 * 60 * 1000,
      });
    } else {
      res.clearCookie("remember_me");
    }
    res.json({ data: profile(user) });
  },
);

export const endSession: RequestHandler = (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("remember_me");
    res.clearCookie("connect.sid");
    res.json({ data: null });
  });
};
auth.post(
  "/logout",
  async (req, _res, next) => {
    if (req.user) await User.updateRememberToken(req.user.id, null);
    next();
  },
  endSession,
);
