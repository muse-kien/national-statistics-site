// charts.js — small hand-drawn SVG charts, built as strings.
//
// No chart library, no canvas: each function takes tidy data and returns
// an <svg> string. Every chart carries role="img", an aria-label and a
// <title>; interpolated text is escaped; bars and points are focusable
// marks (class "mark") whose tooltip and aria-label give the exact value;
// and inputs are sanitised so a chart can render "no data" but never emit
// NaN or Infinity. Each chart maps values to screen y through ONE yOf()
// used for its axis, its bars and its points alike.

import { escapeHtml } from './util.js';

const INK = '#26324a';
const FAINT = '#646e80'; // darkened from #8a94a6: 5.1:1 on white (WCAG AA)
const GRID = '#dde2ea';
const RED = '#c8102e';
const GOLD = '#d9930d';
const TEAL = '#0e7c7b';
const NAVY = '#1d3a6e';

// A finite number, or 0 for anything else (NaN, Infinity, non-numbers).
const num = (v) => (Number.isFinite(v) ? v : 0);

// Round a maximum up to a "nice" axis ceiling (1, 2, 2.5 or 5 times a power
// of ten) so gridlines land on readable values. Non-finite or non-positive
// input gets the smallest ceiling, 1.
export function niceCeiling(value) {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (value <= step * power) return step * power;
  }
  return 10 * power;
}

// The opening of every chart: role, label, title and optional description.
function svgOpen(width, height, cls, title, desc) {
  const t = escapeHtml(title);
  const d = desc ? `<desc>${escapeHtml(desc)}</desc>` : '';
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${t}" class="${cls}"><title>${t}</title>${d}`;
}

// A placeholder chart for an empty series: same accessible shell, one line
// of text, no arithmetic on missing data.
function emptyChart(width, height, cls, title, desc) {
  return (
    svgOpen(width, height, cls, title, desc) +
    `<text x="${width / 2}" y="${height / 2}" text-anchor="middle" font-size="13" fill="${FAINT}">No data to show</text></svg>`
  );
}

// A hover/focus tooltip: a dark pill with one line of text, centred on x
// and clamped inside the plot horizontally; callers pick its y with
// tipAboveY. Hidden until the owning mark is hovered or focused (see .tip
// in style.css); aria-hidden because the mark itself already carries the
// same text as its aria-label.
function tip(x, y, text, width) {
  const w = Math.min(width - 4, Math.ceil(String(text).length * 6.9) + 18);
  const cx = Math.max(w / 2 + 2, Math.min(width - w / 2 - 2, x));
  return `<g class="tip" aria-hidden="true"><rect x="${(cx - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="21" rx="4"/><text x="${cx.toFixed(1)}" y="${(y + 14.5).toFixed(1)}" text-anchor="middle">${escapeHtml(text)}</text></g>`;
}

// Wrap one data mark (bar, point, segment) so it can be tabbed to and
// announced: the tooltip text doubles as the accessible name.
function mark(tipText, inner) {
  return `<g class="mark" tabindex="0" aria-label="${escapeHtml(tipText)}">${inner}</g>`;
}

// Gridlines and y-axis labels for a set of ticks the caller has already
// mapped through its own yOf: ticks are {y, label} pairs, drawn as given.
function yAxis(width, ticks) {
  let out = '';
  for (const t of ticks) {
    out += `<line x1="44" y1="${t.y}" x2="${width - 8}" y2="${t.y}" stroke="${GRID}" stroke-width="1"/>`;
    out += `<text x="38" y="${t.y + 4}" text-anchor="end" font-size="10.5" fill="${FAINT}">${escapeHtml(t.label)}</text>`;
  }
  return out;
}

// Five evenly spaced tick values from min to max, inclusive.
const tickValues = (min, max) => [0, 1, 2, 3, 4].map((i) => min + ((max - min) * i) / 4);

