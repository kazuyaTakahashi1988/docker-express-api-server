"use strict";

const assert = require("node:assert/strict");
const { unlink } = require("node:fs/promises");
const { once } = require("node:events");
const { after, before, test } = require("node:test");

const bcrypt = require("bcryptjs");

process.env.NODE_ENV = "test";
const app = require("../dist/app");
const { pool } = require("../dist/models");
const User = require("../dist/models/user");
const Post = require("../dist/models/post");

let server;
let baseUrl;
before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = "http://127.0.0.1:" + server.address().port;
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

const origin = "http://localhost:3000";
const email = "user@example.com";
const password = "test-password";
const user = {
  id: 1,
  name: "User",
  email,
  image: null,
  password: bcrypt.hashSync(password, 4),
};

async function request(
  path,
  { method = "GET", headers = {}, data, body } = {},
) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(data && { "content-type": "application/json" }),
      ...headers,
    },
    body: data ? JSON.stringify(data) : body,
    redirect: "manual",
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.headers.get("location"), null);
  if (response.status !== 204)
    assert.match(response.headers.get("content-type"), /^application\/json/);
  return response;
}

async function login(t) {
  t.mock.method(User, "findByEmail", async () => user);
  t.mock.method(User, "findById", async () => user);
  const response = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { origin },
    data: { email, password },
  });
  assert.equal(response.status, 200);
  const cookie = response.headers
    .getSetCookie()
    .find((c) => c.startsWith("connect.sid="));
  assert.match(cookie, /; HttpOnly/i);
  assert.match(cookie, /; SameSite=Lax/i);
  assert.equal((await response.json()).data.password, undefined);
  return cookie.split(";")[0];
}

test("ヘルスチェックはDB不要で、旧画面・静的アセット・不明なAPIはJSONの404を返す", async () => {
  const health = await request("/health");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { data: { status: "ok" } });
  assert.equal(health.headers.has("set-cookie"), false);
  assert.equal(health.headers.has("x-powered-by"), false);
  for (const path of [
    "/login",
    "/dashboard",
    "/assets/css/style.css",
    "/__live-reload/client.js",
    "/api/v1/missing",
  ]) {
    const response = await request(path);
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error.code, "NOT_FOUND");
  }
});

test("Viteからのプリフライトと公開GETを許可し、他のOriginには許可を返さない", async (t) => {
  const path = "/api/v1/posts";
  t.mock.method(Post, "list", async () => ({ rows: [{ id: 42 }], count: 7 }));
  const options = {
    method: "OPTIONS",
    headers: {
      origin,
      "access-control-request-method": "GET",
      "access-control-request-headers": "authorization,content-type",
    },
  };
  const preflight = await request(path, options);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.match(
    preflight.headers.get("access-control-allow-headers"),
    /Authorization/,
  );
  const posts = await request(path, { headers: { origin } });
  assert.equal(posts.headers.get("access-control-allow-origin"), origin);
  assert.equal(posts.headers.get("access-control-allow-credentials"), "true");
  assert.equal(posts.headers.has("set-cookie"), false);
  assert.deepEqual(await posts.json(), {
    data: [{ id: 42 }],
    meta: { page: 1, perPage: 6, total: 7, totalPages: 2 },
  });
  const denied = await request(path, {
    ...options,
    headers: { origin: "https://example.org" },
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.has("access-control-allow-origin"), false);
});

test("書き込みは許可した送信元だけに限定する", async () => {
  for (const headers of [
    {},
    { origin: "null" },
    { origin: "http://localhost:3001" },
    { "sec-fetch-site": "cross-site", origin: baseUrl },
    { origin: "https://example.org" },
    { referer: "https://example.org/" },
  ]) {
    const response = await request("/api/v1/auth/logout", {
      method: "POST",
      headers,
    });
    assert.equal(response.status, 403);
  }
  for (const headers of [
    { origin: baseUrl },
    { origin, "sec-fetch-site": "same-site" },
    { referer: baseUrl + "/" },
    { "sec-fetch-site": "same-origin" },
  ]) {
    assert.equal(
      (await request("/api/v1/auth/logout", { method: "POST", headers }))
        .status,
      200,
    );
  }
});

test("未認証の操作はログイン画面に遷移せず401を返す", async () => {
  for (const [method, path] of [
    ["GET", "/me"],
    ["PATCH", "/me"],
    ["POST", "/posts"],
    ["POST", "/posts/1/comments"],
    ["POST", "/comments/1/replies"],
    ["PUT", "/posts/1/like"],
    ["DELETE", "/posts/1/like"],
    ["POST", "/images"],
  ]) {
    const response = await request("/api/v1" + path, {
      method,
      headers: { origin },
    });
    assert.equal(response.status, 401, path);
    assert.equal((await response.json()).error.code, "UNAUTHORIZED");
  }
});

test("ログイン失敗や入力エラーで秘密情報を返さない", async (t) => {
  t.mock.method(User, "findByEmail", async () => user);
  const options = {
    method: "POST",
    headers: { origin },
    data: { email, password: "wrong-password" },
  };
  const login = await request("/api/v1/auth/login", options);
  assert.equal(login.status, 401);
  const invalid = await request("/api/v1/auth/register", options);
  assert.equal(invalid.status, 422);
  assert.doesNotMatch(await invalid.text(), /wrong-password/);
  const malformed = await request("/api/v1/auth/register", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: "{",
  });
  assert.equal(malformed.status, 400);
});

