import type { Category, Unit } from '../src/model.ts';

export interface Definition {
  id: string;
  category: Category;
  key: string;
  name: string;
  unit: Unit;
  question: string;
  note: string;
  column?: string;
  by?: string;
  // Some series are flat, sparse or have too many identical values at the top.
  snapshot?: boolean;
  skipGroup?: boolean;
}

const crops = [
  [
    'coffee-bean',
    'Coffee',
    'Green beans are the seeds of coffee fruit before roasting. The harvest is weighed before roasting drives off moisture, so the same beans would weigh less on a shop shelf.',
  ],
  [
    'cocoa-bean',
    'Cocoa',
    'Cocoa beans grow in pods on cacao trees. This measures the beans at the farming stage, so a country can make and sell a lot of chocolate without appearing among the biggest growers.',
  ],
  [
    'banana',
    'Banana',
    'This series covers dessert bananas, leaving out plantains and cooking bananas. A banana eaten near the farm counts just as much as one shipped halfway around the world.',
  ],
  [
    'wheat',
    'Wheat',
    'This counts wheat harvested for dry grain. Wheat cut green to feed livestock is left out, so two farms growing the same crop can contribute differently to the total.',
  ],
  [
    'maize',
    'Maize',
    'Maize is also called corn. This series counts grain harvested dry, leaving out fresh sweet corn and whole plants cut for silage.',
  ],
  [
    'rice',
    'Rice',
    'These figures measure paddy rice before milling. Removing the outer husk and bran reduces the weight, so a tonne of this harvest produces less than a tonne of white rice.',
  ],
  [
    'apple',
    'Apple',
    'These are apples at harvest. An apple pressed into juice still counts toward the crop in the country where it grew, even if the juice is packaged somewhere else.',
  ],
  [
    'tomato',
    'Tomato',
    'Processing tomatoes and those sold fresh both contribute to the harvest. A country can grow a very large crop even if much of it ends up in paste, sauces or canned products.',
  ],
  [
    'potato',
    'Potato',
    'Sweet potatoes belong to a different plant family and have their own harvest statistics. This measure counts the weight of ordinary potatoes, including the water in the tubers.',
  ],
  [
    'orange',
    'Orange',
    'This is the orange harvest in tonnes. Other citrus fruits have their own series, and turning oranges into juice does not add a second harvest to the total.',
  ],
  [
    'soybean',
    'Soybean',
    'These are harvested soybeans. When a processor crushes the beans into oil and protein-rich meal, both products come from the same crop and the beans are counted only once.',
  ],
  [
    'avocado',
    'Avocado',
    'The total counts fruit grown in the country, including what people eat locally. Export rankings can look quite different because they count only fruit that crosses a border.',
  ],
  [
    'sugar-cane',
    'Sugar cane',
    'The weight includes the harvested cane stalks. Water and fibrous material make up much of that mass, so it takes many tonnes of cane to make a single tonne of sugar.',
  ],
  [
    'wine',
    'Wine',
    'This is finished wine measured by mass. Grapes can also be sold fresh, dried into raisins or used for juice, so wine output need not follow the ranking for grape harvests.',
  ],
];

