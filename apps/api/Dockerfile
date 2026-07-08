FROM node:24-alpine AS build
WORKDIR /app

RUN corepack enable

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/

RUN npm ci --workspace=@repo/api

COPY apps/api ./apps/api

RUN npm run build --workspace=@repo/api

FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/package.json ./package.json
COPY --from=build /app/apps/api/drizzle ./drizzle
COPY --from=build /app/node_modules ./node_modules

EXPOSE 3000

CMD ["node", "dist/server.js"]
