// tests/charts.test.mjs — the chart builders in app/charts.js.
//
// Contract: every chart returns an <svg> string with role="img", an
// aria-label and a <title>; and no input — empty series, zero values,
// non-positive or non-finite numbers (the raw material of a log scale
// gone wrong) — can make a chart throw or leak NaN/Infinity into markup.

import test from 'node:test';
import assert from 'node:assert/strict';

import { barChart, lineChart, hbarChart, pyramidChart, donutChart, niceCeiling } from '../app/charts.js';
import { POPULATION_SERIES } from '../app/data.js';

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

// The y-axis tick labels are the right-aligned texts at x="38" that
// gridlines emit. Parse them back out of the SVG so the axis direction is
// tested on the markup itself, not on the arithmetic that produced it.
function yTicks(svg) {
  const out = [];
  const re = /<text x="38" y="(-?[\d.]+)" text-anchor="end"[^>]*>([^<]+)<\/text>/g;
  let m;
  while ((m = re.exec(svg)) !== null) {
    const value = parseFloat(m[2]);
    if (Number.isFinite(value)) out.push({ value, y: parseFloat(m[1]) });
  }
  return out;
}

// Regression test for the inverted-axis bug: on screen, a larger value
// must sit HIGHER (smaller y) than a smaller value, for every tick pair.
function assertAxisIncreasesUpward(svg, name) {
  const ticks = yTicks(svg);
  assert.ok(ticks.length >= 3, `${name}: expected at least 3 y-axis ticks, got ${ticks.length}`);
  const byValue = [...ticks].sort((a, b) => a.value - b.value);
  for (let i = 1; i < byValue.length; i++) {
    assert.ok(
      byValue[i].y < byValue[i - 1].y,
      `${name}: tick ${byValue[i].value} at y=${byValue[i].y} must be above tick ${byValue[i - 1].value} at y=${byValue[i - 1].y}`,
    );
  }
  // The smallest tick labels the bottom of the plot, the largest the top.
  assert.equal(Math.max(...ticks.map((t) => t.y)), byValue[0].y, `${name}: smallest value is the lowest label`);
  assert.equal(Math.min(...ticks.map((t) => t.y)), byValue[byValue.length - 1].y, `${name}: largest value is the highest label`);
}

test('barChart y-axis increases upward (largest tick at the top)', () => {
  const svg = barChart([
    { label: '2019', value: 7.02, display: '7.02%' },
    { label: '2020', value: 2.91, display: '2.91%' },
    { label: '2024', value: 7.09, display: '7.09%' },
  ]);
  assertAxisIncreasesUpward(svg, 'barChart');
});

test('lineChart y-axis increases upward with a truncated axis', () => {
  const svg = lineChart(
    [
      { x: '2010', y: 88.4, display: '88.4' },
      { x: '2020', y: 98.1, display: '98.1' },
      { x: '2024', y: 101.0, display: '101.0' },
    ],
    { yMin: 80 },
  );
  assertAxisIncreasesUpward(svg, 'lineChart (truncated)');
});

test('lineChart y-axis increases upward from zero', () => {
  const svg = lineChart([
    { x: 'a', y: 3, display: '3' },
    { x: 'b', y: 9, display: '9' },
  ]);
  assertAxisIncreasesUpward(svg, 'lineChart (from zero)');
});

test('lineChart points carry a generous transparent hit target', () => {
  const svg = lineChart([
    { x: '2010', y: 88.4, display: '88.4' },
    { x: '2024', y: 101.0, display: '101.0' },
  ]);
  const hits = svg.match(/<circle class="hit"[^>]*r="12"[^>]*fill="transparent"/g) ?? [];
  assert.equal(hits.length, 2, 'one r=12 transparent hit circle per point');
});

