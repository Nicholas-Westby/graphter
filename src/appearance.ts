import './appearance.css';
import { $, dialog, icon, modal } from './ui.ts';

const modes = { system: 'System', light: 'Light', dark: 'Dark' } as const;
const themes = {
  studio: {
    name: 'Studio',
    description: 'Crisp type, fine contours and cobalt blue',
    illustration: `
      <defs>
        <pattern id="paper" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 24V0H24" fill="none" stroke="var(--strong)" opacity=".6"/>
        </pattern>
        <linearGradient id="wash" x1="0" x2="0" y2="1">
          <stop stop-color="var(--accent)" stop-opacity=".4"/>
          <stop offset="1" stop-color="var(--accent)" stop-opacity=".04"/>
        </linearGradient>
      </defs>
      <rect width="220" height="96" fill="var(--bg)"/>
      <rect width="220" height="96" fill="url(#paper)"/>
      <path d="M-8 57 41 67 93 31 141 45 184 18 236 29V96H-8" fill="url(#wash)"/>
      <path d="M-8 76 41 43 93 66 141 55 184 65 236 47" fill="none" stroke="var(--line-2)" stroke-width="2.5"/>
      <g fill="var(--card)" stroke="var(--accent)" stroke-width="3.5">
        <path d="M-8 57 41 67 93 31 141 45 184 18 236 29" fill="none"/>
        <circle cx="41" cy="67" r="5"/><circle cx="93" cy="31" r="5"/>
        <circle cx="141" cy="45" r="5"/><circle cx="184" cy="18" r="5"/>
      </g>`,
  },
  alpine: {
    name: 'Alpine',
    description: 'Rounded type, mountain scenery and evergreen',
    illustration: `
      <rect width="220" height="96" fill="light-dark(#b8e9ff, #153358)"/>
      <circle cx="153" cy="30" r="15" fill="light-dark(#ffce56, #f2ecc9)"/>
      <path fill="#fff" opacity=".83" d="M12 29a7 7 0 0 1 9-6 12 12 0 0 1 23 2q10-1 10 4ZM94 18a5 5 0 0 1 7-4 8 8 0 0 1 15 1q8 0 8 3Z"/>
      <path fill="light-dark(#80b5ce, #44618e)" d="m0 68 36-26 26 13 42-30 33 30 40-23 43 28v26H0Z"/>
      <path fill="#eef9ff" d="m81 42 23-17 21 19-15-7-5 5-6-6Z"/>
      <path fill="light-dark(#269780, #207570)" d="M0 40Q45 45 91 70L220 45v51H0Z"/>
      <path fill="light-dark(#51c6db,#26649b)" d="M0 69H220V96H0Z"/>
      <path fill="none" stroke="#c2f0ee" stroke-width="2.5" stroke-linecap="round" d="M81 76h43M118 82h18M62 86h25"/>
      <path fill="light-dark(#0e7156,#0b3c41)" d="M0 61Q23 62 74 96H0ZM220 55Q190 62 138 96H220Z"/>
      <path fill="light-dark(#075a52,#0d2d3b)" d="m13 76 9-20 9 20Zm159 7 11-29 11 29Zm15-5 13-35 13 35Z"/>
      <g transform="translate(68 22)">
        <path fill="#ff6655" d="M-13 0a13 13 0 0 1 26 0q0 7-9 16h-8Q-13 7-13 0Z"/>
        <path fill="#ffe5ab" d="M0-13Q-10-9-2 16H2Q10-9 0-13Z"/>
        <rect x="-3" y="18" width="6" height="5" rx="1" fill="#73462c"/>
      </g>`,
  },
  field: {
    name: 'Field Notes',
    description: 'Serif titles, an atlas grid and warm sienna',
    illustration: `
      <defs>
        <pattern id="graticule" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 22V0H22" fill="none" stroke="var(--strong)"/>
        </pattern>
      </defs>
      <rect width="220" height="96" fill="var(--sea)"/>
      <path d="M0 0H129Q126 10 98 16T52 37L33 39 27 58 0 63ZM220 0V96H96Q144 86 142 70T188 31Q203 29 207 0Z" fill="var(--land)" stroke="var(--coast)" stroke-width="2"/>
      <rect width="220" height="96" fill="url(#graticule)" opacity=".55"/>
      <path d="M-4 75Q103 103 123 56T198 53" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 5"/>
      <circle cx="198" cy="53" r="5" fill="var(--accent)" stroke="var(--card)" stroke-width="2"/>
      <g transform="translate(68 45) rotate(18)">
        <circle r="32" fill="var(--card)" stroke="var(--strong)" stroke-width="2"/>
        <circle r="27" fill="none" stroke="var(--muted)" stroke-width="5" stroke-dasharray="1 4.3"/>
        <path fill="var(--line-2)" d="M-18-18 0-7 18-18 7 0 18 18 0 7-18 18-7 0Z"/>
        <path fill="var(--accent)" d="M0-39 6-6 39 0 6 6 0 39-6 6-39 0-6-6Z"/>
        <path fill="var(--ink)" d="M0-39V0L6-6 39 0H0L6 6 0 39V0L-6 6-39 0H0L-6-6Z"/>
        <circle r="4" fill="var(--card)" stroke="var(--ink)"/>
      </g>`,
  },
  orbit: {
    name: 'Orbit',
    description: 'Playful type, stars and violet',
    illustration: `
      <defs>
        <linearGradient id="space" x2="1" y2="1">
          <stop stop-color="light-dark(#c6b8fc, #372560)"/>
          <stop offset="1" stop-color="light-dark(#ffdfe8, #15132e)"/>
        </linearGradient>
        <linearGradient id="surface" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#ffda87"/><stop offset=".5" stop-color="#fe9078"/>
          <stop offset="1" stop-color="#ae4c9f"/>
        </linearGradient>
      </defs>
      <rect width="220" height="96" fill="url(#space)"/>
      <g fill="#fff">
        <path d="m54 14 2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM186 57l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
        <circle cx="33" cy="50" r="2"/><circle cx="199" cy="22" r="2"/>
        <circle cx="129" cy="84" r="2"/><circle cx="82" cy="10" r="1.5"/><circle cx="12" cy="78" r="1"/>
        <circle cx="50" cy="85" r="1.5"/><circle cx="155" cy="59" r="1.5"/>
      </g>
      <g transform="translate(113 46) rotate(-23)">
        <ellipse rx="62" ry="11" fill="none" stroke="var(--accent)" stroke-width="6"/>
        <circle r="32" fill="url(#surface)"/>
        <path d="M-29-11Q0-3 29-11M-25-19Q-3-14 25-19" fill="none" stroke="#ffeabb" stroke-width="4" opacity=".45"/>
        <path d="M-62 0A62 11 0 0 0 62 0" fill="none" stroke="var(--accent)" stroke-width="6"/>
        <path d="M-62 0A62 11 0 0 0 62 0" fill="none" stroke="white" stroke-width="1.5" opacity=".55"/>
      </g>`,
  },
};

