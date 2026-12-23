"use strict";

const assert = require("node:assert/strict");
const { once } = require("node:events");
const { after, before, test } = require("node:test");

const bcrypt = require("bcryptjs");

process.env.NODE_ENV = "test";
process.env.LIVE_RELOAD = "false";
const app = require("../dist/app");
const { pool } = require("../dist/models");
const User = require("../dist/models/user");
const Post = require("../dist/models/post");
const Category = require("../dist/models/category");
const Comment = require("../dist/models/comment");
const Like = require("../dist/models/like");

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

function request(path, options = {}, headers = { origin: baseUrl }) {
  return fetch(baseUrl + path, {
    redirect: "manual",
    signal: AbortSignal.timeout(5000),
    ...options,
    headers: { ...headers, ...options.headers },
  });
}

async function login(t, afterAuthPath = "/dashboard") {
  const password = "test-password";
  t.mock.method(User, "findByEmail", async () => ({
    id: 1,
    password: bcrypt.hashSync(password, 4),
  }));
  const response = await request("/login", {
    method: "POST",
    headers: { cookie: "afterAuthPATH=" + encodeURIComponent(afterAuthPath) },
    body: new URLSearchParams({ email: "user@example.com", password }),
  });
  assert.equal(response.status, 302);
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith("connect.sid="));
  return {
    cookie: cookie.split(";")[0],
    location: response.headers.get("location"),
  };
}

test("送信元が異なるか確認できない POST を拒否し、同一オリジンのログアウトは許可する", async () => {
  for (const headers of [
    {},
    { origin: "null" },
    { origin: "null", "sec-fetch-site": "cross-site" },
    { origin: "null", "sec-fetch-site": "same-site" },
    { origin: "https://example.org", "sec-fetch-site": "same-origin" },
    { origin: "https://example.org" },
    { origin: baseUrl.replace("http:", "https:") },
    { origin: baseUrl, "sec-fetch-site": "cross-site" },
    { referer: "https://example.org/" },
  ]) {
    const response = await request("/logout", { method: "POST" }, headers);
    assert.equal(response.status, 403);
  }
  for (const headers of [
    { origin: baseUrl },
    { referer: baseUrl + "/dashboard" },
    { "sec-fetch-site": "same-origin" },
  ]) {
    const response = await request("/logout", { method: "POST" }, headers);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/");
  }
  assert.equal((await request("/logout")).status, 404);
});

test("認証フォームは同一オリジンに限って送信元を伝える", async () => {
  for (const path of ["/register", "/login"]) {
    const page = await request(path);
    assert.equal(page.status, 200);
    assertStrictScriptPolicy(page);
    assert.equal(page.headers.get("referrer-policy"), "same-origin");
  }
});

test("Origin が null でも同一オリジンの登録フォームからログインまで完了する", async (t) => {
  let user;
  t.mock.method(User, "register", async (name, email, password) => {
    user = { id: 1, name, email, password };
  });
  t.mock.method(User, "findByEmail", async () => user);
  const password = "test-password";
  const options = {
    method: "POST",
    headers: { origin: "null", "sec-fetch-site": "same-origin" },
    body: new URLSearchParams({
      name: "Test",
      email: "user@example.com",
      password,
      passwordConfirmation: password,
    }),
  };
  const registration = await request("/register", options);
  assert.equal(registration.status, 307);
  assert.equal(registration.headers.get("location"), "/login");
  const loggedIn = await request("/login", options);
  assert.equal(loggedIn.status, 302);
  assert.equal(loggedIn.headers.get("location"), "/dashboard");
});

test("静的ファイルでセッションを作らず、認証用 Cookie には保護属性を付ける", async () => {
  const css = await request("/assets/css/style.css");
  assert.equal(css.status, 200);
  assert.equal(css.headers.has("set-cookie"), false);
  const response = await request("/dashboard");
  assert.equal(response.status, 302);
  const cookies = response.headers.getSetCookie();
  for (const name of ["connect.sid", "afterAuthPATH"]) {
    const cookie = cookies.find((value) => value.startsWith(name + "="));
    assert.match(cookie, /; HttpOnly/i);
    assert.match(cookie, /; SameSite=Lax/i);
  }
});

test("認証、投稿、プロフィールの各処理で外部からの POST を拒否する", async (t) => {
  const { cookie } = await login(t);
  for (const path of [
    "/login",
    "/register",
    "/create/post",
    "/dashboard/profile",
  ]) {
    const response = await request(path, {
      method: "POST",
      headers: { cookie, origin: "https://example.org" },
    });
    assert.equal(response.status, 403);
  }
});

test("同一オリジンからの記事投稿は保存後に詳細画面へ遷移する", async (t) => {
  const { cookie } = await login(t);
  const create = t.mock.method(Post, "create", async () => 42);
  const body = new FormData();
  body.set("title", "test");
  body.set("category_id", "1");
  body.set("content", "test");
  const response = await request("/create/post/", {
    method: "POST",
    headers: { cookie },
    body,
  });
  assertStrictScriptPolicy(response);
  assert.equal(create.mock.callCount(), 1);
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "/posts/detail/42");
});

