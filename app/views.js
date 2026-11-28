// views.js — the seven sections of VietStat, one render function each.
//
// A view is a function that returns the section's HTML as a string; views
// with controls also export a mount function that main.js calls after the
// HTML is in the page, to wire those controls up. Every figure is printed
// with the source and year it came from, right where it appears.

import {
  HEADLINES,
  POPULATION_SERIES,
  GROWTH_SERIES,
  AGE_BANDS,
  URBAN_RURAL,
  PROVINCES,
  TRADE,
  FDI,
  ASEAN_GDP_PER_CAPITA,
  MILESTONES,
  PUBLISHERS,
} from './data.js';
import { barChart, lineChart, hbarChart, pyramidChart, donutChart } from './charts.js';

const money = (n) => n.toLocaleString('en-US');

// A headline stat card: the figure large, its credit small beneath it.
function statCard({ label, value, unit, credit }) {
  return `<article class="stat-card">
    <p class="stat-label">${label}</p>
    <p class="stat-value">${value}</p>
    <p class="stat-unit">${unit}</p>
    <p class="stat-credit">Source: ${credit}</p>
  </article>`;
}

// A titled panel wrapping a chart, with the chart's credit line under it.
function panel(title, bodyHtml, credit) {
  return `<section class="panel">
    <h3>${title}</h3>
    ${bodyHtml}
    <p class="credit">Source: ${credit}</p>
  </section>`;
}

/* ---------------- Overview ---------------- */

export function overviewView() {
  const cards = HEADLINES.map(statCard).join('');
  const growth = barChart(
    GROWTH_SERIES.map((g) => ({ label: String(g.year), value: g.pct, display: g.pct.toFixed(2) + '%' })),
    { height: 230, highlightLast: true },
  );
  const topProvinces = hbarChart(
    PROVINCES.slice(0, 5).map((p) => ({ label: p.name, value: p.millions, display: p.millions.toFixed(1) + 'm' })),
  );
  return `
  <header class="page-head">
    <h2>Vietnam at a glance</h2>
    <p class="lede">The headline numbers of the country, each with the office that published it and the year it describes. Follow the sections above for the full series behind every card.</p>
  </header>
  <div class="stat-grid">${cards}</div>
  <div class="two-col">
    ${panel('Real GDP growth, percent a year', growth, 'GSO, 2019–2024')}
    ${panel('Five largest provinces by population, millions', topProvinces, 'GSO 2024 estimates')}
  </div>
  <section class="panel">
    <h3>Where to go next</h3>
    <ul class="link-list">
      <li><a href="#/population">Population</a> — 101.0 million people in 2024, how fast the count is growing, and the age shape of the country.</li>
      <li><a href="#/economy">Economy</a> — a US$476.3 billion economy in 2024, its growth path, trade and foreign investment.</li>
      <li><a href="#/regions">Regions</a> — the ten most populous provinces, grouped by region, in a table you can sort.</li>
      <li><a href="#/trends">Trends</a> — fourteen years of population and growth, with the milestones along the way.</li>
      <li><a href="#/compare">Compare</a> — Vietnam's income per person set against its ASEAN neighbours.</li>
    </ul>
  </section>`;
}

/* ---------------- Population ---------------- */

export function populationView() {
  const line = lineChart(
    POPULATION_SERIES.map((p) => ({ x: String(p.year), y: p.millions, display: p.millions.toFixed(1) })),
    { yMin: 80, formatY: (v) => v.toFixed(0) + 'm' },
  );
  const pyramid = pyramidChart(AGE_BANDS);
  const donut = donutChart(
    [
      { label: 'Urban', share: URBAN_RURAL.urban, color: '#c8102e' },
      { label: 'Rural', share: URBAN_RURAL.rural, color: '#1d3a6e' },
    ],
    '101.0m',
  );
  const bandRows = AGE_BANDS.map(
    (b) => `<tr><td>${b.band}</td><td class="num">${b.share}%</td><td>${b.note}</td></tr>`,
  ).join('');
  return `
  <header class="page-head">
    <h2>Population</h2>
    <p class="lede">Vietnam counted <strong>101.0 million</strong> residents in 2024 (GSO) — the fifteenth most populous country in the world, and still growing by roughly a million people a year.</p>
  </header>
  <div class="two-col">
    ${panel('Population by year, millions', line, 'World Bank 2010–2023; GSO 2024')}
    <section class="panel">
      <h3>City and countryside, 2024</h3>
      <div class="donut-row">
        ${donut}
        <ul class="legend">
          <li><span class="swatch" style="background:#c8102e"></span>Urban — about ${URBAN_RURAL.urban}%</li>
          <li><span class="swatch" style="background:#1d3a6e"></span>Rural — about ${URBAN_RURAL.rural}%</li>
        </ul>
      </div>
      <p class="credit">Source: ${URBAN_RURAL.credit}. Urbanisation is rising steadily as workers move to the industrial cities of the Southeast and the Red River Delta.</p>
    </section>
  </div>
  <div class="two-col">
    ${panel('Age structure, share of population', pyramid, 'GSO 2024 estimates, rounded')}
    <section class="panel">
      <h3>Reading the pyramid</h3>
      <table class="data-table">
        <thead><tr><th>Age band</th><th class="num">Share</th><th>Who they are</th></tr></thead>
        <tbody>${bandRows}</tbody>
      </table>
      <p class="credit">Source: GSO 2024 estimates, rounded. Working-age bands (15–59) hold about 64% of the population — the demographic window Vietnam's factories are built on. Life expectancy is about 74 years (World Bank, 2023) and adult literacy about 96% (World Bank).</p>
    </section>
  </div>`;
}

