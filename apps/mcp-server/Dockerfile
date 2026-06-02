# studio-brand MCP server — Streamable HTTP transport for remote fleet agents.
#
# Serves the voice + corpus tools over HTTP (src/http.ts) so a remote agent
# (e.g. Jon, on its own homelab container) can reach voice context without
# bundling Node. Talks to Payload over HTTP — PAYLOAD_API_URL + PAYLOAD_API_KEY
# are injected at runtime (Infisical). Optional STUDIO_BRAND_MCP_KEY enables
# X-API-Key/Bearer auth on the endpoint.
#
# Build context = this directory (apps/mcp-server). The package has no
# workspace-internal deps — only @modelcontextprotocol/sdk + zod (+ tsx to run
# the TS entrypoint), so it builds standalone without the pnpm workspace.
FROM node:22-slim

WORKDIR /app

# Install deps from package.json (no lockfile copied — the only deps are the MCP
# SDK, zod, and tsx; pin via package.json ranges). --omit is NOT used because
# tsx (a devDependency) is the runtime entrypoint.
COPY package.json ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src

ENV PORT=8787 \
    MCP_HTTP_PATH=/mcp \
    PAYLOAD_API_URL=http://studio-payload:3000

EXPOSE 8787

# /healthz returns {ok:true} once the server is listening.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||8787)+'/healthz',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

CMD ["npx", "tsx", "src/http.ts"]
