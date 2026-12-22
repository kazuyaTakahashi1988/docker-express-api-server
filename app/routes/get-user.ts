import createError from "http-errors";

// mustAuthMW を通過したルートでのみ使用する。
export function getUser(req: Express.Request) {
  if (!req.user) {
    throw createError(401);
  }
  return req.user;
}
