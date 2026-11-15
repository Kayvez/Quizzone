// Disegna il tabellone «astrolabio». Il disegno è fisso; pedine e caselle illuminate si aggiornano senza ridisegnare, così le pedine scivolano.
(() => {
  'use strict';
  const D = window.TDATA, K = 400, INK = '#0b1530', TAU = Math.PI * 2;
  const colHex = (id) => (D.COLORS.find((c) => c.id === id) || { hex: '#888' }).hex;
  const pie = (cx, cy, r, i, a0) => {
    const a = (i / 6) * TAU - Math.PI / 2 + (a0 || 0), b = ((i + 1) / 6) * TAU - Math.PI / 2 + (a0 || 0);
    return `M${cx},${cy}L${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}A${r},${r} 0 0 1 ${cx + r * Math.cos(b)},${cy + r * Math.sin(b)}Z`;
  };
  const f = (n) => Math.round(n * 10) / 10;
  // settore di corona circolare tra i raggi r0 e r1 e gli angoli a0..a1
  const sector = (a0, a1, r0, r1) => `M${f(r1 * Math.cos(a0))},${f(r1 * Math.sin(a0))}A${r1},${r1} 0 0 1 ${f(r1 * Math.cos(a1))},${f(r1 * Math.sin(a1))}L${f(r0 * Math.cos(a1))},${f(r0 * Math.sin(a1))}A${r0},${r0} 0 0 0 ${f(r0 * Math.cos(a0))},${f(r0 * Math.sin(a0))}Z`;
  const STEP = TAU / 42;
  function mount(el, opts) {
    opts = opts || {}; const small = !!opts.small, ps = small ? 1.65 : 1.25;
    const N = D.NODES, parts = [];
    parts.push(`<svg viewBox="-500 -500 1000 1000" class="wheel" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="wbg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#26407a"/><stop offset=".7" stop-color="#14224a"/><stop offset="1" stop-color="#0a1230"/></radialGradient></defs>`);
    parts.push(`<circle r="494" fill="url(#wbg)" stroke="#e0b04c" stroke-width="7"/><circle r="478" fill="none" stroke="#e0b04c" stroke-opacity=".45" stroke-width="2"/>`);
    // tacche della bussola
    let t = '';
    for (let i = 0; i < 168; i++) { const a = (i / 168) * TAU, r0 = i % 7 === 0 ? 479 : 484, r1 = 490; t += `M${f(r0 * Math.cos(a))},${f(r0 * Math.sin(a))}L${f(r1 * Math.cos(a))},${f(r1 * Math.sin(a))}`; }
    parts.push(`<path d="${t}" stroke="#e0b04c" stroke-opacity=".6" stroke-width="2.5" fill="none"/>`);
    parts.push(`<circle r="300" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2"/><circle r="200" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2"/><circle r="100" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2"/>`);
    // rosa dei venti dietro il centro
    let star = ''; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU - Math.PI / 2, r = i % 2 ? 62 : (i % 6 === 0 ? 150 : 110); star += (i ? 'L' : 'M') + f(r * Math.cos(a)) + ',' + f(r * Math.sin(a)); }
    parts.push(`<path d="${star}Z" fill="#e0b04c" fill-opacity=".22" stroke="#e0b04c" stroke-opacity=".5" stroke-width="2"/>`);
    // anello-guida e raggi
    parts.push(`<circle r="${K}" fill="none" stroke="#e0b04c" stroke-opacity=".4" stroke-width="3"/>`);
    parts.push('<g stroke="#e0b04c" stroke-opacity=".6" stroke-width="4" stroke-linecap="round">');
    for (let k = 0; k < 6; k++) { const a = STEP * 7 * k - Math.PI / 2; parts.push(`<line x1="0" y1="0" x2="${f(350 * Math.cos(a))}" y2="${f(350 * Math.sin(a))}"/>`); }
    parts.push('</g>');
    // caselle
    for (const id in N) {
      const n = N[id], x = f(n.x * K), y = f(n.y * K);
      if (n.kind === 'hub') {
        parts.push(`<g data-n="h" class="node"><circle class="tap" r="110" fill="transparent"/><circle r="86" fill="${INK}" stroke="#e0b04c" stroke-width="6"/>${D.CATS.map((c, i) => `<path d="${pie(0, 0, 72, i)}" fill="${c.color}" stroke="${INK}" stroke-width="3"/>`).join('')}<circle r="27" fill="#f5eedd" stroke="${INK}" stroke-width="5"/><text y="11" text-anchor="middle" font-size="34" font-weight="900" fill="${INK}" font-family="Georgia,serif">★</text><circle class="hit" r="100" fill="none" stroke="#fff" stroke-width="7" opacity="0"/></g>`);
        continue;
      }
      const col = n.cat >= 0 ? D.CATS[n.cat].color : '#f5eedd';
      if (id[0] === 'r') {
        const i = Number(id.slice(1)), a = i * STEP - Math.PI / 2, hq = n.kind === 'hq', hs = STEP * (hq ? 0.5 : 0.43), r0 = hq ? 350 : 369, r1 = hq ? 446 : 431;
        let inner = '';
        if (hq) inner = `<circle cx="${x}" cy="${y}" r="25" fill="#fffaf0" stroke="${INK}" stroke-width="3.5"/><text x="${x}" y="${y + 11}" text-anchor="middle" font-size="31">${D.CATS[n.cat].icon}</text>`;
        else if (n.kind === 'again') inner = `<text x="${x}" y="${y + 13}" text-anchor="middle" font-size="38" font-weight="900" fill="${INK}" font-family="Arial,sans-serif">↻</text>`;
        else inner = `<circle cx="${x}" cy="${y}" r="9" fill="#fff" fill-opacity=".28"/>`;
        parts.push(`<g data-n="${id}" class="node"><circle class="tap" cx="${x}" cy="${y}" r="31" fill="transparent"/><path class="tile" d="${sector(a - hs, a + hs, r0, r1)}" fill="${col}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>${inner}<path class="hit" d="${sector(a - hs - 0.012, a + hs + 0.012, r0 - 9, r1 + 9)}" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round" opacity="0"/>${hq ? '<g class="wd"></g>' : ''}</g>`);
      } else {
        parts.push(`<g data-n="${id}" class="node" transform="translate(${x} ${y})"><circle class="tap" r="31" fill="transparent"/><rect class="tile" x="-15" y="-15" width="30" height="30" rx="8" transform="rotate(45)" fill="${col}" stroke="${INK}" stroke-width="4"/><circle r="5" fill="#fff" fill-opacity=".4"/><circle class="hit" r="30" fill="none" stroke="#fff" stroke-width="6" opacity="0"/></g>`);
      }
    }
    parts.push('<g class="pawns"></g></svg>');
    el.innerHTML = parts.join('');
    const svg = el.firstChild, pawnLayer = svg.querySelector('.pawns'), pawns = {};
    function update(S, o) {
      o = o || {}; const tg = new Set(o.targets || []);
      svg.querySelectorAll('[data-n]').forEach((g) => { const on = tg.has(g.dataset.n); g.classList.toggle('tgt', on); const hit = g.querySelector('.hit'); if (hit) hit.setAttribute('opacity', on ? 1 : 0); });
      const by = {}; for (const p of S.players) if (!p.left) (by[p.pos] = by[p.pos] || []).push(p);
      const seen = new Set();
      for (const id in by) by[id].forEach((p, i, arr) => {
        const n = N[id], off = arr.length > 1 ? 26 : 0, a = (i / arr.length) * TAU - Math.PI / 2;
        const x = n.x * K + Math.cos(a) * off, y = n.y * K + Math.sin(a) * off; seen.add(p.id);
        let g = pawns[p.id];
        if (!g) {
          g = pawns[p.id] = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'pawn');
          const hex = colHex(p.color), ini = (p.name || '?').trim().charAt(0).toUpperCase();
          g.innerHTML = `<g transform="scale(${ps})"><ellipse cy="5" rx="14" ry="5" fill="rgba(0,0,0,.4)"/><g class="pin"><path d="M0,4C-5,-8 -17,-20 -17,-32A17,17 0 1 1 17,-32C17,-20 5,-8 0,4Z" fill="${hex}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><circle cy="-32" r="10.5" fill="#fff" stroke="${INK}" stroke-width="2"/><text y="-27" text-anchor="middle" font-size="14" font-weight="900" fill="${INK}" font-family="Nunito,Arial,sans-serif">${ini.replace(/[<&]/g, '')}</text></g></g>`;
          pawnLayer.append(g);
        }
        g.style.transform = `translate(${x}px,${y}px)`; g.classList.toggle('turn', S.turnId === p.id && S.status === 'playing');
      });
      for (const id in pawns) if (!seen.has(Number(id))) { pawns[id].remove(); delete pawns[id]; }
      // gettoni vinti: pallini colorati fuori dalla casella grande della materia
      svg.querySelectorAll('.wd').forEach((w) => { w.innerHTML = ''; });
      D.CATS.forEach((c, k) => {
        const g = svg.querySelector(`[data-n="r${7 * k}"] .wd`); if (!g) return;
        const owners = S.players.filter((p) => !p.left && p.wedges[k]), a = (7 * k) * STEP - Math.PI / 2, nOw = owners.length;
        g.innerHTML = owners.map((p, i) => { const off = (i - (nOw - 1) / 2) * 19, x = 463 * Math.cos(a) - Math.sin(a) * off, y = 463 * Math.sin(a) + Math.cos(a) * off; return `<circle cx="${f(x)}" cy="${f(y)}" r="8.5" fill="${colHex(p.color)}" stroke="#fff" stroke-width="3"/>`; }).join('');
      });
    }
    // trova la casella raggiungibile più vicina a un punto toccato (per i telefoni: tocchi imprecisi)
    function nearest(clientX, clientY, targets, maxD) {
      const m = svg.getScreenCTM(); if (!m || !targets || !targets.length) return null;
      const pt = svg.createSVGPoint(); pt.x = clientX; pt.y = clientY; const q = pt.matrixTransform(m.inverse());
      let best = null, bd = maxD || 80;
      for (const id of targets) { const n = N[id], d = Math.hypot(n.x * K - q.x, n.y * K - q.y); if (d < bd) { bd = d; best = id; } }
      return best;
    }
    return { svg, update, nearest };
  }
  const css = `.wheel{width:100%;height:100%;display:block;touch-action:manipulation}
.wheel .pawn{transition:transform .5s cubic-bezier(.3,1.35,.5,1);pointer-events:none}
.wheel .pawn.turn .pin path{animation:pw 1s ease-in-out infinite}
.wheel .pawn.turn{filter:drop-shadow(0 0 7px #ffe08a)}
@keyframes pw{50%{stroke:#e0b04c}}
.wheel .tgt{cursor:pointer}.wheel .tgt .tile{filter:brightness(1.35) saturate(1.1)}.wheel .tgt .hit{animation:tg .8s ease-in-out infinite}
@keyframes tg{50%{opacity:.25!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  window.WHEEL = { mount, pie, colHex };
})();
