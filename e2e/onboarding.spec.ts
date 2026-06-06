import { test, expect } from '@playwright/test';

test.describe('First run', () => {
  test('walks through onboarding to an empty home', async ({ page }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: 'Set the stage' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Next' }).click();
    await expect(
      page.getByRole('heading', { name: 'Tap to capture' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Get Started' }).click();

    await expect(
      page.getByRole('heading', { name: 'No projects yet' }),
    ).toBeVisible();
  });

  test('can skip onboarding', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Skip' }).click();
    await expect(
      page.getByRole('heading', { name: 'No projects yet' }),
    ).toBeVisible();
  });
});
