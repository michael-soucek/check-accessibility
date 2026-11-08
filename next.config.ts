import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // These run only on the server and ship their own browser binaries / large
  // scripts; tell Next.js not to bundle them.
  serverExternalPackages: ["playwright", "playwright-core", "@axe-core/playwright", "axe-core"],
};

export default nextConfig;
