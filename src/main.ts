import {
  categories,
  modes,
  type Round,
  type Mode,
  type Category,
  type Topic,
  type History,
  type Atlas,
} from './model.ts';
import { Deck, count, entries, type Filters } from './deck.ts';
import {
  $,
  game,
  mountBar,
  focusHeading,
  icon,
  modeNames,
  dialog,
  modal,
  say,
  type Context,
} from './ui.ts';

const deck = new Deck();
const all = { modes: [...modes], categories: [...categories] };
const key = 'graphter.filters.1';
function preferences(): Filters {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (Array.isArray(saved?.modes) && Array.isArray(saved?.categories)) {
      const selection = {
        modes: modes.filter((m) => saved.modes.includes(m)),
        categories: categories.filter((c) => saved.categories.includes(c)),
      };
      if (count(selection)) return selection;
    }
  } catch {
    /* Storage can be disabled. */
  }
  return all;
}
let filters = preferences();
let round = 0;
let current: Round;
let controller: AbortController;
async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`./${path}.json`, { signal });
  if (!response.ok) throw Error(`Could not load ${path}`);
  return response.json();
}
function next() {
  current = deck.next(filters);
  round++;
  void load(current);
}
async function load({ mode, id, index }: Round) {
  controller?.abort();
  controller = new AbortController();
  const signal = controller.signal;
  const path = `data/${id}`;
  mountBar(round, mode, next);
  say('');
  game.setAttribute('aria-busy', 'true');
  game.innerHTML = '<div class="pending" role="status">Loading a round…</div>';
  try {
    // Start all the resources for this mode in parallel. No prefetch of other packs.
    const context = get<Topic>(path, signal).then((topic): Context => ({ topic, index, next, signal }));
    if (mode === 'line') {
      const [module, ctx, history] = await Promise.all([
        import('./line.ts'),
        context,
        get<History>(`${path}-history`, signal),
      ]);
      if (!signal.aborted) module.start(ctx, history);
    } else if (mode === 'rank') {
      const [module, ctx] = await Promise.all([import('./rank.ts'), context]);
      if (!signal.aborted) module.start(ctx);
    } else {
      const [module, ctx, atlas] = await Promise.all([
        mode === 'duel' ? import('./duel.ts') : import('./group.ts'),
        context,
        get<Atlas>('atlas', signal),
      ]);
      if (!signal.aborted) module.start(ctx, atlas);
    }
    if (!signal.aborted && round > 1 && !modal.open) focusHeading();
  } catch (e) {
    if (signal.aborted) return;
    console.error(e);
    game.innerHTML = `<h1>We couldn’t load this round</h1><p role="alert">Check your connection and try again.</p><button class="primary" id="retry">${icon(
      'retry',
    )}Try again</button>`;
    $('#retry').onclick = () => void load(current);
  } finally {
    if (!signal.aborted) game.removeAttribute('aria-busy');
  }
}

const rules: Record<Mode, string> = {
  line: 'Name the country behind the line marked with a question mark. You get five guesses. A wrong guess adds a dashed comparison line when data is available.',
  rank: 'Arrange five countries from highest to lowest. Drag the handles, tap the arrows or press Alt and an arrow key on a row control. Then check the order.',
  duel: 'Pick the country with the higher value in three pairs. Explore each map by dragging or using the arrow keys. Zoom with + and −. Home resets the view.',
  group:
    'Find the eight countries that lead a hidden measure. Use the map or enter a name. A hint adds a match. Reveal the set when you’re ready to guess the connection.',
};
const help = $('#help');
help.innerHTML = `${icon('help', 21)}<span>How to play</span>`;
help.onclick = () =>
  dialog(
    'How to play',
    `<p>Play solo or share your screen and take guesses together. One person enters the answers. Skip a round any time.</p><div class="rules">${modes
      .map((m) => `<section><h3>${icon(m)}${modeNames[m]}</h3><p>${rules[m]}</p></section>`)
      .join(
        '',
      )}</div><p class="footnote">Rounds use 2023 data, with trends since 2000. Rankings cover countries with reported values in this edition. Values are rounded for display. Only game filters are saved on this device.</p><a href="./credits.txt" target="_blank" rel="noopener">Data and credits ${icon(
      'external',
      15,
    )}</a>`,
  );
const themes = ['system', 'light', 'dark'] as const;
let theme: (typeof themes)[number] = 'system';
function themesButton() {
  const btn = $('#theme');
  btn.innerHTML = icon(theme, 22);
  btn.title = `Theme · ${theme}`;
  btn.setAttribute('aria-label', `Change theme, currently ${theme}`);
  btn.onclick = () => {
    dialog(
      'Theme',
      `<div class="themes">${themes
        .map(
          (t) =>
            `<button data-theme-choice="${t}" aria-pressed="${theme === t}">${icon(
              t,
              23,
            )}${t[0].toUpperCase()}${t.slice(1)}${theme === t ? icon('check', 18) : ''}</button>`,
        )
        .join('')}</div>`,
    );
    for (const t of themes)
      $(`[data-theme-choice="${t}"]`).onclick = () => {
        theme = t;
        document.documentElement.dataset.theme = t;
        themesButton();
        modal.close();
      };
  };
}
function filterButton() {
  const active = count(filters) !== count(all);
  $('#filters').innerHTML =
    `${icon('filters', 19)}<span>Game filters</span>${active ? '<i aria-hidden="true"></i>' : ''}`;
  $('#filters').title = active ? 'Game filters active' : 'Game filters';
}
function showFilters() {
  const option = (v: Mode | Category, mode: boolean) => {
    const on = mode ? filters.modes.includes(v as Mode) : filters.categories.includes(v as Category);
    return `<label><input type="checkbox" name="${mode ? 'mode' : 'topic'}" value="${v}" ${
      on ? 'checked' : ''
    }>${mode ? icon(v as Mode) + modeNames[v as Mode] : v}</label>`;
  };
  dialog(
    'Game filters',
    `<form><fieldset><legend>Game modes</legend><div class="choices">${modes
      .map((m) => option(m, true))
      .join('')}</div></fieldset><fieldset><legend>Topics</legend><div class="choices">${categories
      .map((c) => option(c, false))
      .join(
        '',
      )}</div></fieldset><p id="count" role="status"></p><div class="actions"><button type="button" class="plain" id="all">Select all</button><button class="primary" type="submit">Apply filters ${icon(
      'check',
    )}</button></div></form>`,
  );
  const form = $<HTMLFormElement>('form', modal);
  const update = () => {
    const data = new FormData(form);
    const selected = {
      modes: data.getAll('mode') as Mode[],
      categories: data.getAll('topic') as Category[],
    };
    const n = count(selected);
    $('#count').textContent = n ? `${n} rounds available` : 'Select at least one game mode and topic.';
    $<HTMLButtonElement>('button[type=submit]', form).disabled = !n;
    return selected;
  };
  form.onchange = update;
  $('#all').onclick = () => {
    form.querySelectorAll('input').forEach((el) => {
      el.checked = true;
    });
    update();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const selection = update();
    if (!count(selection)) return;
    filters = selection;
    try {
      localStorage.setItem(key, JSON.stringify(filters));
    } catch {
      say('Filters applied for this session.');
    }
    modal.close();
    filterButton();
    if (
      !filters.modes.includes(current.mode) ||
      !filters.categories.includes(entries.find((e) => e.id === current.id)!.category)
    )
      next();
  };
  update();
}

$('#filters').onclick = showFilters;
themesButton();
filterButton();
next();
