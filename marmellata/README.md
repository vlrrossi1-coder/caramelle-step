# Marmellata — prototipo avanzato

Il concept descritto in [la roadmap](../docs/roadmap-mobile-aaa.md), giocabile:
un puzzle di **fisica soffice**. Fai cadere gelatine nel barattolo, quelle
uguali che si toccano si fondono in una più grande, e il barattolo è piccolo.

Questo è tutto ciò che della roadmap si può fare in codice, senza artisti,
senza audio registrato e senza budget di lancio: il **feel**, il **meta** e il
**loop virale** ci sono; mancano le mani di un illustratore e i soldi per il
soft launch.

## Cosa si può fare

- **Giocare**: trascina col dito (o con le frecce) e lascia cadere.
- **Sfida di oggi**: stesse gelatine per tutti, seme dalla data. Il punteggio è
  confrontabile.
- **Collezione**: 12 barattoli illustrati in CSS, si sbloccano a 0, 120, 300,
  550, 850, 1 250, 1 750, 2 350, 3 100, 4 000, 5 200 e 7 000 punti totali.
- **Laboratorio**: 3 migliorie, 3 livelli ciascuna, comprate con le monete che
  si guadagnano giocando. Cambiano la partita davvero (tolleranza, bonus punti,
  probabilità di gelatina già grande).
- **Missioni**: tre obiettivi per partita che pagano monete una volta sola.
- **Salva clip**: gli ultimi 12 secondi di gioco in un file `.webm` da mandare a
  qualcuno. È il pezzo virale della roadmap, in versione grezza.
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
| `gioco.js` | canvas, input, schermate, audio generato, clip |
| `stile.css` | home, gioco, collezione, laboratorio, pannello finale |
| `index.html` | le quattro schermate |
| `sw.js` | service worker: gioco offline e installabile |
| `manifest.webmanifest` | nome, icona, schermo pieno |
| `icona.svg` | il vasetto |

## Test

```bash
node test/motore.test.js   # 26: fisica, fusioni, catene, sconfitta
node test/meta.test.js     # 42: sblocchi, acquisti, missioni, monete
node test/pwa.test.js      # 22: manifest, service worker, icone, font
node test/drive.mjs        # 35: tutto il gioco in Chrome vero
node test/shots.mjs        # cinque schermate in .shot-*.png
```

**125 test** in totale. `drive.mjs` apre Chrome davvero, clicca i pulsanti,
fonde gelatine, compra una miglioria e controlla che la partita successiva
cambi davvero.

## Cosa manca per essere un gioco vero

Le cose che nel documento sono F1 e F2 e che richiedono persone che non sono
io:

1. **Arte**: illustrazioni dipinte dei 12 barattoli (ora sono CSS), sfondi per
   le stagioni, animazioni dei personaggi.
2. **Audio registrato**: gelatina vera schiacciata, vetro, cucchiai; il "bloop"
   della fusione è ancora un oscillatore.
3. **Bilanciamento**: i colori escono uniformi; servono curve e test su 20
   persone (il gate "one more run" ≥ 60%).
4. **Clip migliori**: formato verticale 9:16, watermark, condivisione diretta
   verso TikTok invece del download.
5. **Live ops**: stagioni, eventi, remote config, analytics.
6. **UA e soft launch**: soldi, non codice.

## Come è fatto il feel

La gelatina non è un cerchio rigido: ha due molle (orizzontale e verticale) che
la riportano alla forma dopo ogni urto, uno schiacciamento sugli impatti veri,
un riflesso diffuso e un bordo luminoso in basso. Il ciclo fisico è a passo
fisso (1/60) con accumulatore, così la simulazione non dipende dal frame rate:
in un browser lento il gioco rallenta, non esplode.
