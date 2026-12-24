import createError from "http-errors";

import type { Request } from "express";

export function positiveInt(value: unknown) {
  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    Number(value) > 2147483647
  ) {
    throw createError(400);
  }
  return value;
}

export function pageOf(req: Request) {
  const page = Number(positiveInt(req.query.page ?? "1"));
  const limit = 6;
  return { page, limit, offset: (page - 1) * limit };
}

export function paginate<T>(
  result: { rows: T[]; count: number },
  { page, limit }: ReturnType<typeof pageOf>,
) {
  return {
    data: result.rows,
    meta: {
      page,
      perPage: limit,
      total: result.count,
      totalPages: Math.ceil(result.count / limit),
    },
  };
}