// Where a mark's tooltip goes: above the mark's value label with 10px to
// spare (the pill is 21px tall, so its top sits 31px above the label's
// top edge); if that would leave the chart, flip to belowY instead and
// clamp inside the frame.
function tipAboveY(labelTop, belowY, height) {
  const above = labelTop - 31;
  if (above >= 2) return above;
  return Math.max(2, Math.min(belowY, height - 23));
}

// Line charts get a wrapped tooltip instead of the single-line pill: the
// pill is capped at TIP_MAX_W wide and the caption folds over as many
// lines as it needs, so a long line-chart caption ("2020: 98.1 million
// people (+4.5m since 2015) (World Bank)") stays a compact box near its
// own point. As a single line it stretched halfway across the plot and
// ran into the next point's value label — the 2020 pill covered the top
// of the "100.3" label beside it. Above the point the pill's bottom edge
// clears the point's own value label by TIP_GAP (a touch more than the
// single-line pill's 10px).
const TIP_MAX_W = 232;
const TIP_GAP = 14;

// Fold a caption into lines whose estimated width fits the pill: the
// same 6.9px-per-character estimate tip() sizes its pill with.
function wrapTipLines(text) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && Math.ceil(next.length * 6.9) + 18 > TIP_MAX_W) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

// Overlap area of two {x0, y0, x1, y1} boxes; 0 when they only touch.
function overlapArea(a, b) {
  const dx = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const dy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return dx > 0 && dy > 0 ? dx * dy : 0;
}

// A wrapped tooltip whose placement is chosen, not fixed. No single
// spot works for every point of a line: above the first point of a
// rising series sits the second point's value label, while the space
// below the line there is empty (and the wrapped 2010 pill did cover
// the "93.6" label). So the pill tries six candidate spots around its
// point — above centre first, then below centre, then the offset
// corners — each clamped inside the frame, and takes the first whose
// total overlap with the caller's obstacles (every value label's box
// and a small box around every other point, all known at render time)
// is zero; if none is fully clear, the least-overlapping candidate
// wins, ties broken by the preference order.
function tipWrapped(px, labelTop, belowY, height, text, width, obstacles) {
  const lines = wrapTipLines(text);
  const w = Math.min(width - 4, Math.max(...lines.map((l) => Math.ceil(l.length * 6.9) + 18)));
  const h = lines.length * 14 + 7; // one line keeps the classic 21px pill
  const clampCx = (cx) => Math.max(w / 2 + 2, Math.min(width - w / 2 - 2, cx));
  const clampY = (y) => Math.max(2, Math.min(y, height - h - 2));
  const aboveY = labelTop - TIP_GAP - h;
  const candidates = [
    { cx: clampCx(px), y: aboveY },
    { cx: clampCx(px), y: belowY },
    { cx: clampCx(px - 10 - w / 2), y: aboveY },
    { cx: clampCx(px + 10 + w / 2), y: aboveY },
    { cx: clampCx(px - 10 - w / 2), y: belowY },
    { cx: clampCx(px + 10 + w / 2), y: belowY },
  ];
  let best = null;
  for (const c of candidates) {
    const y = clampY(c.y);
    const rect = { x0: c.cx - w / 2, y0: y, x1: c.cx + w / 2, y1: y + h };
    let area = 0;
    for (const o of obstacles) area += overlapArea(rect, o);
    if (best === null || area < best.area) best = { cx: c.cx, y, area };
    if (area === 0) break;
  }
  const cx = best.cx;
  const y = best.y;
  const tspans = lines
    .map((l, i) => `<tspan x="${cx.toFixed(1)}"${i ? ' dy="14"' : ''}>${escapeHtml(l)}</tspan>`)
    .join('');
  return `<g class="tip" aria-hidden="true"><rect x="${(cx - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="4"/><text x="${cx.toFixed(1)}" y="${(y + 14.5).toFixed(1)}" text-anchor="middle">${tspans}</text></g>`;
}

