import { select } from "./_sqlClient";

/* -----------------------------------------------
 * Post モデル
 * ----------------------------------------------- */

type Post = {
  id: number;
  title: string | null;
  content: string | null;
  image: string | null;
};

/*
 * 投稿一覧取得
 */
export async function list(limit: number, offset: number) {
  const [total] = await select<{ count: number }>(
    "SELECT COUNT(*) AS count FROM Posts",
  );
  const rows = await select<Post>(
    `SELECT id, title, content, image FROM Posts
     ORDER BY id DESC LIMIT ? OFFSET ?`,
    [String(limit), String(offset)],
  );
  return { rows, count: total.count };
}
