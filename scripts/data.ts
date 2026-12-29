import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { definitions, type Definition } from './topics.ts';
import { unzipSync } from 'fflate';
import { parse } from 'csv-parse/sync';
import iso from 'i18n-iso-countries';
import { places } from './countries.ts';
import type { Atlas, History, Topic, Entry } from '../src/model.ts';

const year = 2023,
  first = 2000;
const atlas: Atlas = JSON.parse(readFileSync('public/atlas.json', 'utf8'));
const country = new Map(Object.entries(places).map(([code, [, iso]]) => [iso, code]));
const out = 'public/data/';
for (const dir of [out, '.cache']) mkdirSync(dir, { recursive: true });
const bankUrl = (id: string) => 'https://data.worldbank.org/indicator/' + id;
const owid = 'https://ourworldindata.org/grapher/';
const bank = (id: string) => [
  { label: 'World Bank · ' + id, url: bankUrl(id) },
  {
    label: 'Indicator data (JSON)',
    url:
      'https://api.worldbank.org/v2/country/all/indicator/' +
      id +
      '?date=' +
      first +
      ':' +
      year +
      '&per_page=10000&format=json',
  },
];
async function load(d: Definition): Promise<History> {
  const name = '.cache/' + d.key + (d.by ? '.csv' : '.json');
  if (!existsSync(name)) {
    const url = d.by
      ? owid + d.key + '.csv'
      : 'https://api.worldbank.org/v2/country/all/indicator/' +
        d.key +
        '?date=' +
        first +
        ':' +
        year +
        '&per_page=10000&format=json';
    const r = await fetch(url);
    if (!r.ok) throw Error(url + ' ' + r.status);
    writeFileSync(name, await r.text());
  }
  const raw = readFileSync(name, 'utf8');
  const history: History = {};
  function put(iso: string, y: number, value: number | null) {
    const code = country.get(iso);
    if (!code || y < first || y > year || value == null || !Number.isFinite(value)) return;
    history[code] ??= Array(year - first + 1).fill(null);
    history[code][y - first] = Number(value.toPrecision(7));
  }
  if (d.by) {
    const [headers, ...rows] = raw.trim().split(/\r?\n/);
    const idx = d.column ? headers.split(',').indexOf(d.column) : 3;
    if (idx < 3) throw Error('Unknown column ' + d.column);
    // The entity name can contain commas. Anchor the remaining fields on the ISO code.
    for (const row of rows) {
      const match = row.match(/,([A-Z]{3}),(\d{4}),(.+)$/);
      if (!match) continue;
      const val = match[3].split(',')[idx - 3];
      if (val) put(match[1], Number(match[2]), Number(val));
    }
  } else {
    const [info, rows] = JSON.parse(raw);
    if (info.pages !== 1) throw Error('Incomplete series ' + d.key);
    for (const r of rows) put(r.countryiso3code, Number(r.date), r.value);
  }
  return history;
}

// FAO country area can include coastal waters. Use the inland series directly.
async function inland(): Promise<History> {
  const file = '.cache/landuse.zip';
  if (!existsSync(file)) {
    const res = await fetch('https://bulks-faostat.fao.org/production/Inputs_LandUse_E_All_Data.zip');
    if (!res.ok) throw Error('Land use download failed');
    writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
  }
  const data = unzipSync(readFileSync(file))['Inputs_LandUse_E_All_Data_NOFLAG.csv'];
  const rows: Record<string, string>[] = parse(Buffer.from(data), { columns: true, bom: true });
  const land: Record<string, number> = {},
    water: Record<string, number> = {};
  for (const r of rows) {
    const c = iso.numericToAlpha2(r['Area Code (M49)'].replace("'", ''));
    if (!c || !places[c] || r.Element !== 'Area' || !r['Y' + year]) continue;
    if (r.Item === 'Land area') land[c] = Number(r['Y' + year]);
    if (r.Item === 'Inland waters') water[c] = Number(r['Y' + year]);
  }
  const result: History = {};
  for (const [c, w] of Object.entries(water))
    if (land[c]) result[c] = [Number(((100 * w) / (land[c] + w)).toFixed(4))];
  return result;
}

