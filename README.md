# Express JSON API

React から MySQL の投稿一覧とカテゴリー一覧を取得するための最小構成です。Express 5、TypeScript、Node.js 24、MySQL 8.4 を使用します。

## ローカル起動

初回はリポジトリ直下で `.env` を用意します。既存の `.env` は上書きしません。

```bash
cp -n .env.example .env
docker compose up -d --build
```

起動後、コンテナ内で依存パッケージのインストールと TypeScript のビルドが実行されます。初回は数分かかる場合があります。次のコマンドでコンテナ内の依存パッケージと起動ファイルを確認できます。

```bash
docker compose exec dockerexpressapiserver sh -c 'test -f node_modules/express/package.json && test -f dist/bin/www.js && echo "Both OK!!"'
```

以下のコマンドで `Posts` と `Categories` テーブルを作成し、サンプル投稿 11 件とカテゴリー 13 件を登録します。投稿一覧だけをセットアップ済みの場合も、同じコマンドで未適用の SQL を実行できます。

```bash
docker compose exec dockerexpressapiserver npm run migrate
docker compose exec dockerexpressapiserver npm run seed
```

### MySQL 接続時に `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` が出る場合

ローカルの Docker Compose では MySQL と API が `mysql_socket` ボリュームを共有します。API・マイグレーション・シードは共通の接続設定を使い、`DB_SOCKET_PATH` が指定されている場合は TCP のホストとポートより Unix ソケットを優先します。

変更前からコンテナを起動している場合は、以下のコマンドで設定を反映してからマイグレーションを実行します。既存の MySQL データはそのまま使用します。

```bash
docker compose up -d --wait mysql dockerexpressapiserver
docker compose exec dockerexpressapiserver npm run migrate
```

## ホストとコンテナの依存パッケージ

ソースコードと `app/dist/` はホストとコンテナで共有します。`node_modules` は各 OS 用のパッケージが混在しないように分けています。

| 環境 | 保存先 | 用途 |
| --- | --- | --- |
| ホスト | `app/node_modules/` | VS Code、Husky、ホスト側のチェック |
| API コンテナ | 名前付きボリューム `app_node_modules`（`/usr/src/app/node_modules`） | API の起動、ビルド、DB 操作 |

既存の環境では `docker compose up -d dockerexpressapiserver` でマウント設定を反映します。依存パッケージを変更したときは、ホストで `npm --prefix app install`、起動中のコンテナで `docker compose exec dockerexpressapiserver npm install` を実行して両方に反映します。

## コミット前のチェック（Husky）

初回コミット前にホスト側に Node.js 24 以上と npm 11 以上を用意し、リポジトリ直下で次のコマンドを実行します。Docker の起動だけではホスト側の依存パッケージや Husky はセットアップされません。

```bash
# node -v 24.x であることを確認して以下のコマンドを叩く
npm --prefix app install
```

`prepare` が Git に `app/.husky/_` をフックの場所として登録します。Docker からはリポジトリ直下の `.git` が見えないため、コンテナ内の依存関係のインストールでは登録をスキップします。

コミット前に `app/` 全体を Prettier、ESLint、TypeScript の順にチェックし、エラーがあればコミットを中止します。ステージングしていない変更も対象です。手動で確認する場合も同じコマンドを使えます。

```bash
npm --prefix app run checker
```

## アプリが開けない場合、追加で以下のコマンドを叩く

```bash
docker compose exec dockerexpressapiserver npm run typecheck
docker compose exec dockerexpressapiserver npm run build
docker compose exec dockerexpressapiserver npm run dev
```

## 動作確認

