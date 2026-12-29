import type { Atlas, Code, Point } from './model.ts';
import { $, icon, name, places } from './ui.ts';

interface MapOptions {
  focus?: Code;
  pick?: (country: Code) => void;
}
export function world(
  container: HTMLElement,
  atlas: Atlas,
  { focus, pick }: MapOptions,
  signal: AbortSignal,
) {
  const desc = focus
    ? `Map centered on ${name(focus)}`
    : pick
      ? 'World map. Enter a country below for keyboard selection.'
      : 'World map. All eight countries are listed below.';

  const countries = Object.keys(atlas);
  const control = (id: 'plus' | 'minus' | 'reset', title: string) =>
    `<button class="icon ${id}" title="${title}" aria-label="${title}">${icon(id, 18)}</button>`;
  const title = `${desc} Use arrows to pan, plus and minus to zoom, Home to reset.`;
  container.innerHTML = `<svg tabindex="0" role="img" aria-label="${
    title
  }" class="atlas"><g class="geo"><path class="grid" d="${Array.from(
    { length: 13 },
    (_, i) => `M${i * 300} 0V1800`,
  ).join('')}${Array.from({ length: 7 }, (_, i) => `M0 ${i * 300}H3600`).join('')}"/>${countries
    .map(
      (c) =>
        `<path class="land${c === focus ? ' main-land' : ''}" data-id="${c}" d="${atlas[c].path}"/>`,
    )
    .join('')}</g><g class="annotations"></g></svg><div class="map-controls">${control(
    'plus',
    'Zoom in',
  )}${control('minus', 'Zoom out')}${control(
    'reset',
    'Reset map',
  )}</div><span class="hover-name" hidden></span>`;
  const svg = container.querySelector<SVGSVGElement>('svg')!;
  const geo = $('.geo', container),
    markers = $('.annotations', container),
    tip = $('.hover-name', container);
  svg.classList.toggle('playable', !!pick);
  const paths = new Map(
    Array.from(container.querySelectorAll<SVGPathElement>('path.land')).map((p) => [p.dataset.id!, p]),
  );
  const [left, top, right, bottom] = focus ? atlas[focus].bounds : [0, 54, 3705, 1475];
  const home: Point = focus ? [(left + right) / 2, (top + bottom) / 2] : [1835, 762];
  const correction = focus ? Math.max(0.6, Math.cos(((900 - home[1]) * Math.PI) / 1800)) : 1;
  let [cx, cy] = home;
  let zoom = 1,
    sx = 1,
    sy = 1,
    w = 0,
    h = 0;
  const marks = new Map<string, 'seed' | 'found' | 'miss'>();
  function render() {
    w = svg.clientWidth;
    h = svg.clientHeight;
    if (!w || !h) return;
    const base =
      Math.min(w / ((right - left) * correction || 1), h / (bottom - top || 1)) * (focus ? 0.72 : 0.962);
    sy = base * zoom;
    sx = sy * correction;
    cx = Math.max(0, Math.min(3700, cx));
    cy = Math.max(0, Math.min(1650, cy));
    geo.setAttribute(
      'transform',
      `translate(${w / 2} ${h / 2}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`,
    );
    const project = ([x, y]: Point): Point => [(x - cx) * sx + w / 2, (y - cy) * sy + h / 2];
    const labels: string[] = [];
    const occupied: number[][] = [];
    if (focus) {
      const [x, y] = project(atlas[focus].center);
      occupied.push([x - 44, y - 12, x + 44, y + 12]);
      labels.push(
        `<g class="pin" transform="translate(${x} ${y})"><circle r="11"/><circle r="4.5"/></g>`,
      );
    }
    for (const [c, kind] of marks) {
      const [x, y] = project(atlas[c].center);
      const tick =
        kind === 'miss' ? 'M-3-3 3 3M3-3 -3 3' : kind === 'found' ? 'M-4 0 -1 3 4-3' : 'M0 0h.01';
      const rad = kind === 'seed' ? 5.5 : 8;
      labels.push(
        `<g data-id="${c}" class="mark ${kind}" transform="translate(${x} ${y})"><circle r="${
          rad
        }"/><path d="${tick}"/></g>`,
      );
    }
    if (focus || zoom > 2.5) {
      for (const c of countries) {
        if (c === focus || !places[c] || marks.has(c)) continue;
        const [x, y] = project(atlas[c].center);
        const [a, b, r, d] = atlas[c].bounds;
        if (!focus && pick && Math.max(r - a, d - b) * sx < 6 && x > 0 && x < w && y > 0 && y < h) {
          labels.push(`<circle class="island" data-id="${c}" cx="${x}" cy="${y}" r="3.5"/>`);
        }
        const half = name(c).length * 3.5;
        if (
          x < half + 2 ||
          x + half > w - 3 ||
          y < 10 ||
          y > h - 10 ||
          (r - a) * sx < half * 1.25 ||
          (d - b) * sy < 22
        )
          continue;
        if (occupied.some(([l, t, r, b]) => x + half > l && x - half < r && y + 10 > t && y - 10 < b))
          continue;
        occupied.push([x - half - 5, y - 10, x + half + 5, y + 10]);
        labels.push(`<text x="${x}" y="${y}" text-anchor="middle">${name(c)}</text>`);
      }
    }
    markers.innerHTML = labels.join('');
  }
  function change(factor: number, x = w / 2, y = h / 2) {
    const old = zoom;
    zoom = Math.max(focus ? 0.25 : 1, Math.min(focus ? 8 : 20, zoom * factor));
    cx += ((x - w / 2) * (1 - old / zoom)) / sx;
    cy += ((y - h / 2) * (1 - old / zoom)) / sy;
    tip.hidden = true;
    render();
  }
  function reset() {
    [cx, cy] = home;
    zoom = 1;
    render();
  }
  $('.plus', container).onclick = () => change(1.55);
  $('.minus', container).onclick = () => change(1 / 1.55);
  $('.reset', container).onclick = reset;
  svg.onkeydown = (e) => {
    switch (e.key) {
      case 'ArrowLeft':
        cx -= (w / sx) * 0.15;
        break;
      case 'ArrowRight':
        cx += (w / sx) * 0.15;
        break;
      case 'ArrowUp':
        cy -= (h / sy) * 0.15;
        break;
      case 'ArrowDown':
        cy += (h / sy) * 0.15;
        break;
      case '+':
      case '=':
        change(1.55);
        break;
      case '-':
        change(1 / 1.55);
        break;
      case 'Home':
        reset();
        break;
      default:
        return;
    }
    e.preventDefault();
    render();
  };
  const position = (e: PointerEvent): Point => {
    const r = svg.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const codeAt = (e: PointerEvent) =>
    ((e.target as Element).closest('[data-id]') as SVGElement | null)?.dataset.id;
  const pointers = new Map<number, Point>();
  let start: Point,
    pressed: Code | undefined,
    moved = false;
  svg.onpointerdown = (e) => {
    if (e.button !== 0) return;
    tip.hidden = true;
    start = position(e);
    pressed = codeAt(e);
    pointers.set(e.pointerId, start);
    moved = pointers.size > 1;
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = (e) => {
    const [x, y] = position(e);
    const before = pointers.get(e.pointerId);
    if (!before) {
      const c = codeAt(e);
      tip.hidden = !c || !places[c] || e.pointerType === 'touch';
      if (!tip.hidden && c) {
        tip.textContent = name(c);
        tip.style.left = `${Math.max(3, Math.min(w - tip.offsetWidth - 3, x + 10))}px`;
        tip.style.top = `${Math.max(3, y - tip.offsetHeight - 8)}px`;
      }
      return;
    }
    pointers.set(e.pointerId, [x, y]);
    if (!moved && Math.hypot(x - start[0], y - start[1]) < 5) return;
    moved = true;
    if (pointers.size === 2) {
      const [px, py] = [...pointers].find(([i]) => i !== e.pointerId)![1];
      change(
        Math.hypot(x - px, y - py) / Math.max(1, Math.hypot(before[0] - px, before[1] - py)),
        (x + px) / 2,
        (y + py) / 2,
      );
    } else {
      cx -= (x - before[0]) / sx;
      cy -= (y - before[1]) / sy;
      render();
    }
  };
  svg.onpointerleave = () => {
    tip.hidden = true;
  };
  svg.onpointerup = (e) => {
    if (pointers.delete(e.pointerId) && !moved && pressed && places[pressed]) pick?.(pressed);
  };
  svg.onlostpointercapture = svg.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
  };
  const observer = new ResizeObserver(render);
  observer.observe(svg);
  const disconnect = () => {
    observer.disconnect();
    signal.removeEventListener('abort', disconnect);
  };
  signal.addEventListener('abort', disconnect, { once: true });
  render();
  return {
    disconnect,
    mark(c: Code, kind: 'seed' | 'found' | 'miss') {
      paths.get(c)?.classList.add(kind);
      marks.set(c, kind);
      render();
    },
  };
}
