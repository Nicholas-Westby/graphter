import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { count, entries, Deck } from '../src/deck.ts';
import { modes, categories, type Topic, type Atlas, type History, type Places } from '../src/model.ts';

const json = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8'));
const places: Places = json('src/places.json');
const atlas: Atlas = json('public/atlas.json');
const topics = entries.map((e) => json<Topic>('public/data/' + e.id + '.json'));
const names = new Set(topics.map((t) => t.name));
const filters = { modes: [...modes], categories: [...categories] };

test('all countries have map paths, names and distinct ISO codes', () => {
  assert.equal(Object.keys(places).length, 195);
  for (const id of ['AU', 'CA', 'BR', 'US', 'CN', 'RU', 'IN']) {
    const [l, t, r, b] = atlas[id].bounds;
    assert.ok((r - l) * (b - t) > 40000, id + ' mainland must be present');
  }
  assert.equal(new Set(Object.values(places).map((p) => p[1])).size, 195);
  for (const [c, p] of Object.entries(places)) {
    assert.ok(p.every(Boolean) && atlas[c].path.startsWith('M'), c);
    assert.doesNotMatch(atlas[c].path, /l[^M]*\d{4}/, 'unexpected date line crossing in ' + c);
  }
});
test('catalog and data budgets grow by small independent files', () => {
  assert.equal(topics.length, names.size);
  assert.ok(count(filters) >= 500);
  assert.ok(gzipSync(readFileSync('src/catalog.json')).length < 8000);
  assert.ok(statSync('public/atlas.json').size < 110000);
  const wanted = topics.flatMap((t) =>
    t.line.length ? [t.id + '.json', t.id + '-history.json'] : [t.id + '.json'],
  );
  assert.deepEqual(readdirSync('public/data').sort(), wanted.sort());
  for (const file of wanted)
    assert.ok(statSync('public/data/' + file).size < (file.includes('history') ? 65000 : 10000), file);
});
test('cycling the deck consumes every distinct round exactly once', () => {
  const deck = new Deck();
  const seen = new Set();
  const total = count(filters);
  for (let i = 0; i < total; i++) seen.add(JSON.stringify(deck.next(filters)));
  assert.equal(seen.size, total);
  assert.ok(seen.has(JSON.stringify(deck.next(filters))));
  for (const mode of modes)
    for (const category of categories) {
      const f = { modes: [mode], categories: [category] };
      const round = deck.next(f);
      assert.equal(round.mode, mode);
      assert.equal(topics.find((t) => t.id === round.id)?.category, category);
    }
  assert.throws(() => deck.next({ categories: [], modes: [] }));
});
for (const [i, t] of topics.entries()) {
  test(t.id + ' rounds have consistent answers, sources and units', () => {
    assert.equal(t.id, entries[i].id);
    assert.ok(
      t.note.length >= 90 && t.name && t.unit && t.question && !t.question.includes('undefined'),
    );
    assert.ok(t.sources.length > 0);
    for (const s of t.sources) assert.ok(s.label && new URL(s.url).protocol === 'https:');
    for (const m of modes) assert.equal(t[m].length, entries[i].counts[m]);
    const sorted = Object.keys(t.values).sort((a, b) => t.values[b] - t.values[a]);
    for (const c of sorted) {
      assert.ok(places[c] && Number.isFinite(t.values[c]) && t.values[c] >= 0);
      if (t.unit === '%') assert.ok(t.values[c] <= 100.01);
    }
    const series: History = t.line.length ? json('public/data/' + t.id + '-history.json') : {};
    for (const row of t.line) {
      assert.equal(new Set(row).size, 5);
      for (const c of row) {
        assert.equal(series[c].length, t.year - 2000 + 1);
        assert.ok(series[c].every(Number.isFinite));
        assert.equal(series[c].at(-1), t.values[c]);
      }
      assert.ok(row.slice(1).every((c) => t.values[c] < t.values[row[0]]));
    }
    const sets = new Set();
    for (const group of t.rank) {
      assert.equal(new Set(group).size, 5);
      assert.ok(group.every((c) => places[c] && t.values[c] > 0));
      assert.equal(new Set(group.map((c) => t.values[c].toPrecision(4))).size, 5);
      assert.ok(group.some((c, i) => i > 0 && t.values[c] > t.values[group[i - 1]]));
      sets.add([...group].sort().join());
    }
    assert.equal(sets.size, t.rank.length);
    const pairs = new Set();
    for (const d of t.duel) {
      assert.equal(d.length, 3);
      assert.equal(new Set(d.flat()).size, 6);
      for (const [a, b] of d) {
        assert.ok(t.values[a] > 0 && t.values[b] > 0);
        assert.notEqual(t.values[a].toPrecision(4), t.values[b].toPrecision(4));
        pairs.add([a, b].sort().join());
      }
    }
    assert.equal(pairs.size, t.duel.length * 3);
    for (const group of t.group) {
      assert.deepEqual([...group.countries].sort(), sorted.slice(0, 8).sort());
      assert.ok(t.values[sorted[7]] > t.values[sorted[8]]);
      assert.equal(new Set(group.options).size, 4);
      assert.ok(group.options.every((o) => names.has(o)) && group.options.includes(t.name));
      for (const option of group.options.filter((o) => o !== t.name)) {
        const alternative = topics.find((k) => k.name === option)!;
        assert.ok(group.countries.some((c) => !Object.keys(alternative.values).slice(0, 8).includes(c)));
      }
    }
  });
}
