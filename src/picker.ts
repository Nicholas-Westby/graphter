import { $, codes, places, name, flag, icon } from './ui.ts';

const alias: Record<string, string[]> = {
  US: ['USA', 'America', 'United States of America'],
  GB: ['UK', 'Britain', 'Great Britain'],
  CD: ['DRC', 'Democratic Republic of the Congo', 'Congo Kinshasa'],
  CG: ['Congo Brazzaville'],
  CI: ['Ivory Coast'],
  CZ: ['Czech Republic'],
  TR: ['Turkey'],
  CV: ['Cape Verde'],
  MM: ['Burma'],
  LA: ['Lao PDR'],
  KR: ['Republic of Korea'],
  KP: ['DPRK'],
  AE: ['UAE'],
  TL: ['East Timor'],
  SZ: ['Swaziland'],
  VA: ['Holy See'],
  VC: ['Saint Vincent and the Grenadines'],
  RU: ['Russian Federation'],
  VN: ['Viet Nam'],
  MK: ['Macedonia'],
  NL: ['Holland'],
  PS: ['West Bank and Gaza'],
};
function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\bsaint\b/g, 'st')
    .replaceAll('&', 'and')
    .replace(/[^a-z0-9]/g, '');
}
const list = [...codes]
  .sort((a, b) => name(a).localeCompare(name(b), 'en'))
  .map((c) => ({ c, words: [name(c), places[c][1], ...(alias[c] || []), c].map(normalize) }));
export function suggestions(query: string) {
  const q = normalize(query);
  if (!q) return query.trim() ? [] : list.map((o) => o.c);
  function score(words: string[]) {
    if (words.includes(q)) return 0;
    if (words[0].startsWith(q)) return 1;
    if (words.some((w) => w.startsWith(q))) return 2;
    return words[0].includes(q) ? 3 : 4;
  }
  return list
    .map(({ c, words }) => ({ c, rank: score(words) }))
    .filter((o) => o.rank < 4)
    .sort((a, b) => a.rank - b.rank)
    .map((o) => o.c);
}
export const inputHtml = `<form id="guess" autocomplete="off"><div class="search">${icon(
  'search',
  22,
)}<input id="country" role="combobox" aria-label="Country" aria-expanded="false" aria-controls="countries" aria-autocomplete="list" spellcheck="false" placeholder="Type a country…" maxlength="70"><ul id="countries" role="listbox" aria-label="Countries" hidden></ul></div><button class="primary" type="submit">Guess ${icon(
  'go',
)}</button></form><div id="feedback" role="status"></div>`;
export function picker(onGuess: (code: string) => void) {
  const input = $<HTMLInputElement>('#country');
  const box = $('#countries');
  const form = $<HTMLFormElement>('#guess');
  let matches: string[] = [],
    active = -1;
  function close() {
    box.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function select(i: number) {
    if (!matches.length) return;
    active = (i + matches.length) % matches.length;
    Array.from(box.children).forEach((opt, j) =>
      opt.setAttribute('aria-selected', String(j === active)),
    );
    input.setAttribute('aria-activedescendant', `opt-${matches[active]}`);
    const item = box.children[active] as HTMLElement;
    if (item.offsetTop < box.scrollTop) box.scrollTop = item.offsetTop;
    if (item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = item.offsetTop + item.offsetHeight - box.clientHeight;
  }
  function open() {
    close();
    matches = suggestions(input.value);
    if (!matches.length) return;
    box.innerHTML = matches
      .map(
        (c) =>
          `<li role="option" aria-selected="false" id="opt-${c}" data-code="${c}">${flag(c)}${name(
            c,
          )}</li>`,
      )
      .join('');
    box.classList.toggle(
      'above',
      innerHeight - input.getBoundingClientRect().bottom < 225 &&
        input.getBoundingClientRect().top > 240,
    );
    box.hidden = false;
    box.scrollTop = 0;
    input.setAttribute('aria-expanded', 'true');
    if (input.value) select(0);
  }
  function fill(c: string) {
    input.value = name(c);
    input.focus();
    close();
  }
  input.oninput = () => {
    if (input.value.trim()) open();
    else close();
  };
  input.onblur = (e) => {
    if ((e.relatedTarget as HTMLElement | null)?.closest('#guess button') && active >= 0)
      input.value = name(matches[active]);
    close();
  };
  input.onkeydown = (e) => {
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (box.hidden) open();
      select(
        active < 0
          ? e.key === 'ArrowDown'
            ? 0
            : matches.length - 1
          : active + (e.key === 'ArrowDown' ? 1 : -1),
      );
    }
  };
  box.onmousedown = (e) => e.preventDefault();
  box.onclick = (e) => {
    const el = (e.target as Element).closest('li');
    if (el) fill(el.dataset.code!);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const q = normalize(input.value);
    const filtered = suggestions(input.value);
    const c =
      active >= 0
        ? matches[active]
        : (list.find((it) => it.words.includes(q))?.c ??
          (filtered.length === 1 ? filtered[0] : undefined));
    if (!c) {
      $('#feedback').textContent = 'Enter a country name or choose one from the list.';
      input.focus();
      return;
    }
    input.value = '';
    close();
    onGuess(c);
    if (input.isConnected) input.focus({ preventScroll: true });
  };
}
