'use strict';
const crypto = require('crypto');
const D = require('./data.js');
const QUESTIONS = require('./questions.js');
class GameError extends Error {}
const MIN_PLAYERS = 2, MAX_PLAYERS = 8;
const fail = (m) => { throw new GameError(m); };

class Game {
  constructor(rng) {
    this.rng = rng || Math.random;
    this.players = []; this.nextId = 1; this.hostId = null;
    this.status = 'lobby'; this.phase = null; this.turnId = null; this.turnNo = 0;
    this.dice = 0; this.targets = []; this.q = null; this.chooserId = null; this.last = null; this.seq = 0;
    this.goal = 6; this.qq = QUESTIONS.map(() => []); this.winnerId = null; this.log = [];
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
    this.shuffle(this.players); this.status = 'playing'; this.turnNo = 0;
    this.turnId = this.players[0].id; this.beginTurn();
  }
  // ---- turni ----
  hasAll(p) { return p.wedges.filter(Boolean).length >= this.goal; }
  nextActive(id) { const a = this.active; const i = a.findIndex((p) => p.id === id); return a[(i + 1) % a.length]; }
  beginTurn() {
    this.turnNo++; const p = this.player(this.turnId); this.dice = 0; this.targets = []; this.q = null;
    if (p.pos === 'h' && this.hasAll(p)) { this.chooserId = this.nextActive(p.id).id; this.phase = 'finalpick'; } else this.phase = 'roll';
  }
  endTurn() { this.turnId = this.nextActive(this.turnId).id; this.beginTurn(); }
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
  pickCat(p, a) {
    const c = Number(a.cat); if (!(c >= 0 && c < 6)) fail('Categoria non valida.');
    if (this.phase === 'pickcat') { if (p.id !== this.turnId) fail('Non è il tuo turno.'); this.ask(c, false, false); }
    else if (this.phase === 'finalpick') { if (p.id !== this.chooserId) fail(this.chooserId === this.turnId ? 'Non puoi scegliere.' : 'Sceglie ' + this.player(this.chooserId).name + '.'); this.ask(c, false, true); }
    else fail('Non è il momento.');
  }
  ask(cat, hq, final) {
    this.qq[cat] = (this.qq[cat] || []).filter((i) => i < QUESTIONS[cat].length);
    if (!this.qq[cat].length) this.qq[cat] = this.shuffle(QUESTIONS[cat].map((_, i) => i));
    const qi = this.qq[cat].pop(), row = QUESTIONS[cat][qi];
    const opts = this.shuffle(row.slice(1).map((t, i) => ({ t, ok: i === 0 })));
    this.q = { cat, text: row[0], options: opts.map((o) => o.t), correct: opts.findIndex((o) => o.ok), hq, final };
    this.phase = 'question';
  }
  answer(p, a) {
    if (this.phase !== 'question' || p.id !== this.turnId) fail('Non è il momento di rispondere.');
    const i = Number(a.i); if (!(i >= 0 && i < 4)) fail('Risposta non valida.');
    const q = this.q, ok = i === q.correct; let wedge = false, won = false;
    if (ok) {
      p.right++;
      if (q.final) won = true;
      else if (q.hq && !p.wedges[q.cat]) { p.wedges[q.cat] = true; wedge = true; }
    } else p.wrong++;
    this.last = { seq: ++this.seq, pid: p.id, cat: q.cat, text: q.text, options: q.options, chosen: i, correct: q.correct, ok, wedge, final: q.final, won };
    this.note(`${p.name}: ${ok ? 'giusto' : 'sbagliato'} (${D.CATS[q.cat].name})${wedge ? ' · spicchio!' : ''}`);
    this.q = null;
    if (won) { this.status = 'ended'; this.phase = null; this.winnerId = p.id; return; }
    if (ok) { this.phase = 'roll'; this.dice = 0; } else this.endTurn();
  }
  kick(id) {
    const p = this.player(id); if (!p || p.left) return;
    if (this.status === 'lobby') return this.leave(p);
    p.left = true;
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
        case 'roll': this.roll(p); break;
        case 'move': this.move(p, String(a.to)); break;
        case 'cat': this.pickCat(p, a); break;
        case 'answer': this.answer(p, a); break;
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
      title: D.TITLE, goal: this.goal, status: this.status, phase: this.phase, hostId: this.hostId, you: me ? me.id : null, turnId: this.turnId, turnNo: this.turnNo,
      dice: this.dice, targets: this.phase === 'move' ? this.targets : [], chooserId: this.phase === 'finalpick' ? this.chooserId : null,
      q: this.q ? { cat: this.q.cat, text: this.q.text, options: this.q.options, hq: this.q.hq, final: this.q.final } : null,
      last: this.last, winnerId: this.winnerId, log: this.log.slice(-8),
      players: this.players.map((p) => ({ id: p.id, name: p.name, color: p.color, wedges: p.wedges, pos: p.pos, left: p.left, connected: conn.has(p.id), right: p.right, wrong: p.wrong })),
    };
  }
}
module.exports = { Game, GameError, MIN_PLAYERS, MAX_PLAYERS };
