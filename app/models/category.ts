import { select } from "./index";

type Category = { id: number; category_name: string | null };

export function findAll() {
  return select<Category>(
    "SELECT id, category_name FROM Categories ORDER BY id DESC",
  );
}
