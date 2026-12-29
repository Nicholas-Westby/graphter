import { readFileSync, writeFileSync } from 'node:fs';
import type { Topology, GeometryCollection } from 'topojson-specification';
import { feature } from 'topojson-client';
import { presimplify, simplify } from 'topojson-simplify';
import iso from 'i18n-iso-countries';
import polylabel from 'polylabel';
import sharp from 'sharp';
import type { Atlas, Point } from '../src/model.ts';
import { places } from './countries.ts';

// A tenth of a degree per unit. Simplifying shared borders before projecting
// keeps neighbors aligned. Use the mainland for framing overseas territories.
const topology: Topology<{ countries: GeometryCollection }> = JSON.parse(
  readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'),
);
const simple = simplify(presimplify(topology), 0.024);
const atlas: Atlas = {};
const islands = new Set('JP PH MY ID NZ GB DK GR FJ TT BS PG NO'.split(' '));
// Tuvalu is omitted at 1:50m.
const detail: typeof topology = JSON.parse(
  readFileSync('node_modules/world-atlas/countries-10m.json', 'utf8'),
);
const tuvalu = detail.objects.countries.geometries.find((g) => g.id === '798')!;
const features = feature(simple, simple.objects.countries).features;
const extra = feature(detail, tuvalu);
if (extra.type === 'Feature') features.push(extra);
for (const f of features) {
  const g = f.geometry;
  if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) continue;
  const code = f.id ? iso.numericToAlpha2(String(f.id)) : undefined;
  const id = code || (f.properties as { name: string }).name;
  if (id === 'AQ') continue;
  const parts = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const rings = parts
    .map((poly) => {
      const pts: Point[] = poly[0].map(([x, y]) => [
        Math.round(1800 + 10 * (id === 'RU' && x < 0 ? x + 360 : x)),
        Math.round(900 - 10 * y),
      ]);
      const xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1]);
      const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
      return { pts, area };
    })
    .sort((a, b) => b.area - a.area);
  const major = rings.filter(
    ({ area }, i) => i === 0 || (islands.has(id) && area > rings[0].area * 0.025 && id !== 'FJ'),
  );
  const points = major.flatMap((p) => p.pts);
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1]);
  const l = Math.min(...x),
    t = Math.min(...y),
    r = Math.max(...x),
    b = Math.max(...y);
  const path = rings
    .filter((ring, i) => i === 0 || ring.area > 3)
    .map(({ pts }) => {
      const [first, ...rest] = pts;
      let prev = first;
      return (
        'M' +
        first +
        'l' +
        rest
          .map((p) => {
            const dx = p[0] - prev[0],
              dy = p[1] - prev[1];
            prev = p;
            return dx || dy ? dx + ',' + dy : '';
          })
          .filter(Boolean)
          .join(' ') +
        'z'
      );
    })
    .join('')
    .replaceAll('lz', 'h1z')
    .replaceAll(' -', '-')
    .replaceAll(',-', '-');
  const [px, py] = polylabel([rings[0].pts], 0.5);
  // Multiple records can share an ISO ID (e.g. Australia and Ashmore).
  // Keep all paths and frame the largest part.
  const prior = atlas[id];
  const area = (r - l) * (b - t);
  if (prior && (prior.bounds[2] - prior.bounds[0]) * (prior.bounds[3] - prior.bounds[1]) >= area) {
    prior.path += path;
  } else {
    atlas[id] = {
      path: path + (prior?.path ?? ''),
      center: [Math.round(px), Math.round(py)],
      bounds: [l, t, r, b],
    };
  }
}
for (const c of Object.keys(places)) if (!atlas[c]) throw Error('Missing ' + c);
writeFileSync('public/atlas.json', JSON.stringify(atlas));
writeFileSync('src/places.json', JSON.stringify(places));
const flags = await Promise.all(
  Object.keys(places).map(async (c, i) => ({
    input: await sharp('node_modules/flag-icons/flags/4x3/' + c.toLowerCase() + '.svg')
      .resize(48, 36)
      .png()
      .toBuffer(),
    left: (i % 15) * 48,
    top: Math.floor(i / 15) * 36,
  })),
);
await sharp({ create: { width: 720, height: 468, channels: 4, background: 'transparent' } })
  .composite(flags)
  .webp({ quality: 82 })
  .toFile('public/flags.webp');
