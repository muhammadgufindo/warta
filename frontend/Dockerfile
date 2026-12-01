# syntax=docker/dockerfile:1.7

FROM oven/bun:1.3-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM oven/bun:1.3-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    LOG_DIR=/app/logs
RUN addgroup -S -g 1001 nextjs \
    && adduser -S -u 1001 -G nextjs nextjs \
    && mkdir -p /app/logs \
    && chown nextjs:nextjs /app/logs
COPY --from=build --chown=nextjs:nextjs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nextjs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nextjs /app/public ./public
USER nextjs
EXPOSE 3000
# Last layer: the commit SHA changes every build, so it must not invalidate the layers above.
ARG REVISION=local
ENV APP_REVISION=$REVISION
CMD ["node", "server.js"]
