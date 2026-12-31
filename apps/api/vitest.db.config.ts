import { defineConfig } from "vitest/config";

// Tests that need a real Postgres. Run them with `npm run test:db`.
export default defineConfig({
  test: {
    include: ["src/**/*.db.test.ts"],
    environment: "node",
    setupFiles: ["src/testing/setupDb.ts"],
    // The tests share one queue, so they can't run at the same time.
    fileParallelism: false,
    env: { ENCRYPTION_KEY: "0".repeat(64) },
  },
});
