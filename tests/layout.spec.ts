import { test, expect } from '@playwright/test';
import { begin, snap } from './helper.ts';
import { modes } from '../src/model.ts';
for (const mode of modes) {
  test(mode + ' fits desktop and phone', async ({ page }) => {
    await begin(page, mode, mode === 'rank' ? 'forest' : mode === 'duel' ? 'life' : 'coffee-bean');
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [390, 844],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await snap(page, mode + width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await snap(page, mode + '-dark');
  });
}
