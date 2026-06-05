import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests run against the production preview build on a mobile viewport. The
 * Chromium launch uses a fake media stream so camera-dependent flows work
 * headlessly in CI (PRD §2 testing).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/stoppy-motionator/',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 7'],
        launchOptions: {
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
          ],
        },
        permissions: ['camera'],
      },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    url: 'http://localhost:4173/stoppy-motionator/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