export function showAppearance() {
  const root = document.documentElement;
  const { theme, design } = root.dataset;
  const modeButtons = Object.entries(modes)
    .map(
      ([mode, label]) => `
      <label data-theme-choice="${mode}">
        <input class="sr" type="radio" name="mode" value="${mode}" ${mode === theme ? 'checked' : ''}>
        ${icon(mode as keyof typeof modes, 18)}${label}
      </label>`,
    )
    .join('');
  const samples = Object.entries(themes)
    .map(
      ([id, sample]) => `
      <label data-design-choice="${id}">
        <input class="sr" type="radio" name="design" value="${id}" aria-description="${sample.description}" ${id === design ? 'checked' : ''}>
        <span class="sample" data-design="${id}">
          <svg aria-hidden="true" viewBox="0 0 220 96" preserveAspectRatio="xMidYMid slice">${sample.illustration}</svg>
          <span class="sample-label">${sample.name}<span class="palette-dots" aria-hidden="true"><i></i><i></i><i></i></span></span>
        </span>
        <span class="sample-check">${icon('check', 15)}</span>
      </label>`,
    )
    .join('');
  dialog(
    'Themes',
    `
      <form class="appearance">
        <fieldset>
          <legend>Color mode</legend>
          <div class="color-modes">${modeButtons}</div>
        </fieldset>
        <fieldset>
          <legend>Style</legend>
          <div class="samples" data-theme="${theme}">${samples}</div>
        </fieldset>
        <div class="actions">
          <button type="button" class="plain" id="cancel">Cancel</button>
          <button type="submit" class="primary">Apply theme ${icon('check', 18)}</button>
        </div>
      </form>`,
  );
  const form = $<HTMLFormElement>('.appearance', modal);
  $('#cancel', form).onclick = () => modal.close();
  // Keep the current game and its appearance untouched while comparing samples.
  form.onchange = () => {
    $('.samples', form).dataset.theme = String(new FormData(form).get('mode'));
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const data = new FormData(form);
    root.dataset.theme = String(data.get('mode'));
    root.dataset.design = String(data.get('design'));
    modal.close();
  };
}
