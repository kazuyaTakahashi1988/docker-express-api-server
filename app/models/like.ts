import { execute, select } from "./index";

export async function list(userId: number, limit: number, offset: number) {
  const [total] = await select<{ count: number }>(
    "SELECT COUNT(*) AS count FROM Likes WHERE user_id = ?",
    [userId],
  );
  const rows = await select<{
    id: number;
    title: string;
    content: string;
    image: string | null;
  }>(
    `SELECT p.id, p.title, p.content, p.image
     FROM Likes l JOIN Posts p ON p.id = l.post_id
     WHERE l.user_id = ? ORDER BY l.id DESC LIMIT ? OFFSET ?`,
    [userId, String(limit), String(offset)],
  );
  return { rows, count: total.count };
}

export async function count(postId: string) {
  const [total] = await select<{ count: number }>(
    "SELECT COUNT(*) AS count FROM Likes WHERE post_id = ?",
    [postId],
  );
  return total.count;
}

export function add(postId: string, userId: number) {
  return execute(
    `INSERT INTO Likes (post_id, user_id, createdAt, updatedAt)
     VALUES (?, ?, NOW(), NOW())
     ON DUPLICATE KEY UPDATE id = id`,
    [postId, userId],
  );
}

export async function remove(postId: string, userId: number) {
  const result = await execute(
    "DELETE FROM Likes WHERE post_id = ? AND user_id = ?",
    [postId, userId],
  );
  return result.affectedRows > 0;
}
