// charts.js — small hand-drawn SVG charts, built as strings.
//
// Every chart is plain SVG markup generated here: no chart library, no
// canvas, no images. Each function takes tidy data and returns an <svg>
// string the views drop into the page. Charts scale to their container
// through the viewBox, so the same markup works on a desktop and a phone.

const INK = '#26324a';
const FAINT = '#8a94a6';
const GRID = '#dde2ea';
const RED = '#c8102e';
const GOLD = '#d9930d';
const TEAL = '#0e7c7b';
const NAVY = '#1d3a6e';

// Round a maximum up to a "nice" axis ceiling (1, 2, 2.5 or 5 times a power
// of ten) so gridlines land on readable values.
export function niceCeiling(value) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (value <= step * power) return step * power;
  }
  return 10 * power;
}

function gridlines(width, y0, y1, ticks, format) {
  let out = '';
  for (let i = 0; i <= ticks; i++) {
    const y = y0 + ((y1 - y0) * i) / ticks;
    const value = format(i, ticks);
    out += `<line x1="44" y1="${y}" x2="${width - 8}" y2="${y}" stroke="${GRID}" stroke-width="1"/>`;
    out += `<text x="38" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${FAINT}">${value}</text>`;
  }
  return out;
}

// Vertical bar chart. rows: [{label, value, display}]. `display` is the text
// printed above each bar; the y axis runs 0..niceCeiling(max).
export function barChart(rows, { height = 250, color = RED, highlightLast = false } = {}) {
  const width = 640;
  const top = 26;
  const bottom = height - 30;
  const max = niceCeiling(Math.max(...rows.map((r) => r.value)) * 1.05);
  const plotW = width - 52;
  const slot = plotW / rows.length;
  const barW = Math.min(64, slot * 0.58);
  let bars = '';
  rows.forEach((row, i) => {
    const cx = 44 + slot * i + slot / 2;
    const h = ((bottom - top) * row.value) / max;
    const fill = highlightLast && i === rows.length - 1 ? GOLD : color;
    bars += `<rect x="${cx - barW / 2}" y="${bottom - h}" width="${barW}" height="${h}" rx="3" fill="${fill}"/>`;
    bars += `<text x="${cx}" y="${bottom - h - 7}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${row.display}</text>`;
    bars += `<text x="${cx}" y="${bottom + 18}" text-anchor="middle" font-size="11.5" fill="${INK}">${row.label}</text>`;
  });
  const axis = gridlines(width, bottom, top, 4, (i, n) => ((max * (n - i)) / n).toFixed(max < 10 ? 1 : 0));
  return `<svg viewBox="0 0 ${width} ${height}" role="img" class="chart">${axis}${bars}</svg>`;
}

// Line chart with a soft area fill. points: [{x, y, display}] where x is a
// year label; the y axis starts at yMin so growth in the line is visible.
export function lineChart(points, { height = 260, color = NAVY, yMin = 0, formatY = (v) => v } = {}) {
  const width = 640;
  const top = 24;
  const bottom = height - 30;
  const left = 44;
  const right = width - 16;
  // The ceiling sits a nice step above the data, measured from yMin, so a
  // truncated axis (say population from 80m) still fills the plot.
  const dataMax = Math.max(...points.map((p) => p.y));
  const max = yMin + niceCeiling(dataMax - yMin);
  const span = max - yMin || 1;
  const xAt = (i) => left + ((right - left) * i) / (points.length - 1);
  const yAt = (v) => bottom - ((v - yMin) / span) * (bottom - top);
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
    dots += `<circle cx="${xAt(i)}" cy="${yAt(p.y)}" r="4.5" fill="#fff" stroke="${color}" stroke-width="2.5"/>`;
    dots += `<text x="${xAt(i)}" y="${yAt(p.y) - 11}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${p.display}</text>`;
    dots += `<text x="${xAt(i)}" y="${bottom + 18}" text-anchor="middle" font-size="11.5" fill="${INK}">${p.x}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" role="img" class="chart">${axis}<path d="${area}" fill="${color}" opacity="0.10"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2.5"/>${dots}</svg>`;
}

// Horizontal bars, longest first unless the caller sorted already.
// rows: [{label, value, display, highlight}].
export function hbarChart(rows, { color = TEAL, highlightColor = RED } = {}) {
  const width = 640;
  const rowH = 34;
  const height = rows.length * rowH + 8;
  const max = Math.max(...rows.map((r) => r.value));
  const labelW = 132;
  const valueW = 86;
  const plotW = width - labelW - valueW;
  let out = '';
  rows.forEach((row, i) => {
    const y = i * rowH + 6;
    const w = Math.max(2, (plotW * row.value) / max);
    const fill = row.highlight ? highlightColor : color;
    out += `<text x="${labelW - 10}" y="${y + 16}" text-anchor="end" font-size="12.5" fill="${INK}">${row.label}</text>`;
    out += `<rect x="${labelW}" y="${y + 2}" width="${w}" height="19" rx="3" fill="${fill}"/>`;
    out += `<text x="${labelW + w + 8}" y="${y + 16}" font-size="12.5" font-weight="700" fill="${INK}">${row.display}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" role="img" class="chart">${out}</svg>`;
}

// Age pyramid: one centred bar per band, widest band in the middle of the
// chart, youngest at the bottom as in a demographer's pyramid.
// bands: [{band, share}] in youngest-first order.
export function pyramidChart(bands) {
  const width = 640;
  const rowH = 36;
  const height = bands.length * rowH + 10;
  const centre = width / 2;
  const maxHalf = 218;
  const max = Math.max(...bands.map((b) => b.share));
  const ordered = [...bands].reverse(); // oldest at the top
  let out = `<line x1="${centre}" y1="2" x2="${centre}" y2="${height - 4}" stroke="${GRID}" stroke-width="1.5"/>`;
  ordered.forEach((band, i) => {
    const y = i * rowH + 8;
    const half = (maxHalf * band.share) / max;
    const shade = i % 2 === 0 ? NAVY : '#33507f';
    out += `<rect x="${centre - half}" y="${y}" width="${half * 2}" height="21" rx="4" fill="${shade}"/>`;
    out += `<text x="${centre - half - 10}" y="${y + 15}" text-anchor="end" font-size="12.5" font-weight="700" fill="${INK}">${band.band}</text>`;
    out += `<text x="${centre + half + 10}" y="${y + 15}" font-size="12.5" fill="${INK}">${band.share}%</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" role="img" class="chart">${out}</svg>`;
}

// Two-part donut (urban against rural). parts: [{label, share, color}].
export function donutChart(parts, centreLabel) {
  const size = 190;
  const r = 74;
  const c = 2 * Math.PI * r;
  let offset = 0;
  let arcs = '';
  for (const part of parts) {
    const len = (part.share / 100) * c;
    arcs += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${part.color}" stroke-width="26" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
    offset += len;
  }
  const label = `<text x="${size / 2}" y="${size / 2 + 5}" text-anchor="middle" font-size="17" font-weight="800" fill="${INK}">${centreLabel}</text>`;
  return `<svg viewBox="0 0 ${size} ${size}" role="img" class="chart donut">${arcs}${label}</svg>`;
}
