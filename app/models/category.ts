import { select } from "./_sqlClient";

/* -----------------------------------------------
 * Category モデル
 * ----------------------------------------------- */

type Category = { id: number; category_name: string | null };

/*
 * カテゴリー一覧取得
 */
export function findAll() {
  return select<Category>(
    "SELECT id, category_name FROM Categories ORDER BY id DESC",
  );
}
