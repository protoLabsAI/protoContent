import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
