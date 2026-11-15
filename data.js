(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.TDATA = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  const TITLE = 'Quizzone';
  // Sei materie di livello universitario. L'ordine è importante: coincide con i file in questions.js
  const CATS = [
    { id: 0, name: 'Geografia', color: '#3f8fc9' },
    { id: 1, name: 'Filosofia', color: '#8460b3' },
    { id: 2, name: 'Storia', color: '#d9a52c' },
    { id: 3, name: 'Arte e Letteratura', color: '#c9533f' },
    { id: 4, name: 'Scienze', color: '#4aa36b' },
    { id: 5, name: 'Matematica e Logica', color: '#e07b2e' },
  ];
  // Icone disegnate (viewBox 24×24, tratto = colore corrente). 0-5 = materie.
  const ICONS = {
    0: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    1: '<ellipse cx="12" cy="12" rx="5.5" ry="6.5"/><path d="M12 3v18"/>',
    2: '<path d="M3 9l9-5 9 5z"/><path d="M5 20h14M6.5 11v7M10.5 11v7M13.5 11v7M17.5 11v7"/>',
    3: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>',
    4: '<path d="M9 3h6M10 3v6l-5.5 9.5A1.5 1.5 0 0 0 5.8 21h12.4a1.5 1.5 0 0 0 1.3-2.5L14 9V3"/><path d="M7.5 15h9"/>',
    5: '<path d="M4 7h16M8 7v11M15 7v8a2.5 2.5 0 0 0 4 2"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/>',
    medal: '<circle cx="12" cy="9" r="5"/><path d="M9 13.5L7 21l5-3 5 3-2-7.5"/>',
  };
  const COLORS = [
    { id: 'rosa', name: 'Rosa', hex: '#ff5fa2' }, { id: 'azzurro', name: 'Azzurro', hex: '#3ec1ff' },
    { id: 'lime', name: 'Lime', hex: '#9be31f' }, { id: 'arancio', name: 'Arancio', hex: '#ff9a2e' },
    { id: 'viola', name: 'Viola', hex: '#a566ff' }, { id: 'turchese', name: 'Turchese', hex: '#20d3b0' },
    { id: 'rosso', name: 'Rosso', hex: '#ff4d4d' }, { id: 'giallo', name: 'Giallo', hex: '#ffd23f' },
  ];
  // Tabellone: anello di 42 caselle + 6 raggi da 5 caselle + centro.
  const NODES = {}, ADJ = {};
  const add = (id, o) => { NODES[id] = Object.assign({ id }, o); ADJ[id] = ADJ[id] || []; };
  const link = (a, b) => { ADJ[a].push(b); ADJ[b].push(a); };
  const ang = (i) => (i / 42) * Math.PI * 2 - Math.PI / 2;
  add('h', { x: 0, y: 0, kind: 'hub', cat: -1 });
  for (let i = 0; i < 42; i++) {
    const m = i % 7; let kind = 'cat', cat = ((Math.floor(i / 7) + m) % 6);
    if (m === 0) { kind = 'hq'; cat = i / 7; } else if (m === 3) { kind = 'again'; cat = -1; }
    add('r' + i, { x: Math.cos(ang(i)), y: Math.sin(ang(i)), kind, cat });
  }
  for (let i = 0; i < 42; i++) link('r' + i, 'r' + ((i + 1) % 42));
  for (let k = 0; k < 6; k++) {
    const a = ang(7 * k); let prev = 'h';
    for (let j = 1; j <= 5; j++) { const id = 's' + k + '_' + j; add(id, { x: Math.cos(a) * j / 6, y: Math.sin(a) * j / 6, kind: 'cat', cat: (k + j + 1) % 6 }); link(prev, id); prev = id; }
    link(prev, 'r' + 7 * k);
  }
  const LEVELS = [
    { id: 'facile', name: 'Facile', desc: 'Cultura generale' },
    { id: 'misto', name: 'Misto', desc: 'Facili e difficili' },
    { id: 'uni', name: 'Università', desc: 'Solo difficili' },
  ];
  const MODES = [
    { id: 'scelta', name: '4 scelte', desc: 'Tocchi la risposta' },
    { id: 'scritta', name: 'Scrivi tu', desc: 'Il tabellone controlla' },
  ];
  // Regole: sempre visibili (sala d'attesa, bottone «Regole»)
  const RULES = [
    { t: 'Lo scopo', x: 'Vinci 6 gettoni, uno per ogni materia. Quando li hai tutti vai al centro del tabellone e rispondi alla domanda finale: chi la azzecca vince la partita.', tip: 'Chi organizza può scegliere una partita più corta, con 3 o 4 gettoni.' },
    { t: 'Le caselle', x: 'Ogni casella ha il simbolo della sua materia: mappamondo = Geografia, Φ = Filosofia, tempio = Storia, libro = Arte e Letteratura, ampolla = Scienze, π = Matematica e Logica. Il dado sul bordo ti fa tirare ancora; la stella al centro è la meta finale.', tip: 'Quando ti fermi su una casella ricevi una domanda di quella materia.' },
    { t: 'Il tuo turno', x: 'Tira il dado. Poi muovi la pedina di tanti passi quanti dice il dado, in qualsiasi direzione, senza tornare indietro sulla stessa casella. Le caselle dove puoi fermarti restano accese e le altre si spengono; sul telefono trovi anche l\'elenco scritto delle mete.', tip: 'Puoi girare sul cerchio o entrare nei raggi che portano al centro.' },
    { t: 'La domanda', x: 'Se chi organizza ha scelto «4 scelte», tocchi una delle risposte A, B, C, D. Se ha scelto «Scrivi tu», scrivi la risposta sul telefono e il tabellone controlla. Rispondi bene: tiri ancora il dado. Sbagli: tocca alla giocatrice dopo di te. Nessun timer.', tip: 'Chi organizza sceglie anche il livello: Facile, Misto o Università.' },
    { t: 'Se la risposta scritta è segnata sbagliata', x: 'Se hai scritto giusto ma il tabellone l\'ha segnata sbagliata (un errore di battitura, un altro modo di dirlo), premi «Contesta». Le altre giocatrici votano: se tutte dicono sì, la risposta vale lo stesso. Se anche una sola dice no, resta sbagliata.', tip: 'Vedete tutte la tua risposta e quella giusta prima di votare.' },
    { t: 'Come si vince un gettone', x: 'Le caselle grandi con il bordo chiaro, sul cerchio, sono quelle dei gettoni: una per materia. Fermati su quella della materia che ti manca e rispondi bene: il gettone è tuo. Lo vedi nella tua striscia dei gettoni.', tip: 'Rispondere bene su una casella normale non dà gettoni: servono quelle grandi!' },
    { t: 'Il centro e la finale', x: 'Finché non hai tutti i gettoni, il centro ti fa scegliere la materia di una domanda normale. Con tutti i gettoni, al centro una avversaria sceglie la materia della domanda finale: se rispondi bene vinci, se sbagli ci riprovi al tuo prossimo turno.', tip: 'Chi sceglie la materia di solito sceglie quella dove sei più debole!' },
  ];
  return { TITLE, CATS, ICONS, COLORS, LEVELS, MODES, NODES, ADJ, RULES };
});
