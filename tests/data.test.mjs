// tests/data.test.mjs — integrity checks for app/data.js.
//
// The site republishes official figures, so the data module is held to a
// simple contract: shares add up, every figure carries a publisher and a
// year, trade arithmetic is honest about rounding, and every publisher
// named anywhere is one of the three in PUBLISHERS.

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PUBLISHERS,
  HEADLINES,
  POPULATION_SERIES,
  AGE_BANDS,
  URBAN_RURAL,
  PROVINCES,
  TRADE,
  FDI,
  ASEAN_GDP_PER_CAPITA,
} from '../app/data.js';

// The publisher names a credit may use: the short "GSO" (spelled out in
// PUBLISHERS.gso), and the full strings of the other two entries.
const KNOWN_PUBLISHERS = new Set([
  PUBLISHERS.gso.match(/\(([^)]+)\)/)[1],
  PUBLISHERS.worldBank,
  PUBLISHERS.customs,
]);

function splitCredit(credit) {
  const m = /^(.+), (\d{4})$/.exec(credit);
  assert.ok(m, `credit "${credit}" ends with a publisher and a year`);
  return { publisher: m[1], year: Number(m[2]) };
}

test('AGE_BANDS shares sum to 100', () => {
  const total = AGE_BANDS.reduce((s, b) => s + b.share, 0);
  assert.ok(Math.abs(total - 100) <= 0.5, `age bands sum to ${total}`);
  for (const b of AGE_BANDS) {
    assert.ok(b.share > 0 && b.share < 100, `band ${b.band} has a sane share`);
  }
});

test('URBAN_RURAL shares sum to 100', () => {
  assert.equal(URBAN_RURAL.urban + URBAN_RURAL.rural, 100);
});

test('every HEADLINES card has a known publisher and a year', () => {
  assert.equal(HEADLINES.length, 8);
  for (const h of HEADLINES) {
    const { publisher, year } = splitCredit(h.credit);
    assert.ok(KNOWN_PUBLISHERS.has(publisher), `"${h.label}" cites unknown publisher "${publisher}"`);
    assert.ok(year >= 2000 && year <= 2030, `"${h.label}" has a plausible year (${year})`);
    assert.ok(h.label && h.unit, `"${h.label}" has a label and a unit`);
  }
});

test('approximate headlines are structured: numeric value, approx flag, display text', () => {
  const approx = HEADLINES.filter((h) => h.approx);
  assert.ok(approx.length >= 3, 'at least the urban, life-expectancy and literacy cards are approximate');
  for (const h of approx) {
    assert.equal(typeof h.value, 'number', `"${h.label}" value is numeric`);
    assert.ok(Number.isFinite(h.value) && h.value > 0);
    assert.equal(typeof h.display, 'string');
    assert.ok(h.display.startsWith('about '), `"${h.label}" display keeps the natural "about …" wording`);
    assert.ok(h.display.includes(String(h.value)), `"${h.label}" display shows its numeric value`);
  }
  const literacy = HEADLINES.find((h) => h.label === 'Adult literacy');
  assert.equal(literacy.credit, 'World Bank, 2022', 'literacy carries the verified World Bank year');
});

test('TRADE arithmetic is consistent within rounding, and the note explains it', () => {
  const diff = Math.abs(TRADE.exports - TRADE.imports - TRADE.surplus);
  // The published gap is exactly one tenth; the epsilon only absorbs
  // binary floating-point representation error (0.10000000000001208).
  assert.ok(diff <= 0.1 + 1e-9, `exports - imports - surplus = ${diff}`);
  assert.equal(typeof TRADE.roundingNote, 'string');
  assert.ok(TRADE.roundingNote.length > 20, 'roundingNote is a real explanation');
  assert.ok(splitCredit(TRADE.credit).publisher === PUBLISHERS.customs);
});

test('every ASEAN figure is a positive, finite number of dollars', () => {
  assert.ok(ASEAN_GDP_PER_CAPITA.length >= 5);
  for (const c of ASEAN_GDP_PER_CAPITA) {
    assert.ok(Number.isFinite(c.usd) && c.usd > 0, `${c.country} has usd > 0`);
    assert.ok(c.country.length > 0);
  }
  assert.ok(ASEAN_GDP_PER_CAPITA.some((c) => c.country === 'Vietnam'), 'Vietnam is in the comparison');
});

