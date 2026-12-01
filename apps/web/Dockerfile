# Build Stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY apps/web/package*.json ./apps/web/

RUN npm install --workspace=apps/web

COPY apps/web ./apps/web

ENV NEXT_TELEMETRY_DISABLED=1
# Baked into client bundles at build time — pass the deploy-time API origin:
#   docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com ...
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm --workspace=apps/web run build

# Production Runner Stage — Next standalone output bundles a traced
# node_modules tree, so no workspace install is needed at runtime.
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public

# The standalone bundle inherits the repo-root package.json ("type":"module"),
# but server.js is CommonJS — scope it back to commonjs for Node to load it.
RUN printf '{"type":"commonjs","private":true}\n' > /app/apps/web/package.json

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null 2>&1 || exit 1

CMD ["node", "apps/web/server.js"]