// Keep the catalog reproducible between builds. Runtime play shuffles these rounds.
function sampler(id: string) {
  let s = Array.from(id).reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 1);
  return function shuffle<T>(list: T[]) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((s / 4294967296) * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
}
const topics: Topic[] = [];
for (const d of definitions) {
  const { id, category, name, unit, question, note } = d;
  const shuffle = sampler(id);
  const history = id === 'water' ? await inland() : await load(d);
  const sources = d.by ? [{ label: d.by, url: owid + d.key }] : bank(d.key);
  if (id === 'water') {
    sources.splice(0, sources.length, {
      label: 'FAOSTAT · Land use',
      url: 'https://www.fao.org/faostat/en/#data/RL',
    });
  }
  const values = Object.fromEntries(
    Object.entries(history)
      .flatMap(([c, h]) => (h.at(-1) != null ? [[c, h.at(-1)!] as const] : []))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  );
  const sorted = Object.keys(values);
  const positive = sorted.filter((c) => values[c] > 0);
  if (positive.length < 16) throw Error('Too few observations for ' + id);
  const topic: Topic = {
    id,
    category,
    name,
    unit,
    question,
    note,
    year,
    sources,
    values,
    line: [],
    rank: [],
    duel: [],
    group: [],
  };
  // Use a recognizable pool for commodities and skewed quantities. Don't ask
  // players to distinguish near-equal answers or rank missing observations.
  const pool = ['tonnes', 'US$', 'TWh', 'applications', 'passengers', 'flights'].includes(unit)
    ? positive.slice(0, 48)
    : positive;
  const clear = (a: string, b: string) =>
    Math.abs(values[a] - values[b]) > Math.max(values[a], values[b]) * (unit === 'years' ? 0.018 : 0.05);
  const mapped = pool.filter((c) => {
    const [x, y, r, b] = atlas[c].bounds;
    return (r - x) * (b - y) > 440;
  });
  const seen = new Set<string>();
  for (let attempt = 0; attempt < 500 && topic.rank.length < 5; attempt++) {
    const group: string[] = [];
    for (const code of shuffle(pool)) {
      if (group.every((a) => clear(a, code))) group.push(code);
      if (group.length === 5) break;
    }
    const key = [...group].sort().join('');
    if (
      group.length !== 5 ||
      seen.has(key) ||
      group.every((c, i) => !i || values[c] < values[group[i - 1]])
    )
      continue;
    topic.rank.push(group);
    seen.add(key);
  }
  for (let attempt = 0; attempt < 500 && topic.duel.length < 3; attempt++) {
    const pairs: string[][] = [];
    const available = shuffle(mapped);
    while (available.length > 1 && pairs.length < 3) {
      const a = available.pop()!;
      const i = available.findIndex((b) => clear(a, b) && !seen.has([a, b].sort().join('')));
      if (i === -1) continue;
      const b = available.splice(i, 1)[0];
      pairs.push([a, b]);
      seen.add([a, b].sort().join(''));
    }
    if (pairs.length === 3) topic.duel.push(pairs);
  }
  if (!d.snapshot) {
    const full = positive.filter(
      (c) => history[c].every((n) => n != null) && (id !== 'urban' || values[c] < 99),
    );
    // Pick a prominent line with four named reference countries. Keep each
    // target visible even in series where a single country dwarfs the rest.
    for (const target of full.slice(0, 3)) {
      const lower = full.filter((c) => values[c] < values[target] && values[c] > 0.03 * values[target]);
      const rest = lower.filter((_, i) => i % Math.max(1, Math.floor(lower.length / 16)) === 0);
      if (rest.length < 4) continue;
      topic.line.push([
        target,
        ...[0, 1, 2, 3].map((i) => rest[Math.floor((i * Math.min(10, rest.length)) / 4)]),
      ]);
    }
    if (topic.line.length) writeFileSync(out + id + '-history.json', JSON.stringify(history));
  }
  topics.push(topic);
}
const entries: Entry[] = [];
for (const t of topics) {
  const top8 = Object.keys(t.values).slice(0, 8);
  const shuffle = sampler(t.id + 'group');
  const ninth = Object.keys(t.values)[8];
  const alt = topics.filter(
    (other) =>
      other.id !== t.id &&
      top8.filter((c) => Object.keys(other.values).slice(0, 8).includes(c)).length < 5,
  );
  if (t.values[top8[7]] > t.values[ninth] && !definitions.find((d) => d.id === t.id)?.skipGroup) {
    const options = shuffle([
      t.name,
      ...shuffle(alt)
        .slice(0, 3)
        .map((k) => k.name),
    ]);
    t.group.push({ countries: shuffle(top8), options });
  }
  const counts = {
    line: t.line.length,
    rank: t.rank.length,
    duel: t.duel.length,
    group: t.group.length,
  };
  entries.push({ id: t.id, category: t.category, counts });
  if (!counts.rank || !counts.duel) throw Error(t.id + ' has too few rounds');
  writeFileSync(out + t.id + '.json', JSON.stringify(t));
}
writeFileSync('src/catalog.json', JSON.stringify(entries));
for (const m of ['line', 'rank', 'duel', 'group'] as const)
  console.log(
    m,
    entries.reduce((total, e) => total + e.counts[m], 0),
  );