test("公開プロフィールにはメールアドレスやパスワードを含めない", async (t) => {
  t.mock.method(User, "findById", async () => user);
  const response = await request("/api/v1/users/1");
  assert.deepEqual(await response.json(), {
    data: { id: 1, name: "User", image: null },
  });
});

test("不正なページ番号とIDはDB操作前に拒否する", async () => {
  for (const path of [
    "?page=-1",
    "?page=2&page=3",
    "?page=abc",
    "/0",
    "/1x",
    "?userId=-1",
    "?userId=1&categoryId=2",
  ]) {
    assert.equal((await request("/api/v1/posts" + path)).status, 400);
  }
});

test("プロフィール保存の失敗時に例外の詳細を返さない", async (t) => {
  const cookie = await login(t);
  t.mock.method(console, "error", () => {});
  t.mock.method(User, "updateProfile", async () => {
    throw new Error("private database error");
  });
  const response = await request("/api/v1/me", {
    method: "PATCH",
    headers: { origin, cookie },
    data: { name: "test", email },
  });
  assert.equal(response.status, 500);
  assert.doesNotMatch(await response.text(), /private database error/);
});

test("画像がない場合や壊れた画像はJSONでエラーを返す", async (t) => {
  const cookie = await login(t);
  const options = { method: "POST", headers: { origin, cookie } };
  assert.equal((await request("/api/v1/images", options)).status, 400);
  const body = new FormData();
  body.set("image", new Blob(["invalid"]), "test.jpg");
  assert.equal(
    (await request("/api/v1/images", { ...options, body })).status,
    422,
  );
});

test("登録の回数制限はログインと独立し、429をJSONで返す", async (t) => {
  t.mock.getter(app.request, "ip", () => "192.0.2.1");
  const options = { method: "POST", headers: { origin }, data: {} };
  for (let i = 0; i < 20; i++) {
    const response = await request("/api/v1/auth/register", options);
    assert.equal(response.status, 422);
    await response.json();
  }
  const limited = await request("/api/v1/auth/register", options);
  assert.equal(limited.status, 429);
  assert.ok(limited.headers.has("retry-after"));
  assert.equal((await limited.json()).error.code, "TOO_MANY_REQUESTS");
  await login(t);
});

test("アップロード後に返されたURLから変換済みJPEGを取得できる", async (t) => {
  const cookie = await login(t);
  const body = new FormData();
  const pixel = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  body.set("image", new Blob([pixel], { type: "image/png" }), "pixel.png");
  const upload = await request("/api/v1/images", {
    method: "POST",
    headers: { origin, cookie },
    body,
  });
  assert.equal(upload.status, 201);
  const { data } = await upload.json();
  assert.match(data.url, /^\/uploads\/ContentImage-[0-9a-f]{32}\.jpg$/);
  t.after(() => unlink("public" + data.url));
  const image = await fetch(baseUrl + data.url, { headers: { origin } });
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/jpeg");
  assert.equal(image.headers.has("set-cookie"), false);
  assert.deepEqual(
    [...new Uint8Array(await image.arrayBuffer()).slice(0, 2)],
    [255, 216],
  );
});
