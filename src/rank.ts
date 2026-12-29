import {
  $,
  game,
  name,
  heading,
  flag,
  icon,
  value,
  byValue,
  sentenceCase,
  gap,
  reveal,
  say,
  type Context,
} from './ui.ts';

export function start(ctx: Context) {
  const { topic: t, index } = ctx;
  const order = [...t.rank[index]];
  const answer = byValue(t, order);
  game.innerHTML = `${heading(
    `Rank by ${sentenceCase(t)}`,
    `Drag or use the arrows to sort from <strong>highest to lowest</strong> (${t.year}, ${t.unit}).`,
  )}<ol class="ranking" aria-label="Highest to lowest"></ol><div class="actions"><button id="reset" class="plain">${icon(
    'retry',
    17,
  )}Reset</button><button id="submit" class="primary">Check order ${icon('check')}</button></div>`;
  const list = $('.ranking');
  let drag: { code: string; start: number; offset: number; pointer: number; before: string[] } | null =
    null;
  const items = order.map((c) => {
    const row = document.createElement('li');
    row.dataset.code = c;
    row.innerHTML = `<span class="num"></span><div class="tile"><span class="grip" aria-hidden="true">${icon(
      'grip',
      21,
    )}</span>${flag(c)}<span class="country-name">${name(c)}</span><span class="moves">${(
      ['up', 'down'] as const
    )
      .map(
        (d) =>
          `<button class="icon ${d}" aria-label="Move ${name(c)} ${d}" aria-keyshortcuts="Alt+Arrow${
            d === 'up' ? 'Up' : 'Down'
          }">${icon(d, 21)}</button>`,
      )
      .join('')}</span></div>`;
    list.append(row);
    for (const [i, dir] of ['up', 'down'].entries()) {
      const btn = $<HTMLButtonElement>(`.${dir}`, row);
      btn.onclick = () => move(c, order.indexOf(c) + (i === 0 ? -1 : 1), btn);
      btn.onkeydown = (e) => {
        if (e.altKey && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault();
          move(c, order.indexOf(c) + (e.key === 'ArrowUp' ? -1 : 1), btn);
        }
      };
    }
    const tile = $('.tile', row);
    tile.onpointerdown = (e) => {
      if (e.button !== 0 || drag || (e.target as Element).closest('button')) return;
      const offset = tile.getBoundingClientRect().top;
      drag = { code: c, start: e.clientY, offset, pointer: e.pointerId, before: [...order] };
      // Capture to the list so moving a child in the DOM never loses the drag.
      list.setPointerCapture(e.pointerId);
      row.classList.add('dragging');
    };
    return row;
  });
  function paint() {
    order.forEach((c, i) => {
      const row = items.find((el) => el.dataset.code === c)!;
      if (list.children[i] !== row) list.insertBefore(row, list.children[i]);
      $('.num', row).textContent = String(i + 1);
      $('.up', row).setAttribute('aria-disabled', String(i === 0));
      $('.down', row).setAttribute('aria-disabled', String(i === 4));
    });
  }
  function move(c: string, to: number, button?: HTMLElement) {
    const from = order.indexOf(c);
    if (from === to || to < 0 || to >= order.length) return;
    const old = items.map((row) => row.getBoundingClientRect().top);
    order.splice(to, 0, ...order.splice(from, 1));
    paint();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((row, i) => {
        const dy = old[i] - row.getBoundingClientRect().top;
        if (dy && !row.classList.contains('dragging'))
          $('.tile', row).animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], {
            duration: 160,
            easing: 'ease-out',
          });
      });
    }
    button?.focus({ preventScroll: true });
    say(`${name(c)} moved to position ${to + 1} of 5.`);
  }
  list.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const row = $('.dragging', list);
    const pos = drag.offset + e.clientY - drag.start;
    const y = pos + row.offsetHeight / 2;
    const target = Math.max(
      0,
      Math.min(4, Math.floor((5 * (y - list.getBoundingClientRect().top)) / list.offsetHeight)),
    );
    move(drag.code, target);
    $('.tile', row).style.transform = `translateY(${pos - row.getBoundingClientRect().top}px)`;
  };
  function drop(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointer) return;
    if (e.type === 'pointercancel') {
      order.splice(0, 5, ...drag.before);
      paint();
    }
    drag = null;
    const row = $('.dragging', list);
    $('.tile', row).style.transform = '';
    row.classList.remove('dragging');
  }
  list.onpointerup = drop;
  list.onpointercancel = drop;
  list.onlostpointercapture = drop;
  paint();
  $('#reset').onclick = () => {
    order.splice(0, 5, ...t.rank[index]);
    paint();
    say('Original order restored.');
  };
  $('#submit').onclick = () => {
    const right = order.filter((c, i) => answer[i] === c).length;
    const detail = `<ol class="answer-list">${answer
      .map(
        (c, i) =>
          `<li><span class="num">${i + 1}</span>${flag(c)}<strong>${name(
            c,
          )}</strong><span class="stat">${value(t.values[c], t.unit)}</span><span class="your-rank ${
            order[i] === c ? 'yes' : ''
          }">${
            order[i] === c ? `${icon('check', 17)}Correct` : `You put #${order.indexOf(c) + 1}`
          }</span></li>`,
      )
      .join('')}</ol>`;
    const gaps = answer.slice(1).map((c, i) => t.values[answer[i]] - t.values[c]);
    const nearest = gaps.indexOf(Math.min(...gaps));
    const [a, b] = answer.slice(nearest);
    const summary = `${name(answer[0])} led these five countries at ${value(
      t.values[answer[0]],
      t.unit,
    )}. The closest pair was ${name(a)} and ${name(b)}, with a gap of ${gap(
      t,
      a,
      b,
    )}. The full range from first to fifth was ${gap(t, answer[0], answer[4])}.`;
    reveal(ctx, {
      win: right === 5,
      title: `${t.name} in ${t.year}`,
      message: right === 5 ? 'Perfect order!' : `${right} of 5 in the right position`,
      detail,
      summary,
    });
  };
}
