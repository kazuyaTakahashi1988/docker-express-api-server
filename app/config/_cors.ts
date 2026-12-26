/* -----------------------------------------------
 * CORS 設定
 * ----------------------------------------------- */

export const corsConfig = {
  clientOrigin: process.env.CLIENT_ORIGIN?.trim(),
  allowedMethods: "GET, HEAD, POST, PATCH, DELETE",
  allowedHeaders: "Content-Type, Authorization",
};
