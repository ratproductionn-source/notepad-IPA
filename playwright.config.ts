import { defineConfig } from "@playwright/test";

const port = process.env.PLAYWRIGHT_BROWSER === "webkit" ? 4182 : 4181;
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL,
    browserName:
      process.env.PLAYWRIGHT_BROWSER === "webkit" ? "webkit" : "chromium",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: {
    command: `pnpm preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
