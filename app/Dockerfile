FROM node:24-alpine AS dependencies

WORKDIR /usr/src/app

COPY ["package.json", "package-lock.json*", "npm-shrinkwrap.json*", "./"]
RUN npm ci

FROM dependencies AS husky
RUN apk add --no-cache git su-exec
COPY scripts/install-husky.sh scripts/
# Linux でもホスト側の Git 設定やフックの所有者を変えない
CMD owner=$(stat -c '%u:%g' ../.git) && chown "$owner" .. && exec su-exec "$owner" sh scripts/install-husky.sh

FROM dependencies AS api
COPY . .
RUN npm run build

EXPOSE 3030
CMD ["npm", "start"]
