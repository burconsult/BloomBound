import { expect, test } from '@playwright/test';

test('a third-party widget failure never blocks the game', async ({ page }) => {
  await page.goto('/?portal=true&username=SmokeTester&color=%238de3d0');

  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('pre')).toHaveCount(0);
  await expect(page.getByText('Bloombound failed to boot.')).toHaveCount(0);
  await expect(page.locator('.hud-help-toggle')).toBeVisible();
});

test('the opening waits for player input before narration', async ({ page }) => {
  const autoplayWarnings: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes("play() failed because the user didn't interact")) {
      autoplayWarnings.push(message.text());
    }
  });

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play Voice Note' })).toBeVisible();
  await expect(page.getByText('Opening voice note ready.')).toBeVisible();
  expect(autoplayWarnings).toEqual([]);
});

test('accessibility settings persist and apply immediately', async ({ page }) => {
  await page.goto('/?portal=true');
  const guide = page.locator('.hud-help-toggle');
  await guide.click();

  const reducedMotion = page.locator('[data-setting="reduced-motion"]');
  await reducedMotion.check();
  await expect(page.locator('html')).toHaveClass(/reduced-motion/);

  const contrast = page.locator('[data-setting="high-contrast"]');
  await contrast.check();
  await expect(page.locator('html')).toHaveClass(/high-contrast/);

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/reduced-motion/);
  await expect(page.locator('html')).toHaveClass(/high-contrast/);
});
