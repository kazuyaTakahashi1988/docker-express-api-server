import bcrypt from "bcryptjs";
import { Router } from "express";
import { body } from "express-validator";
import createError from "http-errors";

import { saveImage, upload } from "./_image-upload";
import { endSession } from "./auth";
import { getUser, profile, requireUser } from "./get-user";
import { pageOf, paginate } from "./pagination";
import { passwordRules, profileRules, validate } from "./validate";
import { createAuthRateLimiter } from "../middleware/security";
import * as Like from "../models/like";
import * as User from "../models/user";

import type { Request, Response } from "express";

const router = Router();
router.use(requireUser);

router.get("/", (req, res) => {
  res.json({ data: profile(getUser(req)) });
});

router.get("/likes", async (req: Request, res: Response) => {
  const page = pageOf(req);
  const result = await Like.list(getUser(req).id, page.limit, page.offset);
  res.json(paginate(result, page));
});

router.patch(
  "/",
  upload.single("image"),
  profileRules,
  validate,
  async (req: Request, res: Response) => {
    const { name, email }: { name: string; email: string } = req.body;
    const user = getUser(req);
    const image = await saveImage(req.file, "UserImage", 80);
    const result = await User.updateProfile(user.id, name, email, image);
    if (!result.affectedRows) throw createError(404);
    res.json({
      data: { id: user.id, name, email, image: image || user.image },
    });
  },
);

router.patch(
  "/password",
  createAuthRateLimiter(),
  body("currentpassword").isString().notEmpty(),
  passwordRules,
  validate,
  async (req: Request, res: Response) => {
    const user = getUser(req);
    const input: { currentpassword: string; password: string } = req.body;
    if (
      !user.password ||
      !(await bcrypt.compare(input.currentpassword, user.password))
    )
      throw createError(403);
    await User.updatePassword(user.id, await bcrypt.hash(input.password, 8));
    res.json({ data: null });
  },
);

router.delete(
  "/",
  async (req, _res, next) => {
    const result = await User.remove(getUser(req).id);
    if (!result.affectedRows) throw createError(404);
    next();
  },
  endSession,
);

export = router;
