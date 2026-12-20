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

**Mosse.** Trascina (o tocca due volte) due caramelle vicine per scambiarle.

- Tre in fila spariscono.
- Quattro in fila creano una **caramella a strisce** che pulisce tutta la riga o
  la colonna.
- Cinque in fila, o una forma a L, creano una **bomba** che apre un'area 3×3.
- Le combo che si incatenano valgono sempre di più.

**Obiettivi.** Ogni livello ne ha uno, scelto dal generatore:

| Obiettivo | Cosa chiede |
|---|---|
| Punti | arrivare al punteggio indicato |
| Gelatina | pulire tutte le celle col bordo ciano-mint |
| Raccogli | far sparire N caramelle di un certo tipo (es. 14 Fragola) |

Il livello **finisce appena l'obiettivo è raggiunto**: le mosse che avanzano si
trasformano in punti bonus, quindi chiudere in fretta vale più stelle.

**Stelle.** Una stella si prende sempre vincendo; la seconda e la terza
richiedono di superare le soglie di punteggio del livello.

Il progresso è salvato nel browser (`localStorage`), quindi si riprende da dove
si era rimasti.

## Cosa si può cambiare (file `config.js`)

| Cosa | Dove |
|---|---|
| Titolo e sottotitolo | `titolo`, `sottotitolo` |
| Colori, simboli e nomi delle caramelle | `caramelle` |
| Nomi delle tappe della mappa | `capitoli` |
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

## I file

| File | A cosa serve |
|---|---|
| `index.html` | la pagina: mappa e partita |
| `config.js` | titolo, caramelle, tappe, frasi |
| `livelli.js` | i 1000 livelli generati dal numero |
| `engine.js` | il motore del match-3 (logica pura) |
| `game.js` | mappa, partita, obiettivi, animazioni |
| `suono.js` | i bip generati al volo |
| `styles.css` | la veste grafica |
| `test/` | i test automatici |

## Controllare che sia tutto a posto

```bash
node test/engine.test.js   # 24 test sul motore del match-3
node test/livelli.test.js  # 18 test sui 1000 livelli generati
node test/drive.mjs        # 38 test veri in Chrome: clic, mappa, obiettivi
node test/calibra.js       # simula centinaia di partite e misura la difficoltà
```

`drive.mjs` apre Chrome da solo, clicca davvero sulle caramelle e controlla che
mappa, sblocco livelli, gelatina, raccolta e stelle si comportino come devono.

`calibra.js` gioca ogni tipo di livello con un bot che sceglie la mossa migliore
e riporta la percentuale di vittorie: serve a tenere i livelli difficili ma non
impossibili.
