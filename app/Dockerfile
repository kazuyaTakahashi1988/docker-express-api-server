FROM node:24-alpine

WORKDIR /usr/src/app

COPY ["package.json", "package-lock.json*", "npm-shrinkwrap.json*", "./"]
RUN npm ci

COPY . .
RUN npm run build

EXPOSE 3030
CMD ["npm", "start"]
