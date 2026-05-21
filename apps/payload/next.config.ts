import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Mirror the brand-domain. Marketing site routing lives here.
  experimental: {
    reactCompiler: false,
  },
};

export default withPayload(nextConfig);
