# syntax=docker/dockerfile:1

# Debian, like the cms runtime: `sharp` installs a different binary on Alpine.
FROM oven/bun:1.3.14-slim AS bun

FROM node:26.15.1-trixie-slim AS builder
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /src
COPY package.json bun.lock ./
COPY shared/package.json shared/
COPY cms/package.json cms/
COPY app/package.json app/
COPY admin/package.json admin/
RUN bun install --frozen-lockfile
COPY . .

FROM builder AS static-build
RUN bun run --filter '@openschola/a*' build

FROM builder AS cms-build
RUN bun run --cwd cms build \
  && rm -rf node_modules */node_modules \
  && bun install --frozen-lockfile --production --filter @openschola/cms

FROM nginx:1.30.7-alpine-slim AS web
# Patch Alpine packages newer than the base image, then let Nginx run without root.
RUN apk upgrade --no-cache \
  && sed -i -e '/^user /d' -e 's|^pid .*|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf \
  && chown -R nginx:nginx /var/cache/nginx
USER nginx
LABEL org.opencontainers.image.title="OpenSchola web" \
  org.opencontainers.image.licenses="AGPL-3.0-or-later"
COPY nginx/ /etc/nginx/conf.d/
COPY --from=static-build /src/app/dist /srv/app
COPY --from=static-build /src/admin/dist /srv/admin
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:8080/health || exit 1

FROM node:26.15.1-trixie-slim AS cms
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
WORKDIR /srv/cms
# Only node runs here. npm brings its own dependencies, and their vulnerabilities.
RUN rm -r /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
# Vite bundles everything except the few packages under "dependencies" in cms/package.json.
COPY --from=cms-build /src/node_modules /srv/node_modules
COPY --from=cms-build /src/cms/node_modules ./node_modules
COPY --from=cms-build /src/cms/package.json ./
COPY --from=cms-build /src/cms/dist ./dist
# Editor sessions are files here. Compose keeps them in a volume.
RUN install -d -o node -g node node_modules/.astro
USER node
LABEL org.opencontainers.image.title="OpenSchola CMS" \
  org.opencontainers.image.licenses="AGPL-3.0-or-later"
EXPOSE 4321
# The home page needs the database. The health endpoint of EmDash answers 200 without one.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4321/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "dist/server/entry.mjs"]
