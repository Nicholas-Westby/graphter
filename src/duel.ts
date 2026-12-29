import {
  $,
  game,
  icon,
  flag,
  name,
  heading,
  value,
  play,
  focusHeading,
  gap,
  reveal,
  say,
  type Context,
} from './ui.ts';
import type { Atlas } from './model.ts';
import { world } from './map.ts';

export function start(ctx: Context, atlas: Atlas) {
  const { topic: t, index } = ctx;
  const pairs = t.duel[index];
  const picks: string[] = [];
  const better = ([a, b]: string[]) => (t.values[a] > t.values[b] ? a : b);
  const score = () => picks.filter((c, i) => better(pairs[i]) === c).length;
  function results() {
    const rows = pairs
      .map((pair, i) => {
        const high = better(pair),
          low = pair.find((c) => c !== high)!;
        const right = picks[i] === high;
        return `<li><span class="pair-status ${right ? 'yes' : ''}">${icon(
          right ? 'check' : 'x',
          18,
        )}Pair ${i + 1}</span><div><strong>${name(high)} · ${value(
          t.values[high],
          t.unit,
        )}</strong><span>${name(low)} · ${value(
          t.values[low],
          t.unit,
        )}</span></div><span>Your pick was ${name(picks[i])}.</span></li>`;
      })
      .join('');
    const all = pairs.flat().sort((a, b) => t.values[b] - t.values[a]);
    const differences = pairs.map(([a, b]) => Math.abs(t.values[a] - t.values[b]));
    const closest = differences.indexOf(Math.min(...differences));
    const [a, b] = pairs[closest];
    const summary = `The closest call was pair ${closest + 1}. Only ${gap(t, a, b)} separated ${name(
      a,
    )} and ${name(b)}. Among all six, ${name(all[0])} came first at ${value(
      t.values[all[0]],
      t.unit,
    )}, while ${name(all[5])} came last at ${value(t.values[all[5]], t.unit)}.`;
    reveal(ctx, {
      win: score() === 3,
      quiet: score() !== 3,
      message: score() === 3 ? 'Perfect sweep!' : 'Map duel complete',
      title: `${score()} of 3 pairs correct`,
      detail: `<h2>${t.name} · ${t.year}</h2><ol class="pairs">${rows}</ol>`,
      summary,
      map: true,
    });
  }
  function show(i: number) {
    const pair = pairs[i];
    game.innerHTML =
      `${heading(
        `Which country ${t.question}?`,
        `Compare the maps and choose the higher value for <strong>${t.year}</strong>.`,
      )}<div class="duel-head"><span>Pair ${i + 1} of 3</span><div>${pairs
        .map(
          (p, j) =>
            `<i class="${
              j === i ? 'live' : j < i ? (better(p) === picks[j] ? 'hit' : 'miss') : ''
            }"></i>`,
        )
        .join('')}</div></div>` +
      `<div class="duels">${pair
        .map(
          (c, j) =>
            `<div class="duel"><div class="map area-${j}" role="group" aria-label="Explore ${name(
              c,
            )}"></div><button class="pick" data-pick="${c}">${flag(c)}${name(c)}</button></div>`,
        )
        .join('')}</div>` +
      `<div id="pair-info"><p class="guide">${icon(
        'tap',
        17,
      )}Drag to explore or use the arrow keys. Select a country below its map.</p></div>`;
    const maps = pair.map((c, j) => world($(`.area-${j}`), atlas, { focus: c }, ctx.signal));
    let locked = false;
    for (const c of pair)
      $(`[data-pick="${c}"]`).onclick = () => {
        if (locked) return;
        locked = true;
        picks.push(c);
        const win = better(pair) === c;
        play(win ? 'cheer' : 'oops');
        for (const country of pair) {
          const btn = $<HTMLButtonElement>(`[data-pick="${country}"]`);
          btn.disabled = true;
          btn.classList.add(country === better(pair) ? 'win' : 'lose');
          btn.innerHTML = `<span>${icon(country === better(pair) ? 'check' : 'x', 17)}${name(
            country,
          )}</span><strong>${value(t.values[country], t.unit)}</strong>`;
        }
        const text = `${(win ? 'Correct! ' : 'Good try! ') + name(better(pair))} had the higher value.`;
        $('#pair-info').innerHTML = `<div class="actions"><strong>${
          text
        }</strong><button id="pair-next" class="primary">${i < 2 ? 'Next pair' : 'See results'}${icon(
          'go',
        )}</button></div>`;
        say(text);
        $('#pair-next').focus({ preventScroll: true });
        $('#pair-next').onclick = () => {
          maps.forEach((map) => map.disconnect());
          if (i === 2) results();
          else {
            show(i + 1);
            focusHeading();
          }
        };
      };
  }
  show(0);
}
