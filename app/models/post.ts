import { execute, select } from "./index";

type Post = {
  id: number;
  title: string;
  content: string;
  image: string | null;
};

type PostDetail = Post & {
  createdAt: Date;
  User: { id: number; name: string; image: string | null };
  Category: { id: number; category_name: string };
  likeCount: number;
  liked: number;
};

export function latest(limit: number) {
  return select<Post>(
    "SELECT id, title, content, image FROM Posts ORDER BY id DESC LIMIT ?",
    [String(limit)],
  );
}

export async function list(
  limit: number,
  offset: number,
  filter?: { userId: string } | { categoryId: string },
) {
  let where = "";
  const params: string[] = [];
  if (filter && "userId" in filter) {
    where = "WHERE user_id = ?";
    params.push(filter.userId);
  } else if (filter) {
    where = "WHERE category_id = ?";
    params.push(filter.categoryId);
  }

  const [total] = await select<{ count: number }>(
    `SELECT COUNT(*) AS count FROM Posts ${where}`,
    params,
  );
  const rows = await select<Post>(
    `SELECT id, title, content, image FROM Posts ${where}
     ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, String(limit), String(offset)],
  );
  return { rows, count: total.count };
}

export async function findById(id: string) {
  const rows = await select<Pick<Post, "id" | "title">>(
    "SELECT id, title FROM Posts WHERE id = ?",
    [id],
  );
  return rows.at(0);
}

export async function detail(id: string, userId?: number) {
  const rows = await select<PostDetail>(
    `SELECT p.id, p.title, p.content, p.image, p.createdAt,
            JSON_OBJECT('id', u.id, 'name', u.name, 'image', u.image) AS User,
            JSON_OBJECT('id', c.id, 'category_name', c.category_name) AS Category,
            (SELECT COUNT(*) FROM Likes WHERE post_id = p.id) AS likeCount,
            EXISTS (SELECT 1 FROM Likes WHERE post_id = p.id AND user_id = ?) AS liked
     FROM Posts p
     JOIN Users u ON u.id = p.user_id
     JOIN Categories c ON c.id = p.category_id
     WHERE p.id = ?`,
    [userId ?? null, id],
  );
  return rows.at(0);
}

export async function create(post: {
  user_id: number;
  category_id: string;
  title: string;
  content: string;
  image: string;
}) {
  const result = await execute(
    `INSERT INTO Posts (user_id, category_id, title, content, image, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
    [post.user_id, post.category_id, post.title, post.content, post.image],
  );
  return result.insertId;
}
