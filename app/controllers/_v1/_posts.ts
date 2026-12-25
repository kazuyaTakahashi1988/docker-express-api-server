import * as Post from "../../models/post";

import type { RequestHandler } from "express";

/* -----------------------------------------------
 * 投稿一覧取得
 * ----------------------------------------------- */

const perPage = 6;

/*
 * "/api/v1/posts" ルートの GET リクエスト処理
 */
export const getPosts: RequestHandler = async (req, res) => {
  const input = req.query.page ?? "1";
  if (
    typeof input !== "string" ||
    !/^[1-9]\d*$/.test(input) ||
    Number(input) > 2147483647
  ) {
    return res.status(400).json({
      error: { code: "BAD_REQUEST", message: "ページ番号が不正です。" },
    });
  }

  const page = Number(input);
  const { rows, count } = await Post.list(perPage, (page - 1) * perPage);
  res.set("Cache-Control", "no-store");
  res.json({
    data: rows,
    meta: {
      page,
      perPage,
      total: count,
      totalPages: Math.ceil(count / perPage),
    },
  });
};
