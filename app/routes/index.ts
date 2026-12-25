import { Router } from "express";

import { categories } from "./_categories";
import { posts } from "./_posts";

export { error500Handler, error404Handler } from "./_errorHandler";

export const routes = Router();

// "ルート/api/v1/posts" 以下のリクエスト
routes.use("/posts", posts);
// "ルート/api/v1/categories" 以下のリクエスト
routes.use("/categories", categories);
