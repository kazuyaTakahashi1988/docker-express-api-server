import createError from "http-errors";

import type { RequestHandler } from "express";

export const requireUser: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(createError(401));
  next();
};

export function getUser(req: Express.Request) {
  if (!req.user) throw createError(401);
  return req.user;
}

export function profile({ id, name, email, image }: Express.User) {
  return { id, name, email, image };
}
