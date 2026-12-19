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
git clone https://github.com/kazuyaTakahashi1988/docker-express.git
```

<sub># このアプリのソースがある階層に移動するコマンド</sub>

```bash
cd docker-express
```

<sub># 環境変数ファイル（サンプル用）をコピーするコマンド</sub>

```bash
cp .env.example .env
```

<sub># コンテナをビルド & 起動するコマンド</sub>

```bash
# ポート番号は　80　/　3000　をそれぞれ使用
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
docker compose exec dockerexpress npm run migrate
docker compose exec dockerexpress npm run seed
```

↓↓↓↓↓
<br>

## Open in your browser

- アプリ： <http://localhost:3000>
- phpMyAdmin： <http://localhost:8080><br>
  <sub>※ phpMyAdmin はアイパス『 root 』でログイン可</sub>

<br>

## アプリが開けない場合、追加で以下のコマンドを叩く

```bash
docker compose exec dockerexpress npm run typecheck
docker compose exec dockerexpress npm run build
docker compose exec dockerexpress npm run dev
```

<br>

## Google Cloud を使用する場合

- Google Cloud リソース用ブランチ： <a href="https://github.com/kazuyaTakahashi1988/docker-express/tree/for-google-cloud" target="_blank">for-google-cloud</a>
