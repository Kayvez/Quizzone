(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.TDATA = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  const TITLE = 'Quizzone';
  // Sei materie di livello universitario. L'ordine è importante: coincide con i file in questions.js
  const CATS = [
    { id: 0, name: 'Geografia', icon: '🌍', color: '#2a9fd8' },
    { id: 1, name: 'Filosofia', icon: '🦉', color: '#8a5bd8' },
    { id: 2, name: 'Storia', icon: '🏛️', color: '#e3a82a' },
    { id: 3, name: 'Arte e Letteratura', icon: '🎭', color: '#e0566b' },
    { id: 4, name: 'Scienze', icon: '🔬', color: '#2fae7a' },
    { id: 5, name: 'Matematica e Logica', icon: '📐', color: '#f27f3d' },
  ];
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
  // Regole: sempre visibili (lobby del tabellone, lobby del telefono, bottone «Regole»)
  const RULES = [
    { icon: '🎯', t: 'Lo scopo', x: 'Conquista 6 gettoni, uno per ogni materia: Geografia, Filosofia, Storia, Arte e Letteratura, Scienze, Matematica e Logica. Poi vai al centro del tabellone e rispondi alla domanda finale: chi la azzecca vince la partita.', tip: 'Prima di iniziare si può scegliere una partita più breve, con 3 o 4 gettoni da conquistare.' },
    { icon: '🎲', t: 'Il tuo turno', x: 'Tira il dado. Poi muovi la pedina di tanti passi quanti dice il dado, in qualsiasi direzione, senza passare due volte sulla stessa casella. Le caselle dove puoi fermarti si illuminano: toccane una.', tip: 'Puoi girare lungo il cerchio o entrare nei raggi che portano al centro.' },
    { icon: '❓', t: 'La domanda', x: 'Quando ti fermi su una casella colorata ricevi una domanda della materia di quel colore, con 4 risposte (A, B, C, D). Una sola è giusta. Se rispondi bene tiri di nuovo il dado e continui; se sbagli tocca alla giocatrice dopo di te.', tip: 'Le domande sono di livello universitario: ragiona, non c\'è nessun timer.' },
    { icon: '🏅', t: 'I gettoni', x: 'Le caselle grandi con il disegno, sul bordo del cerchio, sono i gettoni: ce n\'è una per ogni materia. Fermati lì e rispondi bene per vincere il gettone di quel colore. I gettoni vinti compaiono nel tuo cerchietto in alto.', tip: 'Se hai già quel gettone la domanda conta come una normale: cerca quelli che ti mancano.' },
    { icon: '🔁', t: 'Caselle speciali', x: 'La casella con la freccia circolare ti fa tirare ancora senza domanda. Il centro, finché non hai tutti i gettoni, ti fa scegliere tu la materia della domanda. Puoi anche arrivare al centro in anticipo, ma servono i gettoni per la finale.', tip: 'Dal centro si può uscire da uno qualsiasi dei sei raggi.' },
    { icon: '🏆', t: 'La finale', x: 'Con tutti i gettoni arrivi al centro. Una avversaria sceglie la materia della domanda finale. Se rispondi bene vinci subito. Se sbagli ci riprovi al tuo prossimo turno, restando al centro.', tip: 'Chi sceglie la materia di solito sceglie quella dove sei più debole!' },
  ];
  return { TITLE, CATS, COLORS, NODES, ADJ, RULES };
});
