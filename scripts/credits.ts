import { readFileSync, writeFileSync } from 'node:fs';
import { definitions } from './topics.ts';

const attribution =
  `Graphter
Data, maps and acknowledgments

The 2023 edition uses comparable country snapshots. The chart series span
2000 through 2023. Source datasets can be revised. Graphter selects countries,
rounds values, calculates comparisons and provides its own commentary. Missing
values are left out. No data provider endorses these questions.

World Development Indicators, World Bank and the agencies credited on each
indicator page. See the series pages below for sources, definitions and terms.
https://datatopics.worldbank.org/world-development-indicators/
https://creativecommons.org/licenses/by/4.0/

FAO, FAOSTAT Land Use. Inland water share is computed as inland waters divided
by land plus inland waters, excluding coastal waters. Values refer to area.
https://www.fao.org/faostat/en/#data/RL

FAO, Production of Crops and Livestock Products, processed by Our World in Data.
Ember, Energy Institute, Pinto et al. and the UK Department for Energy Security
and Net Zero, electricity generation, processed by Our World in Data.
Global Carbon Budget, territorial CO₂ emissions, processed by Our World in Data.
Data credited to third parties retain the terms of their original providers.
https://ourworldindata.org/how-to-use-our-world-in-data

Sources by measure
` +
  definitions
    .map((d) => {
      const source = d.by
        ? 'https://ourworldindata.org/grapher/' + d.key
        : d.id === 'water'
          ? 'https://www.fao.org/faostat/en/#data/RL'
          : 'https://data.worldbank.org/indicator/' + d.key;
      return d.name + ' — ' + source;
    })
    .join('\n') +
  `

Maps made with Natural Earth, public-domain Admin 0 country boundaries, via
world-atlas. Simplified for play. The outlines are approximate and imply no
position on legal status or disputed borders. The islands of Tuvalu come from
the 1:10m dataset, and other boundaries come from 1:50m.
https://www.naturalearthdata.com/about/terms-of-use/
https://github.com/topojson/world-atlas

The landscape artwork and short sound effects were generated for Graphter.

Third-party notices
`;
const notices = [
  'world-atlas',
  'flag-icons',
  'lucide',
  '@fontsource-variable/nunito',
  '@fontsource-variable/geist',
].map(
  (pkg) =>
    '\n' +
    pkg +
    '\n\n' +
    readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8')
      .trim()
      .replaceAll('\r\n', '\n')
      .replace(/[ \t]+$/gm, ''),
);
writeFileSync('public/credits.txt', attribution + notices.join('\n') + '\n');
