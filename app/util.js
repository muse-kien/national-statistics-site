// util.js — small shared helpers for the views and charts.
//
// escapeHtml is pure and safe to import anywhere. The download and
// clipboard helpers touch browser globals, but only when called, so this
// module stays importable from Node (the test suite imports it transitively)
// with no side effects.

// Escape a value for interpolation into an innerHTML template. Every text
// string that comes from data (names, labels, credits, notes) goes through
// this before it reaches markup, so a stray "&" or "<" in a future data
// edit can neither break the layout nor inject markup.
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Serialise rows (an array of arrays) as CSV. Cells containing a comma, a
// quote or a newline are quoted, with inner quotes doubled (RFC 4180).
export function toCsv(rows) {
  const cell = (v) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

// Offer `text` as a file download, entirely client-side: a Blob and a
// temporary anchor. Nothing is uploaded anywhere.
export function downloadText(filename, text, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Download rows as CSV, prefixed with a UTF-8 BOM so spreadsheet programs
// (Excel in particular) read the file as UTF-8 and accents survive.
export function downloadCsv(filename, rows) {
  downloadText(filename, '\uFEFF' + toCsv(rows), 'text/csv;charset=utf-8');
}

// Download a value as pretty-printed JSON.
export function downloadJson(filename, value) {
  downloadText(filename, JSON.stringify(value, null, 2) + '\n', 'application/json;charset=utf-8');
}

// Copy text to the clipboard, preferring the async Clipboard API and
// falling back to a temporary textarea where it is unavailable (older
// browsers, non-secure contexts). Resolves true when the copy happened.
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error('clipboard api unavailable');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
