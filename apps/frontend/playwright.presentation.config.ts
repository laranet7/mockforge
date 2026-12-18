import { defineConfig } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

// Optional documentation capture. Always create a fresh local database.
// Never reuse a running server or a caller-provided database path.
const directory = mkdtempSync(join(tmpdir(), 'mockforge-browser-'));
process.env.MOCKFORGE_E2E_DIR = directory;
const frontend = process.cwd();
const root = resolve(frontend, '../..');

export default defineConfig({
  testDir: './presentation',
  testMatch: '**/*.preview.ts',
  globalTeardown: './tests/cleanup.ts',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:32101',
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    browserName: 'chromium',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {},
  },
  webServer: [
    {
      command: 'pnpm --filter @mockforge/backend db:migrate && pnpm --filter @mockforge/backend build && pnpm --filter @mockforge/backend start',
      cwd: root,
      env: {
        DATABASE_URL: 'file:' + join(directory, 'preview.db').replace(/\\/g, '/'),
        PORT: '32100', MOCKFORGE_BIND_HOST: '127.0.0.1',
        CORS_ORIGINS: 'http://127.0.0.1:32101',
        MOCKFORGE_ADMIN_USERNAME: 'admin', MOCKFORGE_ADMIN_PASSWORD: '',
        MOCKFORGE_OUTBOUND_ORIGINS: '',
      },
      url: 'http://127.0.0.1:32100/health', timeout: 120_000, reuseExistingServer: false,
    },
    {
      command: 'pnpm exec ng serve --host 127.0.0.1 --port 32101 --proxy-config proxy.e2e.conf.json',
      cwd: frontend, url: 'http://127.0.0.1:32101', timeout: 120_000, reuseExistingServer: false,
    },
  ],
});