type Row = [string, string, string, Unit, string, string, boolean?, boolean?];
const people: Row[] = [
  [
    'population',
    'SP.POP.TOTL',
    'Population',
    'people',
    'had more residents',
    'The population estimate counts residents around the middle of the year. Births, deaths and people moving across borders can all change the total between two years.',
  ],
  [
    'urban',
    'SP.URB.TOTL.IN.ZS',
    'Urban population share',
    '%',
    'had a larger urban population share',
    'Each country draws its own line between urban and rural areas. Two places with similar buildings and population density can fall on opposite sides of that line.',
  ],
  [
    'life',
    'SP.DYN.LE00.IN',
    'Life expectancy at birth',
    'years',
    'had higher life expectancy at birth',
    'Imagine a newborn facing the mortality rates of this particular year at every age. The expected length of that life is a snapshot of health conditions, and actual lifespans can change as those rates shift.',
  ],
  [
    'fertility',
    'SP.DYN.TFRT.IN',
    'Fertility rate',
    'births per woman',
    'had a higher fertility rate',
    'This estimate applies the birth rates observed at each age in a single year to an imaginary lifetime. A change in when people have children can therefore affect the rate.',
  ],
  [
    'older',
    'SP.POP.65UP.TO.ZS',
    'Share of residents aged 65 and over',
    '%',
    'had a larger share of residents aged 65 or older',
    'This share grows when more people reach older ages. It can also rise if fewer children are born or if younger adults move away, even when the older population stays the same.',
  ],
  [
    'children',
    'SP.POP.0014.TO.ZS',
    'Share of residents under 15',
    '%',
    'had a larger share of residents under 15',
    'This measure includes everyone from birth through age 14. It reflects many years of births and migration, so it can stay high long after the annual birth rate begins to fall.',
  ],
  [
    'density',
    'EN.POP.DNST',
    'Population density',
    'people/km²',
    'had more people per km² of land',
    'This divides the population by land area. An average can hide dramatic differences between dense coastal cities and sparsely settled mountains, forests or deserts.',
    true,
  ],
  [
    'internet',
    'IT.NET.USER.ZS',
    'Internet use',
    '%',
    'had a larger share of people using the internet',
    'The measure counts people who used the internet in the last three months, including on a phone. Several people can use the same connection and still count individually.',
    true,
    true,
  ],
  [
    'mobile',
    'IT.CEL.SETS.P2',
    'Mobile subscriptions per 100 people',
    'per 100 people',
    'had more mobile subscriptions per 100 people',
    'A person can have separate mobile plans for work and home. Since this counts subscriptions, a country can easily have more than 100 subscriptions per 100 people.',
  ],
];
const planet: Row[] = [
  [
    'forest',
    'AG.LND.FRST.ZS',
    'Forest cover',
    '%',
    'had a larger share of land under forest',
    'Forest cover uses land area as its base. It includes planted forests as well as naturally occurring ones, so it cannot tell you on its own how much old-growth habitat remains.',
    true,
  ],
  [
    'farm',
    'AG.LND.AGRI.ZS',
    'Agricultural land share',
    '%',
    'used a larger share of land for agriculture',
    'Permanent pastures are included along with arable fields and long-lived crops such as orchards. A landscape of open grassland can therefore count as heavily agricultural.',
    true,
  ],
  [
    'land',
    'AG.LND.TOTL.K2',
    'Land area',
    'km²',
    'had more land area',
    'Land area excludes inland water such as major lakes. Countries with extensive lakes can switch places in a ranking when the comparison changes from land to total surface area.',
    true,
  ],
  [
    'water',
    'RL',
    'Inland water share',
    '%',
    'had a larger share of its area under inland water',
    'This divides inland water area by the combined area of land and inland water. Rivers, lakes and reservoirs all contribute. Inland waters can be salty as well as fresh, and coastal waters are excluded.',
    true,
  ],
  [
    'access',
    'EG.ELC.ACCS.ZS',
    'Electricity access',
    '%',
    'had a larger share of residents with electricity',
    'Access tells us how many people have an electricity supply. The figures alone reveal little about how often power outages occur or how much electricity people can afford.',
    true,
    true,
  ],
  [
    'yield',
    'AG.YLD.CREL.KG',
    'Cereal yield',
    'kg/ha',
    'harvested more cereal grain per hectare',
    'Yield divides harvested grain by the area harvested. The mix of crops matters, since a hectare of rice and a hectare of millet can produce very different weights of grain.',
  ],
];
const economy: Row[] = [
  [
    'exports',
    'TX.VAL.MRCH.CD.WT',
    'Goods exports',
    'US$',
    'exported more goods by value',
    'Merchandise trade covers physical goods that cross borders. It excludes services such as tourism and consulting. Price changes and exchange rates can affect the dollar value even when the same quantity ships.',
  ],
  [
    'imports',
    'TM.VAL.MRCH.CD.WT',
    'Goods imports',
    'US$',
    'imported more goods by value',
    'The value of goods entering a country includes inputs such as parts that factories turn into other products. Some of that value may cross the border again as exports.',
  ],
  [
    'trade',
    'NE.EXP.GNFS.CD',
    'Goods and services exports',
    'US$',
    'exported more goods and services by value',
    'A visitor paying for a hotel room abroad buys a service from the host economy. That purchase can count as an export even though no physical product leaves the country.',
  ],
  [
    'gdp',
    'NY.GDP.MKTP.CD',
    'Gross domestic product',
    'US$',
    'had a larger GDP',
    'GDP measures the value added by production within an economy. These figures use the prices and dollar exchange rates of each year, so growth in dollars also reflects inflation and currency swings.',
  ],
  [
    'gdp-person',
    'NY.GDP.PCAP.CD',
    'GDP per person',
    'US$',
    'had higher GDP per person',
    'Dividing GDP by the population makes economies of very different sizes easier to compare. This average gives no information about how income is distributed or what a dollar buys locally.',
  ],
  [
    'technology',
    'TX.VAL.TECH.CD',
    'High-tech exports',
    'US$',
    'exported more high-tech goods by value',
    'High-tech exports include products such as aircraft, computers and pharmaceuticals. An exported device can include parts made in several other countries, so the total differs from domestic value added.',
    true,
  ],
  [
    'passengers',
    'IS.AIR.PSGR',
    'Airline passengers',
    'passengers',
    'had airlines carrying more passengers',
    'The count follows airlines registered in each country, including on international routes. A passenger on a foreign airline can pass through a local airport without adding to this total.',
  ],
  [
    'departures',
    'IS.AIR.DPRT',
    'Airline departures',
    'flights',
    'had airlines operating more departures',
    'Each takeoff by an airline registered in the country counts, even on routes abroad. A small regional plane and a wide-body jet each add one departure.',
  ],
  [
    'patents',
    'IP.PAT.RESD',
    'Resident patent applications',
    'applications',
    'had more resident patent applications',
    'These are applications from residents filed at their home patent office. An application is an attempt to secure protection, and the office can still decide to deny it.',
    true,
  ],
];

