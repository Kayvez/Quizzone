'use strict';
// Le domande stanno SOLO sul server: i telefoni non vedono mai la risposta prima di rispondere.
// Ordine dei temi: come THEMES in data.js (18 temi).
// e_*.js / h_*.js = domande scritte a mano (facili / da università)
// x_*.js          = domande generate (dati verificati + liste curate), facili e da università
// Per aggiungerne a mano apri e_ o h_ della materia e aggiungi una riga: ["domanda","giusta","sbagliata","sbagliata","sbagliata"],
const C = ['geo', 'fil', 'sto', 'art', 'sci', 'mat', 'mus', 'cin', 'spo', 'cib', 'ani', 'mod', 'mit', 'lin', 'att', 'tec', 'pop', 'cor'];
const opt = (f) => { try { return require(f); } catch (e) { return []; } };
// scarta le domande in cui la risposta giusta è nettamente la più lunga (si indovinerebbe a occhio)
const fair = (r) => { const L = r.slice(1).map((s) => String(s).length); const m = Math.max(...L.slice(1)); return !(L[0] > m * 1.25 && L[0] > m + 4); };
// scarta le domande che contengono già la risposta nel testo (es. «Il Leviatano di Hobbes» → Hobbes)
const nrm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const leaks = (r) => { const a = String(r[1]).split(/[\s,.;:()«»'’\-]+/).filter(Boolean); const caps = a.filter((t, i) => t.length >= 5 && /^[A-ZÀ-Ý]/.test(t) && (i > 0 || a.length === 1)); const qq = nrm(r[0]); return caps.some((t) => qq.includes(nrm(t))); };
const seen = new Set();
const uniq = (rows) => rows.filter((r) => { const k = String(r[0]).toLowerCase().replace(/\s+/g, ' '); if (seen.has(k)) return false; seen.add(k); return true; });
const build = (lv, pre) => C.map((c) => uniq(opt(`./${pre}_${c}.js`).concat(require(`./x_${c}.js`)[lv]).filter((r) => fair(r) && !leaks(r))));
module.exports = { easy: build('easy', 'e'), hard: build('hard', 'h') };
