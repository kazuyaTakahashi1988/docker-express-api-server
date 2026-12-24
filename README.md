# Express JSON API

Express 5、TypeScript、MySQL 8.4 を使う API サーバーです。画面は別の React プロジェクトで管理します。

# ローカル開発環境

- Docker v29.5.2 以降推奨
- Docker Compose v5.1.4 以降推奨<br>
  <sub>※ コンテナ内：Node.js 24 LTS 系を使用（`node:24-alpine`）</sub><br>
  <sub>※ コンテナ内：MySQL 8.4 LTS 系を使用（`mysql:8.4`）</sub>
  <br><br>

# 初回セットアップ

<sub># git clone でこのアプリのソースをダウンロードするコマンド</sub>

```bash
git clone https://github.com/kazuyaTakahashi1988/docker-express-api-server.git
```

<sub># このアプリのソースがある階層に移動するコマンド</sub>

```bash
cd docker-express-api-server
```

<sub># 環境変数ファイル（サンプル用）をコピーするコマンド</sub>

```bash
cp .env.example .env
```

<sub># コンテナをビルド & 起動するコマンド</sub>

```bash
# API は 3030、phpMyAdmin は 8080 を使用
docker compose build
docker compose up -d
```

上記コマンド成功後、ローカルに `app/dist` & `app/node_modules` フォルダが自動生成される
<br>
<sub>（裏でコンパイルおよびシンクが走っているため2~3分、要待ち）</sub>
<br>
<br>
↓↓↓↓↓
<br>
<br>
<sub># ローカルに `app/dist` & `app/node_modules` フォルダが自動生成されたかを確認するコマンド</sub>

```bash
# "OK: both directories exist" が表示されないなら2~3分、要待ち
test -d app/dist && test -d app/node_modules && echo "OK: both directories exist"
```

<sub># DBにテーブル & ダミーデータを作成するコマンド</sub>

```bash
docker compose exec dockerexpressapiserver npm run migrate
docker compose exec dockerexpressapiserver npm run seed
```

DB には `mysql2` で接続し、SQL を直接実行します。

- `app/models/index.ts` に接続プール、`app/models/*.ts` にテーブルごとの SQL があります。
- `npm run migrate` は `app/migrations/*.sql` をファイル名順に適用します。`*.down.sql` は巻き戻し専用です。
- `npm run seed` は `app/seeders/*.sql` をファイル名順に実行します。未適用のデータと履歴は同じトランザクションで登録します。
- SQL を追加する場合は、既存ファイルと同じくタイムスタンプで始まる名前にし、1 ファイルに 1 文を書きます。migration には同名の `.down.sql` も用意してください。

実行処理は `app/scripts/db.cjs` にあります。既存の履歴テーブル `SequelizeMeta` と `SequelizeData` を引き継ぎ、同名の旧 `.js` ファイルも適用済みとして扱います。移行のために DB を初期化する必要はありません。

**`npm run db:reset` は適用済みのテーブルとデータを削除し、migration と seed をやり直します。** データを破棄してよい開発環境でのみ使用してください。

## 動作確認

Compose が開発サーバーを起動し、TypeScript の変更時に再起動します。起動後に次の URL を開くと JSON を確認できます。

