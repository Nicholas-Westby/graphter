import { expect, test } from '@playwright/test';
import { begin } from './helper.ts';
import { modes } from '../src/model.ts';

declare global {
  interface Window {
    lab: { lcp: number; cls: number; blocking: number };
  }
}
for (const mode of modes) {
  test(mode + ' cold start stays within page speed and request budgets', async ({ page, context }) => {
    // A fresh browser context, slow CPU and limited bandwidth. No warm asset cache.
    const client = await context.newCDPSession(page);
    await client.send('Network.enable');
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 60,
      downloadThroughput: 600000,
      uploadThroughput: 200000,
    });
    await client.send('Emulation.setCPUThrottlingRate', { rate: 3 });
    await page.setViewportSize({ width: 390, height: 844 });
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    await page.addInitScript(() => {
      window.lab = { lcp: 0, cls: 0, blocking: 0 };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.lab.lcp = e.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          const shift = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
          if (!shift.hadRecentInput) window.lab.cls += shift.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.lab.blocking += Math.max(0, e.duration - 50);
      }).observe({ type: 'longtask', buffered: true });
    });
    await begin(page, mode, 'gdp');
    await page.waitForLoadState('networkidle');
    const m = await page.evaluate(() => {
      const entries = [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ] as PerformanceResourceTiming[];
      return {
        ...window.lab,
        bytes: entries.reduce((sum, e) => sum + e.decodedBodySize, 0),
        requests: entries.length,
      };
    });
    console.log(mode, m);
    expect(m.bytes).toBeGreaterThan(80000);
    expect(m.bytes).toBeLessThan(340000);
    expect(m.lcp).toBeGreaterThan(0);
    expect(m.lcp).toBeLessThan(2500);
    expect(m.cls).toBeLessThan(0.1);
    expect(m.blocking).toBeLessThan(200);
    expect(requests.length).toBeLessThanOrEqual(15);
    expect(requests.every((url) => url.startsWith('http://127.0.0.1:4187/graphter/'))).toBeTruthy();
    expect(
      requests
        .filter((url) => url.includes('/data/'))
        .map((u) => u.split('/').pop())
        .sort(),
    ).toEqual(mode === 'line' ? ['gdp-history.json', 'gdp.json'] : ['gdp.json']);
    expect(requests.some((url) => url.endsWith('/atlas.json'))).toBe(
      mode === 'duel' || mode === 'group',
    );
    // Optional scenery, secondary typography and sounds shouldn't affect a cold visit.
    expect(
      requests.filter((url) =>
        /\.mp3$|\/(night|day)\.webp$|\/(stars|planet|globe|compass)\.svg$|\/(nunito|appearance)-/.test(
          url,
        ),
      ),
    ).toEqual([]);
  });
}