/* ---------------- Economy ---------------- */

export function economyView() {
  const growth = barChart(
    GROWTH_SERIES.map((g) => ({ label: String(g.year), value: g.pct, display: g.pct.toFixed(2) + '%' })),
    { highlightLast: true },
  );
  const trade = hbarChart([
    { label: 'Exports', value: TRADE.exports, display: 'US$' + TRADE.exports + 'bn' },
    { label: 'Imports', value: TRADE.imports, display: 'US$' + TRADE.imports + 'bn' },
    { label: 'Surplus', value: TRADE.surplus, display: 'US$' + TRADE.surplus + 'bn', highlight: true },
  ]);
  return `
  <header class="page-head">
    <h2>Economy</h2>
    <p class="lede">Gross domestic product reached <strong>US$476.3 billion</strong> in 2024 (World Bank), or <strong>US$4,717 per person</strong> — an export-led economy that kept growing through the pandemic years.</p>
  </header>
  <div class="stat-grid">
    ${statCard({ label: 'GDP', value: 'US$476.3', unit: 'billion, current prices', credit: 'World Bank, 2024' })}
    ${statCard({ label: 'GDP per capita', value: 'US$4,717', unit: 'per person', credit: 'World Bank, 2024' })}
    ${statCard({ label: 'Growth 2024', value: '7.09%', unit: 'real, year on year', credit: 'GSO, 2024' })}
    ${statCard({ label: 'Registered FDI', value: 'US$' + FDI.registered, unit: 'billion, new pledges', credit: FDI.credit })}
  </div>
  ${panel('Real GDP growth, percent a year', growth, 'GSO, 2019–2024')}
  <div class="two-col">
    ${panel('Goods trade, 2024', trade, TRADE.credit)}
    <section class="panel">
      <h3>An economy that sells to the world</h3>
      <p>Exports of goods brought in <strong>US$405.5 billion</strong> in 2024 against US$380.8 billion of imports, a surplus of about <strong>US$24.8 billion</strong> (Vietnam Customs / GSO, 2024). Phones, computers, machinery, garments and footwear lead the export list.</p>
      <p>Foreign investors registered <strong>US$38.2 billion</strong> of new direct investment in 2024 (GSO), much of it in the electronics corridors of Bac Ninh, Bac Giang, Hai Phong and the Southeast — the same provinces that top the population table in <a href="#/regions">Regions</a>.</p>
    </section>
  </div>`;
}

/* ---------------- Regions ---------------- */

let provinceSort = { key: 'millions', dir: -1 };

function provinceRows() {
  const rows = [...PROVINCES].sort((a, b) => {
    const k = provinceSort.key;
    const va = a[k];
    const vb = b[k];
    const cmp = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
    return cmp * provinceSort.dir;
  });
  return rows
    .map(
      (p) => `<tr>
        <td>${p.name}</td>
        <td>${p.region}</td>
        <td class="num">${p.millions.toFixed(1)}</td>
        <td class="num">${((p.millions / 101.0) * 100).toFixed(1)}%</td>
      </tr>`,
    )
    .join('');
}

function regionCards() {
  const byRegion = new Map();
  for (const p of PROVINCES) {
    if (!byRegion.has(p.region)) byRegion.set(p.region, []);
    byRegion.get(p.region).push(p);
  }
  return [...byRegion.entries()]
    .map(([region, list]) => {
      const total = list.reduce((s, p) => s + p.millions, 0);
      const names = list.map((p) => `${p.name} (${p.millions.toFixed(1)}m)`).join(' · ');
      return `<article class="region-card">
        <h4>${region}</h4>
        <p class="region-total">${total.toFixed(1)} million</p>
        <p class="region-names">${names}</p>
      </article>`;
    })
    .join('');
}