function assertStrictScriptPolicy(response) {
  const csp = response.headers.get("content-security-policy");
  assert.match(csp, /script-src-attr 'none'/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  return csp.match(/'nonce-([^']+)'/)[1];
}

test("CKEditor を表示する投稿・コメント画面と入力エラー時の再表示にだけインライン JS を許可する", async (t) => {
  const { cookie, location } = await login(t, "/create/post");
  assert.equal(location, "/create/post");
  t.mock.method(Category, "findAll", async () => []);
  t.mock.method(Post, "findById", async () => ({ id: 1, title: "test" }));
  for (const path of ["/create/post/", "/create/comment/1"]) {
    for (const method of ["GET", "POST"]) {
      const response = await request(path, {
        method,
        headers: { cookie },
        body:
          method === "POST"
            ? new URLSearchParams({ title: '"<test>', content: "<b>text</b>" })
            : undefined,
      });
      assert.equal(response.status, 200);
      const csp = response.headers.get("content-security-policy");
      assert.match(csp, /script-src [^;]*'unsafe-inline'/);
      assert.match(csp, /script-src-attr 'unsafe-inline'/);
      assert.doesNotMatch(csp, /'nonce-|'unsafe-eval'/);
      assert.match(csp, /object-src 'none'/);
      assert.match(csp, /frame-ancestors 'self'/);
      const html = await response.text();
      assert.match(html, /CKEDITOR\.replace/);
      if (path === "/create/post/" && method === "POST") {
        assert.match(html, /&#34;&lt;test&gt;/);
        assert.match(html, /&lt;b&gt;text&lt;\/b&gt;/);
      }
    }
  }
});

test("他の画面ではインラインスクリプトにレスポンス固有の CSP nonce を使う", async (t) => {
  const { cookie } = await login(t);
  t.mock.method(Comment, "findById", async () => ({
    id: 1,
    post_id: 1,
    User: { name: "test" },
  }));
  const nonces = new Set();
  for (const path of ["/dashboard", "/dashboard", "/create/reply/1"]) {
    const response = await request(path, { headers: { cookie } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-powered-by"), null);
    const nonce = assertStrictScriptPolicy(response);
    nonces.add(nonce);
    const html = await response.text();
    assert.ok(html.includes('<script nonce="' + nonce + '">'));
    assert.doesNotMatch(html, /<script>/i);
  }
  assert.equal(nonces.size, 3);
});

test("ログイン後の遷移先が外部 URL ならダッシュボードに戻る", async (t) => {
  const { location } = await login(t, "https://example.com/");
  assert.equal(location, "/dashboard");
});

test("プロフィールの保存失敗時に成功リダイレクトや例外の詳細を返さない", async (t) => {
  const { cookie } = await login(t);
  const save = t.mock.method(User, "updateProfile", async () => {
    throw new Error("private database error");
  });
  const response = await request("/dashboard/profile", {
    method: "POST",
    headers: { cookie },
    body: new URLSearchParams({ name: "test", email: "new@example.com" }),
  });
  assert.equal(save.mock.callCount(), 1);
  assert.equal(response.status, 500);
  assert.doesNotMatch(await response.text(), /private database error/);
});

test("お気に入りを削除した後の件数を返し、対象がなければ 404 を返す", async (t) => {
  const { cookie } = await login(t);
  let count = 2;
  t.mock.method(Like, "remove", async () => {
    if (count !== 2) return false;
    count--;
    return true;
  });
  t.mock.method(Like, "count", async () => count);
  const options = { method: "POST", headers: { cookie } };
  const response = await request("/create/unlike/1", options);
  assert.deepEqual(await response.json(), { likeCount: 1 });
  assert.equal((await request("/create/unlike/1", options)).status, 404);
});

test("画像アップロードのコールバックは数値の ID だけを受け付ける", async (t) => {
  const { cookie } = await login(t);
  const options = { method: "POST", headers: { cookie } };
  const url = "/create/CKEditorUpload?CKEditorFuncNum=";
  assert.equal((await request(url + "invalid", options)).status, 400);
  const response = await request(url + "1", options);
  assert.equal(response.status, 200);
  const nonce = assertStrictScriptPolicy(response);
  const body = await response.text();
  assert.ok(body.includes('<script nonce="' + nonce + '">'));
  assert.ok(body.includes("callFunction(1,"));

  const frame = await request(url + "1", {
    method: "POST",
    headers: { cookie, "sec-fetch-dest": "iframe" },
  });
  assert.equal(frame.status, 200);
  const policy = frame.headers.get("content-security-policy");
  assert.match(policy, /script-src 'unsafe-inline';/);
  assert.match(policy, /script-src-attr 'none'/);
});

test("認証 POST の上限を超えても GET と別の認証操作は利用できる", async (t) => {
  // 他の登録テストとレート制限のカウンターを分ける。
  t.mock.getter(app.request, "ip", () => "192.0.2.1");
  const options = { method: "POST" };
  for (let i = 0; i < 20; i++) {
    const response = await request("/register", options);
    assert.equal(response.status, 200);
    await response.text();
  }
  const limited = await request("/register", options);
  assert.equal(limited.status, 429);
  assert.ok(limited.headers.has("retry-after"));
  assert.equal((await request("/register")).status, 200);
  await login(t);
});
