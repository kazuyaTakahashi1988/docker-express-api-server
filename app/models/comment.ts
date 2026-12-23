import { execute, select } from "./index";
import * as Reply from "./reply";

type Comment = {
  id: number;
  post_id: number;
  comment: string;
  createdAt: Date;
  User: { id: number; name: string; image: string | null };
};

const withUser = `SELECT c.id, c.post_id, c.comment, c.createdAt,
                         JSON_OBJECT('id', u.id, 'name', u.name, 'image', u.image) AS User
                  FROM Comments c JOIN Users u ON u.id = c.user_id`;

export async function findById(id: string) {
  const rows = await select<Comment>(`${withUser} WHERE c.id = ?`, [id]);
  return rows.at(0);
}

export async function list(postId: string, limit: number, offset: number) {
  const [total] = await select<{ count: number }>(
    "SELECT COUNT(*) AS count FROM Comments WHERE post_id = ?",
    [postId],
  );
  // 返信の数にかかわらず、コメント単位でページを区切る。
  const comments = await select<Comment>(
    `${withUser} WHERE c.post_id = ? ORDER BY c.id DESC LIMIT ? OFFSET ?`,
    [postId, String(limit), String(offset)],
  );
  const replies = await Reply.forComments(
    comments.map((comment) => comment.id),
  );
  const rows = comments.map((comment) => ({
    ...comment,
    Replies: replies.filter((reply) => reply.comment_id === comment.id),
  }));
  return { rows, count: total.count };
}

export function create(data: {
  post_id: string;
  comment: string;
  user_id: number;
}) {
  return execute(
    `INSERT INTO Comments (post_id, comment, user_id, createdAt, updatedAt)
     VALUES (?, ?, ?, NOW(), NOW())`,
    [data.post_id, data.comment, data.user_id],
  );
}
