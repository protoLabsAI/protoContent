import { defineConfig } from "vitest/config";

// Unit tests for the runtime-light lib code (no Payload runtime / DB needed).
// Scoped to `src/**/*.test.{ts,tsx}`; the Next/Payload app itself isn't exercised here.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    // Explicit imports from 'vitest' in each file — no global injection, so the
    // test files typecheck under the app's plain `tsc --noEmit`.
    globals: false,
  },
});
