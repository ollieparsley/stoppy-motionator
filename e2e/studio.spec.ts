import { test, expect, type Page } from '@playwright/test';

async function completeOnboarding(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(
    page.getByRole('heading', { name: 'No projects yet' }),
  ).toBeVisible();
}

async function createProject(page: Page, name: string) {
  await page.getByRole('button', { name: /create project/i }).click();
  const dialog = page.getByRole('dialog', { name: 'New project' });
  await dialog.getByLabel('Name').fill(name);
  await dialog.getByRole('button', { name: 'Create' }).click();
}

// The camera is gesture-gated (it never auto-starts, so iOS Safari prompts
// reliably). Tap the idle "start camera" overlay before capturing; Playwright
// auto-grants the fake media stream, so the live preview comes up immediately.
async function startCamera(page: Page) {
  await page.getByTestId('start-camera').click();
}

test.describe('Studio capture & playback', () => {
  test('creates a project, captures frames and plays them back', async ({
    page,
  }) => {
    await completeOnboarding(page);
    await createProject(page, 'My First Animation');

    // We are now in the Studio in capture mode.
    await expect(
      page.getByRole('heading', { name: 'My First Animation' }),
    ).toBeVisible();
    await expect(page.getByTestId('frame-counter')).toContainText('No frames');

    // Capture three frames with the fake camera.
    await startCamera(page);
    const shutter = page.getByRole('button', { name: 'Capture frame' });
    for (let i = 0; i < 3; i++) {
      await shutter.click();
      await expect(page.getByTestId('frame-counter')).toContainText(
        `Frame ${i + 1} of ${i + 1}`,
      );
    }

    // Switch to playback and verify the counter and transport.
    await page.getByRole('tab', { name: 'Play' }).click();
    await expect(page.getByTestId('playback-counter')).toContainText(
      'Frame 3 / 3',
    );
    await page.getByRole('button', { name: 'First frame' }).click();
    await expect(page.getByTestId('playback-counter')).toContainText(
      'Frame 1 / 3',
    );
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  });

  test('reverses the playback order', async ({ page }) => {
    await completeOnboarding(page);
    await createProject(page, 'Reverse Test');
    await startCamera(page);
    const shutter = page.getByRole('button', { name: 'Capture frame' });
    for (let i = 0; i < 3; i++) {
      await shutter.click();
      await expect(page.getByTestId('frame-counter')).toContainText(
        `Frame ${i + 1} of ${i + 1}`,
      );
    }

    await page.getByRole('tab', { name: 'Play' }).click();
    // The current index sits on the last captured frame. Toggling reverse must
    // map that same index to a different frame (the first captured one), so the
    // displayed image's object-URL changes even though the counter stays "1/3".
    const frame = page.getByTestId('playback-frame');
    const forwardSrc = await frame.getAttribute('src');
    await page.getByRole('button', { name: 'Reverse' }).click();
    await expect(frame).not.toHaveAttribute('src', forwardSrc ?? '');
  });

  test('opens the audio mixer and export sheet', async ({ page }) => {
    await completeOnboarding(page);
    await createProject(page, 'Sheets Test');
    await startCamera(page);
    await page.getByRole('button', { name: 'Capture frame' }).click();

    await page.getByRole('button', { name: 'Audio mixer' }).click();
    await expect(page.getByRole('dialog', { name: 'Audio' })).toBeVisible();
    await expect(page.getByText('Add your first track')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Export' }).click();
    await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible();
    await expect(page.getByText(/Estimated size/)).toBeVisible();
  });

  test('persists projects across reloads', async ({ page }) => {
    await completeOnboarding(page);
    await createProject(page, 'Persistent Project');
    await startCamera(page);
    await page.getByRole('button', { name: 'Capture frame' }).click();
    await page.getByRole('button', { name: 'Back to projects' }).click();

    await expect(page.getByText('Persistent Project')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Persistent Project')).toBeVisible();
  });
});

test.describe('Settings', () => {
  test('changes the theme to dark', async ({ page }) => {
    await completeOnboarding(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await page.getByRole('tab', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});
