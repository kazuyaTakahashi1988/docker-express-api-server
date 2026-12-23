import { execute, select } from "./index";

export async function findById(id: number | string) {
  const rows = await select<Express.User>(
    "SELECT id, name, email, password, image FROM Users WHERE id = ?",
    [id],
  );
  return rows.at(0);
}

export async function findByEmail(email: string) {
  const rows = await select<Express.User>(
    "SELECT id, name, email, password, image FROM Users WHERE email = ?",
    [email],
  );
  return rows.at(0);
}

export function findByRememberToken(token: string) {
  return select<Express.User>(
    "SELECT id, name, email, password, image FROM Users WHERE rememberToken = ?",
    [token],
  );
}

export function register(name: string, email: string, password: string) {
  // 登録済みのメールアドレスでは既存の認証情報を変更しない。
  return execute(
    `INSERT INTO Users (name, email, password, createdAt, updatedAt)
     VALUES (?, ?, ?, NOW(), NOW())
     ON DUPLICATE KEY UPDATE id = id`,
    [name, email, password],
  );
}

export function updateRememberToken(id: number, token: string) {
  return execute(
    "UPDATE Users SET rememberToken = ?, updatedAt = NOW() WHERE id = ?",
    [token, id],
  );
}

export function updateProfile(
  id: number,
  name: string,
  email: string,
  image: string,
) {
  return execute(
    `UPDATE Users
     SET name = ?, email = ?, image = COALESCE(?, image), updatedAt = NOW()
     WHERE id = ?`,
    [name, email, image || null, id],
  );
}

export function updatePassword(id: number, password: string) {
  return execute(
    "UPDATE Users SET password = ?, updatedAt = NOW() WHERE id = ?",
    [password, id],
  );
}

export function remove(id: number) {
  return execute("DELETE FROM Users WHERE id = ?", [id]);
}
