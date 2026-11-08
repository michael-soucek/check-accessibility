import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  // Tests get a throwaway in-memory database, never the real data/app.db.
  test: { include: ["src/**/*.test.ts"], env: { DB_PATH: ":memory:" } },
});
