import { Router } from "express";

import { controllersV1 } from "../../controllers";

const router = Router();

/* -----------------------------------------------
 * "/api/v1/posts" 配下のルート
 * ----------------------------------------------- */

router.get("/", controllersV1.getPosts);
// router.get("/:id", controllersV1.getPost);
// router.post("/", controllersV1.createPost);
// router.patch("/:id", controllersV1.updatePost);
// router.delete("/:id", controllersV1.deletePost);

export const posts = router;
