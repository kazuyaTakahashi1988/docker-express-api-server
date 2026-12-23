import { Router } from "express";

import * as Post from "../models/post";

const router = Router();

const perPage = 6; // 表示ページ数

/* GET home page. */
router.get("/", async (req, res) => {
  const posts = await Post.latest(perPage);
  res.render("index", { user: req.user, posts });
});

export = router;
