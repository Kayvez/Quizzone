'use strict';
const assert = require('assert'); const { Game } = require('./game'); const D = require('./data.js'); const Q = require('./questions.js');
let ok = 0; const t = (n, f) => { try { f(); ok++; console.log('ok -', n); } catch (e) { console.log('FAIL -', n, e.message); process.exitCode = 1; } };
const seeded = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let r = Math.imul(a ^ (a >>> 15), 1 | a); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
const mk = (n, s) => { const g = new Game(seeded(s || 1)); for (let i = 0; i < n; i++) g.join('P' + i, D.COLORS[i].id); g.start(); return g; };
t('tabellone: 42+30+1 caselle, grado giusto', () => { assert.strictEqual(Object.keys(D.NODES).length, 73); assert.strictEqual(D.ADJ.h.length, 6); for (let k = 0; k < 6; k++) assert.strictEqual(D.ADJ['r' + 7 * k].length, 3); assert.strictEqual(Object.values(D.NODES).filter((n) => n.kind === 'hq').length, 6); assert.strictEqual(Object.values(D.NODES).filter((n) => n.kind === 'again').length, 6); for (const n of Object.values(D.NODES)) if (n.kind === 'cat' || n.kind === 'hq') assert.ok(n.cat >= 0 && n.cat < 6); });
t('domande: 4 risposte diverse in ogni riga', () => { for (const c of Q) for (const r of c) { assert.strictEqual(r.length, 5, r[0]); assert.strictEqual(new Set(r.slice(1)).size, 4, r[0]); } });
t('raggiungibili: esattamente N passi', () => { const g = new Game(); assert.ok(g.reach('h', 1, false).length === 6); const r = g.reach('r0', 3, false); assert.ok(r.includes('r3') && r.includes('r39') && r.includes('s0_3')); });
t('turno: tira, muovi, rispondi giusto = ancora, sbagliato = passa', () => {
  const g = mk(3, 4); const a = g.player(g.turnId); assert.strictEqual(g.phase, 'roll'); assert.ok(!g.act(g.players[1].id, { type: 'roll' }).ok);
  g.act(a.id, { type: 'roll' }); assert.ok(g.phase === 'move' || g.phase === 'question' || g.phase === 'roll'); if (g.phase === 'move') g.act(a.id, { type: 'move', to: g.targets[0] });
  let guard = 0; while (g.phase !== 'question' && guard++ < 50) { if (g.phase === 'roll') g.act(a.id, { type: 'roll' }); else if (g.phase === 'move') g.act(a.id, { type: 'move', to: g.targets[0] }); else if (g.phase === 'pickcat') g.act(a.id, { type: 'cat', cat: 0 }); else break; }
  assert.strictEqual(g.phase, 'question'); assert.strictEqual(g.view(a.id).q.correct, undefined);
  const c = g.q.correct; g.act(a.id, { type: 'answer', i: c }); assert.strictEqual(g.turnId, a.id); assert.strictEqual(g.phase, 'roll'); assert.ok(g.last.ok);
  while (g.phase !== 'question') { if (g.phase === 'roll') g.act(a.id, { type: 'roll' }); else if (g.phase === 'move') g.act(a.id, { type: 'move', to: g.targets[0] }); else if (g.phase === 'pickcat') g.act(a.id, { type: 'cat', cat: 1 }); }
  g.act(a.id, { type: 'answer', i: (g.q.correct + 1) % 4 }); assert.notStrictEqual(g.turnId, a.id); assert.strictEqual(g.phase, 'roll');
});
t('spicchio: risposta giusta su casella HQ', () => { const g = mk(2, 5); const p = g.player(g.turnId); p.pos = 'r0'; g.land(p); assert.ok(g.q.hq); const cat = g.q.cat; g.act(p.id, { type: 'answer', i: g.q.correct }); assert.ok(p.wedges[cat]); assert.ok(g.last.wedge); });
t('finale: serve avere 6 spicchi, sceglie l\'avversaria, vince con risposta giusta', () => {
  const g = mk(3, 6); const p = g.player(g.turnId); p.wedges = [true, true, true, true, true, true]; p.pos = 's0_1'; g.phase = 'roll'; g.dice = 0;
  g.rng = () => 0; g.act(p.id, { type: 'roll' }); g.act(p.id, { type: 'move', to: 'h' });
  assert.strictEqual(p.pos, 'h'); assert.strictEqual(g.phase, 'finalpick'); assert.ok(!g.act(p.id, { type: 'cat', cat: 2 }).ok);
  g.act(g.chooserId, { type: 'cat', cat: 2 }); assert.ok(g.q.final); g.act(p.id, { type: 'answer', i: g.q.correct }); assert.strictEqual(g.status, 'ended'); assert.strictEqual(g.winnerId, p.id);
});
t('finale sbagliata: passa il turno, la ripresa riparte dalla finale', () => { const g = mk(3, 7); const p = g.player(g.turnId); p.wedges = Array(6).fill(true); p.pos = 'h'; g.phase = 'finalpick'; g.chooserId = g.nextActive(p.id).id; g.act(g.chooserId, { type: 'cat', cat: 0 }); g.act(p.id, { type: 'answer', i: (g.q.correct + 1) % 4 }); assert.notStrictEqual(g.turnId, p.id); g.endTurn(); g.endTurn(); assert.strictEqual(g.turnId, p.id); assert.strictEqual(g.phase, 'finalpick'); });
t('obiettivo ridotto: bastano 3 spicchi', () => { const g = new Game(seeded(3)); g.join('A', 'rosa'); g.join('B', 'lime'); assert.ok(g.act(1, { type: 'goal', value: 3 }).ok); g.start(); const p = g.player(g.turnId); p.wedges = [true, true, true, false, false, false]; assert.ok(g.hasAll(p)); });
t('kick e skip non bloccano', () => { const g = mk(3, 8); const id = g.turnId; g.admin({ type: 'kick', id }); assert.notStrictEqual(g.turnId, id); g.admin({ type: 'skip' }); assert.strictEqual(g.status, 'playing'); const h = mk(2, 9); h.admin({ type: 'kick', id: h.players[0].id }); assert.strictEqual(h.status, 'ended'); });
t('persistenza', () => { const g = mk(3, 10); const h = Game.fromJSON(JSON.parse(JSON.stringify(g))); assert.strictEqual(h.turnId, g.turnId); });
let ended = 0, turns = 0;
for (let i = 0; i < 100; i++) { const n = 2 + (i % 7), r = seeded(900 + i), g = mk(n, 50 + i); g.goal = [3, 4, 6][i % 3]; let guard = 0; const skill = 0.55 + 0.35 * r();
  while (g.status === 'playing' && guard++ < 20000) { const p = g.player(g.turnId);
    if (g.phase === 'roll') g.act(p.id, { type: 'roll' });
    else if (g.phase === 'move') { const tg = g.targets; g.act(p.id, { type: 'move', to: tg[Math.floor(r() * tg.length)] }); }
    else if (g.phase === 'pickcat') g.act(p.id, { type: 'cat', cat: Math.max(0, p.wedges.findIndex((x) => !x)) });
    else if (g.phase === 'finalpick') g.act(g.chooserId, { type: 'cat', cat: Math.floor(r() * 6) });
    else if (g.phase === 'question') g.act(p.id, { type: 'answer', i: r() < skill ? g.q.correct : (g.q.correct + 1) % 4 }); }
  if (g.status === 'ended') { ended++; turns += g.turnNo; assert.ok(g.winnerId); } }
t('simulazione 100 partite: tutte finiscono', () => assert.strictEqual(ended, 100)); console.log('Turni medi:', Math.round(turns / 100)); console.log(ok + ' ok');
