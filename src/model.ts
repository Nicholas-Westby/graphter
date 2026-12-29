export const modes = ['line', 'rank', 'duel', 'group'] as const;
export type Mode = (typeof modes)[number];
export const categories = ['Food', 'People', 'Planet', 'Economy'] as const;
export type Category = (typeof categories)[number];
export type Code = string;
export type Unit =
  | 'tonnes'
  | '%'
  | 'years'
  | 'US$'
  | 'TWh'
  | 'people'
  | 'people/km²'
  | 'km²'
  | 'births per woman'
  | 'per 100 people'
  | 'kg/ha'
  | 'flights'
  | 'passengers'
  | 'applications';
export type History = Record<Code, (number | null)[]>;
export interface Topic {
  id: string;
  category: Category;
  name: string;
  unit: Unit;
  question: string;
  note: string;
  sources: { label: string; url: string }[];
  year: number;
  values: Record<Code, number>;
  line: Code[][];
  rank: Code[][];
  duel: Code[][][];
  group: { countries: Code[]; options: string[] }[];
}
export interface Entry {
  id: string;
  category: Category;
  counts: Record<Mode, number>;
}
export interface Round {
  id: string;
  mode: Mode;
  index: number;
}
export type Point = [number, number];
export type Shape = { path: string; center: Point; bounds: [number, number, number, number] };
export type Atlas = Record<Code, Shape>;
export type Places = Record<Code, [name: string, iso3: string, region: string]>;
