// data.js — every figure VietStat publishes, kept in one place.
//
// Each number carries the source and year it came from, and the views print
// that credit beside the figure wherever it appears. Values are the rounded,
// widely published ones: Vietnam's General Statistics Office (GSO) for the
// domestic series, the World Bank for the international ones, and Vietnam
// Customs / GSO for the 2024 trade totals. (Adult literacy: the World Bank
// series SE.ADT.LITR.ZS has no observation after 2022; its 2022 value,
// 96.13%, is the "about 96%" quoted here, so the card credits 2022.)

// The two publishers behind almost everything on the site.
export const PUBLISHERS = {
  gso: 'General Statistics Office of Vietnam (GSO)',
  worldBank: 'World Bank',
  customs: 'Vietnam Customs / GSO',
};

// Headline indicators for the Overview cards. `credit` is printed under the
// value on the card itself, and every card carries a publisher and a year.
// Exact figures keep `value` as the display string. Approximate figures are
// structured instead: a numeric `value`, `approx: true`, and the `display`
// string the card prints, so the natural wording ("about 38%") survives
// while tests can still assert the number underneath it.
export const HEADLINES = [
  { label: 'Population', value: '101.0', unit: 'million people', credit: 'GSO, 2024' },
  { label: 'GDP', value: 'US$476.3', unit: 'billion', credit: 'World Bank, 2024' },
  { label: 'GDP per capita', value: 'US$4,717', unit: 'per person', credit: 'World Bank, 2024' },
  { label: 'GDP growth', value: '7.09%', unit: 'real growth, year on year', credit: 'GSO, 2024' },
  { label: 'Urban population', value: 38, approx: true, display: 'about 38%', unit: 'of all residents', credit: 'GSO, 2024' },
  { label: 'Life expectancy', value: 74, approx: true, display: 'about 74', unit: 'years at birth', credit: 'World Bank, 2023' },
  { label: 'Adult literacy', value: 96, approx: true, display: 'about 96%', unit: 'of people aged 15+', credit: 'World Bank, 2022' },
  { label: 'Trade surplus', value: 'US$24.8', unit: 'billion, goods', credit: 'Vietnam Customs / GSO, 2024' },
];

// Population in millions, selected years. 2024 is the GSO figure; the
// earlier points are the World Bank series.
export const POPULATION_SERIES = [
  { year: 2010, millions: 88.4, credit: 'World Bank' },
  { year: 2015, millions: 93.6, credit: 'World Bank' },
  { year: 2020, millions: 98.1, credit: 'World Bank' },
  { year: 2023, millions: 100.3, credit: 'World Bank' },
  { year: 2024, millions: 101.0, credit: 'GSO' },
];

// Real GDP growth, percent year on year (GSO).
export const GROWTH_SERIES = [
  { year: 2019, pct: 7.02 },
  { year: 2020, pct: 2.91 },
  { year: 2021, pct: 2.56 },
  { year: 2022, pct: 8.02 },
  { year: 2023, pct: 5.05 },
  { year: 2024, pct: 7.09 },
];

// Age structure: share of the whole population in each band, percent.
// GSO 2024 estimates, rounded to whole points; the bands sum to 100.
export const AGE_BANDS = [
  { band: '0–14', share: 23, note: 'children' },
  { band: '15–29', share: 24, note: 'youth and young workers' },
  { band: '30–44', share: 23, note: 'prime working age' },
  { band: '45–59', share: 17, note: 'older working age' },
  { band: '60–74', share: 9, note: 'young retirees' },
  { band: '75+', share: 4, note: 'oldest residents' },
];

// Where people live: urban against rural, percent (GSO, 2024).
export const URBAN_RURAL = { urban: 38, rural: 62, credit: 'GSO, 2024' };

// The ten most populous provinces and provincial cities, population in
// millions (GSO 2024 estimates, rounded), with the region each belongs to.
export const PROVINCES = [
  { name: 'Ho Chi Minh City', region: 'Southeast', millions: 9.6 },
  { name: 'Hanoi', region: 'Red River Delta', millions: 8.7 },
  { name: 'Thanh Hoa', region: 'North Central', millions: 3.8 },
  { name: 'Nghe An', region: 'North Central', millions: 3.4 },
  { name: 'Dong Nai', region: 'Southeast', millions: 3.3 },
  { name: 'Binh Duong', region: 'Southeast', millions: 2.9 },
  { name: 'Hai Phong', region: 'Red River Delta', millions: 2.1 },
  { name: 'Bac Giang', region: 'Northeast', millions: 1.9 },
  { name: 'Bac Ninh', region: 'Red River Delta', millions: 1.5 },
  { name: 'Da Nang', region: 'South Central Coast', millions: 1.3 },
];

// Goods trade and investment, 2024 (Vietnam Customs / GSO for trade,
// GSO for foreign direct investment).
export const TRADE = {
  exports: 405.5,
  imports: 380.8,
  surplus: 24.8,
  credit: 'Vietnam Customs / GSO, 2024',
  // Exports minus imports is 24.7, not 24.8: the three totals are rounded
  // independently as published, and the published surplus is the one
  // computed from the unrounded figures. The note travels with the data so
  // every place the trade figures appear can explain the tenth.
  roundingNote:
    'Exports, imports and the surplus are each rounded as published, so exports minus imports gives US$24.7 billion while the published surplus — computed before rounding — is US$24.8 billion.',
};
export const FDI = { registered: 38.2, credit: 'GSO, 2024' };

// GDP per person across ASEAN, US dollars (World Bank, 2024, rounded).
export const ASEAN_GDP_PER_CAPITA = [
  { country: 'Singapore', usd: 90700 },
  { country: 'Malaysia', usd: 13900 },
  { country: 'Thailand', usd: 7800 },
  { country: 'Indonesia', usd: 5000 },
  { country: 'Vietnam', usd: 4717 },
  { country: 'Philippines', usd: 4100 },
  { country: 'Laos', usd: 2900 },
  { country: 'Cambodia', usd: 2600 },
  { country: 'Myanmar', usd: 1200 },
];

// Milestones the Trends page walks through.
export const MILESTONES = [
  { year: 2010, text: 'Population stands at 88.4 million (World Bank).' },
  { year: 2019, text: 'GDP grows 7.02%, the fastest of the pre-pandemic years shown (GSO).' },
  { year: 2020, text: 'Growth slows to 2.91% in the first pandemic year, still positive (GSO).' },
  { year: 2022, text: 'Growth rebounds to 8.02%, the strongest year in this series (GSO).' },
  { year: 2023, text: 'Population passes 100 million, reaching 100.3 million (World Bank).' },
  { year: 2024, text: 'Population reaches 101.0 million and GDP US$476.3 billion (GSO; World Bank).' },
];
