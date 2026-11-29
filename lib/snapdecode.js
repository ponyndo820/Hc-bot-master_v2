/*
   * snapdecode.js
   * By Heart candy
   * Sc ini open source
   * ❗Peringatan Script ini tidak boleh di perjual belikan. Jika melanggar akan berurusan dengan hukum.
*/
const SNAP_ARGS = /\}\(\s*"([^"]*)"\s*,\s*(\d+)\s*,\s*"([^"]*)"\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)\s*\)/;
const SNAP_MAX_INPUT = 2_000_000;

function snapBaseConvert(d, from, to) {
  const g = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/'.split('');
  const hs = g.slice(0, from), is = g.slice(0, to);
  let j = d.split('').reverse().reduce((a, b, c) => (hs.indexOf(b) !== -1 ? a + hs.indexOf(b) * Math.pow(from, c) : a), 0);
  let k = '';
  while (j > 0) { k = is[j % to] + k; j = (j - (j % to)) / to; }
  return k || '0';
}

export function decodeSnapsave(raw) {
  if (typeof raw !== 'string' || raw.length > SNAP_MAX_INPUT) return null;
  const m = raw.match(SNAP_ARGS);
  if (!m) return null;
  const h = m[1], n = m[3], t = Number(m[4]), e = Number(m[5]);
  if (!(e >= 2 && e <= 62) || n.length <= e) return null;
  const sep = n[e];
  let out = '';
  for (let i = 0; i < h.length; i++) {
    let s = '';
    while (i < h.length && h[i] !== sep) { s += h[i]; i++; }
    for (let j = 0; j < n.length; j++) s = s.split(n[j]).join(String(j));
    out += String.fromCharCode(Number(snapBaseConvert(s, e, 10)) - t);
  }
  try { return decodeURIComponent(escape(out)); } catch { return out; }
}
