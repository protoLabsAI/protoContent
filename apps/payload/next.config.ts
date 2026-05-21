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
  experimental: {
    reactCompiler: false,
  },
};

export default withPayload(nextConfig);
