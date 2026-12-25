import { Router } from "express";

import { controllersV1 } from "../../controllers";

const router = Router();

/* -----------------------------------------------
 * "/api/v1/categories" 配下のルート
 * ----------------------------------------------- */

router.get("/", controllersV1.getCategories);
// router.get("/:id", controllersV1.getCategories);
// router.post("/", controllersV1.createCategories);
// router.patch("/:id", controllersV1.updateCategories);
// router.delete("/:id", controllersV1.deleteCategories);

export const categories = router;
