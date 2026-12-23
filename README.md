<img width="1200" height="630" alt="ogp" src="https://github.com/user-attachments/assets/52dfc032-efe6-4089-a231-07713c2adfbf" />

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
# ポート番号は　80　/　3030　をそれぞれ使用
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

<sub># typecheck & ビルド & アプリ起動するコマンド</sub>

```bash
docker compose exec dockerexpressapiserver npm run typecheck
docker compose exec dockerexpressapiserver npm run build
docker compose exec dockerexpressapiserver npm run dev
```

↓↓↓↓↓
<br>

## Open in your browser

- アプリ： <http://localhost:3030>
- phpMyAdmin： <http://localhost:8080><br>
  <sub>※ phpMyAdmin はアイパス『 root 』でログイン可</sub>
