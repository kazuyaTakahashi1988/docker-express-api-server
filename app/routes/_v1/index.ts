import { Router } from "express";

import { categories } from "./_categories";
import { posts } from "./_posts";

/*
 * 各API（v1） ルート設定
 */
const routerV1 = Router();
routerV1.use("/categories", categories); // "/api/v1/categories" のルート
routerV1.use("/posts", posts); // "/api/v1/posts" のルート

export const routesV1 = routerV1;
