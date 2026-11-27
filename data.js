(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.TDATA = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  const TITLE = 'Quizzone';
  // 18 temi disponibili; ogni partita ne usa 6 (uno per spicchio). L'ordine coincide con i file in questions.js
  const SLOT_COLORS = ['#3f8fc9', '#8460b3', '#d9a52c', '#c9533f', '#4aa36b', '#e07b2e'];
  const THEMES = [
    { name: 'Geografia', icon: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>' },
    { name: 'Filosofia', icon: '<ellipse cx="12" cy="12" rx="5.5" ry="6.5"/><path d="M12 3v18"/>' },
    { name: 'Storia', icon: '<path d="M3 9l9-5 9 5z"/><path d="M5 20h14M6.5 11v7M10.5 11v7M13.5 11v7M17.5 11v7"/>' },
    { name: 'Arte e Letteratura', icon: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>' },
    { name: 'Scienze', icon: '<path d="M9 3h6M10 3v6l-5.5 9.5A1.5 1.5 0 0 0 5.8 21h12.4a1.5 1.5 0 0 0 1.3-2.5L14 9V3"/><path d="M7.5 15h9"/>' },
    { name: 'Matematica e Logica', icon: '<path d="M4 7h16M8 7v11M15 7v8a2.5 2.5 0 0 0 4 2"/>' },
    { name: 'Musica', icon: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' },
    { name: 'Cinema e Serie TV', icon: '<rect x="3" y="10" width="18" height="11" rx="1.5"/><path d="M3 10l3-6 15 2-1 4M8 5.5l3 4M13 4.5l3 4"/>' },
    { name: 'Sport', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.5 5.5c4 3 4 10 0 13M18.5 5.5c-4 3-4 10 0 13"/>' },
    { name: 'Cibo e Cucina', icon: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2.5 1.5-3.5 5-3.5 8H17"/>' },
    { name: 'Animali e Natura', icon: '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="15.5" cy="7" r="1.8"/><circle cx="19" cy="11" r="1.8"/><path d="M8 17.5c0-3 2.5-5 5-5s5 2 4.5 4.5c-.4 2-2.5 2.5-4.5 2s-5-.3-5-1.5z"/>' },
    { name: 'Moda e Design', icon: '<path d="M12 7a2 2 0 1 0-2-2"/><path d="M12 7v2L3 15.5a1.5 1.5 0 0 0 1 2.5h16a1.5 1.5 0 0 0 1-2.5L12 9"/>' },
    { name: 'Mitologia e Religioni', icon: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>' },
    { name: 'Lingue e Parole', icon: '<path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>' },
    { name: 'Attualità e Società', icon: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>' },
    { name: 'Tecnologia e Internet', icon: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>' },
    { name: 'Cultura Pop', icon: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16v4M17 18h4"/>' },
    { name: 'Corpo e Benessere', icon: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>' },
  ];
  // Le 6 materie in gioco (si cambiano con setCats). Il colore dipende dallo spicchio, così non ci sono mai due colori uguali.
  const CATS = SLOT_COLORS.map((color, id) => ({ id, name: '', color, theme: -1 }));
  // Icone disegnate (viewBox 24×24, tratto = colore corrente). 0-5 = spicchi.
  const ICONS = {
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/>',
    medal: '<circle cx="12" cy="9" r="5"/><path d="M9 13.5L7 21l5-3 5 3-2-7.5"/>',
  };
  // true se qualcosa è cambiato
  const setCats = (ids) => {
    if (!Array.isArray(ids) || ids.length !== 6) return false; let ch = false;
    ids.forEach((t, i) => { const th = THEMES[t]; if (!th || CATS[i].theme === t) return; CATS[i].theme = t; CATS[i].name = th.name; ICONS[i] = th.icon; ch = true; });
    return ch;
  };
  setCats([0, 1, 2, 3, 4, 5]);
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
    { id: 'misto', name: 'Casuale', desc: 'Il gioco sceglie ogni volta' },
  ];
  // Regole: sempre visibili (sala d'attesa, bottone «Regole»)
  const RULES = [
    { t: 'Lo scopo', x: 'Vinci un gettone per ognuna delle 6 materie della partita. Quando li hai tutti vai al centro del tabellone e rispondi alla domanda finale: chi la azzecca vince la partita.', tip: 'Chi organizza può scegliere una partita più corta, con 3 o 4 gettoni.' },
    { t: 'Le caselle', x: 'Ogni casella ha il colore e il simbolo della sua materia (i simboli sono anche accanto ai nomi delle giocatrici). Il dado sul bordo ti fa tirare ancora; la stella al centro è la meta finale.', tip: 'Quando ti fermi su una casella ricevi una domanda di quella materia.' },
    { t: 'Il tuo turno', x: 'Tira il dado. Poi muovi la pedina di tanti passi quanti dice il dado, in qualsiasi direzione, senza tornare indietro sulla stessa casella. Le caselle dove puoi fermarti restano accese e le altre si spengono; sul telefono trovi anche l\'elenco scritto delle mete.', tip: 'Puoi girare sul cerchio o entrare nei raggi che portano al centro.' },
    { t: 'La domanda', x: 'Se chi organizza ha scelto «4 scelte», tocchi una delle risposte A, B, C, D. Se ha scelto «Casuale», il gioco decide a caso, domanda per domanda, tra le due. Se ha scelto «Scrivi tu», scrivi la risposta sul telefono e il tabellone controlla. Rispondi bene: tiri ancora il dado. Sbagli: tocca alla giocatrice dopo di te. Nessun timer.', tip: 'Chi organizza sceglie anche il livello: Facile, Misto o Università.' },
    { t: 'Se la risposta scritta è segnata sbagliata', x: 'Se hai scritto giusto ma il tabellone l\'ha segnata sbagliata (un errore di battitura, un altro modo di dirlo), premi «Contesta». Le altre giocatrici votano: se tutte dicono sì, la risposta vale lo stesso. Se anche una sola dice no, resta sbagliata.', tip: 'Vedete tutte la tua risposta e quella giusta prima di votare.' },
    { t: 'Come si vince un gettone', x: 'Le caselle grandi con il bordo chiaro, sul cerchio, sono quelle dei gettoni: una per materia. Fermati su quella della materia che ti manca e rispondi bene: il gettone è tuo. Lo vedi nella tua striscia dei gettoni.', tip: 'Rispondere bene su una casella normale non dà gettoni: servono quelle grandi!' },
    { t: 'Il centro e la finale', x: 'Finché non hai tutti i gettoni, il centro ti fa scegliere la materia di una domanda normale. Con tutti i gettoni, al centro una avversaria sceglie la materia della domanda finale: se rispondi bene vinci, se sbagli ci riprovi al tuo prossimo turno.', tip: 'Chi sceglie la materia di solito sceglie quella dove sei più debole!' },
  ];
  return { TITLE, THEMES, CATS, setCats, ICONS, COLORS, LEVELS, MODES, NODES, ADJ, RULES };
});
