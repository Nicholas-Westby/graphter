import { expect, test, type Page } from '@playwright/test';
import { begin, snap } from './helper.ts';

const color = (page: Page, selector: string, property = 'background-color') =>
  page
    .locator(selector)
    .first()
    .evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), property);

test('preview all four styles in either color mode before applying', async ({ page }) => {
  await begin(page, 'line');
  const root = page.locator('html');
  const board = await color(page, '#board');
  const button = page.getByRole('button', { name: 'Themes', exact: true });
  await expect(root).toHaveAttribute('data-design', 'studio');
  await expect(root).toHaveAttribute('data-theme', 'system');
  await button.click();
  await expect(page.getByRole('radio')).toHaveCount(7);
  await expect(page.getByRole('radio', { name: 'Studio' })).toBeChecked();
  await snap(page, 'themes');
  const samples = page.locator('.sample');
  const swatches = () =>
    samples.evaluateAll((items) => items.map((el) => getComputedStyle(el).backgroundColor));
  const light = await swatches();
  await page.getByText('Dark', { exact: true }).click();
  await snap(page, 'themes-dark');
  const dark = await swatches();
  expect(dark.every((value, i) => value !== light[i])).toBe(true);
  expect(await color(page, '#board')).toBe(board);
  await page.getByText('Orbit', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(root).toHaveAttribute('data-design', 'studio');
  await button.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'System' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Alpine' })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(button).toBeFocused();
  await expect(root).toHaveAttribute('data-design', 'alpine');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await color(page, '#board')).toBe(light[1]);
  await button.click();
  await page.getByText('System', { exact: true }).click();
  expect(await swatches()).toEqual(dark);
  await page.getByRole('button', { name: 'Apply theme' }).click();
  expect(await color(page, '#board')).toBe(dark[1]);
  await page.emulateMedia({ colorScheme: 'light' });
  expect(await color(page, '#board')).toBe(light[1]);
});

test('changing colors updates an active map and keeps its guesses', async ({ page }) => {
  await begin(page, 'group');
  await page.locator('#hint').click();
  const guess = await page.locator('.tags').textContent();
  const seas = new Set<string>();
  const highlights = new Set<string>();
  for (const design of ['studio', 'alpine', 'field', 'orbit']) {
    for (const scheme of ['light', 'dark']) {
      await page.locator('#theme').click();
      await page.locator(`[data-design-choice="${design}"]`).click();
      await page.locator(`[data-theme-choice="${scheme}"]`).click();
      await page.getByRole('button', { name: 'Apply theme' }).click();
      await expect(page.locator('.round')).toHaveText('Round 1');
      await expect(page.locator('.tags')).toHaveText(guess!);
      seas.add(await color(page, '.map'));
      highlights.add(await color(page, '.mode', 'color'));
      await snap(page, design + '-' + scheme);
    }
  }
  expect(seas.size).toBe(8);
  expect(highlights.size).toBe(8);
});

test('theme picker fits narrow touch screens', async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 568 },
    colorScheme: 'dark',
  });
  await begin(page, 'rank');
  await page.locator('#theme').tap();
  await snap(page, 'theme320');
  for (const width of [320, 375, 390, 768]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    expect(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    await page.locator('[data-design-choice="field"]').tap();
    await expect(page.getByRole('radio', { name: 'Field Notes' })).toBeChecked();
  }
  await page.getByRole('button', { name: 'Apply theme' }).tap();
  await expect(page.locator('html')).toHaveAttribute('data-design', 'field');
  await page.close();
});