export function regionsView() {
  return `
  <header class="page-head">
    <h2>Regions and provinces</h2>
    <p class="lede">Two metropolitan giants anchor the country: Ho Chi Minh City in the Southeast and Hanoi in the Red River Delta. Together with their industrial neighbours they hold much of Vietnam's factory workforce.</p>
  </header>
  <section class="panel">
    <h3>Regions of the ten largest provinces</h3>
    <div class="region-grid">${regionCards()}</div>
    <p class="credit">Totals add up the provinces listed below only. Source: GSO 2024 estimates, rounded.</p>
  </section>
  <section class="panel">
    <h3>The ten most populous provinces</h3>
    <p class="hint">Select a column heading to sort the table by it; select it again to reverse the order.</p>
    <table class="data-table sortable" id="province-table">
      <thead><tr>
        <th data-key="name" tabindex="0">Province</th>
        <th data-key="region" tabindex="0">Region</th>
        <th data-key="millions" tabindex="0" class="num">Population (millions)</th>
        <th class="num">Share of Vietnam</th>
      </tr></thead>
      <tbody>${provinceRows()}</tbody>
    </table>
    <p class="credit">Source: GSO 2024 estimates, rounded. Shares are computed against the national population of 101.0 million (GSO, 2024).</p>
  </section>`;
}

export function mountRegions(root) {
  const table = root.querySelector('#province-table');
  if (!table) return;
  const render = () => {
    table.querySelector('tbody').innerHTML = provinceRows();
    table.querySelectorAll('th[data-key]').forEach((th) => {
      const active = th.dataset.key === provinceSort.key;
      th.textContent = th.textContent.replace(/ [▲▼]$/, '');
      if (active) th.textContent += provinceSort.dir === 1 ? ' ▲' : ' ▼';
    });
  };
  table.querySelectorAll('th[data-key]').forEach((th) => {
    const choose = () => {
      const key = th.dataset.key;
      if (provinceSort.key === key) provinceSort.dir *= -1;
      else provinceSort = { key, dir: key === 'millions' ? -1 : 1 };
      render();
    };
    th.addEventListener('click', choose);
    th.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        choose();
      }
    });
  });
  render();
}

/* ---------------- Trends ---------------- */

let trendMode = 'population';

function trendChart() {
  if (trendMode === 'population') {
    return lineChart(
      POPULATION_SERIES.map((p) => ({ x: String(p.year), y: p.millions, display: p.millions.toFixed(1) })),
      { yMin: 80, formatY: (v) => v.toFixed(0) + 'm' },
    );
  }
  return barChart(
    GROWTH_SERIES.map((g) => ({ label: String(g.year), value: g.pct, display: g.pct.toFixed(2) + '%' })),
    { highlightLast: true },
  );
}

export function trendsView() {
  const items = MILESTONES.map(
    (m) => `<li><span class="mile-year">${m.year}</span><span class="mile-text">${m.text}</span></li>`,
  ).join('');
  return `
  <header class="page-head">
    <h2>Trends</h2>
    <p class="lede">Fourteen years of people and growth: the population up by 12.6 million since 2010, and an economy that slowed in the pandemic without ever shrinking.</p>
  </header>
  <section class="panel">
    <h3>Choose a series</h3>
    <div class="toggle-row" role="group" aria-label="Trend series">
      <button type="button" class="toggle" data-mode="population">Population, millions</button>
      <button type="button" class="toggle" data-mode="growth">GDP growth, % a year</button>
    </div>
    <div id="trend-chart">${trendChart()}</div>
    <p class="credit" id="trend-credit">Source: World Bank 2010–2023; GSO 2024.</p>
  </section>
  <section class="panel">
    <h3>Milestones</h3>
    <ul class="timeline">${items}</ul>
  </section>`;
}

export function mountTrends(root) {
  const buttons = root.querySelectorAll('.toggle');
  const paint = () => {
    buttons.forEach((b) => b.classList.toggle('on', b.dataset.mode === trendMode));
    root.querySelector('#trend-chart').innerHTML = trendChart();
    root.querySelector('#trend-credit').textContent =
      trendMode === 'population' ? 'Source: World Bank 2010–2023; GSO 2024.' : 'Source: GSO, 2019–2024.';
  };
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      trendMode = b.dataset.mode;
      paint();
    }),
  );
  paint();
}

/* ---------------- Compare ---------------- */

let compareScale = 'linear';
let compareOrder = 'desc';

