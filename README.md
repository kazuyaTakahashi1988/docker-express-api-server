# Express JSON API

React から MySQL の投稿一覧とカテゴリー一覧を取得するための最小構成です。Express 5、TypeScript、Node.js 24、MySQL 8.4 を使用します。

## ローカル起動

初回はリポジトリ直下で `.env` を用意します。既存の `.env` は上書きしません。

```bash
cp -n .env.example .env
docker compose up -d --build
```

起動後、コンテナ内で依存パッケージのインストールと TypeScript のビルドが実行されます。初回は数分かかる場合があります。次のコマンドでローカルに起動ファイルが生成されたことを確認できます。

```bash
test -f app/dist/bin/www.js && test -d app/node_modules && echo "OK"
```

以下のコマンドで `Posts` と `Categories` テーブルを作成し、サンプル投稿 11 件とカテゴリー 13 件を登録します。投稿一覧だけをセットアップ済みの場合も、同じコマンドで未適用の SQL を実行できます。

```bash
docker compose exec dockerexpressapiserver npm run migrate
docker compose exec dockerexpressapiserver npm run seed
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
- [phpMyAdmin](http://localhost:8080)

## クライアントアプリ側（フロントエンド） のオリジン設定

`CLIENT_ORIGIN` に、投稿一覧とカテゴリー一覧を取得する React アプリのオリジンを 1 つ指定します。末尾のスラッシュやパスは含めません。ローカル開発用の `.env` には次の値を設定します。

```dotenv
CLIENT_ORIGIN=http://localhost:3000
```

ステージング・本番では環境ごとに `CLIENT_ORIGIN` を変更します。`NODE_ENV` を切り替えてもオリジンは自動で変わりません。値が未設定または空の場合、CORS の許可ヘッダーは返りません。`.env` の変更後は `docker compose up -d dockerexpressapiserver` で設定を反映します。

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

## ファイル構成

| 場所 | 役割 |
| --- | --- |
| `app/bin/www.ts` | HTTP サーバー起動 |
| `app/app.ts` | Express 設定、`/api/v1` とエラーハンドラーの登録 |
| `app/routes/index.ts` | `routesV1` とエラーハンドラーを `app.ts` に公開 |
| `app/routes/_v1/index.ts` | `/posts` と `/categories` を `routerV1` に登録 |
| `app/routes/_v1/_posts.ts` | 投稿一覧、ページ番号の検証、CORS |
| `app/routes/_v1/_categories.ts` | カテゴリー一覧、CORS |
| `app/routes/_v2/index.ts` | 将来の v2 用。現在は未登録 |
| `app/routes/_errorHandler/index.ts` | 404・500 ハンドラーの再エクスポート |
| `app/routes/_errorHandler/_error4xxHandler.ts` | 未登録の URL に対する 404 応答 |
| `app/routes/_errorHandler/_error5xxHandler.ts` | サーバーエラーのログ出力と 500 応答 |
| `app/models/post.ts` | 投稿の件数と一覧を取得する SQL |
| `app/models/category.ts` | カテゴリー一覧を取得する SQL |
| `app/models/index.ts`、`app/config/config.ts` | MySQL の接続プールと接続設定 |
| `app/migrations/`、`app/seeders/` | 投稿とカテゴリーのテーブルと初期データ |
| `app/scripts/db.cjs` | SQL の実行と適用履歴の管理 |

### v1 に新しいルートを追加する手順

1. `app/routes/_v1/` に `_名前.ts` を作成し、ルーターをエクスポートします。
2. 同じ階層の `app/routes/_v1/index.ts` でルーターを読み込み、`routerV1.use()` に登録します。

`app.ts` で `routesV1` を `/api/v1` に登録済みです。例えば `routerV1.use("/posts", posts)` の登録先は `/api/v1/posts` です。v1 のルート追加時に `app.ts` や `app/routes/index.ts` を編集する必要はありません。

## 以前の構成を参照する場合

整理前のコードは Git の `6d40d1c` にあります。例えば `git show 6d40d1c:app/routes/posts.ts` で当時の実装を確認できます。

新規 DB では投稿テーブルが単独で動作します。既存 DB のテーブルや外部キーは変更していません。旧機能を戻す際は、コードと合わせて使用中の DB スキーマも確認してください。
