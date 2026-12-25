import express from "express";
import helmet from "helmet";
import logger from "morgan";

import categories from "./routes/categories";
import posts from "./routes/posts";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(logger("dev"));

app.use("/api/v1/posts", posts);
app.use("/api/v1/categories", categories);

app.use((_req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "対象が見つかりません。" },
  });
});

const errorHandler: express.ErrorRequestHandler = (
  err: Error,
  _req,
  res,
  next,
) => {
  if (res.headersSent) return next(err);
  console.error("API request failed", err.name);
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "サーバー内部でエラーが発生しました。",
    },
  });
};
app.use(errorHandler);

export = app;
