import { test, expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { begin, snap } from './helper.ts';
import { modes } from '../src/model.ts';

async function scan(page: Page, where: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const issues = results.violations.map((v) => ({
    rule: v.id,
    why: v.help,
    nodes: v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
  }));
  expect.soft(issues, where).toEqual([]);
}
for (const mode of modes) {
  test(mode + ' accessibility in both color modes, including the reveal', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await begin(page, mode);
    await scan(page, 'light ' + mode);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 390, height: 844 });
    await scan(page, 'dark phone ' + mode);
    if (mode === 'duel') {
      for (let i = 0; i < 3; i++) {
        await page.locator('.pick').first().click();
        if (!i) await scan(page, 'duel feedback');
        await page.locator('#pair-next').click();
      }
    } else if (mode === 'rank') {
      await page.locator('#submit').click();
    } else {
      await page.locator('#give').click();
      if (mode === 'group') {
        await scan(page, 'guess the connection');
        await page.locator('[data-option]').first().click();
      }
    }
    await expect(page.locator('.explanation')).toBeVisible();
    await scan(page, 'results ' + mode);
    await expect(page.locator('.burst')).toHaveCount(0);
  });
}

test('dialog focus, keyboard escape and country suggestions', async ({ page }) => {
  await begin(page, 'line');
  for (const id of ['help', 'filters', 'theme', 'table']) {
    const button = page.locator('#' + id);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('dialog')).toBeVisible();
    await scan(page, id);
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }
  const input = page.getByRole('combobox');
  await input.fill('br');
  await scan(page, 'listbox');
  await input.press('Escape');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});

for (const style of ['studio', 'alpine', 'field', 'orbit']) {
  test(style + ' chart and theme controls are accessible in light and dark', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await begin(page, 'line');
    await page.locator('#theme').click();
    await page.locator(`[data-design-choice="${style}"]`).click();
    await page.getByRole('button', { name: 'Apply theme' }).click();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize(
        colorScheme === 'light' ? { width: 1280, height: 800 } : { width: 390, height: 844 },
      );
      await scan(page, style + ' ' + colorScheme + ' chart');
      await page.locator('#theme').click();
      await expect(page.getByRole('radio', { checked: true })).toHaveCount(2);
      await scan(page, style + ' ' + colorScheme + ' picker');
      await snap(page, style + '-picker-' + colorScheme);
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.locator('#theme')).toBeFocused();
    }
  });
}
