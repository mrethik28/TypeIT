import { defineConfig } from "vitest/config";

// Unit tests are pure TS; keep the Cloudflare/React plugins out of the way.
export default defineConfig({
  test: { include: ["src/**/*.test.ts", "worker/**/*.test.ts"] },
});
