(() => {
  'use strict';
  const D = window.TDATA;
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const col = (id) => D.COLORS.find((c) => c.id === id) || D.COLORS[0];
  const dot = (id) => `<span class="dot" style="--c:${col(id).hex}"></span>`;
  // icona disegnata (mappamondo, tempio, …): key = 0..5 | 'dice' | 'star' | 'medal'
  const ic = (key, size) => `<svg class="ic" viewBox="0 0 24 24" width="${size || 22}" height="${size || 22}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D.ICONS[key]}</svg>`;
  // dado a pallini
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const die = (n, cls) => `<span class="die ${cls || 'roll'}" aria-label="${n}">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<i${(PIPS[n] || []).includes(i) ? ' class="p"' : ''}></i>`).join('')}</span>`;
  const toast = (msg, bad) => { const t = h('div', { class: 'toast' + (bad ? ' bad' : '') }, msg); document.body.append(t); setTimeout(() => t.remove(), 3200); };
  const post = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({ ok: false, error: 'Connessione assente. Riprovo…' }));
  const confetti = (n) => {
    const cols = ['#d9a52c', '#c9533f', '#3f8fc9', '#4aa36b', '#8460b3', '#e07b2e'];
    for (let i = 0; i < (n || 90); i++) {
      const c = h('div', { class: 'confetti' });
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDuration = 2.6 + Math.random() * 2.4 + 's'; c.style.animationDelay = Math.random() * 1.2 + 's';
      document.body.append(c); setTimeout(() => c.remove(), 7000);
    }
  };
  const nodeInfo = (id, hasAll, owned) => {
    const n = D.NODES[id], where = id[0] === 's' ? 'sul raggio' : 'sul cerchio';
    if (n.kind === 'hub') return { icon: 'star', title: hasAll ? 'Centro: FINALE' : 'Il centro', sub: hasAll ? 'una avversaria sceglie la domanda' : 'scegli tu la materia', color: '#e9e0c9', pri: hasAll ? 0 : 3 };
    if (n.kind === 'again') return { icon: 'dice', title: 'Tira ancora', sub: 'senza domanda', color: '#e9e0c9', pri: 2 };
    const c = D.CATS[n.cat], mine = owned && owned[n.cat];
    if (n.kind === 'hq') return { icon: n.cat, title: 'Gettone · ' + c.name, sub: mine ? 'ce l\'hai già' : 'NUOVO: rispondi bene e lo vinci', color: c.color, pri: mine ? 4 : 1 };
    return { icon: n.cat, title: c.name, sub: where, color: c.color, pri: 5 };
  };
  const tokens = (p) => `<span class="toks">${D.CATS.map((c, i) => `<i class="tk${p.wedges[i] ? ' on' : ''}" style="--c:${c.color}" title="${c.name}">${ic(i, 15)}</i>`).join('')}</span>`;
  const levelName = (id) => (D.LEVELS.find((l) => l.id === id) || D.LEVELS[1]).name;
  const modeName = (id) => (D.MODES.find((m) => m.id === id) || D.MODES[0]).name;
  const onCol = (hex) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#14201e' : '#fff'; };
  const rulesModal = (onClose) => {
    let i = 0;
    const box = h('div', { class: 'sheet' });
    const m = h('div', { class: 'modal' }, box);
    const draw = () => {
      const r = D.RULES[i];
      box.innerHTML = `<div class="rpage"><div class="rnum">${i + 1} / ${D.RULES.length}</div><h2>${esc(r.t)}</h2><div class="rtext">${esc(r.x)}</div><div class="rtip">${esc(r.tip)}</div></div>
        <div class="rdots">${D.RULES.map((_, k) => `<span class="${k === i ? 'on' : ''}" data-i="${k}"></span>`).join('')}</div>
        <div style="display:flex;gap:10px"><button class="btn ghost" data-a="prev" style="flex:none;width:70px" ${i === 0 ? 'disabled' : ''}>&larr;</button><button class="btn" data-a="next" style="flex:1;white-space:nowrap">${i === D.RULES.length - 1 ? 'Ho capito' : 'Avanti &rarr;'}</button></div>`;
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a],[data-i]'); if (!b) return;
      if (b.dataset.i) i = Number(b.dataset.i);
      else if (b.dataset.a === 'prev') i = Math.max(0, i - 1);
      else if (i === D.RULES.length - 1) { m.remove(); if (onClose) onClose(); return; } else i++;
      draw();
    });
    draw(); document.body.append(m);
    return m;
  };
  const rulesList = () => `<div class="rgrid">${D.RULES.map((r, k) => `<div class="rcard"><div class="ri">${k + 1}</div><div><b>${esc(r.t)}</b><p>${esc(r.x)}</p><em>${esc(r.tip)}</em></div></div>`).join('')}</div>`;
  const quick = () => `<div class="qsteps">${[['dice','Tira il dado','Muovi la pedina di tanti passi, in qualsiasi direzione. Le caselle accese sono quelle dove puoi fermarti.'],[0,'Rispondi','Ogni casella ha una materia. Rispondi bene e giochi ancora; sbagli e passa il turno.'],['star','Vai al centro','Le caselle grandi sul bordo danno un gettone. Con tutti i gettoni, al centro vinci con la domanda finale.']].map((s, i) => `<div class="qs"><span class="qn">${i + 1}</span>${ic(s[0], 34)}<div><b>${s[1]}</b><p>${s[2]}</p></div></div>`).join('')}</div>`;
  window.UI = { quick, h, esc, col, dot, ic, die, onCol, toast, post, confetti, rulesModal, rulesList, nodeInfo, tokens, levelName, modeName };
})();
