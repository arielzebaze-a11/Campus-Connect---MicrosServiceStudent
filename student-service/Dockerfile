# syntax=docker/dockerfile:1.7
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./

# Installation + vérification : le build échoue si fastify n'est pas résolvable
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --no-audit --no-fund --prefer-offline \
        --fetch-retries=5 --fetch-retry-mintimeout=20000 \
    && test -d node_modules/fastify \
    && node -e "require('fastify'); console.log('fastify OK')" \
    && npm ls --omit=dev --depth=0

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY init.sql ./
EXPOSE 8002
CMD ["node", "src/server.js"]