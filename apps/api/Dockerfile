# Build Stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY apps/api/package*.json ./apps/api/

RUN npm install --workspace=apps/api

COPY apps/api ./apps/api

RUN npm --workspace=apps/api run build

# Production Runner Stage
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/apps/api/package*.json ./apps/api/
COPY --from=builder /app/apps/api/dist ./apps/api/dist

RUN npm install --workspace=apps/api --omit=dev

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3   CMD wget -qO- http://127.0.0.1:8080/health >/dev/null 2>&1 || exit 1

# CONSUL_API_KEY is mandatory in production (enforced at boot).
# CONSUL_DB_PATH should point at a mounted volume for persistence.
CMD ["node", "apps/api/dist/index.js"]
