(() => {
  'use strict';
  const D = window.TDATA;
  const { h, esc, col, dot, post, confetti, nodeInfo, tokens, levelName, modeName, ic, die, onCol } = window.UI;
  const $ = (s, el = document) => el.querySelector(s);
  let S = null, key = '', info = null, es = null, lastMsg = Date.now(), W = null, reveal = null, revealT = 0, shownSeq = -1;
  const L = ['A', 'B', 'C', 'D'];

  // ---------- suoni ----------
  let actx = null, master = null, soundOn = localStorage.getItem('qz_sound') !== '0';
  const ensure = () => { if (!soundOn) return false; if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = 0.9; master.connect(actx.destination); } catch (e) { return false; } } if (actx.state !== 'running') actx.resume(); return actx.state === 'running'; };
  ['pointerdown', 'click', 'touchend', 'keydown'].forEach((e) => document.addEventListener(e, ensure, { passive: true }));
  const tone = (f, t0, d, type, vol, f2) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; const t = actx.currentTime + t0; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + Math.min(0.03, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05); };
  const noise = (t0, d, vol, lp) => { const n = Math.floor(actx.sampleRate * d), b = actx.createBuffer(1, n, actx.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = actx.createBufferSource(); s.buffer = b; const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 1500; const g = actx.createGain(); g.gain.value = vol || 0.2; s.connect(f); f.connect(g); g.connect(master); s.start(actx.currentTime + t0); };
  const SFX = {
    dice: () => { for (let i = 0; i < 6; i++) { noise(i * 0.07, 0.05, 0.2, 3000); tone(300 + Math.random() * 300, i * 0.07, 0.04, 'square', 0.04); } },
    step: () => tone(500, 0, 0.07, 'triangle', 0.1),
    q: () => { tone(523, 0, 0.12, 'triangle', 0.14); tone(784, 0.1, 0.25, 'triangle', 0.14); },
    good: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.5, 'sine', 0.16)); },
    bad: () => { tone(220, 0, 0.5, 'sawtooth', 0.12, 110); tone(165, 0.2, 0.6, 'sawtooth', 0.1, 82); },
    wedge: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.6, 'triangle', 0.15)); },
    start: () => { [262, 330, 392, 523].forEach((f, i) => tone(f, i * 0.14, 0.7, 'sine', 0.17)); },
    win: () => { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.14, 0.6, 'sine', 0.17)); },
  };
  const sfx = (k) => { if (soundOn && ensure() && SFX[k]) SFX[k](); };

  // ---------- rete ----------
  function connect() {
    if (es) { try { es.close(); } catch (e) { /* */ } }
    lastMsg = Date.now(); es = new EventSource('/events?role=board');
    es.onmessage = (ev) => { lastMsg = Date.now(); let s; try { s = JSON.parse(ev.data); } catch (e) { return; } const k = JSON.stringify(s, (n, v) => (n === 'connected' ? undefined : v)); if (k === key) return; key = k; onState(s); };
    es.addEventListener('ping', () => { lastMsg = Date.now(); });
    es.onerror = () => { if (es.readyState === 2) setTimeout(connect, 1500); };
  }
  setInterval(() => { if (Date.now() - lastMsg > 20000) { key = ''; connect(); } }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { key = ''; connect(); } });
  window.addEventListener('online', () => { key = ''; connect(); });
  fetch('/api/info').then((r) => r.json()).then((i) => { info = i; if (S) render(); }).catch(() => {});
  const P = (id) => S.players.find((p) => p.id === id);
  const joinUrl = () => { const hn = location.hostname; if (hn && hn !== 'localhost' && hn !== '127.0.0.1') return `${location.protocol}//${location.host}/play`; if (info && info.addresses && info.addresses.length) return `http://${info.addresses[0]}:${info.port}/play`; return `${location.origin}/play`; };

  function onState(s) {
    const a = S; S = s; if (s.cats && D.setCats(s.cats)) { W = null; key = ''; }
    if (a) {
      if (a.status === 'lobby' && s.status === 'playing') sfx('start');
      if (s.dice && s.dice !== a.dice) sfx('dice');
      if (s.phase === 'review' && a.phase !== 'review') sfx('bad');
      const pa = a.players.find((p) => p.id === s.turnId), pb = P(s.turnId);
      if (pa && pb && pa.pos !== pb.pos) { sfx('step'); }
      if (s.q && (!a.q || a.q.text !== s.q.text)) setTimeout(() => sfx('q'), 200);
      if (s.last && s.last.seq !== shownSeq && (!a.last || a.last.seq !== s.last.seq)) { reveal = s.last; clearTimeout(revealT); revealT = setTimeout(() => { reveal = null; render(); }, s.last.won ? 6000 : 3600); sfx(s.last.won ? 'win' : s.last.wedge ? 'wedge' : s.last.ok ? 'good' : 'bad'); if (s.last.won) setTimeout(() => confetti(140), 300); }
    }
    if (s.last) shownSeq = s.last.seq;
    render();
  }

  // ---------- disegno ----------
  const verdict = (l) => (l.won ? 'Vittoria' : l.wedge ? 'Gettone conquistato' : l.ok ? (l.overruled ? 'Giusto (accettata dal voto)' : 'Giusto') : 'Sbagliato');
  const qHead = (q) => { const c = D.CATS[q.cat]; return `<div class="qh" style="background:${c.color};color:${onCol(c.color)}">${ic(q.cat, 22)}${esc(c.name)}${q.hq ? ' · gettone' : ''}${q.final ? ' · finale' : ''}</div>`; };
  function qCard(q, last) {
    let body;
    if (q.written) body = last ? `<div class="said"><small>Ha scritto</small><b>${esc(last.typed || '—')}</b></div><div class="said"><small>Risposta giusta</small><b>${esc(last.answer || '')}</b></div>` : '<div class="typing">Sta scrivendo la risposta…</div>';
    else body = q.options.map((o, i) => `<div class="opt${last ? (i === last.correct ? ' ok' : i === last.chosen ? ' bad' : ' dim') : ''}"><b>${L[i]}</b>${esc(o)}</div>`).join('');
    const res = last ? `<div class="res ${last.ok ? 'g' : 'b'}">${verdict(last)}</div>` : '';
    return `<div class="qcard">${qHead(q)}<div class="qt">${esc(q.text)}</div>${body}${res}<div style="height:8px"></div></div>`;
  }
  function reviewCard(r) {
    const A = P(r.pid), voters = r.voters.map((id) => P(id)).filter(Boolean);
    const st = !r.contested ? `Segnata sbagliata. ${esc(A.name)} può contestare.` : `Contestata: votano le altre. Se tutte dicono sì, la risposta vale.`;
    const votes = r.contested ? `<div class="vote">${voters.map((v) => { const x = r.votes[v.id]; return `<span class="${x === true ? 'y' : x === false ? 'n' : ''}">${esc(v.name)}: ${x === true ? 'sì' : x === false ? 'no' : 'attesa'}</span>`; }).join('')}</div>` : '';
    return `<div class="qcard">${qHead(r)}<div class="qt">${esc(r.text)}</div><div class="said"><small>${esc(A.name)} ha scritto</small><b>${esc(r.typed)}</b></div><div class="said"><small>Risposta giusta</small><b>${esc(r.answer)}</b></div><div class="res b" style="font-size:16px;text-transform:none">${st}</div>${votes}<div style="height:10px"></div></div>`;
  }
  function sideHTML() {
    const T = P(S.turnId);
    let top = '';
    if (S.status === 'playing') {
      const ph = S.phase;
      if (ph === 'review' && S.review) top = `<div class="turnbox">${dot(T.color)}<div><small>Controllo risposta</small>${esc(T.name)}</div></div>` + reviewCard(S.review);
      else if (reveal) top = qCard({ cat: reveal.cat, text: reveal.text, options: reveal.options, hq: false, final: reveal.final, written: reveal.written }, reveal) + `<div class="hint">${dot(P(reveal.pid).color)} ${esc(P(reveal.pid).name)}${reveal.written ? '' : ' ha risposto ' + (reveal.chosen != null ? L[reveal.chosen] : '')}</div>`;
      else if (ph === 'question') top = `<div class="turnbox">${dot(T.color)}<div><small>Risponde</small>${esc(T.name)}</div></div>` + qCard(S.q);
      else {
        const msg = { roll: 'Tira il dado', move: S.dice ? 'Sceglie dove andare' : '', pickcat: 'Sceglie la materia', finalpick: S.chooserId ? `${esc(P(S.chooserId).name)} sceglie la materia della FINALE` : '' }[ph] || '';
        let mete = '';
        if (ph === 'move' && S.targets && S.targets.length) {
          const all = T.wedges.filter(Boolean).length >= S.goal, seenL = {};
          S.targets.forEach((id) => { const i = nodeInfo(id, all, T.wedges); const k = i.title; (seenL[k] = seenL[k] || { i, n: 0 }).n++; });
          mete = `<div class="hint">Può fermarsi su</div><div class="mete">${Object.values(seenL).sort((a, b) => a.i.pri - b.i.pri).map(({ i, n }) => `<span style="--c:${i.color}">${ic(i.icon, 17)} ${esc(i.title)}${n > 1 ? ' ×' + n : ''}</span>`).join('')}</div>`;
        }
        top = `<div class="turnbox">${dot(T.color)}<div><small>Tocca a</small>${esc(T.name)}</div></div>${S.dice ? `<div class="dice">${die(S.dice)}</div>` : ''}<div class="say">${msg}</div>${mete}`;
      }
    }
    const pl = S.players.map((p) => `<div class="pl${p.id === S.turnId && S.status === 'playing' ? ' t' : ''}${p.left ? ' left' : ''}">${dot(p.color)}<span class="n">${esc(p.name)}</span>${tokens(p)}</div>`).join('');
    const legend = `<div class="cats">${D.CATS.map((c) => `<div class="cat" style="background:${c.color};color:${onCol(c.color)}">${ic(c.id, 20)}${c.name}</div>`).join('')}</div>`;
    const quiet = S.status === 'playing' && !S.q && !reveal && S.phase !== 'review';
    return `${top}<div class="plist">${pl}</div>${quiet ? legend + '<div class="legnote">Le caselle grandi, con il bordo chiaro, danno il gettone di quella materia. Ne servono ' + S.goal + ' per andare al centro.</div>' : ''}`;
  }
  function render() {
    if (!S) return;
    if (!W) { W = window.WHEEL.mount($('#wheel')); }
    W.update(S, { targets: S.phase === 'move' ? S.targets : [] });
    $('#meta').innerHTML = `<span>Turno <b>${S.turnNo}</b></span><span>Obiettivo <b>${S.goal} gettoni</b></span><span>Livello <b>${levelName(S.level)}</b></span><span>Risposte <b>${modeName(S.mode)}</b></span>`;
    $('#side').innerHTML = sideHTML();
    $('#gear').onclick = openMenu; $('#rulesBtn').onclick = () => window.UI.rulesModal();
    const ov = $('.over'); if (ov) ov.remove();
    if (S.status === 'lobby') lobby(); if (S.status === 'ended') ended();
  }
  function lobby() {
    let qr = ''; try { const q = window.qrcode(0, 'M'); q.addData(joinUrl()); q.make(); qr = q.createSvgTag(5, 0); } catch (e) { /* */ }
    const chips = S.players.map((p) => `<div class="chip">${dot(p.color)}${esc(p.name)}${p.id === S.hostId ? ' (organizza)' : ''}</div>`).join('') || '<span class="hint">Nessuna ancora…</span>';
    const cl = `<div class="cats-line">${D.CATS.map((c) => `<span style="background:${c.color};color:${onCol(c.color)}">${ic(c.id, 15)}${c.name}</span>`).join('')}</div>`;
    const ovl = h('div', { class: 'over', html: `<div class="lob"><div class="cbox left"><h2>QUIZZONE</h2>${cl}<div class="qr">${qr}</div><p class="url">${esc(joinUrl().replace(/^https?:\/\//, ''))}</p><p class="hint">Scansiona il QR, scrivi il tuo nome e scegli un colore.<br>Da 2 a 8 giocatrici. Chi entra per prima organizza e avvia dal telefono.</p><div class="chips">${chips}</div><p class="hint" style="margin:10px 0 0">Livello <b style="color:#f2c14e">${levelName(S.level)}</b> · Risposte <b style="color:#f2c14e">${modeName(S.mode)}</b> · ${S.goal} gettoni</p></div><div class="right"><h3>Come si gioca</h3>${window.UI.quick()}<div class="lcats">${D.CATS.map((c) => `<div class="lc" style="background:${c.color};color:${onCol(c.color)}">${ic(c.id, 30)}${c.name}</div>`).join('')}</div><button class="btn ghost" id="lobRules" style="width:auto;padding:11px 26px">Leggi tutte le regole</button></div></div>` });
    document.body.append(ovl); $('#lobRules').onclick = () => window.UI.rulesModal();
  }
  function ended() {
    if (reveal) return; const w = P(S.winnerId), rest = [...S.players].sort((a, b) => b.wedges.filter(Boolean).length - a.wedges.filter(Boolean).length);
    document.body.append(h('div', { class: 'over', html: `<div class="cbox"><div style="color:#f2c14e">${ic('medal', 72)}</div><h2>${w ? esc(w.name) : '—'} ha vinto</h2><div class="chips">${rest.map((p) => `<div class="chip">${dot(p.color)}${esc(p.name)} · ${p.right} giuste, ${p.wrong} sbagliate</div>`).join('')}</div><br><button class="btn" id="again" style="width:auto;padding:14px 40px">Nuova partita</button></div>` }));
    $('#again').onclick = () => post('/api/board', { type: 'reset' });
  }
  function openMenu() {
    const m = $('#menu') || h('div', { id: 'menu' }); if (!m.parentNode) document.body.append(m);
    const kicks = S.players.filter((p) => !p.left).map((p) => `<div class="kick"><span>${dot(p.color)} ${esc(p.name)}</span><button class="btn small ghost" data-kick="${p.id}">Fai uscire</button></div>`).join('');
    m.innerHTML = `<div class="menuBox"><h3>Menu</h3><button class="btn ghost" data-a="sound">${soundOn ? 'Suoni attivi' : 'Suoni spenti'}</button><button class="btn ghost" data-a="rules">Regole</button>${S.status === 'playing' ? '<button class="btn ghost" data-a="skip">Salta il turno</button><button class="btn ghost" data-a="end">Chiudi la partita ora</button>' + kicks : ''}<button class="btn warn" data-a="reset">Ricomincia da zero</button><button class="btn" data-a="close">Chiudi</button></div>`;
  }
  document.addEventListener('click', async (e) => {
    const m = $('#menu'); if (!m || !m.contains(e.target)) return;
    const k = e.target.closest('[data-kick]'), b = e.target.closest('[data-a]');
    if (k) { if (confirm('Far uscire questa giocatrice?')) { await post('/api/board', { type: 'kick', id: Number(k.dataset.kick) }); m.remove(); } return; }
    if (!b) { if (e.target === m) m.remove(); return; }
    const a = b.dataset.a;
    if (a === 'close') m.remove();
    else if (a === 'sound') { soundOn = !soundOn; localStorage.setItem('qz_sound', soundOn ? '1' : '0'); openMenu(); if (soundOn) sfx('good'); }
    else if (a === 'rules') { m.remove(); window.UI.rulesModal(); }
    else if (a === 'skip') { await post('/api/board', { type: 'skip' }); m.remove(); }
    else if (a === 'end') { if (confirm('Chiudere la partita adesso?')) await post('/api/board', { type: 'endgame' }); m.remove(); }
    else if (a === 'reset') { if (confirm('Cancellare tutto e ricominciare?')) await post('/api/board', { type: 'reset' }); m.remove(); }
  });
  connect();
})();
