# Caramelle

**Gioca online: https://vlrrossi1-coder.github.io/caramelle-step/**

Un match-3 in stile Candy Crush: **1000 livelli** generati dal numero, una mappa
a tappe, tre tipi di obiettivo e i dolcetti speciali. Gira in un browser
qualsiasi, senza installare niente e senza internet.

## Come si apre

Doppio clic su `index.html`. Basta così: nessun server, nessuna installazione.

Su telefono o tablet: copia tutta la cartella sul dispositivo e apri `index.html`
con il browser, oppure mettila online (anche GitHub Pages). Da lì la pagina si
può aggiungere alla schermata iniziale e si apre a schermo pieno.

## Come si gioca

**Mappa.** 100 tappe da 10 livelli. Si parte dalla tappa 1 e si sblocca un
livello alla volta; i livelli già fatti si possono rigiocare per rifare le
stelle. Il pulsante in basso porta sempre al primo livello da giocare.

**Mosse.** Prendi una caramella e trascinala verso la vicina: si stacca dal
tabellone, segue il dito e spinge l'altra; appena superi metà cella lo scambio
parte da solo. Il tocco secco (una caramella, poi la vicina) funziona ancora,
per chi preferisce così.

- Tre in fila spariscono.
- Quattro in fila creano una **caramella a strisce** che pulisce tutta la riga o
  la colonna.
- Cinque in fila, o una forma a L, creano una **bomba** che apre un'area 3×3.
- Le combo che si incatenano valgono sempre di più.

**Suggerimento.** Se resti fermo sei secondi, due caramelle si illuminano: è
una mossa che vale, non un consiglio generico.

**Lingua.** Il tasto `EN` in alto a destra porta tutto in inglese e lo ricorda.
Le frasi sono tradotte per testo intero, i numeri restano numeri.

**Sfida di oggi.** Un livello al giorno, uguale per tutti, scelto fra quelli
che hai già sbloccato. Se la vinci la serie sale: due giorni di fila fanno 2,
saltare un giorno riporta a 1.

**Capitoli.** Dieci tappe da dieci livelli, ognuna col suo nome e il suo colore.
La fila di medagliette sotto il titolo dice a che punto sei: spenta se il
capitolo è ancora lontano, accesa quando lo cominci, piena con la spunta quando
lo finisci. Si può saltare a un capitolo già raggiunto con un tocco.

**Obiettivi.** Ogni livello ne ha uno, scelto dal generatore:

| Obiettivo | Cosa chiede |
|---|---|
| Punti | arrivare al punteggio indicato |
| Gelatina | pulire tutte le celle con la lastra ciano |
| Raccogli | far sparire N caramelle di un certo tipo (es. 14 Fragola) |

Il livello **finisce appena l'obiettivo è raggiunto**: le mosse che avanzano si
trasformano in punti bonus, quindi chiudere in fretta vale più stelle.

**Stelle.** Una stella si prende sempre vincendo; la seconda e la terza
richiedono di superare le soglie di punteggio del livello.

Il progresso è salvato nel browser (`localStorage`), quindi si riprende da dove
si era rimasti.

## Vite e Banco di Prova

Quando finisci le mosse senza aver raggiunto l'obiettivo, il pannello propone
due strade: spendere una vita per avere altre 5 mosse, oppure tornare alla
mappa.

**Come si guadagnano le vite.** In alto c'è sempre un cuore con il numero di
vite. Toccandolo si apre il *Banco di Prova*: 60 domande di ingegneria
elettronica con quattro risposte, e dopo ogni risposta la spiegazione del perché
quella è giusta (la legge di Ohm, il partitore, il ponte a quattro diodi).

- Si parte con **1 prova**. Superarla regala una vita.
- La volta dopo le prove sono **2** di fila, poi 3, 4 e 5.
- Alla quinta si riparte da una.

Una risposta sbagliata azzera la serie: la vita non arriva e si ricomincia da
capo. Le vite massime sono 5, quindi al massimo non si può accumulare oltre.

## La vignetta

Ogni **3 livelli vinti** (3, 6, 9, 12…) salta fuori una vignetta a fumetto con
una battuta senza senso. Una tavola, un personaggio, una battuta, un pulsante
per continuare. Ce ne sono 50 e poi ricominciano, come le tappe.

Servono a spezzare il ritmo: si vince, ci si ferma un secondo, si sorride, si
riparte.

## Il quaderno

Il pulsante tondo con la coppa, in alto nella mappa, apre **il quaderno**: sei
contatori (livelli vinti, partite, stelle, vite guadagnate, prove superate,
vignette viste) e dieci medaglie che si sbloccano da sole al raggiungimento
della soglia, con l'avviso in partita.

Le soglie sono in `config.js` sotto `medaglie`: basta cambiare `soglia` o
aggiungere una voce con un `tipo` fra `vinte`, `stelle`, `vite`, `prove`,
`serie`, `tavole`, `partite`.

## Installarlo sul telefono

Aprendo il gioco da GitHub Pages (o da qualsiasi indirizzo `https`), il browser
offre di aggiungerlo alla schermata Home. Da lì si apre a schermo pieno, senza
barra degli indirizzi, e funziona **anche senza rete**: il service worker
(`sw.js`) tiene una copia dei file e prova prima la rete, così un aggiornamento
si vede subito.

Su iPhone: Safari → Condividi → *Aggiungi a Home*. Su Android: Chrome → menu →
*Installa app*.

## Cosa si può cambiare (file `config.js`)

