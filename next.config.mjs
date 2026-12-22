import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

// Keep the running dev server's chunks intact during production builds.
export default function nextConfig(phase) {
  return {
    experimental: { serverActions: { bodySizeLimit: "3mb" } },
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  };
}
