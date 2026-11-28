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

test('every publisher cited in the series data matches PUBLISHERS', () => {
  for (const p of POPULATION_SERIES) {
    assert.ok(KNOWN_PUBLISHERS.has(p.credit), `population ${p.year} cites "${p.credit}"`);
  }
  assert.equal(splitCredit(URBAN_RURAL.credit).publisher, 'GSO');
  assert.equal(splitCredit(FDI.credit).publisher, 'GSO');
});
