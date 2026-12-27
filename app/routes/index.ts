import { Router } from "express";

import { routesV1 } from "./_v1";
// import { routesV2 } from "./_v2"; ← 現状ダミー

const router = Router();

/* -----------------------------------------------
 * "/api" 配下のバージョン別ルート設定
 * ----------------------------------------------- */

router.use("/v1", routesV1); // "/api/v1" 配下のルート
// router.use("/v2", routesV2); // "/api/v2" 配下のルート

export const routes = router;