test('PROVINCES names are unique and the data is valid', () => {
  const names = PROVINCES.map((p) => p.name);
  assert.equal(new Set(names).size, names.length, 'no duplicate province names');
  for (const p of PROVINCES) {
    assert.ok(Number.isFinite(p.millions) && p.millions > 0, `${p.name} has a positive population`);
    assert.ok(typeof p.region === 'string' && p.region.length > 0, `${p.name} has a region`);
  }
});

test('PROVINCES is exactly the Niên giám 2024 Table 21 top ten, one rounding rule', () => {
  assert.equal(PROVINCES.length, 10, 'exactly ten provinces');
  const names = PROVINCES.map((p) => p.name);
  assert.ok(names.includes('Hai Duong'), 'Hai Duong is in the top ten');
  assert.ok(names.includes('Dak Lak'), 'Dak Lak is in the top ten');
  assert.ok(!names.includes('Bac Ninh'), 'Bac Ninh is not in the top ten');
  assert.ok(!names.includes('Da Nang'), 'Da Nang is not in the top ten');
  for (let i = 1; i < PROVINCES.length; i++) {
    assert.ok(
      PROVINCES[i].millions <= PROVINCES[i - 1].millions,
      `values non-increasing at index ${i} (${PROVINCES[i - 1].name} -> ${PROVINCES[i].name})`,
    );
  }
  assert.equal(PROVINCES[0].millions, 9.5, 'Ho Chi Minh City rounds to 9.5');
  assert.equal(PROVINCES[PROVINCES.length - 1].millions, 1.9, 'Dak Lak rounds to 1.9');
  assert.equal(PROVINCES.find((p) => p.name === 'Hai Duong').region, 'Red River Delta');
  assert.equal(PROVINCES.find((p) => p.name === 'Dak Lak').region, 'Central Highlands');
});

test('ASEAN_GDP_PER_CAPITA covers all ten members, Brunei second, Vietnam sixth', () => {
  assert.equal(ASEAN_GDP_PER_CAPITA.length, 10, 'all ten ASEAN members');
  assert.equal(ASEAN_GDP_PER_CAPITA[0].country, 'Singapore');
  assert.equal(ASEAN_GDP_PER_CAPITA[0].usd, 94900, 'Singapore is US$94,900');
  assert.equal(ASEAN_GDP_PER_CAPITA[1].country, 'Brunei', 'Brunei is second');
  assert.equal(ASEAN_GDP_PER_CAPITA[1].usd, 33200, 'Brunei is US$33,200');
  assert.equal(ASEAN_GDP_PER_CAPITA[5].country, 'Vietnam', 'Vietnam is sixth (index 5)');
  assert.equal(ASEAN_GDP_PER_CAPITA[5].usd, 4717, 'Vietnam keeps its exact US$4,717');
  assert.equal(ASEAN_GDP_PER_CAPITA[9].country, 'Myanmar');
  assert.equal(ASEAN_GDP_PER_CAPITA[9].usd, 1400, 'Myanmar is last at US$1,400');
  for (let i = 1; i < ASEAN_GDP_PER_CAPITA.length; i++) {
    assert.ok(
      ASEAN_GDP_PER_CAPITA[i].usd <= ASEAN_GDP_PER_CAPITA[i - 1].usd,
      `values non-increasing at index ${i} (${ASEAN_GDP_PER_CAPITA[i - 1].country} -> ${ASEAN_GDP_PER_CAPITA[i].country})`,
    );
  }
});

test('every publisher cited in the series data matches PUBLISHERS', () => {
  for (const p of POPULATION_SERIES) {
    assert.ok(KNOWN_PUBLISHERS.has(p.credit), `population ${p.year} cites "${p.credit}"`);
  }
  assert.equal(splitCredit(URBAN_RURAL.credit).publisher, 'GSO');
  assert.equal(splitCredit(FDI.credit).publisher, 'GSO');
});
