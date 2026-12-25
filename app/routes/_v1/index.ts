import { Router } from "express";

import { categories } from "./_categories";
import { posts } from "./_posts";

/* -----------------------------------------------
 * "/api/v1" 配下のルート設定
 * ----------------------------------------------- */

const routerV1 = Router();
routerV1.use("/categories", categories); // "/api/v1/categories" 配下のルート
routerV1.use("/posts", posts); // "/api/v1/posts" 配下のルート

export const routesV1 = routerV1;
