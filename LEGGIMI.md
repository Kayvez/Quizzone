# Quizzone 1.6 (stile Trivial Pursuit)

Tabellone sull'iPad (/board), un telefono per ogni giocatrice (/play). Da 2 a 8 giocatrici. Nessun timer.

## Novità 1.8

- 18 temi invece di 6: Geografia, Filosofia, Storia, Arte e Letteratura, Scienze, Matematica e Logica + Musica, Cinema e Serie TV, Sport, Cibo e Cucina, Animali e Natura, Moda e Design, Mitologia e Religioni, Lingue e Parole, Attualità e Società, Tecnologia e Internet, Cultura Pop, Corpo e Benessere (almeno 300 domande ciascuno).
- Ogni partita usa 6 materie (6 spicchi). All'inizio sono scelte a caso; chi organizza le cambia dalla sala d'attesa dal telefono (6 menù a tendina) o preme «Mescola le materie».

## Novità 1.7

- Database ampliato a oltre 9000 domande (più Filosofia, Storia, Scienze, Geografia, sport e attualità civica).

## Novità 1.6
- Oltre 6600 domande (prima erano circa 700), da facili a livello università, in tutte e sei le materie.
- La risposta giusta non si riconosce più dalla lunghezza: le risposte sbagliate hanno sempre una lunghezza simile a quella giusta (controllato su tutto l'archivio: circa il 6% delle volte la giusta è la più lunga e circa il 6% la più corta).
- Le domande non si ripetono: il gioco ricorda quali sono già uscite, anche tra una partita e l'altra, e ricomincia una materia solo quando le ha finite tutte.
- Modalità «Casuale»: il gioco sceglie a caso, domanda per domanda, tra 4 scelte e risposta scritta.
- Grafica nuova: tavolo verde, tabellone color carta con bordi a inchiostro.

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
