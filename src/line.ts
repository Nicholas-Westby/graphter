import type { History } from './model.ts';
import {
  $,
  game,
  icon,
  heading,
  name,
  flag,
  number,
  value,
  places,
  sentenceCase,
  gap,
  play,
  reveal,
  dialog,
  type Context,
} from './ui.ts';
import { picker, inputHtml } from './picker.ts';

const first = 2000;
const colors = ['var(--accent)', 'var(--line-2)', 'var(--line-3)', 'var(--line-4)', 'var(--line-5)'];
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 }).format;

export function start(ctx: Context, history: History) {
  const { topic: t, index, signal } = ctx;
  const lines = t.line[index];
  const [answer, ...references] = lines;
  const wrong: string[] = [];
  let hint = 0,
    solved = false;
  const target = () => (solved ? name(answer) : 'Mystery country');
  const label = (c: string) => (c === answer ? target() : name(c));
  const chart = `<div class="chart-head"><span><strong>${t.name}</strong> <span>(${
    t.unit
  })</span></span><button id="table">${icon(
    'table',
    16,
  )}Data table</button></div><div class="plot"></div><div class="legend"></div>`;
  game.innerHTML = `${
    heading(
      'Which country is <em>highlighted</em>?',
      'Identify the line marked with a question mark. Use the four named countries as clues.',
    ) + chart
  }<div class="tools"><div class="lives"></div><button id="hint">${icon(
    'hint',
    18,
  )}Hint</button><button id="give">${icon(
    'flag',
    17,
  )}Give up</button></div><div class="clue" role="status"></div>${inputHtml}`;
  let observer: ResizeObserver;
  const series = () => [...lines, ...wrong.filter((c) => history[c]?.some((v) => v != null))];

  function draw() {
    const el = $('.plot');
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const sets = series();
    const data = sets.flatMap((c) => history[c]).filter((v) => v != null);
    const step = (Math.max(...data) - Math.min(...data)) / 4 || 1;
    const base = 10 ** Math.floor(Math.log10(step));
    const tick = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * base >= step) ?? 10) * base;
    const min = Math.max(0, Math.floor(Math.min(...data) / tick) * tick);
    const max = Math.ceil(Math.max(...data) / tick) * tick;
    const unit = t.unit === '%' ? '%' : '';
    const left = Math.max(...[min, max, min + tick].map((n) => (short(n) + unit).length)) * 7.5 + 15;
    const right = w - 26,
      top = 20,
      bottom = h - 31;
    const years = t.year - first;
    const x = (i: number) => left + ((right - left) * i) / years;
    const y = (v: number) => bottom - ((bottom - top) * (v - min)) / (max - min || 1);
    let svg = `<svg width="100%" height="100%" role="img" aria-label="Line chart of ${t.name} from ${
      first
    } to ${t.year}. ${target()} ends at ${value(
      t.values[answer],
      t.unit,
    )}. Use Data table to explore all values."><defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".17"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".015"/></linearGradient></defs>`;
    for (let i = 0; i <= Math.round((max - min) / tick); i++) {
      const v = min + i * tick;
      svg += `<path d="M${left} ${y(v)}H${right + 4}" stroke="var(--grid)" ${
        i ? 'stroke-dasharray="4 5"' : ''
      }/><text x="${left - 12}" y="${y(v) + 4}" text-anchor="end">${short(v)}${unit}</text>`;
    }
    for (const i of w < 500 ? [0, 8, 16, years] : [0, 5, 10, 15, 20, years]) {
      svg += `<text x="${x(i)}" y="${h - 6}" text-anchor="middle">${i + first}</text>`;
    }
    function path(c: string) {
      return history[c]
        .map((v, i) => (v == null ? '' : `${(history[c][i - 1] == null ? 'M' : 'L') + x(i)} ${y(v)}`))
        .join('');
    }
    svg += `<path d="${path(answer)}V${bottom}H${left}Z" fill="url(#shade)"/>`;
    for (const c of [...sets.slice(1), answer]) {
      const main = c === answer,
        miss = wrong.includes(c),
        color = colors[lines.indexOf(c)] ?? 'var(--bad)';
      svg += `<path d="${path(c)}" stroke="${color}" stroke-width="${
        main ? 4 : miss ? 3 : 2.5
      }" stroke-linecap="round" stroke-linejoin="round" fill="none" ${
        miss ? 'stroke-dasharray="6 5"' : ''
      }/>`;
      if (miss) {
        history[c].forEach((v, i, row) => {
          if (v != null && row[i - 1] == null && row[i + 1] == null)
            svg += `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="var(--bad)"/>`;
        });
      }
      if (t.values[c] != null) {
        svg += `<circle cx="${right}" cy="${y(t.values[c])}" r="${main ? 14 : 4}" fill="${
          color
        }" stroke="var(--card)" stroke-width="2"/>`;
        if (main)
          svg += `<text class="question" text-anchor="middle" x="${right}" y="${y(t.values[c]) + 6}">${
            solved ? '✓' : '?'
          }</text>`;
      }
    }
    el.innerHTML = `${
      svg
    }<path id="guide" stroke="var(--muted)" stroke-dasharray="3 3"/></svg><div class="tip" aria-hidden="true" hidden></div>`;
    const tip = $('.tip', el),
      guide = $('#guide', el);
    let previewYear: number | undefined;
    el.onpointermove = (e) => {
      const i = Math.max(
        0,
        Math.min(
          years,
          Math.round(((e.clientX - el.getBoundingClientRect().left - left) * years) / (right - left)),
        ),
      );
      if (i === previewYear) return;
      previewYear = i;
      guide.setAttribute('d', `M${x(i)} ${top}V${bottom}`);
      tip.innerHTML = `<b>${first + i}</b>${sets
        .map(
          (c) =>
            `<div><span>${label(c)}</span> <strong>${
              history[c][i] == null ? '—' : short(history[c][i]!) + unit
            }</strong></div>`,
        )
        .join('')}`;
      tip.hidden = false;
      tip.style.left = `${Math.max(
        0,
        x(i) > w / 2 ? x(i) - tip.offsetWidth - 8 : Math.min(x(i) + 8, w - tip.offsetWidth),
      )}px`;
    };
    el.onpointerleave = () => {
      tip.hidden = true;
      previewYear = undefined;
      guide.removeAttribute('d');
    };
  }
  function update() {
    $('.legend').innerHTML = series()
      .map(
        (c, i) =>
          `<span style="--key:${colors[i] ?? 'var(--bad)'}" class="${i > 4 ? 'miss' : ''}">${label(
            c,
          )}</span>`,
      )
      .join('');
    for (const code of wrong.filter((c) => !history[c])) {
      $('.legend').insertAdjacentHTML(
        'beforeend',
        `<span class="unreported">${icon('x', 14)}${name(code)} (no data)</span>`,
      );
    }
    if (!solved) {
      const left = 5 - wrong.length;
      $('.lives').innerHTML = `<span aria-hidden="true">${Array.from(
        { length: 5 },
        (_, i) => `<i class="${i >= left ? 'lost' : ''}">${icon('heart', 19)}</i>`,
      ).join('')}</span>${left} ${left === 1 ? 'guess' : 'guesses'} left`;
    }
    draw();
  }
  function mount() {
    $('#table').onclick = () => {
      const countries = series();
      dialog(
        t.name,
        `<p>${t.unit} · ${first}–${
          t.year
        }</p><div class="table" tabindex="0" role="region" aria-label="Scrollable values"><table><caption class="sr">${
          t.name
        } in ${t.unit}</caption><thead><tr><th scope="col">Year</th>${countries
          .map((c) => `<th scope="col">${label(c)}</th>`)
          .join('')}</tr></thead><tbody>${history[answer]
          .map(
            (_, i) =>
              `<tr><th scope="row">${first + i}</th>${countries
                .map((c) => `<td>${history[c][i] == null ? '—' : number(history[c][i]!)}</td>`)
                .join('')}</tr>`,
          )
          .join('')}</tbody></table></div>`,
      );
    };
    observer = new ResizeObserver(draw);
    observer.observe($('.plot'));
    update();
  }
  function finish(win: boolean, give = false) {
    solved = true;
    observer.disconnect();
    const latest = t.values[answer],
      start = history[answer][0]!;
    const peak = Math.max(...(history[answer] as number[])),
      peakYear = first + history[answer].indexOf(peak);
    const trend = latest > start ? 'rose' : latest < start ? 'fell' : 'went';
    const peakText =
      latest === peak
        ? 'That was the highest value in the series.'
        : `The peak was ${value(peak, t.unit)} in ${peakYear}.`;
    const summary = `In ${name(answer)}, ${sentenceCase(t)} ${trend} from ${value(start, t.unit)} in ${
      first
    } to ${value(latest, t.unit)} in ${t.year}. ${
      peakText
    } At the end of the period, the gap with ${name(references[0])} was ${gap(
      t,
      answer,
      references[0],
    )}.`;
    reveal(ctx, {
      win,
      title: flag(answer) + name(answer),
      message: win ? 'You got it!' : give ? 'Mystery solved' : 'Out of guesses',
      detail: chart,
      summary,
      quiet: give,
    });
    mount();
  }
  mount();
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  $('#give').onclick = () => finish(false, true);
  $('#hint').onclick = () => {
    hint++;
    $('.clue').textContent = `Look in ${places[answer][2]}.${
      hint === 2 ? ` The name starts with ${name(answer)[0]}.` : ''
    }`;
    $('#feedback').textContent = '';
    if (hint === 2) {
      $<HTMLButtonElement>('#hint').disabled = true;
      $('#country').focus({ preventScroll: true });
    }
  };
  picker((c) => {
    const feedback = $('#feedback');
    if (c === answer) {
      finish(true);
      return;
    }
    if (references.includes(c)) {
      feedback.textContent = `${name(c)} is already labeled on the chart.`;
      return;
    }
    if (wrong.includes(c)) {
      feedback.textContent = `You already tried ${name(c)}.`;
      return;
    }
    wrong.push(c);
    if (wrong.length === 5) {
      finish(false);
      return;
    }
    play('oops');
    feedback.textContent = `${name(c)} isn’t the mystery country. ${
      history[c] ? 'Look for the dashed line. ' : 'No series is available for this country. '
    }${5 - wrong.length} of 5 guesses left.`;
    update();
  });
}
