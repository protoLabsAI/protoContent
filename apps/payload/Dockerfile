# syntax=docker/dockerfile:1.7
#
# Multi-stage build for the protoLabs.studio Payload image.
# Output stage runs `next start` from Next.js standalone output.
# Seed-on-first-deploy is an out-of-band ops step (see ADR 0003) —
# spin up a one-shot container with the dev image, not this one.
#
# All three stages use node:22-slim (Debian/glibc). Earlier revisions
# tried node:22-alpine + libc6-compat, but pnpm's libc detection (with
# the compat shim present) consistently picked glibc and skipped
# musl-marked native bindings — even with @libsql/linux-x64-musl pinned
# as a direct dep and pnpm.supportedArchitectures set. See #1.

# ─────────────────────────── deps ──────────────────────────────
FROM node:22-slim AS deps
RUN corepack enable
WORKDIR /app

# Workspace manifests first — cacheable until any package.json changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/payload/package.json ./apps/payload/
COPY apps/mcp-server/package.json ./apps/mcp-server/

# Fetch deps for the payload workspace (resolves workspace links too).
RUN pnpm install --frozen-lockfile --filter "@protolabsai/payload..."

# ─────────────────────────── builder ──────────────────────────────
FROM node:22-slim AS builder
RUN corepack enable
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/payload/node_modules ./apps/payload/node_modules

# Sources
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app/apps/payload
RUN pnpm generate:importmap
RUN pnpm build

# ─────────────────────────── runner ──────────────────────────────
FROM node:22-slim AS runner
RUN apt-get update && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1

# Non-root user.
RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs payload

# Next.js standalone output already includes the minimal node_modules
# needed at runtime. Copy that, plus the static + public assets.
COPY --from=builder --chown=payload:nodejs /app/apps/payload/.next/standalone ./
COPY --from=builder --chown=payload:nodejs /app/apps/payload/.next/static ./apps/payload/.next/static
COPY --from=builder --chown=payload:nodejs /app/apps/payload/public ./apps/payload/public

USER payload
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD curl -fsS http://localhost:3000/api/health/live || exit 1

CMD ["node", "apps/payload/server.js"]