function bank(category: Category, rows: Row[]): Definition[] {
  return rows.map(([id, key, name, unit, question, note, snapshot, skipGroup]) => ({
    id,
    category,
    key,
    name,
    unit,
    question,
    note,
    snapshot,
    skipGroup,
  }));
}
export const definitions: Definition[] = [
  ...crops.map(([crop, title, note]): Definition => ({
    id: crop,
    category: 'Food',
    key: crop + '-production',
    name: title + ' production',
    unit: 'tonnes',
    question:
      'produced more ' +
      ((
        {
          apple: 'apples',
          tomato: 'tomatoes',
          orange: 'oranges',
          potato: 'potatoes',
          avocado: 'avocados',
          soybean: 'soybeans',
          banana: 'bananas',
          'coffee-bean': 'coffee beans',
          'cocoa-bean': 'cocoa beans',
        } as Record<string, string>
      )[crop] ?? title.toLowerCase()),
    note,
    by: 'FAO via Our World in Data',
  })),
  ...bank('People', people),
  ...bank('Planet', planet),
  ...bank('Economy', economy),
  ...['Wind', 'Solar', 'Hydropower', 'Nuclear', 'Coal', 'Gas'].map((column): Definition => ({
    id: column.toLowerCase(),
    category: 'Planet',
    key: 'electricity-prod-source-stacked',
    column,
    name: column === 'Hydropower' ? 'Hydroelectricity' : column + ' power generation',
    unit: 'TWh',
    question:
      column === 'Hydropower'
        ? 'generated more hydroelectricity'
        : 'generated more electricity from ' +
          column.toLowerCase() +
          (column === 'Nuclear' ? ' power' : ''),
    by: 'Ember and Energy Institute via Our World in Data',
    note: (
      {
        Wind: 'A wind turbine produces electricity only when wind conditions permit. The same installed capacity can deliver very different amounts of energy depending on the site and the weather.',
        Solar:
          'These figures count electricity generated by solar power over a full year. Sunshine helps, but the number and size of solar installations also shape the result.',
        Hydropower:
          'Moving water turns turbines to generate electricity. Even with the same dams in place, a dry year can leave much less water available to flow through them.',
        Nuclear:
          'A reactor can run for long periods at a steady output. Refueling and maintenance can lower a country’s total even if the number of reactors stays the same.',
        Coal: 'This counts electricity made by burning coal inside the country. The coal itself may have been mined elsewhere, and some of the resulting power may flow across borders.',
        Gas: 'Gas turbines can ramp up when electricity demand rises. A plant used mostly at peak times produces much less over the year than one of the same size running continuously.',
      } as Record<string, string>
    )[column],
  })),
  {
    id: 'carbon',
    category: 'Planet',
    key: 'annual-co2-emissions-per-country',
    by: 'Global Carbon Budget via Our World in Data',
    name: 'Annual CO₂ emissions',
    question: 'emitted more CO₂',
    unit: 'tonnes',
    note: 'These emissions count fossil fuels and industry within national borders. The emissions from making an imported car belong to the producing country in this measure. Changes in land use are excluded.',
  },
];
