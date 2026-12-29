import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.ts/,
  use: {
    baseURL: 'http://127.0.0.1:4187/graphter/',
    channel: process.env.CHROME_CHANNEL,
    viewport: { width: 1440, height: 900 },
    colorScheme: 'light',
    trace: 'retain-on-failure',
  },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  timeout: 30000,
  webServer: {
    command:
      'npm run preview -- --base=/graphter/ --host=127.0.0.1 --port=4187 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4187/graphter/',
    reuseExistingServer: !process.env.CI,
  },
});
