import {
  ChartLine,
  ListOrdered,
  Map,
  Earth,
  Settings2,
  CircleHelp,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Palette,
  Monitor,
  SlidersHorizontal,
  SkipForward,
  ArrowRight,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Check,
  X,
  Lightbulb,
  Flag,
  Heart,
  Search,
  Minus,
  Plus,
  ExternalLink,
  Table2,
  Crosshair,
  PartyPopper,
  BookOpen,
  RotateCcw,
  Compass,
  MousePointerClick,
  type IconNode,
} from 'lucide';
import countries from './places.json';
import type { Code, Mode, Places, Topic, Unit } from './model.ts';

const icons = {
  line: ChartLine,
  rank: ListOrdered,
  duel: Map,
  group: Earth,
  settings: Settings2,
  help: CircleHelp,
  sound: Volume2,
  mute: VolumeX,
  palette: Palette,
  light: Sun,
  dark: Moon,
  system: Monitor,
  filters: SlidersHorizontal,
  skip: SkipForward,
  go: ArrowRight,
  up: ChevronUp,
  down: ChevronDown,
  grip: GripVertical,
  check: Check,
  x: X,
  hint: Lightbulb,
  flag: Flag,
  heart: Heart,
  search: Search,
  minus: Minus,
  plus: Plus,
  external: ExternalLink,
  table: Table2,
  reset: Crosshair,
  party: PartyPopper,
  book: BookOpen,
  retry: RotateCcw,
  compass: Compass,
  tap: MousePointerClick,
} satisfies Record<string, IconNode>;
export function icon(id: keyof typeof icons, size = 20) {
  const parts = icons[id]
    .map(
      ([tag, props]) =>
        `<${tag} ${Object.entries(props)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}/>`,
    )
    .join('');
  return `<svg width="${size}" height="${
    size
  }" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2.15" fill="none" stroke-linecap="round" stroke-linejoin="round">${
    parts
  }</svg>`;
}
export const modeNames = {
  line: 'Mystery line',
  rank: 'Country ranking',
  duel: 'Map duel',
  group: 'Common ground',
};
export const places = countries as unknown as Places;
export const codes = Object.keys(places);
export const name = (c: Code) => places[c][0];
export function flag(c: Code) {
  const i = codes.indexOf(c);
  return `<span aria-hidden="true" class="country-flag" style="background-position:${
    ((i % 15) * 100) / 14
  }% ${(Math.floor(i / 15) * 100) / 12}%"></span>`;
}
export const number = (v: number) =>
  new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 }).format(v);
export function value(v: number, unit: Unit) {
  if (unit === '%') return `${number(v)}%`;
  if (unit === 'US$')
    return `US$${new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumSignificantDigits: 4,
    }).format(v)}`;
  return `${number(v)} ${unit}`;
}
export function sentenceCase(t: Topic) {
  return t.name.startsWith('GDP') ? t.name : t.name[0].toLowerCase() + t.name.slice(1);
}
export function gap(t: Topic, a: Code, b: Code) {
  const delta = Math.abs(t.values[a] - t.values[b]);
  if (t.unit === '%') return `${number(delta)} percentage ${delta === 1 ? 'point' : 'points'}`;
  return value(delta, t.unit);
}
export const byValue = (t: Topic, codes: Code[]) => [...codes].sort((a, b) => t.values[b] - t.values[a]);
export const $ = <T extends HTMLElement = HTMLElement>(sel: string, parent: ParentNode = document) =>
  parent.querySelector<T>(sel)!;
