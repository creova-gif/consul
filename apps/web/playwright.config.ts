import { defineConfig } from '@playwright/test';

const WEB_PORT = 3210;
const API_PORT = 8181;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `npm --workspace=apps/api run dev`,
      cwd: '../..',
      url: `http://localhost:${API_PORT}/health`,
      env: { PORT: String(API_PORT), CONSUL_BIND_ADDR: '127.0.0.1', CONSUL_DB_PATH: 'consul-e2e.db' },
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: `npx next dev -p ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}/`,
      env: { NEXT_PUBLIC_API_URL: `http://localhost:${API_PORT}` },
      reuseExistingServer: true,
      timeout: 90_000,
    },
  ],
});