// Regression test for the GDP-growth axis calibration bug: the axis drew
// gridlines at 0, 2.5, 5, 7.5, 10 but labelled them 0, 3, 5, 8, 10 (the
// labels rounded with toFixed(0)), so most labels lied about the gridline
// they sat on. Parse the tick labels AND the gridlines out of the markup,
// rebuild the chart's yOf from a bar of known value, and assert each label
// equals the value its own gridline maps to.
test('barChart GDP-growth ticks: every label equals the value of its gridline', () => {
  const rows = [
    { label: '2019', value: 7.02, display: '7.02%' },
    { label: '2020', value: 2.91, display: '2.91%' },
    { label: '2021', value: 2.56, display: '2.56%' },
    { label: '2022', value: 8.02, display: '8.02%' },
    { label: '2023', value: 5.05, display: '5.05%' },
    { label: '2024', value: 7.09, display: '7.09%' },
  ];
  const svg = barChart(rows, { tickStep: 2 });

  // Gridlines are the full-width lines yAxis emits from x=44 to x=632.
  const gridYs = [...svg.matchAll(/<line x1="44" y1="(-?[\d.]+)" x2="632"/g)].map((m) => parseFloat(m[1]));
  const ticks = yTicks(svg); // {value: label, y: text baseline}; baseline = gridline y + 4
  assert.equal(ticks.length, gridYs.length, 'one label per gridline');
  assert.deepEqual(
    ticks.map((t) => t.value).sort((a, b) => a - b),
    [0, 2, 4, 6, 8, 10],
    'GDP ticks are exactly 0, 2, 4, 6, 8, 10',
  );

  // Rebuild yOf from the tallest bar (2022, value 8.02): every bar's rect
  // runs from yOf(its value) down to the shared baseline yOf(0).
  const bars = [...svg.matchAll(/<rect class="bar" x="[^"]*" y="(-?[\d.]+)" width="[^"]*" height="(-?[\d.]+)"/g)].map(
    (m) => ({ top: parseFloat(m[1]), height: parseFloat(m[2]) }),
  );
  assert.equal(bars.length, rows.length, 'one bar per row');
  const baseline = bars[0].top + bars[0].height; // yOf(0)
  const peak = bars[3]; // 2022, 8.02 — the series maximum
  const valueAt = (y) => (8.02 * (baseline - y)) / (baseline - peak.top);

  const byGrid = [...ticks].sort((a, b) => b.y - a.y); // screen order, bottom first
  const gridsDesc = [...gridYs].sort((a, b) => b - a);
  byGrid.forEach((t, i) => {
    assert.ok(Math.abs(t.y - 4 - gridsDesc[i]) < 0.01, `label ${t.value} sits on gridline y=${gridsDesc[i]}`);
    const mapped = valueAt(gridsDesc[i]);
    assert.ok(
      Math.abs(t.value - mapped) < 0.05,
      `label ${t.value} must equal the value of its gridline (${mapped.toFixed(2)})`,
    );
  });
});

// Regression test for the population-axis rounding lie: with the default
// five evenly spaced ticks from 80 to 105, the gridlines sit at 86.25,
// 92.5 and 98.75 but the labels round to 86/93/99 — the same class of
// bug as the GDP-growth axis (2.5 labelled "3"). With tickStep 5 the
// ticks are exact multiples of 5 from yMin, so every label equals the
// value of its own gridline.
test('lineChart population ticks: every label equals the value of its gridline', () => {
  const svg = lineChart(
    [
      { x: '2010', y: 88.4, display: '88.4' },
      { x: '2020', y: 98.1, display: '98.1' },
      { x: '2024', y: 101.0, display: '101.0' },
    ],
    { yMin: 80, tickStep: 5, formatY: (v) => v.toFixed(0) + 'm' },
  );
  const ticks = yTicks(svg);
  assert.deepEqual(
    ticks.map((t) => t.value).sort((a, b) => a - b),
    [80, 85, 90, 95, 100, 105],
    'population ticks are exactly 80, 85, 90, 95, 100, 105',
  );
  assert.ok(!svg.includes('>86m<') && !svg.includes('>93m<') && !svg.includes('>99m<'), 'no rounded-off labels survive');
  const gridYs = [...svg.matchAll(/<line x1="44" y1="(-?[\d.]+)" x2="632"/g)].map((m) => parseFloat(m[1]));
  assert.equal(ticks.length, gridYs.length, 'one label per gridline');
  const byGrid = [...ticks].sort((a, b) => b.y - a.y);
  const gridsDesc = [...gridYs].sort((a, b) => b - a);
  byGrid.forEach((t, i) => {
    assert.ok(Math.abs(t.y - 4 - gridsDesc[i]) < 0.01, `label ${t.value} sits on gridline y=${gridsDesc[i]}`);
  });
});