| Cosa | Dove |
|---|---|
| Titolo e sottotitolo | `titolo`, `sottotitolo` |
| Colori, simboli e nomi delle caramelle | `caramelle` |
| Nomi delle tappe della mappa | `capitoli` |
| Le 50 battute delle vignette | `battute` |
| Le 60 domande del banco di prova, con la spiegazione | `domande` |
| Vite: quante, quante mosse, quante prove | `vite` |
| Frasi di complimenti e di incoraggiamento | `complimenti`, `ritentare` |

### Le caramelle

```js
{ id: 'fragola', nome: 'Fragola', simbolo: '♥',
  color: '#ff4d6d', color2: '#c81d47', ink: '#ffffff' }
```

`color` è il colore in alto, `color2` quello in basso, `ink` il colore del
simbolo. Il simbolo serve a distinguere le caramelle anche a chi confonde i
colori: tienine sempre uno diverso per tipo. Con meno di 6 caramelle si può
modificare `livelli.js` (la costante `facce` del generatore) per usarle tutte.

### Le tappe

I 1000 livelli sono generati da `livelli.js` in modo deterministico: il livello
347 è sempre lo stesso, su qualsiasi computer. I nomi delle tappe invece sono
tuoi: la tappa 1 prende il primo nome dell'elenco `capitoli`, la 2 il secondo, e
dopo l'ultimo si ricomincia.

### Le domande del banco

```js
{ q: 'Quale grandezza si misura in farad?',
  opzioni: ['La capacità', 'La tensione', 'La potenza', 'La frequenza'],
  giusta: 0 }
```

`giusta` è l'indice (da 0) della risposta corretta. Le domande vengono pescate a
caso e non si ripetono dentro la stessa serie di prove.

## L'aspetto

Il gioco è pensato per il telefono: si apre a schermo pieno, si gioca col dito.

- **Caratteri.** Fredoka per numeri, titoli e simboli delle caramelle; Nunito
  per i testi. Stanno in `caratteri-fredoka.css` e `caratteri-nunito.css`,
  subsettati ai soli caratteri che il gioco usa e incorporati nel foglio di
  stile: nessuna richiesta a Google, il gioco si apre identico anche senza
  internet e non cambia faccia da un telefono all'altro. I file interi sono in
  `assets/fonts/`.
- **Le caramelle** sono gelatine tonde con riflesso in alto a sinistra, ombra
  interna in basso e simbolo in rilievo: il colore serve a chi lo vede, il
  simbolo (♥ ● ★ ▲ ◆ ✚) a chi confonde i colori.
- **La gelatina** è una lastra ciano sotto la caramella: azzurra e non verde,
  così non si confonde con le caramelle menta.
- **La mappa** è una serpentina di zucchero: si percorre la fila in alto da
  sinistra a destra, si scende e si torna indietro.
- **Il movimento** ha un suo ritmo: la caramella si gonfia di luce e scoppia
  lasciando quattro granelli di polvere, la caduta ha un peso suo, e da tre
  combinazioni in fila il numero della combo batte al centro dello schermo.

## I file

| File | A cosa serve |
|---|---|
| `index.html` | la pagina: mappa, partita, vignetta |
| `config.js` | titolo, caramelle, tappe, battute, domande, frasi |
| `livelli.js` | i 1000 livelli generati dal numero |
| `engine.js` | il motore del match-3 (logica pura) |
| `game.js` | mappa, partita, obiettivi, vite, vignetta, animazioni |
| `prova.js` | il Banco di Prova: le schermate del quiz |
| `suono.js` | i bip generati al volo |
| `sw.js` | il service worker: gioco offline e installabile |
| `styles.css` | la veste grafica |
| `caratteri-fredoka.css` | il carattere dei titoli, incorporato |
| `caratteri-nunito.css` | il carattere dei testi, incorporato |
| `assets/fonts/` | i caratteri interi, sorgente (Fredoka, Nunito) |
| `styles-banco.css` | la veste del Banco di Prova |
| `test/` | i test automatici |
| `manifest.webmanifest` | nome, icona e schermo pieno per l'installazione |

## Controllare che sia tutto a posto

```bash
node test/engine.test.js   # 27 test sul motore del match-3
node test/livelli.test.js  # 22 test sui 1000 livelli generati
node test/drive.mjs        # 92 test veri in Chrome: trascinamento, clic, mappa,
                           # obiettivi, banco di prova, vignette, statistiche
node test/pwa.test.js      # 31 test su manifest, service worker e icone
node test/dispositivo.mjs  # 10 test su un telefono emulato: touch, bersagli, fps
node test/shots.mjs        # scatta 9 schermate del gioco per guardarlo
node test/calibra.js       # simula centinaia di partite e misura la difficoltà
```

`drive.mjs` apre Chrome da solo, clicca davvero sulle caramelle e controlla che
mappa, sblocco livelli, gelatina, raccolta, stelle, le vite del Banco di Prova,
la vignetta ogni tre livelli e le medaglie si comportino come devono.
`pwa.test.js` controlla invece che il manifest sia valido, che il service worker
elenchi file che esistono davvero e che nessun pulsante sia decorato con una
emoji al posto di un'icona disegnata.

`calibra.js` gioca ogni tipo di livello con un bot che sceglie la mossa migliore
e riporta la percentuale di vittorie: serve a tenere i livelli difficili ma non
impossibili.

## Pubblicare le modifiche

Il sito è su GitHub Pages, ramo `main`, cartella principale. Per aggiornarlo
basta sostituire i file nel repository: dopo un minuto la pagina online cambia.