- [起動確認](http://localhost:3030/health) は DB 接続を必要としません。
- [投稿一覧](http://localhost:3030/api/v1/posts) と [カテゴリー一覧](http://localhost:3030/api/v1/categories) は MySQL から取得します。
- [phpMyAdmin](http://localhost:8080) は Compose で全サービスを起動した場合に利用できます。

### React から Axios で取得する

開発時の許可オリジンは `http://localhost:3000` です。API も `localhost` を使います。公開 API はログイン不要です。

```ts
import axios from "axios";

const { data } = await axios.get("http://localhost:3030/api/v1/posts", {
  params: { page: 1 },
});
console.log(data.data, data.meta);
```

`docker-express-client` の既存の `request` ヘルパーを利用する場合、開発用の `VITE_APP_PUBLIC_API_BASE_URL` を `http://localhost:3030/api/v1` に設定し、Vite を再起動します。サンプルの WordPress 用パスを `/posts` に置き換えます。設定を保存せずに試す場合は、以下のように呼び出し単位で指定できます。

```ts
// src/utils/apiHelper/_modules/_exampleApi.ts
import { request } from "../client";

type PostsResponse = {
  data: { id: number; title: string; content: string; image: string | null }[];
  meta: { page: number; perPage: number; total: number; totalPages: number };
};

export const testGetArticleApi = () =>
  request<PostsResponse>("GET", "/posts", {
    baseURL: "http://localhost:3030/api/v1",
    accessToken: "", // 公開 API の疎通確認では Cognito に問い合わせない
  });
```

成功時、`result.success` が true なら `result.response.data.data` が投稿配列、`result.response.data.meta` がページ情報です。

### API 一覧

以下のパスの先頭に `/api/v1` を付けます。通常のリクエスト本文は JSON です。作成は 201、取得・更新・削除は 200 で、成功時は `{ "data": ... }` を返します。投稿・コメント・いいね一覧は `?page=1` から始まり、1 ページ 6 件です。

| メソッド | パス | 認証 | 用途・入力 |
| --- | --- | --- | --- |
| GET | `/posts` | 不要 | 新着順。任意で `?userId=1` または `?categoryId=1` |
| GET | `/posts/:id` | 不要 | 投稿、投稿者、カテゴリー、いいね数、本人のいいね状態 |
| GET | `/posts/:id/comments` | 不要 | コメント一覧と各コメントの `replies` |
| GET | `/categories` | 不要 | カテゴリー一覧 |
| GET | `/users/:id` | 不要 | 公開プロフィール |
| POST | `/auth/register` | 不要 | `name`, `email`, `password`, `passwordConfirmation`。登録後ログイン |
| POST | `/auth/login` | 不要 | `email`, `password`。任意で `remember: true` |
| POST | `/auth/logout` | 不要 | セッション終了 |
| GET | `/me` | 必要 | 自分のプロフィール |
| PATCH | `/me` | 必要 | `name`, `email` と任意の `image` |
| PATCH | `/me/password` | 必要 | `currentpassword`, `password`, `passwordConfirmation` |
| DELETE | `/me` | 必要 | 退会。関連する投稿なども削除 |
| POST | `/posts` | 必要 | `title`, `content`, `category_id` と任意の `image` |
| POST | `/posts/:id/comments` | 必要 | `comment` |
| POST | `/comments/:id/replies` | 必要 | `reply` |
| PUT / DELETE | `/posts/:id/like` | 必要 | いいね登録・解除。結果は `{ likeCount, liked }` |
| GET | `/me/likes` | 必要 | 自分がいいねした投稿一覧 |
| POST | `/images` | 必要 | `image` を保存し、`data.url` に相対パスを返す |

画像付きのリクエストは `multipart/form-data` で送ります。画像は 8,000,000 バイト未満に制限し、JPEG に変換します。投稿・プロフィールの `image` にファイル名が入っていれば、API サーバーの `/uploads/<ファイル名>` から取得できます。

現段階では Passport のセッション Cookie で認証します。Cognito の Bearer トークンによる認証は未対応です。別ポートからログイン状態を維持する場合はログイン・登録時から Axios に `withCredentials: true` を指定してください。書き込み時は CSRF 対策として送信元を検証します。curl 等では `-H 'Origin: http://localhost:3000'` を指定してください。本番環境では開発用のオリジンを許可しません。

エラーは `{ "error": { "code": "NOT_FOUND", "message": "対象が見つかりません。" } }` の形式です。認証が必要なときは 401、許可されない操作は 403、対象なしは 404、重複は 409、入力エラーは 422、回数制限は 429 を返します。

## 検証コマンド

```bash
docker compose exec dockerexpressapiserver npm run typecheck
docker compose exec dockerexpressapiserver npm run lint
docker compose exec dockerexpressapiserver npm run format:check
docker compose exec dockerexpressapiserver npm run test:routes
docker compose exec dockerexpressapiserver npm run test:seed
```

`test:routes` は DB 操作をモックします。`test:seed` は専用の一時 DB を作成し、マイグレーション・シード・認証から退会までを検証した後、その一時 DB を削除します。
