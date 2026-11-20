import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for the zone's pure logic and for what the catalog pages ask catalog-service, with web-kit's client
// stubbed. Rendering is covered by the workspace's Playwright pass (e2e/).
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    server: {
      deps: {
        // web-kit runs through Vite whether it's linked (the workspace) or installed (CI). Installed, Vitest would hand
        // it to Node, which can't load its ui modules (they import next/link without an extension), and vi.mock
        // couldn't reach the imports between its modules.
        inline: ["@dmitra088/nextshop-web-kit"],
      },
    },
  },
});
