import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // We use TypeScript 7 (the new native compiler), which Next's built-in type
  // check can't load yet. Types are checked separately by "npm run typecheck"
  // (tsc), which the deploy script runs before building.
  typescript: { ignoreBuildErrors: true },
  // These run only on the server and ship their own browser binaries / large
  // scripts; tell Next.js not to bundle them.
  serverExternalPackages: ["playwright", "playwright-core", "@axe-core/playwright", "axe-core"],
};

export default nextConfig;
