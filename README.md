<img width="1200" height="630" alt="607473115-52dfc032-efe6-4089-a231-07713c2adfbf" src="https://github.com/user-attachments/assets/80649d19-3934-4e01-9da9-266c97541919" />

# Express JSON API

React から MySQL の投稿一覧とカテゴリー一覧を取得するための最小構成APIサーバー。Express 5、TypeScript、Node.js 24、MySQL 8.4 を使用。

<br>

# ローカル開発環境

- Docker v29.5.2 以降推奨
- Docker Compose v5.1.4 以降推奨<br>
  <sub>※ コンテナ内：Node.js 24 LTS 系を使用（`node:24-alpine`）</sub><br>
  <sub>※ コンテナ内：MySQL 8.4 LTS 系を使用（`mysql:8.4`）</sub>
- Node.js 24 LTS（コミット前チェック`Husky`を有効化したい場合に必要）<br>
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
cp -n .env.example .env
```

<sub># コンテナをビルド & 起動するコマンド</sub>

```bash
# ポート番号は 3030 / 8080　をそれぞれ使用
docker compose up -d --build
```

上記コマンド成功後、ホスト側に `app/dist/bin/www.js` ファイル、 コンテナ側にパッケージファイルが自動生成される
<br>
<sub>（裏でコンパイルおよびシンクが走っているため2~3分、要待ち）</sub>
<br>
<br>
↓↓↓↓↓
<br>
<br>
<sub># 起動ファイル `app/dist/bin/www.js` & パッケージファイルが自動生成されたかを確認するコマンド</sub>

```bash
# "Both OK!! 次に進んでいいよ!!" が表示されないなら2~3分、要待ち
docker compose exec dockerexpressapiserver sh -c 'test -f node_modules/express/package.json && test -f dist/bin/www.js && echo "Both OK!! 次に進んでいいよ!!"'
```

<sub># DBにテーブル & ダミーデータを作成するコマンド</sub>

```bash
docker compose exec dockerexpressapiserver npm run migrate
docker compose exec dockerexpressapiserver npm run seed
```

↓↓↓↓↓
<br>

## 動作確認

- [投稿一覧](http://localhost:3030/api/v1/posts)
- [2ページ目](http://localhost:3030/api/v1/posts?page=2)
- [カテゴリー一覧](http://localhost:3030/api/v1/categories)
- [phpMyAdmin](http://127.0.0.1:8080)（ローカルの `127.0.0.1` にのみポートを公開）

<br>

## 動作確認できない場合、追加で以下のコマンドを叩く

```bash
docker compose exec dockerexpressapiserver npm run typecheck
docker compose exec dockerexpressapiserver npm run build
docker compose exec dockerexpressapiserver npm run dev
```

<br>

## Husky と ESLint / TypeScript チェックの<br>リアルタイム Linting およびインライン診断を有効化したい場合、<br>追加で以下のコマンドを叩く

<sub># node バージョンを確認するコマンド</sub>

```bash
# v24.x であることを確認する
node -v
```

<sub># ホスト側に node モジュールをDLするコマンド</sub>

```bash
npm --prefix app install
```

<sub>※ VS Code側で 以下の対応をすれば「リアルタイムリンティング（Real-time Linting）」および「インライン診断（Inline Diagnostics）」も有効化される</sub>

```bash
- TypeScript のバージョン選択を Use Workspace Version（./app/node_modules/typescript/lib）にする
- コマンドパレットから ESLint: Restart ESLint Server を実行（ESLintを再起動する）
- VS Code自体を再起動する
```
