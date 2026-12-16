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
# シード（空のときだけ投入）→ サーバ起動。exec で node を PID 1 にし、停止シグナルを直接受けられるようにする
CMD ["sh", "-c", "node scripts/seed.js && exec node src/server.js"]
