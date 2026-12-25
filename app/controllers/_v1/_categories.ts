import * as Category from "../../models/category";

import type { RequestHandler } from "express";

/* -----------------------------------------------
 * カテゴリー一覧取得
 * ----------------------------------------------- */

/*
 * "/api/v1/categories" ルートの GET リクエスト処理
 */
export const getCategories: RequestHandler = async (_req, res) => {
  const categories = await Category.findAll();
  res.set("Cache-Control", "no-store");
  res.json({ data: categories });
};
