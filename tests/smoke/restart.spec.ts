import { expect, test } from '@playwright/test';
import { openGame, waitForGameBoot } from './game';
import { readFileSync } from 'node:fs';

test('a started lantern trail can be continued before the first wick is lit', async ({ page }) => {
  await openGame(page, '/');
  await expect(page.getByRole('button', { name: 'Start new game' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Begin journey' }).click();
  await expect(page.locator('.hud-objective-title')).toHaveText('Wake the path lantern');
  await page.reload();
  await waitForGameBoot(page);
  await page.getByRole('button', { name: 'Continue journey' }).click();
  await expect(page.locator('.hud-objective-title')).toHaveText('Wake the path lantern');
});

test('a finished gardener can cancel or start a fresh journey and keep their preferences', async ({ page }) => {
  const regions: Record<string, { vitality: number; completedTasks: string[] }> = {};
  for (const id of ['sunken_garden', 'cinder_meadow', 'mosslight_hollow', 'cloudmill_ridge']) {
    const script = new URL(`../../src/content/tasks/${id}.json`, import.meta.url);
    const tasks = JSON.parse(readFileSync(script, 'utf8')) as { id: string }[];
    regions[id] = { vitality: 90, completedTasks: tasks.map(task => task.id) };
  }
  await page.addInitScript(regions => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', 'yes');
    localStorage.setItem('bloombound-save', JSON.stringify({
      version: 6, regions, npcState: {},
      collectibles: { collectedCharmIds: ['first-charm'], lifetimeBloomCharms: 1, unspentBloomCharms: 1 },
      journey: { groveMilestone: 'farewell', talkedNpcIds: ['juniper', 'sable'], interactedCreatureIds: ['deer'], firstBloomComplete: true },
    }));
    localStorage.setItem('bloombound-profile', JSON.stringify({ username: 'Clover', color: '#8de3d0' }));
    localStorage.setItem('bloombound-settings', JSON.stringify({ muted: true, reducedMotion: true, quality: 'low' }));
  }, regions);
  await openGame(page, '/');
  const title = page.locator('.start-screen');
  const startNew = title.getByRole('button', { name: 'Start new game' });
  const confirm = page.getByRole('dialog', { name: 'Start a new game?' });
  await expect(title.getByRole('button', { name: 'Continue journey' })).toBeFocused();
  await startNew.click();
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(startNew).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bloombound-save')!).journey.groveMilestone)).toBe('farewell');

  await startNew.click();
  await confirm.getByRole('button', { name: 'Start new game' }).click();
  await expect(page.locator('.hud-objective-title')).toHaveText('Wake the path lantern');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bloombound-save')!));
  expect(saved.journey).toMatchObject({ groveMilestone: 'trail', firstBloomComplete: false, talkedNpcIds: [], interactedCreatureIds: [] });
  expect(saved.collectibles.collectedCharmIds).toEqual([]);
  for (const regionId of Object.keys(regions)) {
    const region = saved.regions[regionId];
    expect(region.completedTasks).toEqual([]);
    expect(region.vitality).toBe(0);
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bloombound-profile')!))).toEqual({ username: 'Clover', color: '#8de3d0' });
  await expect(page.locator('html')).toHaveClass(/reduced-motion/);
});
