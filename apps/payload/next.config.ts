import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't advertise the stack (protopen #46 / F5).
  poweredByHeader: false,
  // Temporary: hide /lab from navigation while the page is rebuilt.
  async redirects() {
    return [
      {
        source: "/lab",
        destination: "/",
        permanent: false,
      },
    ];
  },
  // Baseline security headers on every response — the root app set none
  // (protopen #46 / F5). CSP is intentionally omitted: a strict policy breaks
  // the Payload admin's inline scripts/styles, so it needs a careful per-route
  // policy as a separate change.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  // Standalone output — the production Dockerfile picks up
  // `.next/standalone/server.js` + `.next/static/`.
  output: "standalone",
  // Monorepo: include workspace deps in the standalone bundle.
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // libsql's per-platform native bindings (@libsql/linux-x64-musl etc.)
  // load via a conditional require that Next's tracer doesn't follow.
  // Without this, standalone ships libsql but not the native binding.
  // pnpm installs only the matching platform variant, so on-disk cost
  // is bounded (~10-15 MB for the Alpine variant we ship).
  outputFileTracingIncludes: {
    "*": [
      "../../node_modules/@libsql/**",
      "../../node_modules/.pnpm/@libsql+**",
    ],
  },
  experimental: {
    reactCompiler: false,
  },
};

export default withPayload(nextConfig);
