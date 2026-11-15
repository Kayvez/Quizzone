'use strict';
// Le domande stanno SOLO sul server: i telefoni non vedono mai la risposta prima di rispondere.
// Per aggiungerne apri il file della materia e aggiungi una riga: ["domanda","giusta","sbagliata","sbagliata","sbagliata"],
// L'ordine è quello delle categorie in data.js: Geografia, Filosofia, Storia, Arte e Letteratura, Scienze, Matematica e Logica.
module.exports = [require('./h_geo.js'), require('./h_fil.js'), require('./h_sto.js'), require('./h_art.js'), require('./h_sci.js'), require('./h_mat.js')];