export const game = $('#game');
export const modal = $<HTMLDialogElement>('#modal');
export function dialog(title: string, inner: string) {
  modal.innerHTML = `<div class="dialog-title"><h2 id="modal-title">${
    title
  }</h2><button class="icon" id="close" aria-label="Close">${icon('x')}</button></div>${inner}`;
  $('#close').onclick = () => modal.close();
  modal.showModal();
  modal.scrollTop = 0;
}
modal.onclick = (e) => {
  const rect = modal.getBoundingClientRect();
  if (
    e.target === modal &&
    (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
  )
    modal.close();
};
export function say(text: string) {
  $('#status').textContent = text;
}
export function heading(title: string, sub: string) {
  return `<h1 tabindex="-1">${title}</h1><p class="subtitle">${sub}</p>`;
}
export function focusHeading() {
  const title = $('h1');
  title.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}

let muted = false;
let player: HTMLAudioElement | undefined;
function sounds() {
  const btn = $('#sound');
  btn.innerHTML = icon(muted ? 'mute' : 'sound', 22);
  btn.title = muted ? 'Turn sounds on' : 'Mute sounds';
  btn.setAttribute('aria-pressed', String(!muted));
  btn.onclick = () => {
    muted = !muted;
    if (muted) player?.pause();
    sounds();
  };
}
sounds();
export function play(cue: 'cheer' | 'oops') {
  if (muted) return;
  player?.pause();
  player = new Audio(`./${cue}.mp3`);
  player.volume = 0.46;
  void player.play().catch(() => {
    /* The game also gives visual and spoken feedback. */
  });
}
export interface Context {
  topic: Topic;
  index: number;
  next: () => void;
  signal: AbortSignal;
}
export function mountBar(round: number, mode: Mode, next: () => void) {
  $('#roundbar').innerHTML = `<div class="mode ${mode}">${icon(mode, 18)}${
    modeNames[mode]
  }</div><span class="round">Round ${round}</span><button class="skip" id="skip">Skip round ${icon(
    'skip',
    17,
  )}</button>`;
  $('#skip').onclick = next;
}
export function sources(t: Topic, map = false) {
  const links = [...t.sources];
  if (map)
    links.push({
      label: 'Natural Earth',
      url: 'https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/',
    });
  return `<div class="sources">${links
    .map(
      (s) =>
        `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label}${icon(
          'external',
          15,
        )}<span class="sr"> (opens in a new tab)</span></a>`,
    )
    .join('')}</div>`;
}
export interface Result {
  win: boolean;
  title: string;
  message: string;
  detail: string;
  summary: string;
  map?: boolean;
  quiet?: boolean;
}
export function reveal({ topic: t, next }: Context, r: Result) {
  if (!r.quiet) play(r.win ? 'cheer' : 'oops');
  $('#skip').outerHTML = `<div class="outcome ${r.win ? 'yes' : ''}">${icon(
    r.win ? 'party' : 'book',
    19,
  )}${r.message}</div>`;
  game.innerHTML =
    `<div class="result"><h1 tabindex="-1">${r.title}</h1>${
      r.detail
    }<section class="explanation"><h2>${icon('compass', 21)}Behind the numbers</h2><p>${
      r.summary
    }</p><p>${t.note}</p>${sources(t, r.map)}</section>` +
    `<div class="actions"><button id="next" class="primary">Next round ${icon(
      'go',
    )}</button></div></div>`;
  $('#next').onclick = next;
  focusHeading();
  say(`${r.message.replace(/[.!]$/, '')}. ${$('h1').textContent}`);
  if (r.win && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const burst = document.createElement('div');
    burst.className = 'burst';
    burst.ariaHidden = 'true';
    for (let i = 0; i < 32; i++) {
      const piece = document.createElement('i');
      const angle = Math.PI * (i / 32);
      piece.style.setProperty('--x', `${Math.round(Math.cos(angle) * (130 + Math.random() * 260))}px`);
      piece.style.setProperty('--y', `${Math.round(Math.sin(angle) * (90 + Math.random() * 230))}px`);
      piece.style.background = ['#f66067', '#ffb42f', '#10b583', '#5785ff', '#a878fa'][i % 5];
      piece.style.animationDelay = `${Math.random() * 0.24}s`;
      burst.append(piece);
    }
    game.append(burst);
    setTimeout(() => burst.remove(), 1600);
  }
}
