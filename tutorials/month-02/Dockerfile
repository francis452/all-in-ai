FROM node:24-bookworm-slim AS builder
WORKDIR /work
ENV NUXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-fund --no-audit
COPY app ./app
COPY server ./server
COPY nuxt.config.ts tsconfig.json ./
RUN node node_modules/nuxt/bin/nuxt.mjs build

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=builder --chown=node:node /work/.output ./
ENV NITRO_HOST=0.0.0.0 NITRO_PORT=3000
USER node
EXPOSE 3000
CMD ["node","server/index.mjs"]
