# Express JSON API

React から MySQL の投稿一覧を取得するための最小構成です。Express 5、TypeScript、Node.js 24、MySQL 8.4 を使用します。

## ローカル起動

初回はリポジトリ直下で `.env` を用意します。既存の `.env` は上書きしません。

```bash
cp -n .env.example .env
docker compose up -d --build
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

<br>
↓↓↓↓↓
<br>
<br>
以下のコマンドで `Posts` テーブルとサンプル投稿 11 件を作成します。既存の投稿一覧が表示できる環境では不要です。
<br>
<br>

```bash
docker compose exec dockerexpressapiserver npm run migrate
docker compose exec dockerexpressapiserver npm run seed
```

- [投稿一覧](http://localhost:3030/api/v1/posts)
- [2ページ目](http://localhost:3030/api/v1/posts?page=2)
- [phpMyAdmin](http://localhost:8080)

## GET /api/v1/posts

新着順（ID 降順）で 1 ページ 6 件ずつ取得します。クエリ `page` は 1 から始まる整数で、省略時は 1 です。無効な値には HTTP 400 を返します。

開発時は `http://localhost:3000` の React アプリから取得できます。

```ts
import axios from "axios";

const { data } = await axios.get("http://localhost:3030/api/v1/posts", {
  params: { page: 1 },
});
console.log(data.data, data.meta);
```

- `data` は `id`、`title`、`content`、`image` を持つ投稿の配列です。
- `meta` は `page`、`perPage`、`total`、`totalPages` を返します。

## ファイル構成

| 場所 | 役割 |
| --- | --- |
| `app/bin/www.ts` | HTTP サーバー起動 |
| `app/app.ts` | Express 設定、ルート登録、エラー処理 |
| `app/routes/posts.ts` | 投稿一覧、ページ番号の検証、開発用 CORS |
| `app/models/post.ts` | 投稿の件数と一覧を取得する SQL |
| `app/models/index.ts`、`app/config/config.ts` | MySQL の接続プールと接続設定 |
| `app/migrations/`、`app/seeders/` | 投稿テーブルと初期データ |
| `app/scripts/db.cjs` | SQL の実行と適用履歴の管理 |

## 以前の構成を参照する場合

整理前のコードは Git の `6d40d1c` にあります。例えば `git show 6d40d1c:app/routes/posts.ts` で当時の実装を確認できます。

新規 DB では投稿テーブルが単独で動作します。既存 DB のテーブルや外部キーは変更していません。旧機能を戻す際は、コードと合わせて使用中の DB スキーマも確認してください。
