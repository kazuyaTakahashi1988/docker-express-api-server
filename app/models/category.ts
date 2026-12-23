import { select } from "./index";

type Category = { id: number; category_name: string };

export function findAll() {
  return select<Category>(
    "SELECT id, category_name FROM Categories ORDER BY id DESC",
  );
}

export async function findById(id: string) {
  const rows = await select<Category>(
    "SELECT id, category_name FROM Categories WHERE id = ?",
    [id],
  );
  return rows.at(0);
}