// Vertical bar chart. rows: [{label, value, display, tip?}]. `display` is
// the text printed above each bar; the y axis runs 0..niceCeiling(max).
// With `tickStep`, the axis ticks are exact multiples of the step (0,
// step, 2*step, ... up to the ceiling) instead of five evenly spaced
// values, so a label always names the value of its own gridline — five
// even ticks on a 0..10 axis land on 2.5 and 7.5, which a whole-number
// label can only round into a lie (0, 3, 5, 8, 10).
export function barChart(
  rows,
  { height = 250, color = RED, highlightLast = false, tickStep = 0, title = 'Bar chart', desc = '' } = {},
) {
  const width = 640;
  if (!Array.isArray(rows) || rows.length === 0) return emptyChart(width, height, 'chart', title, desc);
  const top = 26;
  const bottom = height - 30;
  const max = niceCeiling(Math.max(...rows.map((r) => num(r.value))) * 1.05);
  // The one y mapping for this chart: axis, bars and tooltips all use it.
  const yOf = (v) => bottom - (num(v) / max) * (bottom - top);
  const plotW = width - 52;
  const slot = plotW / rows.length;
  const barW = Math.min(64, slot * 0.58);
  let bars = '';
  rows.forEach((row, i) => {
    const value = num(row.value);
    const cx = 44 + slot * i + slot / 2;
    const barTop = yOf(value);
    const fill = highlightLast && i === rows.length - 1 ? GOLD : color;
    const tipText = row.tip ?? `${row.label}: ${row.display}`;
    // The value label sits above the bar (baseline barTop - 7, top edge
    // about barTop - 19); the tooltip clears it, or flips inside the bar.
    const tipY = tipAboveY(barTop - 19, barTop + 10, height);
    bars += mark(
      tipText,
      `<rect class="bar" x="${cx - barW / 2}" y="${barTop}" width="${barW}" height="${bottom - barTop}" rx="3" fill="${fill}"/>` +
        `<text x="${cx}" y="${barTop - 7}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${escapeHtml(row.display)}</text>` +
        tip(cx, tipY, tipText, width),
    );
    bars += `<text x="${cx}" y="${bottom + 18}" text-anchor="middle" font-size="11.5" fill="${INK}">${escapeHtml(row.label)}</text>`;
  });
  const tickList =
    Number.isFinite(tickStep) && tickStep > 0
      ? Array.from({ length: Math.floor(max / tickStep + 1e-9) + 1 }, (_, i) => i * tickStep)
      : tickValues(0, max);
  const axis = yAxis(
    width,
    tickList.map((v) => ({ y: yOf(v), label: v.toFixed(max < 10 ? 1 : 0) })),
  );
  return `${svgOpen(width, height, 'chart', title, desc)}${axis}${bars}</svg>`;
}

