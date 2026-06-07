import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Local e2e config: Playwright's bundled Chromium can't be installed on this
 * machine (unsupported OS), so reuse the base config but launch the
 * system-installed Google Chrome via the `chrome` channel.
 */
export default defineConfig({
  ...base,
  projects: (base.projects ?? []).map((p) => ({
    ...p,
    use: { ...p.use, channel: 'chrome' },
  })),
});
