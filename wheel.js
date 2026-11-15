// Disegna il tabellone. Il disegno è fisso; pedine e caselle accese si aggiornano senza ridisegnare, così le pedine scivolano.
(() => {
  'use strict';
  const D = window.TDATA, K = 400, DK = '#14201e', CR = '#f6efdc', BAND = '#e6dab9', GL = '#14201e', TAU = Math.PI * 2;
  const colHex = (id) => (D.COLORS.find((c) => c.id === id) || { hex: '#888' }).hex;
  const pie = (cx, cy, r, i, a0) => {
    const a = (i / 6) * TAU - Math.PI / 2 + (a0 || 0), b = ((i + 1) / 6) * TAU - Math.PI / 2 + (a0 || 0);
    return `M${cx},${cy}L${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}A${r},${r} 0 0 1 ${cx + r * Math.cos(b)},${cy + r * Math.sin(b)}Z`;
  };
  const f = (n) => Math.round(n * 10) / 10;
  const sector = (a0, a1, r0, r1) => `M${f(r1 * Math.cos(a0))},${f(r1 * Math.sin(a0))}A${r1},${r1} 0 0 1 ${f(r1 * Math.cos(a1))},${f(r1 * Math.sin(a1))}L${f(r0 * Math.cos(a1))},${f(r0 * Math.sin(a1))}A${r0},${r0} 0 0 0 ${f(r0 * Math.cos(a0))},${f(r0 * Math.sin(a0))}Z`;
  const STEP = TAU / 42;
  // icona centrata in (x,y), lato s
  const icon = (key, x, y, s, color) => `<g transform="translate(${f(x - 12 * s)} ${f(y - 12 * s)}) scale(${s})" fill="none" stroke="${color || DK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:${color || DK}">${D.ICONS[key]}</g>`;
  function mount(el, opts) {
    opts = opts || {}; const small = !!opts.small, ps = small ? 1.6 : 1.2;
    const N = D.NODES, parts = [];
    parts.push(`<svg viewBox="-500 -500 1000 1000" class="wheel" xmlns="http://www.w3.org/2000/svg">`);
    parts.push(`<circle r="494" fill="${DK}"/><circle r="484" fill="${CR}"/><circle r="${K}" fill="none" stroke="${BAND}" stroke-width="112"/><circle r="${K + 56}" fill="none" stroke="${DK}" stroke-width="3"/><circle r="${K - 56}" fill="none" stroke="${DK}" stroke-width="3"/>`);
    let rays = ''; for (let k = 0; k < 6; k++) { const a = STEP * 7 * k - Math.PI / 2; rays += `<line x1="0" y1="0" x2="${f(352 * Math.cos(a))}" y2="${f(352 * Math.sin(a))}"/>`; }
    parts.push(`<g stroke="${DK}" stroke-width="12" stroke-linecap="round">${rays}</g><g stroke="${BAND}" stroke-width="5" stroke-linecap="round">${rays}</g>`);
    for (const id in N) {
      const n = N[id], x = f(n.x * K), y = f(n.y * K);
      if (n.kind === 'hub') {
        parts.push(`<g data-n="h" class="node"><circle class="tap" r="110" fill="transparent"/><circle class="hit" r="106" fill="#fff" fill-opacity=".45" stroke="${GL}" stroke-width="9" opacity="0"/><circle r="96" fill="${CR}" stroke="${DK}" stroke-width="6"/>${D.CATS.map((c, i) => `<path d="${pie(0, 0, 84, i)}" fill="${c.color}" stroke="${DK}" stroke-width="4" stroke-linejoin="round"/>`).join('')}<circle r="36" fill="${CR}" stroke="${DK}" stroke-width="5"/>${icon('star', 0, 0, 1.6)}</g>`);
        continue;
      }
      if (id[0] === 'r') {
        const i = Number(id.slice(1)), a = i * STEP - Math.PI / 2, hq = n.kind === 'hq', hs = STEP * (hq ? 0.5 : 0.455), r0 = hq ? 344 : 363, r1 = hq ? 456 : 437;
        const col = n.kind === 'again' ? DK : D.CATS[n.cat].color; let inner;
        if (hq) inner = `<circle cx="${x}" cy="${y}" r="31" fill="${CR}" stroke="${DK}" stroke-width="4"/>${icon(n.cat, x, y, 1.5)}`;
        else if (n.kind === 'again') inner = icon('dice', x, y, 1.45, CR);
        else inner = icon(n.cat, x, y, 1.25);
        parts.push(`<g data-n="${id}" class="node"><circle class="tap" cx="${x}" cy="${y}" r="31" fill="transparent"/><path class="hit" d="${sector(a - hs - 0.014, a + hs + 0.014, r0 - 11, r1 + 11)}" fill="#fff" fill-opacity=".45" stroke="${GL}" stroke-width="8" stroke-linejoin="round" opacity="0"/><path class="tile" d="${sector(a - hs, a + hs, r0, r1)}" fill="${col}" stroke="${DK}" stroke-width="${hq ? 6 : 3.5}" stroke-linejoin="round"/>${inner}${hq ? '<g class="wd"></g>' : ''}</g>`);
      } else {
        const c = D.CATS[n.cat];
        parts.push(`<g data-n="${id}" class="node" transform="translate(${x} ${y})"><circle class="tap" r="31" fill="transparent"/><circle class="hit" r="39" fill="#fff" fill-opacity=".45" stroke="${GL}" stroke-width="8" opacity="0"/><circle class="tile" r="27" fill="${c.color}" stroke="${DK}" stroke-width="4"/>${icon(n.cat, 0, 0, 1.0)}</g>`);
      }
    }
    parts.push('<g class="pawns"></g></svg>');
    el.innerHTML = parts.join('');
    const svg = el.firstChild, pawnLayer = svg.querySelector('.pawns'), pawns = {};
    function update(S, o) {
      o = o || {}; const tg = new Set(o.targets || []);
      svg.classList.toggle('moving', tg.size > 0);
      svg.querySelectorAll('[data-n]').forEach((g) => { const on = tg.has(g.dataset.n); g.classList.toggle('tgt', on); const hit = g.querySelector('.hit'); if (hit) hit.setAttribute('opacity', on ? 1 : 0); });
      const by = {}; for (const p of S.players) if (!p.left) (by[p.pos] = by[p.pos] || []).push(p);
      const seen = new Set();
      for (const id in by) by[id].forEach((p, i, arr) => {
        const n = N[id], off = arr.length > 1 ? 24 : 0, a = (i / arr.length) * TAU - Math.PI / 2;
        const x = n.x * K + Math.cos(a) * off, y = n.y * K + Math.sin(a) * off; seen.add(p.id);
        let g = pawns[p.id];
        if (!g) {
          g = pawns[p.id] = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'pawn');
          const hex = colHex(p.color), ini = (p.name || '?').trim().charAt(0).toUpperCase().replace(/[<&]/g, '');
          g.innerHTML = `<g transform="scale(${ps})"><circle cx="3" cy="4" r="20" fill="#000" fill-opacity=".4"/><circle r="20" fill="#fff" stroke="${DK}" stroke-width="3"/><circle class="body" r="16" fill="${hex}" stroke="${DK}" stroke-width="3.5"/><text y="5.5" text-anchor="middle" font-size="15" font-weight="800" fill="${DK}" font-family="Archivo,Arial,sans-serif">${ini}</text></g>`;
          pawnLayer.append(g);
        }
        g.style.transform = `translate(${x}px,${y}px)`; g.classList.toggle('turn', S.turnId === p.id && S.status === 'playing');
      });
      for (const id in pawns) if (!seen.has(Number(id))) { pawns[id].remove(); delete pawns[id]; }
      svg.querySelectorAll('.wd').forEach((w) => { w.innerHTML = ''; });
      D.CATS.forEach((c, k) => {
        const g = svg.querySelector(`[data-n="r${7 * k}"] .wd`); if (!g) return;
        const owners = S.players.filter((p) => !p.left && p.wedges[k]), a = (7 * k) * STEP - Math.PI / 2, nOw = owners.length;
        g.innerHTML = owners.map((p, i) => { const off = (i - (nOw - 1) / 2) * 19, x = 470 * Math.cos(a) - Math.sin(a) * off, y = 470 * Math.sin(a) + Math.cos(a) * off; return `<circle cx="${f(x)}" cy="${f(y)}" r="10" fill="${colHex(p.color)}" stroke="${DK}" stroke-width="3.5"/>`; }).join('');
      });
    }
    function nearest(clientX, clientY, targets, maxD) {
      const m = svg.getScreenCTM(); if (!m || !targets || !targets.length) return null;
      const pt = svg.createSVGPoint(); pt.x = clientX; pt.y = clientY; const q = pt.matrixTransform(m.inverse());
      let best = null, bd = maxD || 80;
      for (const id of targets) { const n = N[id], d = Math.hypot(n.x * K - q.x, n.y * K - q.y); if (d < bd) { bd = d; best = id; } }
      return best;
    }
    function flash(ids) { svg.querySelectorAll('.node.pick').forEach((g) => g.classList.remove('pick')); [].concat(ids).forEach((id) => { const g = svg.querySelector(`[data-n="${id}"]`); if (g) g.classList.add('pick'); }); setTimeout(() => svg.querySelectorAll('.node.pick').forEach((g) => g.classList.remove('pick')), 1500); }
    return { svg, update, nearest, flash };
  }
  const css = `.wheel{width:100%;height:100%;display:block;touch-action:manipulation}
.wheel .pawn{transition:transform .5s cubic-bezier(.3,1.3,.5,1);pointer-events:none}
.wheel .pawn.turn .body{animation:pw 1s ease-in-out infinite}
@keyframes pw{50%{stroke-width:8}}
.wheel.moving .node{opacity:.4;transition:opacity .25s}.wheel.moving .node.tgt{opacity:1}
.wheel .tgt{cursor:pointer}.wheel .tgt .hit{animation:tg .8s ease-in-out infinite}
@keyframes tg{50%{opacity:.4!important}}
.wheel .node.pick .hit{opacity:1!important;fill:#ffe27a;fill-opacity:.9}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  window.WHEEL = { mount, pie, colHex };
})();
