# Marmellata — prototipo

Il prototipo del concept descritto in [la roadmap](../docs/roadmap-mobile-aaa.md):
un puzzle di **fisica soffice**. Fai cadere gelatine nel barattolo, quelle
uguali che si toccano si fondono in una più grande, e il barattolo è piccolo.

È il passo F0: serve a rispondere a una domanda sola — **viene voglia di
rigiocare?** — non a essere bello. Ci sono 30 minuti di lavoro di sentimento da
mettere nell'audio e nella materia.

## Come si gioca

- **Trascina col dito** (o col mouse) per scegliere dove lasciar cadere.
- **Tocca** per lasciare andare la gelatina.
- Due gelatine uguali che si sfiorano diventano una più grande: catena di
  fusioni nello stesso istante = più punti.
- Se una gelatina resta **sopra la linea tratteggiata** per più di un secondo e
  mezzo, il barattolo è chiuso: partita finita.
- **Stesso seme del giorno per tutti**: la sequenza di gelatine è identica per
  chiunque giochi oggi, così i punteggi si possono confrontare.

## Cosa c'è dentro

| File | A cosa serve |
|---|---|
| `motore.js` | fisica (cerchi morbidi, gravità, rimbalzi), fusioni, punteggio, sconfitta. Gira anche in Node |
| `gioco.js` | canvas, input a un dito, disegno delle gelatine, audio generato, interfaccia |
| `stile.css` | la veste: vetro, crema, lampone |
| `index.html` | la pagina |
| `test/motore.test.js` | 26 test sulla fisica e sulle regole |
| `test/drive.mjs` | 20 test in Chrome vero: caduta, fusione, rigioca, seme, sconfitta |
| `test/shots.mjs` | scatta le schermate per guardare il prototipo |

## Comandi

```bash
node test/motore.test.js   # fisica e regole
node test/drive.mjs        # si apre Chrome e si gioca davvero
node test/shots.mjs        # tre schermate in .shot-*.png
```

## Cosa manca (e cosa toccherebbe dopo)

1. **Feel**: 4–6 molle per gelatina invece di uno squash unico; suoni veri
   registrati; un "bloop" riconoscibile a occhi chiusi.
2. **Il momento condivisibile**: registrazione degli ultimi 15 secondi e
   pulsante "salva la clip" (è il pezzo che rende il gioco virale, quindi va
   prima della grafica).
3. **Meta minima**: collezione di barattoli, 3 ricette, un laboratorio con 3
   migliorie.
4. **Bilanciamento**: la curva dei colori (ora uniforme) e la frequenza delle
   gelatine grandi, da tarare sui test con 20 persone.

Il gate per passare alla fase successiva è nel documento: **il 60% dei tester
deve chiedere un'altra partita senza che glielo si dica.**