function compareChart() {
  const rows = [...ASEAN_GDP_PER_CAPITA].sort((a, b) =>
    compareOrder === 'desc' ? b.usd - a.usd : a.usd - b.usd,
  );
  return hbarChart(
    rows.map((c) => ({
      label: c.country,
      value: compareScale === 'log' ? Math.log10(c.usd) : c.usd,
      display: 'US$' + money(c.usd),
      highlight: c.country === 'Vietnam',
    })),
    { color: '#33507f' },
  );
}

export function compareView() {
  return `
  <header class="page-head">
    <h2>Vietnam among its neighbours</h2>
    <p class="lede">Income per person across Southeast Asia in 2024. Vietnam, at <strong>US$4,717</strong>, sits in the middle of ASEAN — ahead of the Philippines, Laos, Cambodia and Myanmar, behind Indonesia, Thailand, Malaysia and the city-state of Singapore.</p>
  </header>
  <section class="panel">
    <h3>GDP per capita, US dollars, 2024</h3>
    <div class="toggle-row" role="group" aria-label="Chart options">
      <button type="button" class="toggle" data-opt="scale">Scale: linear</button>
      <button type="button" class="toggle" data-opt="order">Order: richest first</button>
    </div>
    <div id="compare-chart">${compareChart()}</div>
    <p class="credit">Source: World Bank, 2024, rounded. Vietnam is drawn in red. Singapore's income per person is about nineteen times Vietnam's, which flattens every other bar on a linear scale — switch to the logarithmic scale to compare the rest of the field.</p>
  </section>
  <section class="panel">
    <h3>What the gap means</h3>
    <p>Vietnam's income per person has climbed past the Philippines and is closing on Indonesia's US$5,000. At the 7.09% growth recorded in 2024 (GSO), incomes double in roughly a decade if the pace holds — the arithmetic behind the country's upper-middle-income ambitions. The figures here are in current US dollars, so exchange-rate moves show up in them as well as real growth.</p>
  </section>`;
}

export function mountCompare(root) {
  const scaleBtn = root.querySelector('[data-opt="scale"]');
  const orderBtn = root.querySelector('[data-opt="order"]');
  const paint = () => {
    scaleBtn.textContent = 'Scale: ' + compareScale;
    orderBtn.textContent = 'Order: ' + (compareOrder === 'desc' ? 'richest first' : 'poorest first');
    root.querySelector('#compare-chart').innerHTML = compareChart();
  };
  scaleBtn.addEventListener('click', () => {
    compareScale = compareScale === 'linear' ? 'log' : 'linear';
    paint();
  });
  orderBtn.addEventListener('click', () => {
    compareOrder = compareOrder === 'desc' ? 'asc' : 'desc';
    paint();
  });
  paint();
}

/* ---------------- Sources ---------------- */

export function sourcesView() {
  return `
  <header class="page-head">
    <h2>Sources and method</h2>
    <p class="lede">VietStat republishes official figures; it does not survey anyone itself. Every number on the site names its publisher and year where it appears, and the publishers are these.</p>
  </header>
  <div class="source-grid">
    <article class="source-card">
      <h3>${PUBLISHERS.gso}</h3>
      <p>Vietnam's national statistics office, under the Ministry of Planning and Investment. It runs the population censuses and the annual statistical yearbook, and publishes the figures used here for population (2024), GDP growth, the age structure, urbanisation, provincial populations and foreign direct investment.</p>
    </article>
    <article class="source-card">
      <h3>${PUBLISHERS.worldBank}</h3>
      <p>The World Bank's open data programme harmonises national figures so countries can be compared. VietStat takes from it the GDP and GDP per capita totals for 2024, the population series to 2023, life expectancy, literacy, and the ASEAN income comparison.</p>
    </article>
    <article class="source-card">
      <h3>${PUBLISHERS.customs}</h3>
      <p>Vietnam Customs records every goods shipment crossing the border; its totals, published with the GSO, give the 2024 exports, imports and trade surplus quoted on the Economy page.</p>
    </article>
  </div>
  <section class="panel">
    <h3>How to read these pages</h3>
    <ul class="plain-list">
      <li><strong>Rounding.</strong> Figures are rounded as published — populations to a tenth of a million, money to a tenth of a billion — so rows may not add exactly to their totals.</li>
      <li><strong>Estimates.</strong> Provincial populations and the age bands are the GSO's 2024 estimates, not census counts; the last full census was in 2019.</li>
      <li><strong>Current dollars.</strong> GDP figures are in current US dollars: they move with the exchange rate as well as with the real economy. Growth rates, by contrast, are real (inflation-adjusted) and come from the GSO.</li>
      <li><strong>Credits travel with the figures.</strong> If a number on this site has no source and year beside it, that is a defect — the sections above are built so it should not happen.</li>
    </ul>
  </section>`;
}
