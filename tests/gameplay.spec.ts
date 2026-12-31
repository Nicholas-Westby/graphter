import { test, expect, type Page } from '@playwright/test';
import { begin, snap, topic } from './helper.ts';
import { readFileSync } from 'node:fs';
import type { Places } from '../src/model.ts';
const countries: Places = JSON.parse(readFileSync('src/places.json', 'utf8'));
const guess = async (page: Page, text: string) => {
  const input = page.getByRole('combobox');
  await input.fill(text);
  await input.press('Enter');
};
async function verifyAnswer(page: Page) {
  await expect(page.locator('.explanation p')).toHaveCount(2);
  await expect(page.locator('.sources a').first()).toHaveAttribute('href', /^https:\/\//);
  await expect(page.getByRole('button', { name: 'Next round' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
}

test('chart hints, incorrect lines, duplicate guesses, sound and keyboard win', async ({ page }) => {
  const audio: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) audio.push(r.url());
  });
  await begin(page, 'line');
  const answer = topic('coffee-bean').line[0][0];
  await page.locator('#hint').click();
  await expect(page.locator('.clue')).toContainText('South America');
  await guess(page, 'Qqq');
  await expect(page.locator('#feedback')).toContainText('Enter a country');
  await guess(page, 'Vietnam');
  await expect(page.locator('#feedback')).toContainText('already labeled');
  await guess(page, 'Mexico');
  await expect(page.locator('.legend .miss')).toHaveText('Mexico');
  await expect(page.locator('.plot path[stroke-dasharray="6 5"]')).toHaveCount(1);
  await expect.poll(() => audio.some((a) => a.endsWith('oops.mp3'))).toBeTruthy();
  await guess(page, 'Mexico');
  await expect(page.locator('.lives')).toHaveText('4 guesses left');
  await page.locator('#table').click();
  await expect(page.locator('tbody tr')).toHaveCount(24);
  await expect(page.locator('thead')).not.toContainText('Brazil');
  await page.keyboard.press('Escape');
  await snap(page, 'line-miss');
  const input = page.getByRole('combobox');
  await input.fill('bra');
  await expect(page.getByRole('option').first()).toHaveText(countries[answer][0]);
  await input.press('Enter');
  await verifyAnswer(page);
  await expect(page.locator('h1')).toContainText('Brazil');
  await expect.poll(() => audio.some((a) => a.endsWith('cheer.mp3'))).toBeTruthy();
  await snap(page, 'line-win');
  await page.locator('#next').click();
  await expect(page.locator('.round')).toHaveText('Round 2');
  await expect(page.locator('.lives')).toHaveText('5 guesses left');
});

test('fifth wrong country reveals the answer silently when muted', async ({ page }) => {
  const audio: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) audio.push(r.url());
  });
  await begin(page, 'line');
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  for (const c of ['UK', 'Mexico', 'Canada', 'Sweden', 'Germany']) await guess(page, c);
  await expect(page.locator('.outcome')).toHaveText('Out of guesses');
  await verifyAnswer(page);
  expect(audio).toHaveLength(0);
});

test('ranking supports drag, arrow shortcuts, reset and checking a correct order', async ({ page }) => {
  await begin(page, 'rank', 'forest');
  const rows = page.locator('.ranking li');
  const ids = () => rows.evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.code!));
  const before = await ids();
  const start = (await rows.first().locator('.grip').boundingBox())!;
  const end = (await rows.last().boundingBox())!;
  await page.mouse.move(start.x + 5, start.y + 6);
  await page.mouse.down();
  await page.mouse.move(start.x + 5, end.y + end.height / 2, { steps: 10 });
  await page.mouse.up();
  expect((await ids()).at(-1)).toBe(before[0]);
  await rows.last().locator('.up').press('Alt+ArrowUp');
  expect((await ids())[3]).toBe(before[0]);
  await page.locator('#reset').click();
  expect(await ids()).toEqual(before);
  const { values } = topic('forest');
  const sorted = [...before].sort((a, b) => values[b] - values[a]);
  for (const [i, c] of sorted.entries()) {
    const moves = (await ids()).indexOf(c) - i;
    for (let j = 0; j < moves; j++) await page.locator('[data-code="' + c + '"] .up').click();
  }
  expect(await ids()).toEqual(sorted);
  await page.locator('#submit').click();
  await expect(page.locator('.outcome')).toHaveText('Perfect order!');
  await verifyAnswer(page);
  await snap(page, 'rank-win');
});