// Line chart with a soft area fill. points: [{x, y, display, tip?}] where x
// is a year label; the y axis starts at yMin so growth in the line is
// visible.
export function lineChart(points, { height = 260, color = NAVY, yMin = 0, tickStep = 0, formatY = (v) => v, title = 'Line chart', desc = '' } = {}) {
  const width = 640;
  if (!Array.isArray(points) || points.length === 0) return emptyChart(width, height, 'chart', title, desc);
  const top = 24;
  const bottom = height - 30;
  const left = 44;
  const right = width - 16;
  // The ceiling sits a nice step above the data, measured from yMin, so a
  // truncated axis (say population from 80m) still fills the plot.
  const dataMax = Math.max(...points.map((p) => num(p.y)));
  const max = yMin + niceCeiling(dataMax - yMin);
  const span = max - yMin || 1;
  const xAt = (i) => (points.length === 1 ? (left + right) / 2 : left + ((right - left) * i) / (points.length - 1));
  // The one y mapping for this chart: axis, path and points all use it.
  const yOf = (v) => bottom - ((num(v) - yMin) / span) * (bottom - top);
  // With tickStep, ticks are exact multiples of the step from yMin (80,
  // 85, 90, 95, 100, 105), so a whole-number label can never lie about
  // its gridline — the same rounding lie the GDP-growth axis had (2.5
  // labelled "3"). Without it, five evenly spaced ticks (86.25, 92.5,
  // 98.75) round to 86/93/99 while the gridlines sit a quarter-million off.
  const tickList =
    Number.isFinite(tickStep) && tickStep > 0
      ? Array.from({ length: Math.floor((max - yMin) / tickStep + 1e-9) + 1 }, (_, i) => yMin + i * tickStep)
      : tickValues(yMin, max);
  const axis = yAxis(
    width,
    tickList.map((v) => ({ y: yOf(v), label: formatY(v) })),
  );
  let path = '';
  let area = '';
  points.forEach((p, i) => {
    path += `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yOf(p.y).toFixed(1)} `;
    area += `${i === 0 ? `M${xAt(i)},${bottom} L` : 'L'}${xAt(i).toFixed(1)},${yOf(p.y).toFixed(1)} `;
  });
  area += `L${xAt(points.length - 1)},${bottom} Z`;
  // Tooltip obstacles, known in full at render time: the box of every
  // value label (centred on its point; baseline yOf - 11 at font-size
  // 12, so the glyphs span about yOf-23..yOf-8 and ~7.5px per character)
  // and a small box around every point's marker. tipWrapped scores its
  // candidate placements against these so a pill never covers a label
  // or a neighbouring point.
  const labelBoxes = points.map((p, i) => {
    const lw = String(p.display).length * 7.5;
    return { x0: xAt(i) - lw / 2, y0: yOf(p.y) - 23, x1: xAt(i) + lw / 2, y1: yOf(p.y) - 8 };
  });
  const pointBoxes = points.map((p, i) => ({
    x0: xAt(i) - 8,
    y0: yOf(p.y) - 8,
    x1: xAt(i) + 8,
    y1: yOf(p.y) + 8,
  }));
  let dots = '';
  points.forEach((p, i) => {
    const tipText = p.tip ?? `${p.x}: ${p.display}`;
    // The value label sits above the point (baseline yOf - 11, top edge
    // about yOf - 23); the wrapped tooltip picks whichever candidate
    // spot around the point clears every label and neighbouring point.
    const obstacles = labelBoxes.concat(pointBoxes.filter((_, j) => j !== i));
    dots += mark(
      tipText,
      // A wide transparent hit circle on top of the visible dot carries
      // the hover/focus: the dot alone (r=4.5) is too small to aim at
      // with mouse, touch or Tab.
      `<circle class="dot" cx="${xAt(i)}" cy="${yOf(p.y)}" r="4.5" fill="#fff" stroke="${color}" stroke-width="2.5"/>` +
        `<circle class="hit" cx="${xAt(i)}" cy="${yOf(p.y)}" r="12" fill="transparent"/>` +
        tipWrapped(xAt(i), yOf(p.y) - 23, yOf(p.y) + 14, height, tipText, width, obstacles),
    );
    dots += `<text x="${xAt(i)}" y="${yOf(p.y) - 11}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${escapeHtml(p.display)}</text>`;
    dots += `<text x="${xAt(i)}" y="${bottom + 18}" text-anchor="middle" font-size="11.5" fill="${INK}">${escapeHtml(p.x)}</text>`;
  });
  return `${svgOpen(width, height, 'chart', title, desc)}${axis}<path d="${area}" fill="${color}" opacity="0.10"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2.5"/>${dots}</svg>`;
}

// Horizontal bars, longest first unless the caller sorted already.
// rows: [{label, value, display, highlight, tip?}].
export function hbarChart(rows, { color = TEAL, highlightColor = RED, title = 'Horizontal bar chart', desc = '' } = {}) {
  const width = 640;
  const rowH = 34;
  if (!Array.isArray(rows) || rows.length === 0) return emptyChart(width, 60, 'chart', title, desc);
  const height = rows.length * rowH + 8;
  const max = Math.max(...rows.map((r) => num(r.value)));
  const labelW = 132;
  const valueW = 86;
  const plotW = width - labelW - valueW;
  let out = '';
  rows.forEach((row, i) => {
    const value = num(row.value);
    const y = i * rowH + 6;
    const w = max > 0 && value > 0 ? Math.max(2, (plotW * value) / max) : 0;
    const fill = row.highlight ? highlightColor : color;
    const tipText = row.tip ?? `${row.label}: ${row.display}`;
    out += `<text x="${labelW - 10}" y="${y + 16}" text-anchor="end" font-size="12.5" fill="${INK}">${escapeHtml(row.label)}</text>`;
    out += mark(
      tipText,
      `<rect class="bar" x="${labelW}" y="${y + 2}" width="${w}" height="19" rx="3" fill="${fill}"/>` +
        tip(labelW + w / 2, tipAboveY(y + 2, y + 31, height), tipText, width),
    );
    out += `<text x="${labelW + w + 8}" y="${y + 16}" font-size="12.5" font-weight="700" fill="${INK}">${escapeHtml(row.display)}</text>`;
  });
  return `${svgOpen(width, height, 'chart', title, desc)}${out}</svg>`;
}

