import type { Atlas } from './model.ts';
import {
  $,
  game,
  name,
  flag,
  byValue,
  icon,
  value,
  gap,
  heading,
  play,
  focusHeading,
  say,
  reveal,
  type Context,
} from './ui.ts';
import { world } from './map.ts';
import { picker, inputHtml } from './picker.ts';

export function start(ctx: Context, atlas: Atlas) {
  const { topic: t, index } = ctx;
  const { countries, options } = t.group[index];
  const found = countries.slice(0, 3),
    wrong: string[] = [];
  let complete = false;
  game.innerHTML = `${heading(
    'What do these countries share?',
    `Pick more countries on the map or enter their names. Find the top eight for ${t.year}.`,
  )}<div class="map world" role="group" aria-label="Find countries on the map"></div><div class="tools"><strong id="progress"></strong><button id="hint">${icon(
    'hint',
    18,
  )}Hint</button><button id="give">${icon('flag', 17)}Give up</button></div><div class="tags"></div>${
    inputHtml
  }`;
  const map = world($('.map'), atlas, { pick: guess }, ctx.signal);
  found.forEach((c) => map.mark(c, 'seed'));
  function tags() {
    $('.tags').innerHTML =
      found.map((c) => `<span class="tag yes">${icon('check', 15)}${name(c)}</span>`).join('') +
      wrong.map((c) => `<span class="tag no">${icon('x', 15)}${name(c)}</span>`).join('');
    $('#progress').textContent = `${found.length} of 8 found`;
  }
  function guess(c: string, hint = false) {
    if (complete) return;
    const feedback = $('#feedback');
    if (found.includes(c) || wrong.includes(c)) {
      feedback.textContent = `${name(c)} is already marked.`;
      return;
    }
    if (countries.includes(c)) {
      found.push(c);
      map.mark(c, hint ? 'seed' : 'found');
      feedback.textContent = `${(hint ? 'Hint added. ' : 'That’s a match! ') + name(c)}. ${found.length} of 8 found.`;
      if (!hint) play('cheer');
    } else {
      wrong.push(c);
      map.mark(c, 'miss');
      feedback.textContent = `${name(c)} isn’t in this group. Try another country.`;
      play('oops');
    }
    tags();
    if (found.length === 8) choose();
  }
  function choose() {
    complete = true;
    for (const c of countries) if (!found.includes(c)) map.mark(c, 'seed');
    map.disconnect();
    game.innerHTML =
      `${heading(
        'What connects these countries?',
        `Which measure put these eight at the top in ${t.year}?`,
      )}<div class="map world" role="group" aria-label="All eight countries"></div><div class="tags">${countries
        .map((c) => `<span class="tag yes">${name(c)}</span>`)
        .join('')}</div>` +
      `<div class="options">${options
        .map(
          (opt, i) =>
            `<button data-option="${i}"><span>${String.fromCharCode(65 + i)}</span>${opt}</button>`,
        )
        .join('')}</div>`;
    const resultMap = world($('.map'), atlas, {}, ctx.signal);
    countries.forEach((c) => resultMap.mark(c, 'seed'));
    focusHeading();
    say('All eight countries revealed. Choose the connection.');
    options.forEach(
      (o, i) =>
        ($(`[data-option="${i}"]`).onclick = () => {
          resultMap.disconnect();
          const sorted = byValue(t, countries);
          const win = o === t.name;
          const detail = `<ol class="leaders">${sorted
            .map(
              (c, j) =>
                `<li><b>${j + 1}</b>${flag(c)}<strong>${name(c)}</strong><span>${value(
                  t.values[c],
                  t.unit,
                )}</span></li>`,
            )
            .join('')}</ol>`;
          const ninth = byValue(t, Object.keys(t.values))[8];
          const summary = `These eight led the ${
            Object.keys(t.values).length
          } countries with a reported value in this dataset in ${t.year}. ${name(
            sorted[0],
          )} came first at ${value(t.values[sorted[0]], t.unit)}. ${name(
            ninth,
          )} came closest to joining the group, finishing ${gap(t, ninth, sorted[7])} behind ${name(
            sorted[7],
          )}.`;
          reveal(ctx, {
            win,
            title: t.name,
            message: win ? 'You found the connection!' : `You picked ${o}`,
            detail,
            summary,
            map: true,
          });
        }),
    );
  }
  tags();
  picker(guess);
  $('#hint').onclick = () =>
    guess(
      countries.find((c) => !found.includes(c))!,
      true,
    );
  $('#give').onclick = choose;
}
