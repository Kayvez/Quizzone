# Quizzone 1.1 (stile Trivial Pursuit, domande da università)

Tabellone sull'iPad (/board), un telefono per ogni giocatrice (/play). Da 2 a 8 giocatrici. Nessun timer.

## Novità 1.1
- Solo domande di livello universitario: Geografia, Filosofia, Storia, Arte e Letteratura, Scienze, Matematica e Logica (410 domande).
- Grafica nuova «carta e inchiostro»: tabellone a bussola, pedine a spillo con l'iniziale del nome.
- Le regole sono sempre visibili: nella sala d'attesa del tabellone, in quella del telefono, e col bottone «📖 Regole» in alto su tabellone e telefoni.
- Sul telefono basta toccare vicino alla casella luminosa: viene scelta quella più vicina.

## Su Render
Start Command: `node server.js` · Build Command: vuoto.
Per non perdere la partita se Render si riavvia: UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN (e GAME_KEY, per esempio `quiz`).
Questa versione salva con un nome nuovo: eventuali partite vecchie non vengono riprese.

## Aggiungere domande
Le domande sono nei file h_geo.js, h_fil.js, h_sto.js, h_art.js, h_sci.js, h_mat.js (una per materia).
Ogni riga: `["domanda","risposta giusta","sbagliata","sbagliata","sbagliata"],` — le risposte vengono mescolate da sole.
I telefoni non vedono mai le risposte prima di rispondere (i file delle domande non vengono pubblicati).
