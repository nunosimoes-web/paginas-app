import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.{ts,tsx}"],
    // Let Vite resolve next/link and next/navigation in the real locale-aware Link.
    server: { deps: { inline: ["next-intl"] } },
  },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
