import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = {
  ...defineCloudflareConfig(),
  buildCommand: "FRAME_CLOUDFLARE_BUILD=1 npm run build",
};

export default config;
