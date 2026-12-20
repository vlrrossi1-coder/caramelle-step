# Dove siamo

Un posto solo per capire a che punto è il lavoro, cosa manca e quanto costa
farlo. Le stime sono **ore di lavoro**, non date: sono larghe apposta, perché
dipendono da quante cose si scoprono strada facendo.

## Cosa è online adesso

| Cosa | Dove | Stato |
|---|---|---|
| Caramelle (match-3, 1000 livelli) | <https://vlrrossi1-coder.github.io/caramelle-step/> | giocabile, installabile, 71 test in Chrome |
| Marmellata (puzzle di fisica soffice) | <https://vlrrossi1-coder.github.io/caramelle-step/marmellata/> | giocabile, 12 barattoli illustrati, clip, dati |
| Playable ad 15 s | <https://vlrrossi1-coder.github.io/caramelle-step/marmellata/playable.html> | pronto |
| Pagina per i 20 tester | <https://vlrrossi1-coder.github.io/caramelle-step/marmellata/prova.html> | pronto |

## Il voto di oggi è 3/10. Perché, e cosa serve per salire

Il 3/10 non è un problema di idee: è che il gioco sembra un prototipo. Le cose
che si sentono subito, in ordine di quanto pesano:

1. **Il gesto.** Prima si toccava una caramella e poi l'altra. Adesso si prende
   e si trascina: la caramella si stacca, segue il dito, spinge la vicina, e
   appena superi metà cella lo scambio parte. *Fatto in questa tornata.*
2. **Il feedbak di ogni azione.** Lo scambio valido deve suonare e lasciare una
   scia; quello sbagliato deve tornare indietro con un rimbalzo, non con uno
   scatto. Ci siamo quasi, manca la scia.
3. **La leggibilità del tabellone.** 81 caramelle tutte uguali per forma: si
   legge la faccia, non la posizione. Serve una scacchiera appena accennata e
   un bordo più netto sulle caramelle speciali.
4. **Il ritmo dei livelli.** Il bot vince troppo spesso: la curva esiste ma è
   piatta. Va misurata con `test/calibra.js` e alzata dove serve.
5. **La sensazione di progressione.** La mappa è carina, ma dopo 20 livelli non
   cambia niente: niente capitoli nuovi, niente decorazioni che si sbloccano.

Per arrivare a **6/10** servono i punti 2, 3 e 4. Per l'**8/10** servono anche
il 5, l'arte dipinta e l'audio registrato.

## Prossimi passi, in ordine

| # | Cosa | Ore | Note |
|---|---|---|---|
| 1 | Scia e rimbalzo: il dolcetto lascia una traccia quando scambia, e torna indietro con una molla quando lo scambio non vale | 2-3 | solo CSS e un po' di JS, nessun asset |
| 2 | Scacchiera appena visibile sotto le caramelle + bordo netto sulle speciali | 2-4 | migliora la lettura a colpo d'occhio |
| 3 | Scoppio più netto: lampo bianco breve, coriandoli veri, non fantasmi grigi | 3-4 | tocca `styles.css` e la funzione che pulisce i tris |
| 4 | Curva dei livelli con `calibra.js`: obiettivi e mosse ritarati perché il bot vinca il 70-80% delle volte, non il 92% | 4-8 | è la parte che decide se il gioco è noioso o no |
| 5 | Capitoli veri: 10 tappe con nome, colore e una decorazione che si sblocca | 6-10 | dati e mappa, nessuna nuova meccanica |
| 6 | Suoni per gesto: presa, scambio, scambio rifiutato, cascata | 3-5 | sintetizzati come gli altri, si possono rifare in studio dopo |
| 7 | Prova su telefono vero: touch, aree sicure, prestazioni a 60 fps | 2-4 | serve un telefono in mano, non un emulatore |

Totale onesto per il 6/10: **15-25 ore**. Per l'8/10 bisogna aggiungere arte
dipinta e audio registrato, che non sono lavoro di codice.

## Le stesse cose per Marmellata

| # | Cosa | Ore |
|---|---|---|
| 1 | 3 storyboard di clip verticali, con watermark e CTA | 4-6 |
| 2 | Bilanciamento delle 12 soglie dei barattoli sui dati veri dei tester | 3-5 |
| 3 | Una stagione finta (barattolo a tempo) per vedere se il loop regge | 5-8 |

## Cosa non posso fare da qui

- **Dipinti a mano** per i 12 barattoli e gli sfondi: serve un illustratore.
- **Audio registrato**: gelatina vera, vetro, cucchiai. Oggi è tutto sintetizzato.
- **Soft launch**: remote config, 6 lingue, QA su 40 dispositivi, analytics su
  server.
- **UA**: budget pubblicitario.
- **I 20 tester**: vanno trovati e ascoltati. La pagina `prova.html` è pronta e
  tira fuori i numeri da sola.
