'use strict';
// Le domande stanno SOLO sul server: i telefoni non vedono mai la risposta prima di rispondere.
// Per aggiungerne apri il file della materia e aggiungi una riga: ["domanda","giusta","sbagliata","sbagliata","sbagliata"],
// Ordine delle materie (come in data.js): Geografia, Filosofia, Storia, Arte e Letteratura, Scienze, Matematica e Logica.
// e_*.js = domande FACILI, h_*.js = domande da UNIVERSITÀ
module.exports = {
  easy: [require('./e_geo.js'), require('./e_fil.js'), require('./e_sto.js'), require('./e_art.js'), require('./e_sci.js'), require('./e_mat.js')],
  hard: [require('./h_geo.js'), require('./h_fil.js'), require('./h_sto.js'), require('./h_art.js'), require('./h_sci.js'), require('./h_mat.js')],
};
