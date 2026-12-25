import { Router } from "express";

import { categories } from "./_categories";
import { posts } from "./_posts";

const router = Router();

/* -----------------------------------------------
 * "/api/v1" 配下のルート設定
 * ----------------------------------------------- */

router.use("/categories", categories); // "/api/v1/categories" 配下のルート
router.use("/posts", posts); // "/api/v1/posts" 配下のルート

export const routesV1 = router;
