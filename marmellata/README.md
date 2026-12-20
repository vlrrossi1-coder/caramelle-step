# Marmellata — prototipo avanzato

Il concept descritto in [la roadmap](../docs/roadmap-mobile-aaa.md), giocabile:
un puzzle di **fisica soffice**. Fai cadere gelatine nel barattolo, quelle
uguali che si toccano si fondono in una più grande, e il barattolo è piccolo.

Qui c'è tutto ciò che della roadmap si può fare in codice: **feel**, **meta**,
**arte procedurale**, **audio materico**, **loop virale**, **analytics locale**,
**playable ad** e **pagina per i tester**. Restano fuori solo le cose che
richiedono persone e soldi (dipinti a mano, registrazioni in studio, UA).

- Gioco: https://vlrrossi1-coder.github.io/caramelle-step/marmellata/
- Playable ad 15 s: https://vlrrossi1-coder.github.io/caramelle-step/marmellata/playable.html
- Pagina per i 20 tester: https://vlrrossi1-coder.github.io/caramelle-step/marmellata/prova.html

## Cosa si può fare

- **Giocare**: trascina col dito (o con le frecce) e lascia cadere.
- **Sfida di oggi**: stesse gelatine per tutti, seme dalla data. Il punteggio è
  confrontabile.
- **Collezione**: 12 barattoli **illustrati in SVG**, ognuno diverso (tappo,
  onda, bollicine, etichetta, inclinazione) perché tutto nasce dal seme del
  nome. Si sbloccano a 0, 120, 300, 550, 850, 1 250, 1 750, 2 350, 3 100,
  4 000, 5 200 e 7 000 punti totali. Da bloccati restano colorati, con il
  lucchetto, così si vede cosa manca.
- **Vetrina in home**: il prossimo barattolo in grande, con la barra dei punti.
- **Laboratorio**: 3 migliorie, 3 livelli ciascuna, comprate con le monete che
  si guadagnano giocando. Cambiano la partita davvero (tolleranza, bonus punti,
  probabilità di gelatina già grande).
- **Missioni**: tre obiettivi per partita che pagano monete una volta sola.
- **Salva clip**: gli ultimi 12 secondi di gioco in un file `.webm` da mandare a
  qualcuno. È il pezzo virale della roadmap, in versione grezza.
- **Barattolo della settimana**: cambia ogni lunedì, si sblocca con 400 punti
  nella settimana e poi sparisce. C'è un conto alla rovescia, sul serio.
- **Dati del test**: schermata nascosta dietro il link in fondo alla home.
  Conta avvii, partite, rigiocate, acquisti, clip, durata media, punteggio
  mediano e si esporta in JSON. Tutto in `localStorage`, niente server.
- **Installabile**: manifest e service worker; dal telefono si aggiunge alla
  schermata Home e funziona senza rete.

## Le regole

- Due gelatine uguali che si **sfiorano** si fondono (non serve sovrapporle).
- Catena: più fusioni nello stesso istante, più punti.
- Se una gelatina resta **sopra la linea** per più di 1,6 secondi, partita
  finita. La miglioria "Mano ferma" allunga quel tempo.
- Le monete a fine partita: `punteggio / 8 + fusioni`.

## File

| File | A cosa serve |
|---|---|
| `motore.js` | fisica (cerchi morbidi con molle), fusioni, punteggio, sconfitta. Gira anche in Node |
| `meta.js` | barattoli, migliorie, missioni, monete, salvataggi. Logica pura, testabile |
| `barattoli.js` | i 12 vasetti in SVG, generati dal seme: niente immagini da scaricare |
| `dati.js` | analytics locale: registra, riassume, esporta, azzera |
| `gioco.js` | canvas, input, schermate, audio generato, clip |
| `stile.css` | home, gioco, collezione, laboratorio, dati, pannello finale |
| `index.html` | le cinque schermate |
| `playable.html` | playable ad da 15 secondi, riusa il motore |
| `prova.html` | pagina per i 20 tester: legge i dati e li trasforma in un questionario |
| `sw.js` | service worker: gioco offline e installabile |
| `manifest.webmanifest` | nome, icona, schermo pieno |
| `icona.svg` | il vasetto |

## Test

```bash
node test/motore.test.js   # 26: fisica, fusioni, catene, sconfitta
node test/meta.test.js     # 51: sblocchi, acquisti, missioni, monete, stagioni
node test/pwa.test.js      # 28: manifest, service worker, icone, file del pacchetto
node test/drive.mjs        # 47: tutto il gioco in Chrome vero, dati compresi
node test/bilancio.js      # misura il ritmo: 200 partite di un bot distratto
node test/shots.mjs        # sette schermate in .shot-*.png
node test/live.mjs <url>   # 18: il gioco pubblicato su GitHub Pages
```

**170 test** in totale: 152 in locale, 18 sul sito pubblicato. `drive.mjs` apre Chrome davvero, clicca i pulsanti,
fonde gelatine, compra una miglioria, apre la schermata dati, esporta il JSON,
azzera e controlla che la vetrina mostri il barattolo giusto.

## Cosa manca per essere un gioco vero

1. **Dipinti a mano**: i vasetti ora sono SVG procedurali e reggono, ma un
   illustratore alza il tetto. Servono anche sfondi stagionali e animazioni.
2. **Audio registrato**: il suono è sintetizzato (due voci più rumore filtrato)
   e reagisce agli urti; mancano gelatina vera, vetro, cucchiai.
3. **Bilanciamento su persone**: i colori escono uniformi; il gate "one more
   run" ≥ 60% si misura con `prova.html` su 20 persone.
4. **Clip migliori**: formato verticale 9:16, watermark, condivisione diretta
   verso TikTok invece del download.
5. **Live ops**: stagioni, eventi, remote config, analytics su server.
6. **UA e soft launch**: soldi, non codice.

## Come è fatto il feel

La gelatina non è un cerchio rigido: ha due molle (orizzontale e verticale) che
la riportano alla forma dopo ogni urto, uno schiacciamento sugli impatti veri,
un riflesso diffuso e un bordo luminoso in basso. Il ciclo fisico è a passo
fisso (1/60) con accumulatore, così la simulazione non dipende dal frame rate:
in un browser lento il gioco rallenta, non esplode.
