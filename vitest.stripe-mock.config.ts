import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  test: { include: ["tests/stripe-mock.integration.ts", "tests/stripe-webhook.stripe-mock.integration.ts"], hookTimeout: 20000, testTimeout: 10000 },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
