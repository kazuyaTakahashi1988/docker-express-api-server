import { execute, select } from "./index";

type Reply = {
  id: number;
  comment_id: number;
  reply: string;
  createdAt: Date;
  User: { id: number; name: string };
};

export function forComments(ids: number[]) {
  if (!ids.length) return Promise.resolve([]);
  const placeholders = ids.map(() => "?").join(", ");
  return select<Reply>(
    `SELECT r.id, r.comment_id, r.reply, r.createdAt,
            JSON_OBJECT('id', u.id, 'name', u.name) AS User
     FROM Replies r JOIN Users u ON u.id = r.user_id
     WHERE r.comment_id IN (${placeholders}) ORDER BY r.id`,
    ids,
  );
}

export function create(data: {
  comment_id: string;
  reply: string;
  user_id: number;
}) {
  return execute(
    `INSERT INTO Replies (comment_id, reply, user_id, createdAt, updatedAt)
     VALUES (?, ?, ?, NOW(), NOW())`,
    [data.comment_id, data.reply, data.user_id],
  );
}
