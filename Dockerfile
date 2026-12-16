FROM node:22-slim

WORKDIR /app

# package.json の packageManager に書かれた pnpm を使えるようにする
RUN corepack enable

# 依存定義だけ先にコピーしてインストールする。
# ソースを変えても、この層のキャッシュが再利用される
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

# 残り（src/, assets/, scripts/, public/ など）をコピー。除外分は .dockerignore で指定
COPY . .

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "src/server.js"]