test('each map pans independently, resets, and the three picks match the recap', async ({ page }) => {
  await begin(page, 'duel', 'life');
  const t = topic('life');
  const maps = page.locator('.atlas');
  const first = maps.first();
  const other = maps.last();
  const transform = (i = 0) => maps.nth(i).locator('.geo').getAttribute('transform');
  const atStart = await transform(),
    unchanged = await transform(1);
  await first.press('ArrowLeft');
  expect(await transform()).not.toEqual(atStart);
  await first.press('Home');
  expect(await transform()).toEqual(atStart);
  const rect = (await first.boundingBox())!;
  await page.mouse.move(rect.x + 100, rect.y + 120);
  await page.mouse.down();
  await page.mouse.move(rect.x + 170, rect.y + 100, { steps: 6 });
  await page.mouse.up();
  expect(await transform()).not.toEqual(atStart);
  expect(await transform(1)).toEqual(unchanged);
  await page.locator('.area-0 .reset').click();
  expect(await transform()).toEqual(atStart);
  await page.locator('.area-1 .plus').click();
  expect(await transform(1)).not.toEqual(unchanged);
  await expect(other).toBeVisible();
  for (const [i, pair] of t.duel[0].entries()) {
    const [high, low] = [...pair].sort((a, b) => t.values[b] - t.values[a]);
    await page.locator('[data-pick="' + (i === 1 ? low : high) + '"]').click();
    await expect(page.locator('.pick.win')).toContainText(countries[high][0]);
    await page.locator('#pair-next').click();
  }
  await verifyAnswer(page);
  await expect(page.locator('h1')).toHaveText('2 of 3 pairs correct');
  await expect(page.locator('.pairs li')).toHaveCount(3);
  await snap(page, 'duel-result');
});

test('world map feedback, hints, all matches and choosing the metric', async ({ page }) => {
  await begin(page, 'group');
  const t = topic('coffee-bean');
  const { countries: members } = t.group[0];
  await page.locator('.land[data-id="AU"]').click();
  await expect(page.locator('.tag.no')).toContainText('Australia');
  await page.locator('#hint').click();
  await expect(page.locator('#progress')).toHaveText('4 of 8 found');
  for (const c of members.slice(4, 7)) await guess(page, countries[c][0]);
  await expect(page.locator('.land.found')).toHaveCount(3);
  await snap(page, 'group-progress');
  await guess(page, countries[members[7]][0]);
  await expect(page.locator('.options button')).toHaveCount(4);
  await snap(page, 'group-choices');
  await page.getByRole('button', { name: /Coffee production/ }).click();
  await expect(page.locator('.outcome')).toContainText('found the connection');
  await expect(page.locator('.leaders li')).toHaveCount(8);
  await verifyAnswer(page);
  await snap(page, 'group-result');
});

test('mode and topic filters persist but no progress, sound or theme is stored', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.locator('#theme').click();
  await page.locator('[data-theme-choice="dark"]').click();
  await page.locator('[data-design-choice="field"]').click();
  await page.getByRole('button', { name: 'Apply theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-design', 'field');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#sound').click();
  await page.locator('#filters').click();
  for (const el of await page.locator('#modal input').all()) await el.uncheck();
  await expect(page.getByRole('button', { name: 'Apply filters' })).toBeDisabled();
  await page.locator('input[value=rank]').check();
  await page.locator('input[value=Food]').check();
  await snap(page, 'filters');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.ranking')).toBeVisible();
  await page.locator('#skip').click();
  await page.locator('#submit').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'system');
  await expect(page.locator('html')).toHaveAttribute('data-design', 'studio');
  await expect(page.locator('.ranking')).toBeVisible();
  await expect(page.locator('.round')).toHaveText('Round 1');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  expect(
    await page.evaluate(() => [
      Object.keys(localStorage),
      Object.keys(sessionStorage),
      JSON.parse(localStorage.getItem('graphter.filters.1')!),
    ]),
  ).toEqual([['graphter.filters.1'], [], { modes: ['rank'], categories: ['Food'] }]);
});

test('load failure can be retried and blocked storage is optional', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw Error('disabled');
      },
    }),
  );
  await page.route('**/data/*.json', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('./');
  await page.locator('#retry').click();
  await expect(page.locator('#game h1')).toBeVisible();
  await expect(page.locator('#retry')).toHaveCount(0);
  await page.locator('#filters').click();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('#modal')).not.toBeVisible();
});

test.describe('touch input', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('tap country, submit and continue', async ({ page }) => {
    await begin(page, 'line');
    const input = page.getByRole('combobox');
    await input.tap();
    await input.fill('Braz');
    await page.getByRole('option', { name: 'Brazil' }).tap();
    await expect(input).toHaveValue('Brazil');
    await page.locator('#guess button').tap();
    await verifyAnswer(page);
    await page.locator('#next').tap();
    await expect(page.locator('.round')).toHaveText('Round 2');
  });
  test('drag a row with a finger', async ({ page, context }) => {
    await begin(page, 'rank', 'forest');
    const tile = page.locator('.tile').first();
    const name = await tile.locator('.country-name').innerText();
    const a = (await tile.boundingBox())!;
    const b = (await page.locator('.tile').nth(2).boundingBox())!;
    const client = await context.newCDPSession(page);
    const x = a.x + 15;
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y: a.y + 28 }],
    });
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: b.y + 28 }],
    });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('.country-name').nth(2)).toHaveText(name);
  });
});
