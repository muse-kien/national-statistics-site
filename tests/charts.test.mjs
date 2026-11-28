// tests/charts.test.mjs — the chart builders in app/charts.js.
//
// Contract: every chart returns an <svg> string with role="img", an
// aria-label and a <title>; and no input — empty series, zero values,
// non-positive or non-finite numbers (the raw material of a log scale
// gone wrong) — can make a chart throw or leak NaN/Infinity into markup.

import test from 'node:test';
import assert from 'node:assert/strict';

import { barChart, lineChart, hbarChart, pyramidChart, donutChart, niceCeiling } from '../app/charts.js';

function assertAccessibleSvg(svg) {
  assert.ok(svg.startsWith('<svg'), 'output is an svg element');
  assert.ok(svg.includes('role="img"'), 'svg has role="img"');
  assert.ok(svg.includes('aria-label="'), 'svg has an aria-label');
  assert.ok(svg.includes('<title>'), 'svg has a <title>');
}

function assertClean(svg) {
  assert.ok(!/NaN/.test(svg), 'no NaN in the markup');
  assert.ok(!/Infinity/.test(svg), 'no Infinity in the markup');
}

test('barChart renders an accessible svg for ordinary data', () => {
  const svg = barChart([
    { label: '2023', value: 5.05, display: '5.05%' },
    { label: '2024', value: 7.09, display: '7.09%' },
  ]);
  assertAccessibleSvg(svg);
  assertClean(svg);
});

test('barChart survives empty and all-zero data', () => {
  assertAccessibleSvg(barChart([]));
  const zeros = barChart([
    { label: 'a', value: 0, display: '0' },
    { label: 'b', value: 0, display: '0' },
  ]);
  assertAccessibleSvg(zeros);
  assertClean(zeros);
});

test('lineChart survives empty, single-point and zero data', () => {
  assertAccessibleSvg(lineChart([]));
  const single = lineChart([{ x: '2024', y: 101.0, display: '101.0' }]);
  assertAccessibleSvg(single);
  assertClean(single);
  assertClean(lineChart([{ x: '2024', y: 0, display: '0' }], { yMin: 0 }));
});

test('hbarChart never emits NaN/Infinity for zero, negative or non-finite values', () => {
  // Math.log10(0) is -Infinity: exactly what a log scale would feed in.
  const svg = hbarChart([
    { label: 'zero', value: 0, display: 'US$0' },
    { label: 'log-of-zero', value: Math.log10(0), display: 'US$0' },
    { label: 'negative', value: -5, display: '-5' },
    { label: 'not-a-number', value: NaN, display: '—' },
    { label: 'fine', value: 42, display: 'US$42' },
  ]);
  assertAccessibleSvg(svg);
  assertClean(svg);
  assertAccessibleSvg(hbarChart([]));
});

test('pyramidChart and donutChart survive empty and zero data', () => {
  assertAccessibleSvg(pyramidChart([]));
  const zeroPyramid = pyramidChart([{ band: '0–14', share: 0 }]);
  assertAccessibleSvg(zeroPyramid);
  assertClean(zeroPyramid);
  const zeroDonut = donutChart(
    [
      { label: 'Urban', share: 0, color: '#c8102e' },
      { label: 'Rural', share: 0, color: '#1d3a6e' },
    ],
    '0m',
  );
  assertAccessibleSvg(zeroDonut);
  assertClean(zeroDonut);
});

test('chart text is escaped, not interpolated raw', () => {
  const svg = barChart([{ label: '<script>', value: 1, display: 'a & b' }], { title: 'x < y' });
  assert.ok(!svg.includes('<script>'), 'label markup is escaped');
  assert.ok(svg.includes('a &amp; b'), 'ampersand is escaped');
  assert.ok(svg.includes('x &lt; y'), 'title is escaped');
});

test('niceCeiling always returns a finite positive ceiling', () => {
  for (const v of [0, -3, NaN, Infinity, -Infinity, undefined]) {
    const c = niceCeiling(v);
    assert.ok(Number.isFinite(c) && c > 0, `niceCeiling(${v}) = ${c}`);
  }
  assert.equal(niceCeiling(7.45), 10);
  assert.equal(niceCeiling(101), 200);
});
