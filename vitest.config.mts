import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for the zone's pure logic. Pages and components are covered by the workspace's Playwright pass (e2e/).
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});
