# Quizzone 1.4 (stile Trivial Pursuit)

Tabellone sull'iPad (/board), un telefono per ogni giocatrice (/play). Da 2 a 8 giocatrici. Nessun timer.

## Novità 1.4
- Grafica nuova, piatta e sobria, con icone disegnate al posto delle emoji.
- Come si risponde (lo sceglie chi organizza nella sala d'attesa):
  - «4 scelte»: si tocca A, B, C o D.
  - «Scrivi tu»: si scrive la risposta e il tabellone controlla (tollera piccoli errori e il solo cognome). Se è segnata sbagliata per un errore, chi ha risposto preme «Contesta»: le altre votano, e se tutte dicono sì la risposta vale. Se anche una sola dice no, resta sbagliata.
- Livello: Facile, Misto, Università.

## Su Render
Start Command: `node server.js` · Build Command: vuoto.
Per non perdere la partita se Render si riavvia: UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN (e GAME_KEY, per esempio `quiz`).

## Aggiungere domande
Facili: e_geo.js, e_fil.js, e_sto.js, e_art.js, e_sci.js, e_mat.js. Da università: h_geo.js, h_fil.js, h_sto.js, h_art.js, h_sci.js, h_mat.js.
Ogni riga: `["domanda","risposta giusta","sbagliata","sbagliata","sbagliata"],`. Nella modalità «Scrivi tu» vengono usate solo le domande con risposta breve (massimo 5 parole), quindi scrivi la risposta giusta nel modo più semplice.
I telefoni non vedono mai le risposte prima di rispondere (i file delle domande non vengono pubblicati).
