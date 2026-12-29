import { expect, type Page } from '@playwright/test';
import { categories, type Entry, type Mode, type Topic } from '../src/model.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const catalog: Entry[] = JSON.parse(readFileSync('src/catalog.json', 'utf8'));
export const topic = (id: string): Topic =>
  JSON.parse(readFileSync('public/data/' + id + '.json', 'utf8'));

export async function begin(page: Page, mode: Mode, id = 'coffee-bean', index = 0) {
  const possible = catalog.flatMap((e) =>
    Array.from({ length: e.counts[mode] }, (_, i) => e.id + '-' + i),
  );
  const position = possible.indexOf(id + '-' + index);
  if (position < 0) throw Error('No such round');
  await page.addInitScript(
    ({ mode, categories, roll }) => {
      if (!localStorage.getItem('graphter.filters.1'))
        localStorage.setItem('graphter.filters.1', JSON.stringify({ modes: [mode], categories }));
      // Control only the first draw and leave subsequent user actions randomized.
      let calls = 0;
      const random = Math.random;
      Math.random = () => (++calls === 2 ? roll : random());
    },
    { mode, categories, roll: (position + 0.5) / possible.length },
  );
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('#retry')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  expect(errors).toEqual([]);
}
export async function snap(page: Page, label: string) {
  if (!process.env.SNAP_DIR) return;
  await page.waitForTimeout(350);
  await page.screenshot({
    path: join(process.env.SNAP_DIR, label + '.png'),
    fullPage: true,
    animations: 'disabled',
  });
}