- [投稿一覧](http://localhost:3030/api/v1/posts)
- [2ページ目](http://localhost:3030/api/v1/posts?page=2)
- [カテゴリー一覧](http://localhost:3030/api/v1/categories)
- [phpMyAdmin](http://127.0.0.1:8080)（ローカルの `127.0.0.1` にのみポートを公開）

## 環境変数と CORS

リポジトリ直下の `.env` から `compose.yaml` 経由で Express コンテナに設定を渡します。アプリと DB 操作用スクリプトは `app/config/index.ts` から設定を読み込みます。

| `.env` の項目 | 用途 |
| --- | --- |
| `APP_PORT` | ホスト側の公開ポート。コンテナ内の `PORT` は 3030 |
| `NODE_ENV` | `development`、`staging`、`test`、`production` のいずれか |
| `MYSQL_DATABASE` | 通常の接続先 DB 名。コンテナ内では `DB_NAME` |
| `DB_TEST_NAME` | `NODE_ENV=test` のときの接続先 DB 名。空欄なら `MYSQL_DATABASE` の値に `_test` を付加 |
| `DB_LOGGING` | `true` でモデルが実行する SQL をログに出力。既定値は `false` |
| `CLIENT_ORIGIN` | CORS で許可する React アプリのオリジン |

### クライアントアプリのオリジン設定

`CLIENT_ORIGIN` に、投稿一覧とカテゴリー一覧を取得する React アプリのオリジンを 1 つ指定します。末尾のスラッシュやパスは含めません。ローカル開発用の `.env` には次の値を設定します。

```dotenv
CLIENT_ORIGIN=http://localhost:3000
```

ステージング・本番では環境ごとに `CLIENT_ORIGIN` を変更します。`NODE_ENV` を切り替えてもオリジンは自動で変わりません。値が未設定または空の場合、CORS の許可ヘッダーは返りません。`.env` の変更後は `docker compose up -d dockerexpressapiserver` で設定を反映します。

`/api` 配下ではルート判定の前に CORS を適用します。許可したオリジンからは、未登録の URL に対する 404 などのエラー応答も読み取れます。`OPTIONS` は共通ミドルウェアが処理し、許可したオリジンには 204、それ以外には 403 を返します。

CORS では `GET`、`HEAD`、`POST`、`PATCH`、`DELETE` と、`Content-Type`、`Authorization` ヘッダーを許可します。現在実装済みの API は投稿一覧とカテゴリー一覧の GET です。

`/api` 配下では `Content-Type: application/json` のリクエストボディを最大 100 KB まで受け付けます。JSON の形式が不正な場合は 400、サイズ超過は 413、未対応のエンコーディングは 415 を JSON で返します。

## ビルドと開発時の再起動

`npm run build` は `npm run clean` で生成物の `app/dist/` を削除してから、`tsc` で再生成します。ファイルを移動・改名した場合も、以前の JavaScript が残りません。`app/dist/` には手作業で管理するファイルを置かないでください。

開発時は nodemon が TypeScript の変更を検知し、ビルドしてサーバーを再起動します。手動でビルドする場合は以下を実行します。

```bash
docker compose exec dockerexpressapiserver npm run build
```

## GET /api/v1/posts

新着順（ID 降順）で 1 ページ 6 件ずつ取得します。クエリ `page` は 1 から始まる整数で、省略時は 1 です。無効な値には HTTP 400 を返します。

```ts
import axios from "axios";

const { data } = await axios.get("http://localhost:3030/api/v1/posts", {
  params: { page: 1 },
});
console.log(data.data, data.meta);
```

- `data` は `id`、`title`、`content`、`image` を持つ投稿の配列です。`title`、`content`、`image` は文字列または `null` です。
- `meta` は `page`、`perPage`、`total`、`totalPages` を返します。

## GET /api/v1/categories

カテゴリー全件を ID 降順で取得します。`data` は `id` と `category_name` を持つオブジェクトの配列です。`category_name` は文字列または `null` です。カテゴリーがない場合は空配列を返します。

```ts
import axios from "axios";

const { data } = await axios.get("http://localhost:3030/api/v1/categories");
console.log(data.data);
```

## リクエストの流れ

`GET /api/v1/posts?page=2` の場合、次の順に処理します。

1. `app.ts` が `/api` 配下のリクエストに共通の CORS 設定を適用します。
2. `app.ts` が `/api` 配下のリクエストを `routes` に渡します。`routes/index.ts` が `/v1`、`routes/_v1/index.ts` が `/posts` を照合し、`GET /` で `controllersV1.getPosts` を呼び出します。
3. `controllers` がページ番号を検証し、`Post.list(6, 6)` で先頭の 6 件を飛ばして次の 6 件を要求します。
4. `models/post.ts` が `_sqlClient.ts` の `select()` を使い、MySQL から投稿の総件数と指定ページの投稿を取得します。
5. コントローラーが投稿一覧を `data`、ページ情報を `meta` にまとめて JSON で返します。

## ファイル構成

| 場所 | 役割 |
| --- | --- |
| `app/bin/www.ts` | HTTP サーバー起動 |
| `app/app.ts` | Express 設定、共通ミドルウェア、ルーター、エラーハンドラーの登録 |
| `app/middleware/index.ts` | 共通ミドルウェアを `app.ts` に公開 |
| `app/middleware/_cors.ts` | `/api` 配下の CORS 設定とプリフライト処理 |
| `app/routes/index.ts` | バージョン別のルーターを登録し、`routes` として `app.ts` に公開 |
| `app/routes/_v1/index.ts` | `/posts` と `/categories` を `router` に登録し、`routesV1` としてエクスポート |
| `app/routes/_v1/_posts.ts` | 投稿一覧の GET と `getPosts` の対応付け |
| `app/routes/_v1/_categories.ts` | カテゴリー一覧の GET と `getCategories` の対応付け |
| `app/routes/_v2/index.ts` | 将来の v2 用。現在は未登録 |
| `app/controllers/index.ts` | `controllersV1` をルーターに、`error404Handler` と `error500Handler` を `app.ts` に公開 |
| `app/controllers/_v1/index.ts` | v1 の各処理をまとめてエクスポート |
| `app/controllers/_v1/_posts.ts` | ページ番号の検証、投稿取得、ページ情報を含む JSON 応答 |
| `app/controllers/_v1/_categories.ts` | カテゴリー取得と JSON 応答 |
| `app/controllers/_v2/index.ts` | 将来の v2 用。現在は未使用 |
| `app/controllers/_errorHandler/index.ts` | 404・500 ハンドラーの再エクスポート |
| `app/controllers/_errorHandler/_error4xxHandler.ts` | JSON 解析時の 400・413・415 応答と未登録 URL の 404 応答 |
| `app/controllers/_errorHandler/_error5xxHandler.ts` | サーバーエラーのログ出力と 500 応答 |
| `app/models/post.ts` | 投稿の件数と一覧を取得する SQL |
| `app/models/category.ts` | カテゴリー一覧を取得する SQL |
| `app/models/_sqlClient.ts` | MySQL の接続プールを管理し、各モデルで使う `select<T>()` を提供 |
| `app/config/index.ts` | アプリと DB 操作用スクリプトに各設定を公開 |
| `app/config/_database.ts` | 環境ごとの MySQL 接続設定と SQL ログ設定 |
| `app/config/_cors.ts` | 許可するオリジン、HTTP メソッド、ヘッダーの設定 |
| `app/config/_server.ts` | HTTP サーバーの待ち受けポート設定 |
| `app/migrations/`、`app/seeders/` | 投稿とカテゴリーのテーブルと初期データ |
| `app/scripts/db.cjs` | SQL の実行と適用履歴の管理 |

### v1 に新しいルートを追加する手順

1. DB からデータを取得する場合は `app/models/名前.ts` に取得処理を書きます。`select` はモデル内でのみ `./_sqlClient` から読み込みます。
2. `app/controllers/_v1/_名前.ts` にリクエスト処理を書き、同じ階層の `index.ts` からエクスポートします。
3. `app/routes/_v1/_名前.ts` で `../../controllers` から `controllersV1` を読み込み、HTTP メソッドと処理を対応付けます。
4. `app/routes/_v1/index.ts` でルーターを読み込み、`router.use()` でパスに登録します。

`app/app.ts` で `/api`、`app/routes/index.ts` で `/v1` を登録済みです。例えば `router.use("/posts", posts)` の登録先は `/api/v1/posts` です。v1 内のルート追加時にこの 2 ファイルを編集する必要はありません。

### 新しい API バージョンを追加する手順

例えば v2 を追加する場合は、`app/routes/_v2/index.ts` で `routesV2` をエクスポートし、`app/routes/index.ts` で `./_v2` から読み込んで `router.use("/v2", routesV2)` を追加します。`app/app.ts` の変更は不要です。

## 以前の構成を参照する場合

整理前のコードは Git の `6d40d1c` にあります。例えば `git show 6d40d1c:app/routes/posts.ts` で当時の実装を確認できます。

新規 DB では投稿テーブルが単独で動作します。既存 DB のテーブルや外部キーは変更していません。旧機能を戻す際は、コードと合わせて使用中の DB スキーマも確認してください。
