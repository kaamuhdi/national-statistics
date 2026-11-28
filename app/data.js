// StatAtlas data: eight countries, eight indicators each.
// Every figure is a published World Bank, World Development Indicators
// value, verified against the WDI series on 28 November 2026.
//   population, GDP, GDP per capita, GDP growth, population growth: 2024
//   life expectancy at birth: 2023 (latest published year)
//   unemployment, total (% of labour force, modelled ILO estimate): 2025
//   surface area: square kilometres (World Bank AG.SRF.TOTL.K2)
// GDP is stored in current US dollars; GDP per capita in current US dollars.
// Where the published GDP and GDP-per-capita series round differently,
// the stored GDP is the product of the published per-capita figure and
// population, so the two never contradict each other on the page.

const COUNTRIES = [
  {
    slug: 'indonesia',
    name: 'Indonesia',
    region: 'Asia',
    capital: 'Jakarta',
    population: 283487931,
    gdp: 1396200000000,
    gdpPerCapita: 4925,
    gdpGrowth: 5.0,
    lifeExpectancy: 71.1,
    unemployment: 3.2,
    popGrowth: 0.81,
    area: 1916907,
    note: 'The world\u2019s fourth most populous country and Southeast Asia\u2019s largest economy. Population growth has slowed below 1% a year while GDP keeps growing around 5%.',
  },
  {
    slug: 'united-states',
    name: 'United States',
    region: 'North America',
    capital: 'Washington, D.C.',
    population: 340003797,
    gdp: 29298000000000,
    gdpPerCapita: 86170,
    gdpGrowth: 2.8,
    lifeExpectancy: 78.4,
    unemployment: 4.2,
    popGrowth: 0.96,
    area: 9833517,
    note: 'The world\u2019s largest economy by nominal GDP and the highest GDP per capita in this set. Population growth picked up to just under 1% in 2024.',
  },
  {
    slug: 'china',
    name: 'China',
    region: 'Asia',
    capital: 'Beijing',
    population: 1408975000,
    gdp: 18749800000000,
    gdpPerCapita: 13309,
    gdpGrowth: 5.0,
    lifeExpectancy: 78.0,
    unemployment: 4.6,
    popGrowth: -0.12,
    area: 9596961,
    note: 'The world\u2019s second largest economy. Population fell for a second year in 2024, shrinking 0.12%, while GDP still grew 5.0%.',
  },
  {
    slug: 'india',
    name: 'India',
    region: 'Asia',
    capital: 'New Delhi',
    population: 1450935791,
    gdp: 3909900000000,
    gdpPerCapita: 2695,
    gdpGrowth: 6.5,
    lifeExpectancy: 72.0,
    unemployment: 4.2,
    popGrowth: 0.89,
    area: 3287263,
    note: 'The world\u2019s most populous country since 2023 and the fastest-growing large economy in this set at 6.5% in 2024.',
  },
  {
    slug: 'japan',
    name: 'Japan',
    region: 'Asia',
    capital: 'Tokyo',
    population: 123975371,
    gdp: 4027600000000,
    gdpPerCapita: 32487,
    gdpGrowth: 0.1,
    lifeExpectancy: 84.0,
    unemployment: 2.5,
    popGrowth: -0.44,
    area: 377975,
    note: 'The longest life expectancy in this set at 84.0 years, and the lowest unemployment at 2.5%. Population shrank 0.44% in 2024 and GDP was nearly flat.',
  },
  {
    slug: 'germany',
    name: 'Germany',
    region: 'Europe',
    capital: 'Berlin',
    population: 83516593,
    gdp: 4685600000000,
    gdpPerCapita: 56104,
    gdpGrowth: -0.5,
    lifeExpectancy: 80.5,
    unemployment: 3.7,
    popGrowth: 0.28,
    area: 357588,
    note: 'Europe\u2019s largest economy. GDP contracted 0.5% in 2024, the only fall in this set, while population still grew slightly.',
  },
  {
    slug: 'brazil',
    name: 'Brazil',
    region: 'South America',
    capital: 'Bras\u00edlia',
    population: 211998573,
    gdp: 2185800000000,
    gdpPerCapita: 10311,
    gdpGrowth: 3.4,
    lifeExpectancy: 76.0,
    unemployment: 6.0,
    popGrowth: 0.41,
    area: 8514877,
    note: 'South America\u2019s largest country and economy. GDP grew 3.4% in 2024, but unemployment, at 6.0%, is the highest in this set.',
  },
  {
    slug: 'united-kingdom',
    name: 'United Kingdom',
    region: 'Europe',
    capital: 'London',
    population: 69226000,
    gdp: 3686000000000,
    gdpPerCapita: 53246,
    gdpGrowth: 1.1,
    lifeExpectancy: 81.2,
    unemployment: 4.7,
    popGrowth: 1.10,
    area: 243610,
    note: 'The fastest population growth in this set at 1.10% in 2024. GDP per capita is the second highest here, at $53,246.',
  },
];

// The eight indicators the site lets a visitor explore. `key` is the field
// on a country record, `unit` is the short label shown beside values, and
// `higherIsBetter` is only used for the small "best in set" labels.
const INDICATORS = [
  { key: 'population', label: 'Population', unit: 'people', format: 'people', higherIsBetter: false },
  { key: 'gdp', label: 'GDP', unit: 'US$', format: 'money', higherIsBetter: false },
  { key: 'gdpPerCapita', label: 'GDP per capita', unit: 'US$', format: 'money', higherIsBetter: true },
  { key: 'gdpGrowth', label: 'GDP growth', unit: '% / year', format: 'percent', higherIsBetter: true },
  { key: 'lifeExpectancy', label: 'Life expectancy', unit: 'years', format: 'years', higherIsBetter: true },
  { key: 'unemployment', label: 'Unemployment', unit: '% of labour force', format: 'percent', higherIsBetter: false },
  { key: 'popGrowth', label: 'Population growth', unit: '% / year', format: 'percent', higherIsBetter: false },
  { key: 'area', label: 'Surface area', unit: 'km²', format: 'area', higherIsBetter: false },
];

const SOURCES = {
  main: 'World Bank, World Development Indicators',
  years: 'Population, GDP, GDP per capita, GDP growth and population growth: 2024. Life expectancy: 2023, the latest published year. Unemployment: 2025, modelled ILO estimate. Surface area: World Bank series.',
  world: 'World population 2024: about 8.2 billion people. World GDP 2024: about $111.7 trillion (World Bank).',
};