// The population points exactly as views.js builds them (delta against
// the previous point in the tooltip), for the line chart both the
// #/population view and the #/trends view (population mode) render with
// the same options.
function populationPoints() {
  return POPULATION_SERIES.map((p, i) => {
    const prev = POPULATION_SERIES[i - 1];
    const delta = prev ? ` (+${(p.millions - prev.millions).toFixed(1)}m since ${prev.year})` : '';
    return {
      x: String(p.year),
      y: p.millions,
      display: p.millions.toFixed(1),
      tip: `${p.year}: ${p.millions.toFixed(1)} million people${delta} (${p.credit})`,
    };
  });
}

// Tooltip pill rects in document order (one per point, in point order).
function tipRects(svg) {
  return [...svg.matchAll(/<g class="tip" aria-hidden="true"><rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="(-?[\d.]+)" height="(-?[\d.]+)"/g)].map(
    (m) => ({
      x0: parseFloat(m[1]),
      y0: parseFloat(m[2]),
      x1: parseFloat(m[1]) + parseFloat(m[3]),
      y1: parseFloat(m[2]) + parseFloat(m[4]),
    }),
  );
}

// Value-label boxes under the same model the renderer scores tooltip
// placements against: the label text is centred on its point at
// font-size 12 with its baseline 11 units above the point, so the box
// runs baseline-12..baseline+3 and about 7.5 units per character.
function valueLabelBoxes(svg) {
  return [...svg.matchAll(/<text x="(-?[\d.]+)" y="(-?[\d.]+)" text-anchor="middle" font-size="12" font-weight="700"[^>]*>([^<]+)<\/text>/g)].map(
    (m) => {
      const cx = parseFloat(m[1]);
      const baseline = parseFloat(m[2]);
      const w = m[3].length * 7.5;
      return { text: m[3], x0: cx - w / 2, y0: baseline - 12, x1: cx + w / 2, y1: baseline + 3 };
    },
  );
}

const boxOverlap = (a, b) => {
  const dx = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const dy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return dx > 0 && dy > 0 ? dx * dy : 0;
};

// Regression test for the line-chart tooltip collisions: placement used
// to be fixed above the point, so the 2010 pill sat on the neighbouring
// "93.6" label (worse after the pill learned to wrap: ~17 units of
// vertical overlap). Placement is now collision-aware; EVERY point's
// pill must clear EVERY value label, not just the reported pair.
test('lineChart tooltips never overlap a value label (population series)', () => {
  const svg = lineChart(populationPoints(), {
    yMin: 80,
    formatY: (v) => v.toFixed(0) + 'm',
    title: 'Population of Vietnam by year, millions, 2010 to 2024',
  });
  const tips = tipRects(svg);
  const labels = valueLabelBoxes(svg);
  assert.equal(tips.length, POPULATION_SERIES.length, 'one tooltip per point');
  assert.equal(labels.length, POPULATION_SERIES.length, 'one value label per point');
  tips.forEach((tip, i) => {
    labels.forEach((label) => {
      assert.equal(
        boxOverlap(tip, label),
        0,
        `tooltip for ${POPULATION_SERIES[i].year} overlaps the "${label.text}" value label`,
      );
    });
  });
});

test('niceCeiling always returns a finite positive ceiling', () => {
  for (const v of [0, -3, NaN, Infinity, -Infinity, undefined]) {
    const c = niceCeiling(v);
    assert.ok(Number.isFinite(c) && c > 0, `niceCeiling(${v}) = ${c}`);
  }
  assert.equal(niceCeiling(7.45), 10);
  assert.equal(niceCeiling(101), 200);
});
