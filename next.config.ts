import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

if (process.env.NODE_ENV === "development") {
  void initOpenNextCloudflareForDev();
}

const useCacheComponents = process.env.FRAME_CLOUDFLARE_BUILD !== "1";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Workerd can hang while rendering routes with Cache Components enabled.
  cacheComponents: useCacheComponents,
  partialPrefetching: useCacheComponents,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
