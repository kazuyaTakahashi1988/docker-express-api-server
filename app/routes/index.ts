import { Router } from "express";

import db from "../models";

const router = Router();
const Post = db.Post;

const perPage = 6; // 表示ページ数

/* GET home page. */
router.get("/", async (req, res) => {
  const posts = await Post.findAll({ order: [["id", "DESC"]], limit: perPage });
  res.render("index", { user: req.user, posts });
});

export = router;