// Age pyramid: one centred bar per band, widest band in the middle of the
// chart, youngest at the bottom as in a demographer's pyramid.
// bands: [{band, share, note?}] in youngest-first order.
export function pyramidChart(bands, { title = 'Age pyramid', desc = '' } = {}) {
  const width = 640;
  const rowH = 36;
  if (!Array.isArray(bands) || bands.length === 0) return emptyChart(width, 60, 'chart', title, desc);
  const height = bands.length * rowH + 10;
  const centre = width / 2;
  const maxHalf = 218;
  const max = Math.max(...bands.map((b) => num(b.share)));
  const ordered = [...bands].reverse(); // oldest at the top
  let out = `<line x1="${centre}" y1="2" x2="${centre}" y2="${height - 4}" stroke="${GRID}" stroke-width="1.5"/>`;
  ordered.forEach((band, i) => {
    const share = num(band.share);
    const y = i * rowH + 8;
    const half = max > 0 ? (maxHalf * share) / max : 0;
    const shade = i % 2 === 0 ? NAVY : '#33507f';
    const tipText = band.tip ?? `Age ${band.band}: ${share}% of the population${band.note ? ` — ${band.note}` : ''}`;
    out += mark(
      tipText,
      `<rect class="bar" x="${centre - half}" y="${y}" width="${half * 2}" height="21" rx="4" fill="${shade}"/>` +
        tip(centre, tipAboveY(y, y + 31, height), tipText, width),
    );
    out += `<text x="${centre - half - 10}" y="${y + 15}" text-anchor="end" font-size="12.5" font-weight="700" fill="${INK}">${escapeHtml(band.band)}</text>`;
    out += `<text x="${centre + half + 10}" y="${y + 15}" font-size="12.5" fill="${INK}">${share}%</text>`;
  });
  return `${svgOpen(width, height, 'chart', title, desc)}${out}</svg>`;
}

// Two-part donut (urban against rural). parts: [{label, share, color}].
export function donutChart(parts, centreLabel, { title = 'Donut chart', desc = '' } = {}) {
  const size = 190;
  const r = 74;
  const c = 2 * Math.PI * r;
  const clean = (Array.isArray(parts) ? parts : []).map((p) => ({ ...p, share: Math.max(0, num(p.share)) }));
  const total = clean.reduce((s, p) => s + p.share, 0);
  let offset = 0;
  let arcs = '';
  if (total > 0) {
    for (const part of clean) {
      const len = (part.share / 100) * c;
      const tipText = `${part.label}: ${part.share}%`;
      arcs +=
        `<g class="mark" tabindex="0" aria-label="${escapeHtml(tipText)}"><title>${escapeHtml(tipText)}</title>` +
        `<circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${part.color}" stroke-width="26" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})"/></g>`;
      offset += len;
    }
  } else {
    arcs = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${GRID}" stroke-width="26"/>`;
  }
  const label = `<text x="${size / 2}" y="${size / 2 + 5}" text-anchor="middle" font-size="17" font-weight="800" fill="${INK}">${escapeHtml(centreLabel)}</text>`;
  return `${svgOpen(size, size, 'chart donut', title, desc)}${arcs}${label}</svg>`;
}
