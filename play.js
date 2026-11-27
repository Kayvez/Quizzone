(() => {
  'use strict';
  const D = window.TDATA;
  const { h, esc, dot, post, toast, confetti, rulesModal, rulesList, nodeInfo, tokens, levelName, modeName, ic, die, onCol } = window.UI;
  const $ = (s, el = document) => el.querySelector(s);
  let token = localStorage.getItem('qz_token'), S = null, lastJson = '', es = null, lastMsg = Date.now(), W = null, rev = null, revT = 0, seenSeq = -1;
  const L = { name: localStorage.getItem('qz_name') || '', color: null }; const A = ['A', 'B', 'C', 'D']; let rulesOpen = false;
  const P = (id) => S.players.find((p) => p.id === id); const me = () => (S && S.you ? P(S.you) : null);
  const buzz = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* */ } };
  let actx = null, soundOn = localStorage.getItem('qz_psound') !== '0';
  const ensure = () => { if (!soundOn) return false; if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; } } if (actx.state !== 'running') actx.resume(); return actx.state === 'running'; };
  ['pointerdown', 'touchend'].forEach((e) => document.addEventListener(e, ensure, { passive: true }));
  const tone = (f, t0, d, type, vol) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; const t = actx.currentTime + t0; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.05); };
  const SFX = { tap: () => tone(560, 0, 0.05, 'triangle', 0.06), ok: () => { tone(523, 0, 0.1, 'sine', 0.12); tone(784, 0.08, 0.2, 'sine', 0.12); }, good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.4, 'sine', 0.14)), bad: () => { tone(220, 0, 0.4, 'sawtooth', 0.1); tone(165, 0.2, 0.5, 'sawtooth', 0.09); }, turn: () => { tone(660, 0, 0.2, 'sine', 0.15); tone(880, 0.14, 0.4, 'sine', 0.15); } };
  const sfx = (k) => { if (soundOn && ensure() && SFX[k]) SFX[k](); };

  function connect() {
    if (es) { try { es.close(); } catch (e) { /* */ } }
    lastMsg = Date.now(); es = new EventSource('/events' + (token ? '?token=' + encodeURIComponent(token) : ''));
    es.onmessage = (ev) => { lastMsg = Date.now(); if (ev.data === lastJson) return; lastJson = ev.data; try { onState(JSON.parse(ev.data)); } catch (e) { console.error(e); } };
    es.addEventListener('ping', () => { lastMsg = Date.now(); });
    es.onerror = async () => { if (token) { const r = await post('/api/act', { token, type: 'noop' }); if (/Sessione scaduta/.test(r.error || '')) return logout(); } if (es.readyState === 2) setTimeout(connect, 1500); };
  }
  setInterval(() => { if (Date.now() - lastMsg > 20000) { lastJson = ''; connect(); } }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastJson = ''; connect(); } });
  window.addEventListener('online', () => { lastJson = ''; connect(); }); window.addEventListener('pageshow', () => { lastJson = ''; connect(); });
  function logout() { token = null; localStorage.removeItem('qz_token'); lastJson = ''; connect(); }
  let busy = 0;
  async function act(a) { if (Date.now() < busy) return { ok: false }; busy = Date.now() + 250; const r = await post('/api/act', Object.assign({ token }, a)); if (!r.ok && r.error) { if (/Sessione scaduta/.test(r.error)) logout(); else { toast(r.error, true); buzz(120); } } return r; }

  const mineNow = (s) => s && s.you && s.status === 'playing' && ((s.turnId === s.you && ['roll', 'move', 'pickcat', 'question'].includes(s.phase)) || (s.phase === 'finalpick' && s.chooserId === s.you) || (s.phase === 'review' && s.review && ((s.review.pid === s.you && !s.review.contested) || (s.review.contested && s.review.voters.includes(s.you) && s.review.votes[s.you] == null))));
  function onState(s) {
    const prev = S; S = s; if (s.cats) D.setCats(s.cats);
    if (s.you && !me()) return logout();
    if (prev && mineNow(s) && (!mineNow(prev) || prev.phase !== s.phase)) { buzz(s.phase === 'question' ? [60] : [90, 60, 90]); if (!(prev.turnId === s.turnId && prev.phase !== 'roll' && s.phase === 'roll')) sfx('turn'); }
    if (s.last && s.last.seq !== seenSeq && (!prev || !prev.last || prev.last.seq !== s.last.seq)) { rev = s.last; clearTimeout(revT); revT = setTimeout(() => { rev = null; render(); }, 3200); if (s.last.pid === s.you) { sfx(s.last.ok ? 'good' : 'bad'); buzz(s.last.ok ? [50, 40, 150] : [300]); } if (s.last.won && s.last.pid === s.you) confetti(130); }
    if (s.last) seenSeq = s.last.seq;
    if (me() && !localStorage.getItem('qz_rules_seen') && !rulesOpen) { rulesOpen = true; setTimeout(() => rulesModal(() => localStorage.setItem('qz_rules_seen', '1')), 400); }
    render();
  }

  const verdict = (l) => (l.won ? 'Vittoria' : l.wedge ? 'Gettone!' : l.ok ? (l.overruled ? 'Giusto (voto)' : 'Giusto') : 'Sbagliato');
  const qHead = (q) => { const c = D.CATS[q.cat]; return `<div class="qh" style="background:${c.color};color:${onCol(c.color)}">${ic(q.cat, 22)}${esc(c.name)}${q.hq ? ' · gettone' : ''}${q.final ? ' · finale' : ''}</div>`; };
  const qBlock = (q, last, buttons) => {
    let ans;
    if (q.written) ans = last ? `<div class="said"><small>Ha scritto</small><b>${esc(last.typed || '—')}</b></div><div class="said right"><small>Risposta giusta</small><b>${esc(last.answer || '')}</b></div>` : buttons ? `<div class="ans"><input id="ans" maxlength="60" placeholder="Scrivi la risposta" autocomplete="off" autocapitalize="sentences"><button class="btn" data-send>Invia risposta</button></div>` : `<p class="muted center">Sta scrivendo la risposta…</p>`;
    else ans = `<div class="ans">${q.options.map((o, i) => `<button class="a${last ? (i === last.correct ? ' ok' : i === last.chosen ? ' bad' : ' dim') : ''}" ${buttons && !last ? `data-ans="${i}"` : 'disabled'}><b>${A[i]}</b>${esc(o)}</button>`).join('')}</div>`;
    return `<div>${qHead(q)}<div class="qb">${esc(q.text)}</div></div>${ans}`;
  };
  function joinScreen() {
    const taken = new Set(S.players.map((p) => p.color)), started = S.status !== 'lobby'; let body;
    if (started) body = `<div class="card"><h2>La partita è già iniziata</h2><p class="muted">Se hai perso il collegamento, tocca il tuo nome per rientrare:</p>${S.players.filter((p) => !p.left).map((p) => `<div class="prow">${dot(p.color)}<b>${esc(p.name)}</b>${p.connected ? '<small>collegata</small>' : `<button class="btn small" data-claim="${p.id}">Sono io</button>`}</div>`).join('')}</div>`;
    else body = `<div class="card"><h2>Entra in gioco</h2><input id="nm" maxlength="14" placeholder="Il tuo nome" value="${esc(L.name)}" autocomplete="off"><h3>Scegli il tuo colore</h3><div class="colgrid">${D.COLORS.map((c) => `<button class="cg${L.color === c.id ? ' sel' : ''}" data-col="${c.id}" ${taken.has(c.id) ? 'disabled' : ''}><span class="dot" style="--c:${c.hex}"></span>${c.name}</button>`).join('')}</div><button class="btn" id="go" ${S.players.length >= 8 ? 'disabled' : ''}>Entra</button></div>`;
    return `<div class="wrap"><div class="logo">QUIZZONE</div><div class="sub">Sei materie, sei gettoni, una sola vincitrice.</div>${body}<div class="card"><h2>Come si gioca</h2>${rulesList()}</div></div>`;
  }
  const seg = (items, cur, attr) => `<div class="opts2">${items.map((l) => `<button class="btn small ${cur === l.id ? 'sel' : 'ghost'}" ${attr}="${l.id}">${l.name}<small>${l.desc}</small></button>`).join('')}</div>`;
  function lobbyScreen() {
    const host = S.hostId === S.you, n = S.players.length;
    return `<div class="wrap"><div class="card center"><h2>Sala d'attesa</h2><p>${n} giocatric${n === 1 ? 'e' : 'i'} · da 2 a 8</p>${S.players.map((p) => `<div class="prow">${dot(p.color)}<b>${esc(p.name)}${p.id === S.hostId ? ' (organizza)' : ''}</b></div>`).join('')}</div>
      ${host ? `<div class="card"><h3>Livello delle domande</h3>${seg(D.LEVELS, S.level, 'data-level')}<h3>Come si risponde</h3>${seg(D.MODES, S.mode, 'data-mode')}<h3>Materie della partita</h3><p class="muted">Sei spicchi, sei materie. Cambiane quante vuoi.</p>${D.CATS.map((c, i) => `<div class="prow"><span class="dot" style="--c:${c.color}"></span><select class="slotsel" data-slot="${i}">${D.THEMES.map((t, ti) => `<option value="${ti}" ${S.cats[i] === ti ? 'selected' : ''}>${t.name}</option>`).join('')}</select></div>`).join('')}<button class="btn small ghost" data-shuffle>Mescola le materie</button><h3>Lunghezza partita</h3>${seg([{ id: 3, name: 'Breve', desc: '3 gettoni' }, { id: 4, name: 'Media', desc: '4 gettoni' }, { id: 6, name: 'Classica', desc: '6 gettoni' }], S.goal, 'data-goal')}</div><button class="btn" data-start ${n < 2 ? 'disabled' : ''}>Inizia la partita</button>` : `<p class="muted center">Livello: <b>${levelName(S.level)}</b> · Risposte: <b>${modeName(S.mode)}</b> · ${S.goal} gettoni.<br>Aspetta che ${esc(P(S.hostId).name)} avvii la partita…</p>`}
      <div class="card"><h2>Come si gioca</h2>${rulesList()}</div></div>`;
  }
  function meteList() {
    const all = me().wedges.filter(Boolean).length >= S.goal, groups = {};
    S.targets.forEach((id) => { const i = nodeInfo(id, all, me().wedges), k = i.title + '|' + i.sub; (groups[k] = groups[k] || { i, ids: [] }).ids.push(id); });
    return `<div class="mete">${Object.values(groups).sort((a, b) => a.i.pri - b.i.pri).map(({ i, ids }) => `<button class="meta${i.pri <= 1 ? ' star' : ''}" style="--c:${i.color}" ${ids.length === 1 ? `data-to="${ids[0]}"` : `data-multi="${ids.join(',')}"`}><span class="mi">${ic(i.icon, 20)}</span><span><b>${esc(i.title)}</b><small>${esc(i.sub)}${ids.length > 1 ? ' · ' + ids.length + ' caselle: scegli sul tabellone' : ''}</small></span></button>`).join('')}</div>`;
  }
  function reviewBody() {
    const r = S.review, my = r.pid === S.you, A_ = P(r.pid), q = { cat: r.cat, final: r.final, hq: false };
    const head = `<div>${qHead(q)}<div class="qb">${esc(r.text)}</div></div>`;
    const said = `<div class="said"><small>${my ? 'Hai scritto' : esc(A_.name) + ' ha scritto'}</small><b>${esc(r.typed)}</b></div><div class="said right"><small>Risposta giusta</small><b>${esc(r.answer)}</b></div>`;
    let act = '';
    if (!r.contested) act = my ? `<p class="center"><b>Segnata sbagliata.</b> Se pensi che fosse giusta, contesta: le altre voteranno.</p><div class="row2"><button class="btn" data-contest>Contesta</button><button class="btn ghost" data-next>Va bene, avanti</button></div>` : `<p class="muted center">Segnata sbagliata. ${esc(A_.name)} decide se contestare…</p>`;
    else if (my) act = `<p class="center">Contestata. Aspetto il voto delle altre…</p>`;
    else if (r.votes[S.you] == null) act = `<p class="center"><b>${esc(A_.name)}</b> contesta: la sua risposta va accettata?</p><div class="row2"><button class="btn good" data-vote="1">Sì, accetta</button><button class="btn warn" data-vote="0">No</button></div>`;
    else act = `<p class="muted center">Hai votato ${r.votes[S.you] ? 'sì' : 'no'}. Aspetto le altre…</p>`;
    const votes = r.contested ? `<div class="vote">${r.voters.map((id) => { const v = P(id), x = r.votes[id]; return v ? `<span class="${x === true ? 'y' : x === false ? 'n' : ''}">${esc(v.name)}: ${x === true ? 'sì' : x === false ? 'no' : 'attesa'}</span>` : ''; }).join('')}</div>` : '';
    return `<div class="card ${my || (r.contested && r.votes[S.you] == null) ? 'mine' : ''}">${head}${said}${act}${votes}</div>`;
  }
  function gameBody() {
    const m = me(), T = P(S.turnId), my = S.turnId === S.you; let main = '';
    if (m.left) return `<div class="wrap"><div class="card center"><h2>Sei uscita dalla partita</h2></div></div>`;
    const nTok = m.wedges.filter(Boolean).length, missing = D.CATS.filter((c, i) => !m.wedges[i]).map((c) => c.name), all = nTok >= S.goal;
    const tkCard = `<div class="card tkcard"><div class="tkh"><span>I tuoi gettoni</span><b>${nTok} / ${S.goal}</b></div>${tokens(m)}<small>${S.phase === 'question' || S.phase === 'review' ? '' : all ? 'Hai tutti i gettoni! Vai al centro per la domanda finale.' : 'Per vincere un gettone: fermati su una casella grande col bordo chiaro della materia che ti manca e rispondi bene. Ti mancano: ' + missing.join(', ') + '.'}</small></div>`;
    const showRev = rev && !mineNow(S) && S.phase !== 'review';
    if (S.phase === 'review' && S.review) main = reviewBody();
    else if (showRev) { const q = { cat: rev.cat, text: rev.text, options: rev.options, hq: false, final: rev.final, written: rev.written }; main = `<div class="card">${qBlock(q, rev, false)}<div class="rbadge ${rev.ok ? 'g' : 'b'}">${verdict(rev)}</div><p class="muted center">${dot(P(rev.pid).color)} ${esc(P(rev.pid).name)}</p></div>`; }
    else if (S.phase === 'roll') main = my ? `<div class="card mine center"><h2>Tocca a te</h2><button class="btn" style="font-size:22px;padding:18px" data-roll>Tira il dado</button><p class="muted" style="margin-top:10px">Poi scegli dove muoverti: punta ai gettoni che ti mancano.</p></div>` : `<div class="card center"><h2>Tira ${dot(T.color)} ${esc(T.name)}</h2></div>`;
    else if (S.phase === 'move') main = my ? `<div class="card mine dicebox">${die(S.dice)}<h2>Dove vai?</h2><p class="muted">Esattamente ${S.dice} ${S.dice === 1 ? 'passo' : 'passi'}, in qualsiasi direzione. Tocca una meta qui sotto oppure la casella accesa sul tabellone.</p>${meteList()}</div>` : `<div class="card center">${die(S.dice)}<p>${dot(T.color)} ${esc(T.name)} sceglie dove andare</p></div>`;
    else if (S.phase === 'pickcat' || S.phase === 'finalpick') {
      const chooser = S.phase === 'pickcat' ? my : S.chooserId === S.you;
      const ttl = S.phase === 'pickcat' ? 'Scegli la materia' : `Scegli la domanda finale per ${esc(T.name)}`;
      main = chooser ? `<div class="card mine"><h2>${ttl}</h2><div class="catgrid">${D.CATS.map((c) => `<button class="cb" style="background:${c.color};color:${onCol(c.color)}" data-cat="${c.id}">${ic(c.id, 28)}${c.name}</button>`).join('')}</div></div>` : `<div class="card center"><h2>${S.phase === 'finalpick' ? `${esc(P(S.chooserId).name)} sceglie la finale di ${esc(T.name)}` : `${esc(T.name)} sceglie la materia`}</h2></div>`;
    } else if (S.phase === 'question') main = `<div class="card qwrap">${my ? '' : `<p class="center muted">${dot(T.color)} ${esc(T.name)} sta rispondendo…</p>`}${qBlock(S.q, null, my)}</div>`;
    if (rev && !showRev && S.phase !== 'review') main = `<div class="rbadge ${rev.ok ? 'g' : 'b'}" style="padding:0">${verdict(rev)} <span class="muted" style="font:600 14px var(--sans);text-transform:none">${esc(P(rev.pid).name)}</span></div>` + main;
    const wheel = `<div class="wheelbox" id="wheelbox"></div>`;
    return `<div class="wrap">${tkCard}${main}${wheel}</div>`;
  }
  function endScreen() { const w = P(S.winnerId); return `<div class="wrap"><div class="card center"><div style="color:#f2c14e">${ic('medal', 64)}</div><h2>${w ? esc(w.name) : '—'} ha vinto</h2></div><div class="card">${S.players.map((p) => `<div class="prow">${dot(p.color)}<b>${esc(p.name)}</b>${tokens(p)}</div>`).join('')}</div></div>`; }
  function render() {
    const app = $('#app'); if (!S) return; const keep = window.scrollY, m = me();
    const ae = document.activeElement, wasAns = ae && ae.id === 'ans', selS = wasAns ? ae.selectionStart : 0;
    if (!m) { W = null; app.innerHTML = joinScreen(); const i = $('#nm'); if (i) i.oninput = () => { L.name = i.value; }; return; }
    const body = S.status === 'lobby' ? lobbyScreen() : S.status === 'ended' ? endScreen() : gameBody();
    const sub = S.status === 'playing' ? (mineNow(S) ? 'Tocca a te' : 'Turno ' + S.turnNo) : S.status === 'lobby' ? 'Sala d\'attesa' : 'Finita';
    app.innerHTML = `<div class="top"><div class="who">${dot(m.color)}<div><b>${esc(m.name)}</b><small>${sub}</small></div></div><button class="hq" data-snd>${soundOn ? 'On' : 'Off'}</button><button class="rl" data-rules>Regole</button></div>${body}`;
    const wb = $('#wheelbox'); if (wb) { W = window.WHEEL.mount(wb, { small: true }); W.update(S, { targets: S.phase === 'move' && S.turnId === S.you ? S.targets : [] }); }
    const ai = $('#ans'); if (ai) { ai.value = L.ans || ''; ai.oninput = () => { L.ans = ai.value; }; ai.onkeydown = (ev) => { if (ev.key === 'Enter') sendAns(); }; if (wasAns) { ai.focus(); try { ai.setSelectionRange(selS, selS); } catch (e) { /* */ } } }
    window.scrollTo(0, keep);
  }
  function sendAns() { const v = ($('#ans') || {}).value; if (!v || !v.trim()) return toast('Scrivi la risposta', true); L.ans = ''; return act({ type: 'answer', text: v }); }
  document.addEventListener('click', async (e) => {
    if (S && S.phase === 'move' && S.turnId === S.you && W && e.target.closest('.wheel')) {
      let to = null; const nodeG = e.target.closest('g[data-n]');
      if (nodeG && S.targets.includes(nodeG.dataset.n)) to = nodeG.dataset.n; else to = W.nearest(e.clientX, e.clientY, S.targets, 85);
      if (to) { sfx('ok'); buzz(30); return act({ type: 'move', to }); }
      return;
    }
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset; sfx('tap');
    if (d.col) { L.color = d.col; const i = $('#nm'); if (i) L.name = i.value; return render(); }
    if (t.id === 'go') { const nm = ($('#nm').value || '').trim(); if (!nm) return toast('Scrivi il tuo nome', true); if (!L.color) return toast('Scegli un colore', true); localStorage.setItem('qz_name', nm); const r = await post('/api/join', { name: nm, color: L.color }); if (!r.ok) return toast(r.error, true); token = r.token; localStorage.setItem('qz_token', token); sfx('ok'); return connect(); }
    if (d.claim) { const r = await post('/api/claim', { id: Number(d.claim) }); if (!r.ok) return toast(r.error, true); token = r.token; localStorage.setItem('qz_token', token); return connect(); }
    if ('rules' in d) return rulesModal();
    if ('snd' in d) { soundOn = !soundOn; localStorage.setItem('qz_psound', soundOn ? '1' : '0'); return render(); }
    if (d.to) { sfx('ok'); buzz(30); return act({ type: 'move', to: d.to }); }
    if (d.multi) { if (W) W.flash(d.multi.split(',')); return toast('Tocca una delle caselle accese sul tabellone', false); }
    if ('shuffle' in d) return act({ type: 'cats', shuffle: true });
    if (d.level) return act({ type: 'level', value: d.level });
    if (d.mode) return act({ type: 'mode', value: d.mode });
    if ('send' in d) return sendAns();
    if ('contest' in d) return act({ type: 'contest' });
    if ('next' in d) return act({ type: 'next' });
    if (d.vote !== undefined) return act({ type: 'vote', yes: d.vote === '1' });
    if (d.goal) return act({ type: 'goal', value: Number(d.goal) });
    if ('start' in d) return act({ type: 'start' });
    if ('roll' in d) { buzz(40); return act({ type: 'roll' }); }
    if (d.cat !== undefined) return act({ type: 'cat', cat: Number(d.cat) });
    if (d.ans !== undefined) { buzz(30); return act({ type: 'answer', i: Number(d.ans) }); }
  });
  document.addEventListener('change', (e) => { const s = e.target.closest && e.target.closest('.slotsel'); if (s) act({ type: 'cats', slot: Number(s.dataset.slot), theme: Number(s.value) }); });
  connect();
})();
