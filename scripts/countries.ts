import iso from 'i18n-iso-countries';
import type { Places } from '../src/model.ts';

const regions = {
  Africa:
    'DZ AO BJ BW BF BI CV CM CF TD KM CD CG CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW',
  Asia: 'AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TJ TH TL TR TM AE UZ VN YE',
  Europe:
    'AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR VA HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB',
  'North America': 'AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US',
  'South America': 'AR BO BR CL CO EC GY PY PE SR UY VE',
  Oceania: 'AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU',
};
const names: Record<string, string> = {
  CD: 'DR Congo',
  CG: 'Republic of the Congo',
  CI: 'Côte d’Ivoire',
  PS: 'Palestine',
  TR: 'Türkiye',
  CZ: 'Czechia',
  MM: 'Myanmar',
  HK: 'Hong Kong',
  TL: 'Timor-Leste',
  CV: 'Cabo Verde',
  VA: 'Vatican City',
};
const english = new Intl.DisplayNames('en', { type: 'region' });
export const places: Places = Object.fromEntries(
  Object.entries(regions)
    .flatMap(([region, codes]) =>
      codes
        .split(' ')
        .map((code) => [code, [names[code] ?? english.of(code)!, iso.alpha2ToAlpha3(code)!, region]]),
    )
    .sort(([a], [b]) => String(a).localeCompare(String(b))),
);
if (Object.keys(places).length !== 195) throw new Error('Check country list');
