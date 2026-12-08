FROM node:26.13.0-trixie-slim AS node
ENV NODE_OPTIONS="--unhandled-rejections=strict --enable-source-maps"
WORKDIR /app

#
# Stage: PNPM environment
#
FROM node AS pnpm
ENV npm_config_nodedir=/usr/local
RUN apt-get update && apt-get install --yes --no-install-recommends \
  build-essential \
  python3 \
  && rm --recursive --force /var/lib/apt/lists/*
COPY .npmrc ./
RUN npm install --global pnpm@12
COPY patches/ patches/
COPY .pnpmfile.mjs package.json pnpm-lock.yaml pnpm-workspace.yaml ./

#
# Stage: intlc setup
#
FROM scratch AS intlc-amd64
ADD --chmod=+x https://github.com/unsplash/intlc/releases/download/v0.8.6/intlc-v0.8.6-linux-x86_64 /usr/local/bin/intlc

FROM scratch AS intlc-arm64
ADD --chmod=+x https://github.com/unsplash/intlc/releases/download/v0.8.6/intlc-v0.8.6-linux-aarch64 /usr/local/bin/intlc

FROM intlc-$TARGETARCH AS intlc

#
# Stage: Development PNPM install
#
FROM pnpm AS pnpm-dev
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

RUN --mount=type=cache,target=/pnpm/store \
  pnpm install --frozen-lockfile --store-dir=/pnpm/store \
  && rm --recursive --force node_modules/cld/deps/*

#
# Stage: Production PNPM install
#
FROM pnpm AS pnpm-prod

RUN --mount=type=cache,target=/pnpm/store \
  pnpm install --frozen-lockfile --prod --store-dir=/pnpm/store \
  && rm --recursive --force node_modules/cld/deps/*

#
# Stage: Intlc build
#
FROM pnpm AS build-intlc
ENV LANG=C.UTF-8
ENV LC_ALL=C.UTF-8

COPY --from=intlc /usr/local/bin/intlc /usr/local/bin/intlc
COPY --from=pnpm-dev /app/node_modules/ node_modules/
COPY .dev/ .dev/
COPY scripts/ scripts/
COPY locales/ locales/

RUN node scripts/intlc.ts

#
# Stage: Production build
#
FROM pnpm AS build-prod
ENV NODE_ENV=production

COPY --from=pnpm-dev /app/node_modules/ node_modules/
COPY tsconfig.build.json tsconfig.json vite.config.ts ./
COPY src/ src/
COPY assets/ assets/
COPY --from=build-intlc /app/assets/locales/ assets/locales/
COPY --from=build-intlc /app/src/locales/ src/locales/

RUN npx vite build && npx tsc --project tsconfig.build.json

#
# Stage: Integration test environment
#
FROM mcr.microsoft.com/playwright:v1.65.2-jammy AS test-integration
WORKDIR /app

COPY --from=pnpm-dev /app/ .
COPY --from=build-prod /app/dist/assets/ dist/assets/
COPY --from=build-prod /app/src/ src/
COPY integration/ integration/
COPY visual-regression/ visual-regression/
COPY playwright.config.ts .

ENTRYPOINT ["npx", "playwright", "test"]

#
# Stage: Build Redis
#
FROM redis:8.12.1 AS redis

#
# Stage: Production environment
#
FROM node AS prod
ENV NODE_ENV=production

RUN apt-get update && apt-get install --yes --no-install-recommends \
  wget \
  && rm --recursive --force /var/lib/apt/lists/*

RUN mkdir data && chown node:node data && echo '{"type": "module"}' > /app/package.json
COPY --from=pnpm-prod /app/node_modules/ node_modules/
COPY --from=build-prod /app/dist/ dist/
COPY --chmod=755 .dev/start.sh /app/
COPY --from=redis /usr/local/bin/redis-server /app/

HEALTHCHECK --interval=5s --timeout=1s \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/health || exit 1

EXPOSE 3000
USER node

CMD ["./start.sh"]
