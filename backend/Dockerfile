FROM node:22-bookworm-slim
RUN corepack enable && corepack prepare pnpm@10.34.9 --activate && apt-get update && apt-get install -y --no-install-recommends python3 make g++ ca-certificates curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json .npmrc ./
RUN NODE_ENV=development pnpm install --no-frozen-lockfile
COPY . .
RUN pnpm exec medusa build
WORKDIR /app/.medusa/server
COPY .npmrc ./
RUN pnpm install --prod --no-frozen-lockfile
ENV NODE_ENV=production
EXPOSE 9000
CMD ["sh", "-c", "./node_modules/.bin/medusa db:migrate && exec ./node_modules/.bin/medusa start"]
