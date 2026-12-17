import { defineConfig } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const directory = process.env.MOCKFORGE_E2E_DIR ?? mkdtempSync(join(tmpdir(), 'mockforge-browser-'));
process.env.MOCKFORGE_E2E_DIR = directory;
const frontend = process.cwd();
const root = resolve(frontend, '../..');

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  globalTeardown: './tests/cleanup.ts',
  timeout: 60000,
  expect: { timeout: 10000 },
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:32101',
    viewport: { width: 1440, height: 900 },
    browserName: 'chromium',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {},
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'pnpm --filter @mockforge/backend db:migrate && pnpm --filter @mockforge/backend build && pnpm --filter @mockforge/backend start', cwd: root,
      env: { DATABASE_URL: 'file:' + join(directory, 'browser.db').replace(/\\/g, '/'), PORT: '32100', CORS_ORIGINS: 'http://127.0.0.1:32101', MOCKFORGE_ADMIN_USERNAME: 'admin', MOCKFORGE_ADMIN_PASSWORD: process.env.MOCKFORGE_E2E_ADMIN_PASSWORD ?? '' }, url: 'http://127.0.0.1:32100/health', timeout: 120000, reuseExistingServer: false },
    { command: 'pnpm exec ng serve --host 127.0.0.1 --port 32101 --proxy-config proxy.e2e.conf.json', cwd: frontend,
      url: 'http://127.0.0.1:32101', timeout: 120000, reuseExistingServer: false }
  ],
});
