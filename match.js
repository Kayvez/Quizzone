'use strict';
// Confronto tollerante tra la risposta scritta e quella giusta (solo sul server).
const STOP = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'di', 'del', 'dello', 'della', 'dei', 'degli', 'delle', 'd', 'l', 'e', 'a', 'da', 'in', 'su', 'the']);
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[^a-z0-9.+\-/ ]+/g, ' ').replace(/(^|\s)[.\-/]+|[.\-/]+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
}
const tokens = (s) => norm(s).split(' ').filter((t) => t && !STOP.has(t));
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
const same = (a, b) => { if (a === b) return true; if (/\d/.test(a) || /\d/.test(b)) return false; const L = Math.min(a.length, b.length); if (L < 4) return false; return lev(a, b) <= (Math.max(a.length, b.length) >= 8 ? 2 : 1); };
const has = (arr, t) => arr.some((x) => same(x, t));
// true se la risposta scritta è considerata giusta
function matches(typed, answer) {
  const A = tokens(typed), B = tokens(answer); if (!A.length || !B.length) return false;
  if (norm(typed) === norm(answer)) return true;
  if (B.every((b) => A.some((a) => same(a, b))) && A.length <= B.length + 2) return true;      // ha scritto tutto (anche con parole in più)
  const numeric = B.every((b) => /\d/.test(b)); if (numeric) return false;
  if (A.every((a) => a.length >= 3 && has(B, a))) return true;                                // ha scritto una parte significativa (es. solo il cognome)
  return false;
}
// risposta adatta alla scrittura: breve
const isShort = (row) => { const a = String(row[1]); return a.length <= 30 && a.trim().split(/\s+/).length <= 5; };
module.exports = { matches, norm, isShort };
