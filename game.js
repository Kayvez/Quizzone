'use strict';
const crypto = require('crypto');
const D = require('./data.js');
const QUESTIONS = require('./questions.js');
const { matches, isShort } = require('./match.js');
class GameError extends Error {}
// identificatore stabile di ogni domanda (posizione nel suo banco facile+difficile), per ricordare quali sono già uscite
const GID = new Map(); QUESTIONS.easy.forEach((e, c) => e.concat(QUESTIONS.hard[c]).forEach((r, i) => GID.set(r, i)));
const SEEN_V = QUESTIONS.easy.map((e, c) => e.length + '.' + QUESTIONS.hard[c].length).join('-');
const bget = (b, i) => (b[i >> 3] >> (i & 7)) & 1, bset = (b, i) => { b[i >> 3] |= 1 << (i & 7); };
const NT = D.THEMES.length;
const MIN_PLAYERS = 2, MAX_PLAYERS = 8;
const fail = (m) => { throw new GameError(m); };

class Game {
  constructor(rng) {
    this.rng = rng || Math.random;
    this.players = []; this.nextId = 1; this.hostId = null;
    this.status = 'lobby'; this.phase = null; this.turnId = null; this.turnNo = 0;
    this.dice = 0; this.targets = []; this.q = null; this.chooserId = null; this.last = null; this.seq = 0;
    this.cats = this.shuffle([...Array(NT).keys()]).slice(0, 6); this.goal = 6; this.level = 'misto'; this.mode = 'scelta'; this.review = null; this.qq = QUESTIONS.hard.map(() => []); this.seen = { v: SEEN_V, b: QUESTIONS.hard.map(() => '') }; this.winnerId = null; this.log = [];
  }
  toJSON() { const o = {}; for (const k of Object.keys(this)) if (k !== 'rng') o[k] = this[k]; return o; }
  static fromJSON(obj, rng) { const g = new Game(rng); Object.assign(g, obj); return g; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  player(id) { return this.players.find((p) => p.id === id); }
  byToken(t) { return t ? this.players.find((p) => p.token === t) : undefined; }
  get active() { return this.players.filter((p) => !p.left); }
  note(t) { this.log.push({ id: ++this.seq, text: t }); this.log = this.log.slice(-30); }

  join(name, color) {
    if (this.status !== 'lobby') fail('La partita è già iniziata.');
    name = String(name || '').trim().slice(0, 14); if (!name) fail('Scrivi il tuo nome.');
    if (this.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) fail('Questo nome è già preso.');
    const c = D.COLORS.find((x) => x.id === color); if (!c) fail('Scegli un colore.');
    if (this.players.some((p) => p.color === c.id)) fail('Questo colore è già preso.');
    if (this.players.length >= MAX_PLAYERS) fail('La sala è piena.');
    const p = { id: this.nextId++, token: crypto.randomBytes(12).toString('hex'), name, color: c.id, wedges: [false, false, false, false, false, false], pos: 'h', left: false, right: 0, wrong: 0 };
    this.players.push(p); if (!this.hostId) this.hostId = p.id; return p;
  }
  leave(p) { if (this.status === 'lobby') { this.players = this.players.filter((x) => x.id !== p.id); if (this.hostId === p.id) this.hostId = this.players.length ? this.players[0].id : null; } else this.kick(p.id); }
  start() {
    if (this.status !== 'lobby') fail('Già iniziata.');
    if (this.players.length < MIN_PLAYERS) fail(`Servono almeno ${MIN_PLAYERS} giocatrici.`);
    this.qq = QUESTIONS.hard.map(() => []); this.shuffle(this.players); this.status = 'playing'; this.turnNo = 0;
    this.turnId = this.players[0].id; this.beginTurn();
  }
  // ---- turni ----
  hasAll(p) { return p.wedges.filter(Boolean).length >= this.goal; }
  nextActive(id) { const a = this.active; const i = a.findIndex((p) => p.id === id); return a[(i + 1) % a.length]; }
  beginTurn() {
    this.turnNo++; const p = this.player(this.turnId); this.dice = 0; this.targets = []; this.q = null;
    if (p.pos === 'h' && this.hasAll(p)) { this.chooserId = this.nextActive(p.id).id; this.phase = 'finalpick'; } else this.phase = 'roll';
  }
  endTurn() { this.review = null; this.turnId = this.nextActive(this.turnId).id; this.beginTurn(); }
  reach(start, steps, all) {
    const out = new Set();
    const go = (node, left, seen) => {
      if (left === 0) { out.add(node); return; }
      if (node === 'h' && all && node !== start) { out.add(node); }
      for (const n of D.ADJ[node]) if (!seen.has(n)) { seen.add(n); go(n, left - 1, seen); seen.delete(n); }
    };
    go(start, steps, new Set([start]));
    return [...out];
  }
  roll(p) {
    if (this.phase !== 'roll' || p.id !== this.turnId) fail('Non è il momento di tirare.');
    this.dice = 1 + Math.floor(this.rng() * 6);
    this.targets = this.reach(p.pos, this.dice, this.hasAll(p));
    this.phase = 'move';
    if (this.targets.length === 1) this.move(p, this.targets[0]);
  }
  move(p, target) {
    if (this.phase !== 'move' || p.id !== this.turnId) fail('Non è il momento di muoversi.');
    if (!this.targets.includes(target)) fail('Non puoi andare lì.');
    p.pos = target; this.targets = []; this.land(p);
  }
  land(p) {
    const n = D.NODES[p.pos];
    if (n.kind === 'again') { this.phase = 'roll'; this.note(`${p.name} tira ancora!`); return; }
    if (n.kind === 'hub') { if (this.hasAll(p)) { this.chooserId = this.nextActive(p.id).id; this.phase = 'finalpick'; } else this.phase = 'pickcat'; return; }
    this.ask(n.cat, n.kind === 'hq', false);
  }
  setCats(pid, a) {
    if (this.status !== 'lobby' || this.hostId !== pid) fail('Non puoi.');
    if (a.shuffle) { this.cats = this.shuffle([...Array(NT).keys()]).slice(0, 6); return; }
    const slot = Number(a.slot), t = Number(a.theme); if (!(slot >= 0 && slot < 6 && t >= 0 && t < NT)) fail('Materia non valida.');
    const j = this.cats.indexOf(t); if (j >= 0) this.cats[j] = this.cats[slot]; this.cats[slot] = t;
  }
  pickCat(p, a) {
    const c = Number(a.cat); if (!(c >= 0 && c < 6)) fail('Categoria non valida.');
    if (this.phase === 'pickcat') { if (p.id !== this.turnId) fail('Non è il tuo turno.'); this.ask(c, false, false); }
    else if (this.phase === 'finalpick') { if (p.id !== this.chooserId) fail(this.chooserId === this.turnId ? 'Non puoi scegliere.' : 'Sceglie ' + this.player(this.chooserId).name + '.'); this.ask(c, false, true); }
    else fail('Non è il momento.');
  }
  bank(cat) { const t = this.cats[cat]; const b = this.level === 'facile' ? QUESTIONS.easy[t] : this.level === 'uni' ? QUESTIONS.hard[t] : QUESTIONS.easy[t].concat(QUESTIONS.hard[t]); return this.mode === 'scritta' ? b.filter(isShort) : b; }
  // sceglie a caso tra le domande MAI uscite (neanche nelle partite precedenti); se le ha viste tutte, ricomincia solo quella materia
  pickQuestion(slot, B) {
    const cat = this.cats[slot];
    if (!this.seen || this.seen.v !== SEEN_V) this.seen = { v: SEEN_V, b: QUESTIONS.hard.map(() => '') };
    const size = QUESTIONS.easy[cat].length + QUESTIONS.hard[cat].length, nb = (size >> 3) + 1;
    let bits = Buffer.alloc(nb); const old = Buffer.from(this.seen.b[cat] || '', 'base64'); old.copy(bits, 0, 0, Math.min(old.length, nb));
    let pool = []; for (let i = 0; i < B.length; i++) if (!bget(bits, GID.get(B[i]))) pool.push(i);
    if (!pool.length) { bits = Buffer.alloc(nb); pool = B.map((_, i) => i); }
    const qi = pool[Math.floor(this.rng() * pool.length)]; bset(bits, GID.get(B[qi]));
    this.seen.b[cat] = bits.toString('base64'); return B[qi];
  }
  ask(cat, hq, final) {
    const B = this.bank(cat), row = this.pickQuestion(cat, B);
    if (this.mode === 'scritta' || (this.mode === 'misto' && isShort(row) && Math.random() < 0.5)) { this.q = { cat, text: row[0], options: [], correct: -1, answer: row[1], written: true, hq, final }; this.phase = 'question'; return; }
    const opts = this.shuffle(row.slice(1).map((t, i) => ({ t, ok: i === 0 })));
    this.q = { cat, text: row[0], options: opts.map((o) => o.t), correct: opts.findIndex((o) => o.ok), hq, final };
    this.phase = 'question';
  }
  // risposta giusta: gettone / vittoria / si continua
  applyCorrect(p, q, extra) {
    let wedge = false, won = false; p.right++;
    if (q.final) won = true; else if (q.hq && !p.wedges[q.cat]) { p.wedges[q.cat] = true; wedge = true; }
    this.last = Object.assign({ seq: ++this.seq, pid: p.id, cat: q.cat, text: q.text, options: q.options, chosen: extra.chosen, correct: q.correct, ok: true, wedge, final: q.final, won }, extra.more || {});
    this.note(`${p.name}: giusto (${D.THEMES[this.cats[q.cat]].name})${wedge ? ' · gettone!' : ''}`);
    this.q = null; this.review = null;
    if (won) { this.status = 'ended'; this.phase = null; this.winnerId = p.id; return; }
    this.phase = 'roll'; this.dice = 0;
  }
  applyWrong(p, q, extra) {
    p.wrong++;
    this.last = Object.assign({ seq: ++this.seq, pid: p.id, cat: q.cat, text: q.text, options: q.options, chosen: extra.chosen, correct: q.correct, ok: false, wedge: false, final: q.final, won: false }, extra.more || {});
    this.note(`${p.name}: sbagliato (${D.THEMES[this.cats[q.cat]].name})`);
    this.q = null; this.review = null; this.endTurn();
  }
  answer(p, a) {
    if (this.phase !== 'question' || p.id !== this.turnId) fail('Non è il momento di rispondere.');
    const q = this.q;
    if (q.written) {
      const typed = String(a.text == null ? '' : a.text).trim().slice(0, 60); if (!typed) fail('Scrivi la risposta.');
      const more = { written: true, typed, answer: q.answer };
      if (matches(typed, q.answer)) return this.applyCorrect(p, q, { chosen: null, more });
      // segnata sbagliata: l'iPad la mostra e la giocatrice può contestare
      this.review = { pid: p.id, q: { cat: q.cat, text: q.text, hq: q.hq, final: q.final, options: [], correct: -1 }, typed, answer: q.answer, contested: false, votes: {} };
      this.q = null; this.phase = 'review'; return;
    }
    const i = Number(a.i); if (!(i >= 0 && i < 4)) fail('Risposta non valida.');
    if (i === q.correct) this.applyCorrect(p, q, { chosen: i }); else this.applyWrong(p, q, { chosen: i });
  }
  voters() { return this.active.filter((x) => x.id !== (this.review && this.review.pid)); }
  checkReview() {
    const r = this.review; if (!r || !r.contested) return;
    const v = this.voters(); if (v.some((x) => r.votes[x.id] === false)) return this.finishReview(false);
    if (v.every((x) => r.votes[x.id] === true)) this.finishReview(true);
  }
  finishReview(accepted) {
    const r = this.review, p = this.player(r.pid), more = { written: true, typed: r.typed, answer: r.answer, contested: r.contested, overruled: accepted };
    if (accepted) this.applyCorrect(p, r.q, { chosen: null, more }); else this.applyWrong(p, r.q, { chosen: null, more });
  }
  reviewAct(p, a) {
    const r = this.review; if (this.phase !== 'review' || !r) fail('Niente da controllare.');
    if (a.type === 'next') { if (p.id !== r.pid) fail('Decide chi ha risposto.'); if (r.contested) fail('Aspetta il voto.'); return this.finishReview(false); }
    if (a.type === 'contest') { if (p.id !== r.pid) fail('Solo chi ha risposto può contestare.'); if (r.contested) fail('Già contestata.'); r.contested = true; r.votes = {}; if (!this.voters().length) return this.finishReview(false); return; }
    if (a.type === 'vote') { if (!r.contested) fail('Non è stata contestata.'); if (p.id === r.pid) fail('Non puoi votare la tua risposta.'); r.votes[p.id] = !!a.yes; return this.checkReview(); }
  }
  kick(id) {
    const p = this.player(id); if (!p || p.left) return;
    if (this.status === 'lobby') return this.leave(p);
    p.left = true;
    if (this.review) { if (this.review.pid === id) this.review = null; else this.checkReview(); }
    if (this.active.length < MIN_PLAYERS) { this.status = 'ended'; this.phase = null; this.winnerId = this.active[0] ? this.active[0].id : null; return; }
    if (this.hostId === id) this.hostId = this.active[0].id;
    if (this.turnId === id) this.endTurn(); else if (this.chooserId === id && this.phase === 'finalpick') this.chooserId = this.nextActive(this.turnId).id;
  }
  act(pid, a) {
    try {
      const p = this.player(pid); if (!p) fail('Giocatrice non trovata.');
      switch (a.type) {
        case 'noop': break;
        case 'start': if (this.hostId !== pid) fail('Solo chi ha creato la partita può avviarla.'); this.start(); break;
        case 'goal': if (this.status !== 'lobby' || this.hostId !== pid) fail('Non puoi.'); if (![3, 4, 6].includes(Number(a.value))) fail('Valore non valido.'); this.goal = Number(a.value); break;
        case 'level': if (this.status !== 'lobby' || this.hostId !== pid) fail('Non puoi.'); if (!['facile', 'misto', 'uni'].includes(a.value)) fail('Livello non valido.'); this.level = a.value; break;
        case 'roll': this.roll(p); break;
        case 'move': this.move(p, String(a.to)); break;
        case 'cat': this.pickCat(p, a); break;
        case 'answer': this.answer(p, a); break;
        case 'next': case 'contest': case 'vote': this.reviewAct(p, a); break;
        case 'cats': this.setCats(pid, a); break;
        case 'mode': if (this.status !== 'lobby' || this.hostId !== pid) fail('Non puoi.'); if (!['scelta', 'scritta', 'misto'].includes(a.value)) fail('Modalità non valida.'); this.mode = a.value; break;
        case 'leave': this.leave(p); break;
        default: fail('Azione sconosciuta.');
      }
      return { ok: true };
    } catch (e) { if (e instanceof GameError) return { ok: false, error: e.message }; throw e; }
  }
  admin(a) {
    try {
      switch (a.type) {
        case 'kick': this.kick(Number(a.id)); break;
        case 'skip': if (this.status !== 'playing') fail('Nessuna partita in corso.'); this.endTurn(); break;
        case 'endgame': if (this.status === 'playing') { const best = this.active.slice().sort((x, y) => y.wedges.filter(Boolean).length - x.wedges.filter(Boolean).length)[0]; this.status = 'ended'; this.phase = null; this.winnerId = best ? best.id : null; } break;
        default: fail('Azione sconosciuta.');
      }
      return { ok: true };
    } catch (e) { if (e instanceof GameError) return { ok: false, error: e.message }; throw e; }
  }
  view(pid, connected) {
    const conn = connected || new Set(), me = pid ? this.player(pid) : null;
    return {
      title: D.TITLE, cats: this.cats, goal: this.goal, level: this.level, mode: this.mode, review: this.review ? { pid: this.review.pid, text: this.review.q.text, cat: this.review.q.cat, final: this.review.q.final, typed: this.review.typed, answer: this.review.answer, contested: this.review.contested, votes: this.review.votes, voters: this.voters().map((x) => x.id) } : null, status: this.status, phase: this.phase, hostId: this.hostId, you: me ? me.id : null, turnId: this.turnId, turnNo: this.turnNo,
      dice: this.dice, targets: this.phase === 'move' ? this.targets : [], chooserId: this.phase === 'finalpick' ? this.chooserId : null,
      q: this.q ? { cat: this.q.cat, text: this.q.text, options: this.q.options, hq: this.q.hq, final: this.q.final, written: !!this.q.written } : null,
      last: this.last, winnerId: this.winnerId, log: this.log.slice(-8),
      players: this.players.map((p) => ({ id: p.id, name: p.name, color: p.color, wedges: p.wedges, pos: p.pos, left: p.left, connected: conn.has(p.id), right: p.right, wrong: p.wrong })),
    };
  }
}
module.exports = { Game, GameError, MIN_PLAYERS, MAX_PLAYERS };
