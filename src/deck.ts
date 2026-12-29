import catalog from './catalog.json';
import { modes, type Category, type Entry, type Mode, type Round } from './model.ts';
export interface Filters {
  modes: Mode[];
  categories: Category[];
}
export const entries = catalog as Entry[];

export function count(filters: Filters) {
  return entries.reduce(
    (total, e) =>
      total +
      (filters.categories.includes(e.category) ? filters.modes.reduce((n, m) => n + e.counts[m], 0) : 0),
    0,
  );
}
const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

// Select a format first so the smaller pools still get a turn. The index
// has one entry per topic. Never fetch a pack just to find a random round.
export class Deck {
  private played = new Set<string>();
  private last?: Round;
  next(filters: Filters): Round {
    if (!count(filters)) throw Error('No rounds for the selected filters');
    const options = new Map<Mode, Round[]>();
    for (const mode of modes) {
      if (!filters.modes.includes(mode)) continue;
      for (const { id, counts, category } of entries) {
        if (!filters.categories.includes(category)) continue;
        for (let index = 0; index < counts[mode]; index++) {
          if (this.played.has([mode, id, index].join('/'))) continue;
          if (!options.has(mode)) options.set(mode, []);
          options.get(mode)!.push({ id, mode, index });
        }
      }
    }
    if (!options.size) {
      this.played.clear();
      return this.next(filters);
    }
    const pool = pick([...options.values()]);
    const fresh = pool.filter((r) => r.id !== this.last?.id);
    const round = pick(fresh.length ? fresh : pool);
    this.played.add([round.mode, round.id, round.index].join('/'));
    this.last = round;
    return round;
  }
}
