/* ------------------------------------------------
/*
/*  ▽ set up ▽
/*
/* ------------------------------------------------ */

import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";

import bcrypt from "bcryptjs";
import flash from "connect-flash";
import cookieParser from "cookie-parser";
import express, { json, static as serveStatic, urlencoded } from "express";
import session from "express-session";
import { check, validationResult } from "express-validator";
import helmet from "helmet";
import createError from "http-errors";
import logger from "morgan";
import { MulterError } from "multer";

import passport from "./auth";
import { createAuthRateLimiter, csrfProtection } from "./middleware/security";
import db from "./models";
import createRouter from "./routes/create";
import dashboardRouter from "./routes/dashboard";
import indexRouter from "./routes/index";
import likesRouter from "./routes/likes";
import postsRouter from "./routes/posts";

const User = db.User;
const app = express();
app.disable("x-powered-by");
const isLiveReloadEnabled = process.env.LIVE_RELOAD === "true";
const sourceRoot = process.cwd();
const publicDir = isLiveReloadEnabled
  ? path.join(sourceRoot, "public")
  : path.join(__dirname, "public");
const viewsDir = isLiveReloadEnabled
  ? path.join(sourceRoot, "views")
  : path.join(__dirname, "views");
const liveReloadServerId = `${Date.now()}-${process.pid}`;

// EJS のインラインスクリプトにはレスポンスごとに異なる nonce を渡す。
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: [
          "'self'",
          "https://ajax.googleapis.com",
          "https://www.googletagmanager.com",
          (_req, res) => {
            const nonce = crypto.randomBytes(16).toString("base64");
            if (
              "locals" in res &&
              res.locals &&
              typeof res.locals === "object"
            ) {
              Object.assign(res.locals, { cspNonce: nonce });
            }
            return "'nonce-" + nonce + "'";
          },
        ],
        connectSrc: ["'self'", "https://*.google-analytics.com"],
        upgradeInsecureRequests:
          process.env.NODE_ENV === "production" ? [] : null,
      },
    },
  }),
);

// 静的ファイルの配信ではセッションを作成しない。
app.use(serveStatic(publicDir));

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
} as const;

// use 認証関連 ミドルウェア
app.use(json({ limit: "100kb" }));
app.use(urlencoded({ extended: true, limit: "100kb" }));
app.use(flash());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "change-me-in-local-env",
    cookie: cookieOptions,
    resave: true,
    saveUninitialized: true,
  }),
);
app.use(passport.initialize());
app.use(passport.session());
app.use(cookieParser());

/* ---------------------------
  ▽ ejs setup ▽
--------------------------- */
app.set("views", viewsDir);
app.set("view engine", "ejs");
app.set("view cache", !isLiveReloadEnabled);
app.use(logger("dev"));

if (isLiveReloadEnabled) {
  enableLiveReload();
}

