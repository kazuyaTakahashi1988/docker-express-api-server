import { select } from "./index";

type Post = {
  id: number;
  title: string;
  content: string;
  image: string | null;
};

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
