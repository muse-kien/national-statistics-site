// charts.js — small hand-drawn SVG charts, built as strings.
//
// Every chart is plain SVG markup generated here: no chart library, no
// canvas, no images. Each function takes tidy data and returns an <svg>
// string the views drop into the page. Charts scale to their container
// through the viewBox, so the same markup works on a desktop and a phone.
//
// Accessibility and safety, by construction:
//   - every <svg> carries role="img", an aria-label and a <title> (plus a
//     short <desc> where the caller provides one);
//   - every text string interpolated into the markup is escaped;
//   - bars and points are focusable marks (class "mark", tabindex 0) whose
//     aria-label and hover/focus tooltip give the exact value, so nothing
//     depends on reading the axis alone;
//   - non-finite and non-positive inputs are sanitised before they reach
//     any arithmetic, so a chart can render "no data" but can never emit
//     NaN or Infinity into the page.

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
// and clamped inside the plot. Hidden until the owning mark is hovered or
// focused (see .tip in style.css); aria-hidden because the mark itself
// already carries the same text as its aria-label.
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

function gridlines(width, y0, y1, ticks, format) {
  let out = '';
  for (let i = 0; i <= ticks; i++) {
    const y = y0 + ((y1 - y0) * i) / ticks;
    const value = format(i, ticks);
    out += `<line x1="44" y1="${y}" x2="${width - 8}" y2="${y}" stroke="${GRID}" stroke-width="1"/>`;
    out += `<text x="38" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${FAINT}">${escapeHtml(value)}</text>`;
  }
  return out;
}

// Vertical bar chart. rows: [{label, value, display, tip?}]. `display` is
// the text printed above each bar; the y axis runs 0..niceCeiling(max).
export function barChart(rows, { height = 250, color = RED, highlightLast = false, title = 'Bar chart', desc = '' } = {}) {
  const width = 640;
  if (!Array.isArray(rows) || rows.length === 0) return emptyChart(width, height, 'chart', title, desc);
  const top = 26;
  const bottom = height - 30;
  const max = niceCeiling(Math.max(...rows.map((r) => num(r.value))) * 1.05);
  const plotW = width - 52;
  const slot = plotW / rows.length;
  const barW = Math.min(64, slot * 0.58);
  let bars = '';
  rows.forEach((row, i) => {
    const value = num(row.value);
    const cx = 44 + slot * i + slot / 2;
    const h = ((bottom - top) * value) / max;
    const fill = highlightLast && i === rows.length - 1 ? GOLD : color;
    const tipText = row.tip ?? `${row.label}: ${row.display}`;
    const tipY = bottom - h - 37 >= 0 ? bottom - h - 37 : bottom - h + 10;
    bars += mark(
      tipText,
      `<rect class="bar" x="${cx - barW / 2}" y="${bottom - h}" width="${barW}" height="${h}" rx="3" fill="${fill}"/>` +
        `<text x="${cx}" y="${bottom - h - 7}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${escapeHtml(row.display)}</text>` +
        tip(cx, tipY, tipText, width),
    );
    bars += `<text x="${cx}" y="${bottom + 18}" text-anchor="middle" font-size="11.5" fill="${INK}">${escapeHtml(row.label)}</text>`;
  });
  const axis = gridlines(width, bottom, top, 4, (i, n) => ((max * (n - i)) / n).toFixed(max < 10 ? 1 : 0));
  return `${svgOpen(width, height, 'chart', title, desc)}${axis}${bars}</svg>`;
}

// Line chart with a soft area fill. points: [{x, y, display, tip?}] where x
// is a year label; the y axis starts at yMin so growth in the line is
// visible.
export function lineChart(points, { height = 260, color = NAVY, yMin = 0, formatY = (v) => v, title = 'Line chart', desc = '' } = {}) {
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
  const yAt = (v) => bottom - ((num(v) - yMin) / span) * (bottom - top);
  const axis = gridlines(width, bottom, top, 4, (i, n) => formatY(max - ((max - yMin) * i) / n));
  let path = '';
  let area = '';
  points.forEach((p, i) => {
    path += `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p.y).toFixed(1)} `;
    area += `${i === 0 ? `M${xAt(i)},${bottom} L` : 'L'}${xAt(i).toFixed(1)},${yAt(p.y).toFixed(1)} `;
  });
  area += `L${xAt(points.length - 1)},${bottom} Z`;
  let dots = '';
  points.forEach((p, i) => {
    const tipText = p.tip ?? `${p.x}: ${p.display}`;
    const tipY = yAt(p.y) - 40 >= 0 ? yAt(p.y) - 40 : yAt(p.y) + 14;
    dots += mark(
      tipText,
      `<circle class="dot" cx="${xAt(i)}" cy="${yAt(p.y)}" r="4.5" fill="#fff" stroke="${color}" stroke-width="2.5"/>` + tip(xAt(i), tipY, tipText, width),
    );
    dots += `<text x="${xAt(i)}" y="${yAt(p.y) - 11}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${escapeHtml(p.display)}</text>`;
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
      `<rect class="bar" x="${labelW}" y="${y + 2}" width="${w}" height="19" rx="3" fill="${fill}"/>` + tip(labelW + w / 2, y + 1.5, tipText, width),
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
      `<rect class="bar" x="${centre - half}" y="${y}" width="${half * 2}" height="21" rx="4" fill="${shade}"/>` + tip(centre, y + 0.5, tipText, width),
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
