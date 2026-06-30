# syntax=docker/dockerfile:1.7
#
# Multi-stage build for the protoLabs.studio Payload image.
#
# The runner stage ships the full builder context (source + node_modules +
# .next build output) rather than Next.js standalone, because:
#   1. `payload migrate` needs the payload CLI which standalone strips
#   2. Migration files live in apps/payload/src/migrations/ and aren't
#      traced into the standalone output
#   3. Lean image isn't worth a custom migration runner — image is still
#      ~1 GB total
#
# All stages use node:22-slim (Debian/glibc) — see #1 for the Alpine/libsql
# native-binding rabbit hole.

# ─────────────────────────── builder ──────────────────────────────
FROM node:22-slim AS builder
RUN corepack enable
WORKDIR /app

# Full source, then a workspace install IN PLACE. A previous split deps stage
# copied node_modules for root + apps/payload only — packages/ui +
# packages/design-system got none, so @protolabsai/ui's React types couldn't
# resolve during `next build`. Installing here creates every workspace
# package's node_modules correctly (this is what works locally).
COPY . .
RUN pnpm install --frozen-lockfile --filter "@protolabsai/payload..."

ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app/apps/payload
RUN pnpm generate:importmap
RUN pnpm build

# ─────────────────────────── runner ──────────────────────────────
FROM node:22-slim AS runner
RUN apt-get update && apt-get install -y --no-install-recommends curl tini \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1

# Non-root user with a real home directory (corepack writes to ~/.cache
# at runtime; --system alone won't create /home/payload and the migrate
# step fails with EACCES).
RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs --create-home --home-dir /home/payload payload

# Provision pnpm globally so the runtime doesn't try to download it via
# corepack on first run (offline-friendly, also avoids any home-dir perm
# weirdness).
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate

WORKDIR /app

# Full builder context: source + node_modules + .next output + migrations.
# Bigger than standalone (~1 GB vs ~300 MB) but lets `payload migrate`
# work in-place without a custom runner.
COPY --from=builder --chown=payload:nodejs /app /app

USER payload
EXPOSE 3000
WORKDIR /app/apps/payload

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -fsS http://localhost:3000/api/health/live || exit 1

# tini → migrate → lab seed → next start. tini reaps children cleanly; if
# migrate exits non-zero, tini propagates and the container fails fast (the
# schema is the hard gate). The lab seed (seed:deploy) populates the /lab board
# + its blog write-up — it's idempotent and self-non-fatal (exits 0 even on
# error), so a bad spec can't block startup; the app serves everything else.
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["sh", "-c", "pnpm payload migrate && pnpm seed:deploy && pnpm start"]
