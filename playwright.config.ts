import { defineConfig, devices } from '@playwright/test';

const port = process.env.WORKSPACE_E2E_PORT ?? '3017';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { ...devices['Desktop Chrome'], channel: process.env.WORKSPACE_CHROME_CHANNEL || undefined, baseURL },
  webServer: {
    command: process.env.WORKSPACE_E2E_PRODUCTION ? `pnpm start --hostname 127.0.0.1 --port ${port}` : `pnpm dev --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 90_000,
  },
});
