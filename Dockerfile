# The recipe for the app's container image.
#
# A container is a sealed box with our code, Node.js and Chromium inside, so
# it runs the same on the Oracle server as on any other machine. We start
# from Microsoft's official Playwright image, which already has Chromium and
# every system library it needs, for both Intel (amd64) and ARM (arm64)
# processors. Oracle's free servers are ARM.
#
# The version MUST match "playwright" in package.json (pinned exactly), or
# the code would look for a Chromium build the image doesn't have.

FROM mcr.microsoft.com/playwright:v1.65.0-noble AS base
WORKDIR /app
# Fail the build straight away if this image's Node.js has no built-in SQLite.
RUN node -e "require('node:sqlite')"

# ---- Stage 1: build. Install everything, check, test, build. -------------
FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Public pages are pre-rendered at build time, so they need the analytics id now.
ARG CF_ANALYTICS_TOKEN=""
# A deploy only goes ahead if the types check and every test passes.
RUN npx next typegen && npx tsc && npx vitest run && npx next build
# Then drop the dev-only tools (TypeScript, Vitest…) to keep the image small.
RUN npm prune --omit=dev

# ---- Stage 2: run. Only what's needed to serve the site. -----------------
FROM base AS run
ENV NODE_ENV=production
COPY --from=build --chown=pwuser:pwuser /app /app
RUN mkdir -p /app/data && chown pwuser:pwuser /app/data
# Never run as root: if a hostile page ever broke out of Chromium, it would
# land as an unprivileged user inside a container, not as root on the server.
USER pwuser
EXPOSE 3000
CMD ["npx", "next", "start", "-p", "3000", "-H", "0.0.0.0"]