function enableLiveReload() {
  type LiveReloadClient = { write(data: string): unknown };
  const liveReloadClients = new Set<LiveReloadClient>();
  let reloadTimer: NodeJS.Timeout | undefined;

  const sendReload = () => {
    for (const client of liveReloadClients) {
      client.write("event: reload\ndata: now\n\n");
    }
  };

  const scheduleReload = () => {
    if (reloadTimer) {
      clearTimeout(reloadTimer);
    }
    reloadTimer = setTimeout(sendReload, 80);
  };

  app.get("/__live-reload/events", (req, res) => {
    res.set({
      "Cache-Control": "no-cache",
      "Content-Type": "text/event-stream",
      Connection: "keep-alive",
    });
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${liveReloadServerId}\n\n`);
    liveReloadClients.add(res);
    req.on("close", () => liveReloadClients.delete(res));
  });

  app.get("/__live-reload/client.js", (req, res) => {
    res.type("application/javascript");
    res.send(`
      (() => {
        const serverIdKey = "__liveReloadServerId";
        const events = new EventSource("/__live-reload/events");
        events.addEventListener("connected", (event) => {
          const previousServerId = sessionStorage.getItem(serverIdKey);
          sessionStorage.setItem(serverIdKey, event.data);
          if (previousServerId && previousServerId !== event.data) {
            window.location.reload();
          }
        });
        events.addEventListener("reload", () => window.location.reload());
      })();
    `);
  });

  app.use((req, res, next) => {
    const originalSend = res.send;
    res.send = function sendWithLiveReload(body: unknown) {
      const contentType = String(res.getHeader("Content-Type") || "");
      if (
        typeof body === "string" &&
        (contentType.includes("text/html") ||
          /^\s*(<!doctype html|<html)/i.test(body)) &&
        body.includes("</body>")
      ) {
        body = body.replace(
          "</body>",
          '<script src="/__live-reload/client.js"></script></body>',
        );
      }
      return originalSend.call(this, body);
    };
    next();
  });

  const watchedFiles = new Map<string, number>();
  const watchExtensions = new Set([".css", ".ejs", ".js"]);
  const ignoredDirs = new Set(["uploads"]);
  const watchRoots = [viewsDir, path.join(publicDir, "assets")];

  const scanFile = (filePath: string, seenFiles: Set<string>) => {
    if (!watchExtensions.has(path.extname(filePath))) {
      return false;
    }

    const modifiedAt = fs.statSync(filePath).mtimeMs;
    const previousModifiedAt = watchedFiles.get(filePath);
    watchedFiles.set(filePath, modifiedAt);
    seenFiles.add(filePath);

    return (
      previousModifiedAt !== undefined && previousModifiedAt !== modifiedAt
    );
  };

  const scanDirectory = (directory: string, seenFiles: Set<string>) => {
    let hasChanges = false;

    if (!fs.existsSync(directory)) {
      return hasChanges;
    }

    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!ignoredDirs.has(entry.name)) {
          hasChanges = scanDirectory(entryPath, seenFiles) || hasChanges;
        }
      } else if (entry.isFile()) {
        hasChanges = scanFile(entryPath, seenFiles) || hasChanges;
      }
    }

    return hasChanges;
  };

  const scanLiveReloadFiles = () => {
    const seenFiles = new Set<string>();
    let hasChanges = false;

    for (const root of watchRoots) {
      hasChanges = scanDirectory(root, seenFiles) || hasChanges;
    }

    for (const filePath of watchedFiles.keys()) {
      if (!seenFiles.has(filePath)) {
        watchedFiles.delete(filePath);
        hasChanges = true;
      }
    }

    if (hasChanges) {
      scheduleReload();
    }
  };

  scanLiveReloadFiles();
  setInterval(scanLiveReloadFiles, 250).unref();
}

/* ---------------------------
  ▽ Router ミドルウェア ▽
--------------------------- */

/* 「次回から省略」済みユーザーへの処理 */
const autoAuthMW: express.RequestHandler = async (req, res, next) => {
  const cookies: Record<string, unknown> = req.cookies;
  const cookie = cookies.remember_me;
  if (req.isAuthenticated() || typeof cookie !== "string" || !cookie) {
    return next();
  }

  const [rememberToken, hash] = cookie.split("|");
  const users = await User.findAll({ where: { rememberToken } });
  for (const user of users) {
    const verifyingHash = crypto
      .createHmac("sha256", APP_KEY)
      .update(user.id + "-" + rememberToken)
      .digest("hex");
    if (hash === verifyingHash) {
      return req.login(user, next);
    }
  }
  next();
};

/* 認証必須ページの処理 */
const mustAuthMW: express.RequestHandler = (req, res, next) => {
  if (req.isAuthenticated()) {
    next();
  } else {
    res.cookie("afterAuthPATH", req.originalUrl, cookieOptions);
    return res.redirect(302, "/login");
  }
};

/* ---------------------------
  ▽ Router ▽
--------------------------- */
app.use("/", autoAuthMW, indexRouter);
app.use("/posts", autoAuthMW, postsRouter);
app.use("/likes", autoAuthMW, mustAuthMW, likesRouter);
app.use("/create", autoAuthMW, mustAuthMW, createRouter);
app.use("/dashboard", autoAuthMW, mustAuthMW, dashboardRouter);

/* ------------------------------------------------
/*
/*  ▽ 認証関連 処理 ▽
/*
/* ------------------------------------------------ */

// 暗号化につかうキー
const APP_KEY = process.env.APP_KEY || "change-me-in-local-env";

// バリデーション・ルール
const regiValidRules = [
  check("name").not().isEmpty().withMessage("名前は項目は必須入力です。"),
  check("email")
    .not()
    .isEmpty()
    .withMessage("メールアドレスは項目は必須入力です。")
    .isEmail()
    .withMessage("有効なメールアドレス形式で指定してください。"),
  check("password")
    .not()
    .isEmpty()
    .withMessage("パスワードはこの項目は必須入力です。")
    .isLength({ min: 8, max: 25 })
    .withMessage("パスワードは8文字から25文字にしてください。")
    .custom((value, { req }) => {
      const body: { password: string; passwordConfirmation: string } = req.body;
      if (body.password !== body.passwordConfirmation) {
        throw new Error("パスワード（確認）と一致しません。");
      }
      return true;
    }),
];

// 認証済みならTOPリダイレクト ミドルウェア
const judgeAuthMW: express.RequestHandler = (req, res, next) => {
  if (req.isAuthenticated()) {
    res.redirect(302, "/");
  } else {
    next();
  }
};

/* ---------------------------
  ▽ アカウント作成 ▽
--------------------------- */

// 作成ページ
app.get("/register", judgeAuthMW, (req, res) => {
  return res.render("auth/register", { errors: undefined });
});

// 作成実行
type Registration = { name: string; email: string; password: string };
app.post(
  "/register",
  csrfProtection,
  createAuthRateLimiter(),
  judgeAuthMW,
  regiValidRules,
  async (
    req: express.Request<Record<string, never>, unknown, Registration>,
    res: express.Response,
  ) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // バリデーション失敗
      // return res.status(422).json({ errors: errors.array() });
      return res.render("auth/register", { errors: errors.array() });
    }
    // 送信されたデータ
    const name = req.body.name;
    const email = req.body.email;
    const password = req.body.password;
    // ユーザーデータを登録
    await User.findOrCreate({
      where: { email: email },
      defaults: {
        name: name,
        email: email,
        password: bcrypt.hashSync(password, bcrypt.genSaltSync(8)),
      },
    });
    res.redirect(307, "/login");
  },
);

/* ---------------------------
  ▽ ログイン認証 ▽
--------------------------- */

// 認証ページ
app.get("/login", judgeAuthMW, (req, res) => {
  const errorMessage = req.flash("error").join("<br>");
  res.render("auth/login", { errorMessage: errorMessage });
});

// 認証実行
app.post(
  "/login",
  csrfProtection,
  createAuthRateLimiter(),
  judgeAuthMW,
  passport.authenticate("local", {
    failureRedirect: "/login",
    failureFlash: true,
    badRequestMessage: "「メールアドレス」と「パスワード」は必須入力です。",
  }),
  async (req, res, next) => {
    const body: { remember?: string } = req.body;
    if (!body.remember) {
      // 次回もログインを省略しない場合
      res.clearCookie("remember_me");
      return next();
    }
    const user = req.user;
    if (!user?.save) {
      return next(createError(401));
    }
    const rememberToken = crypto.randomBytes(20).toString("hex"); // ランダムな文字列
    const hash = crypto
      .createHmac("sha256", APP_KEY)
      .update(user.id + "-" + rememberToken)
      .digest("hex");
    user.rememberToken = rememberToken;
    await user.save();
    res.cookie("remember_me", rememberToken + "|" + hash, {
      ...cookieOptions,
      path: "/",
      maxAge: 5 * 365 * 24 * 60 * 60 * 1000, // 5年
    });
    return next();
  },
  (req, res) => {
    const cookies: Record<string, unknown> = req.cookies;
    const rePATH = cookies.afterAuthPATH;
    res.clearCookie("afterAuthPATH");
    if (
      typeof rePATH === "string" &&
      /^\/(?:dashboard|likes|create)(?:[/?]|$)/.test(rePATH)
    ) {
      return res.redirect(rePATH);
    }
    return res.redirect("/dashboard");
  },
);

// ログアウト
app.post("/logout", csrfProtection, (req, res) => {
  if (req.session.passport) {
    req.session.passport.user = undefined;
  }
  res.clearCookie("remember_me");
  res.redirect("/");
});

/* ------------------------------------------------
  ▽ catch 404 and forward to error handler ▽
------------------------------------------------ */
app.use((req, res, next) => {
  next(createError(404));
});
const errorHandler: express.ErrorRequestHandler = (
  err: createError.HttpError,
  req,
  res,
  next,
) => {
  if (res.headersSent) {
    return next(err);
  }
  if (err instanceof MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).send("画像は8 MB未満にしてください。");
  }
  const status = err.status || 500;
  const development = req.app.get("env") === "development";
  res.locals.message =
    development || err.expose ? err.message : createError(status).message;
  res.locals.error = development ? err : {};
  res.status(status);
  res.render("error");
};
app.use(errorHandler);

export = app;
