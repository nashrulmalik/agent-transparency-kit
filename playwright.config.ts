import { defineConfig, devices } from "@playwright/test";

const port = 6007;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Serves the static Storybook build; `pnpm test:a11y` builds it first.
  webServer: {
    command: `pnpm exec vite preview --outDir storybook-static --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI,
  },
});
