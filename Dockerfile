# syntax=docker/dockerfile:1

# nextshop-storefront: the default Next.js zone as a standalone server. nextshop-infra's deploy-app.yml builds it for
# the deploy target's platform (linux/amd64 for the Oracle VM, linux/arm64 on AWS). To build it locally:
#   docker build --secret id=npm_token,env=NODE_AUTH_TOKEN --build-arg GIT_SHA=$(git rev-parse HEAD) -t storefront .
# The npm token (read:packages, for @dmitra088/nextshop-web-kit) is a BuildKit secret, never a build arg.

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=secret,id=npm_token,env=NODE_AUTH_TOKEN npm ci

FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# withZone() bakes the sha into deploymentId (storefront-<sha>) at build time.
ARG GIT_SHA=dev
ENV GIT_SHA=${GIT_SHA}
# A standalone clone has no workspace above it, so the server lands at .next/standalone/server.js. public/ is optional
# in this repo; make sure it exists for the copy below.
RUN mkdir -p public && npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
RUN addgroup -S -g 1001 nextjs && adduser -S -u 1001 -G nextjs nextjs
COPY --from=build --chown=1001:1001 /app/.next/standalone ./
COPY --from=build --chown=1001:1001 /app/.next/static ./.next/static
COPY --from=build --chown=1001:1001 /app/public ./public
USER 1001
EXPOSE 3000
# No curl in the image: Node's fetch does the check against the zone's health path.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Last, so a new sha doesn't invalidate the layers above. /healthz reports it and the deploy workflow asserts it.
ARG GIT_SHA=dev
ENV GIT_SHA=${GIT_SHA}
CMD ["node", "server.js"]
