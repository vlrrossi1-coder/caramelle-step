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
| 1 | Scia e rimbalzo nello scambio | ✅ fatto |
| 2 | Scacchiera sotto le caramelle, strisce e bombe più nette | ✅ fatto |
| 3 | Scoppio più netto e coriandoli | ✅ fatto |
| 4 | Curva dei livelli con `calibra.js`: bot attento da 100/98/92% a 78/93/85%, stelle ricalcolate sull'obiettivo | ✅ fatto |
| 5 | Capitoli veri: dieci medagliette con nome, tinta e spunta | ✅ fatto |
| 6 | Suoni per gesto: presa, scambio, rifiuto, cascata | ✅ fatto |
| 7 | Prova su telefono vero: touch, aree sicure, 60 fps | ⛔ serve un telefono in mano |

Il primo giro di roadmap è chiuso. Cosa resta davvero per il 6/10 pieno: la
prova su un telefono vero (touch e prestazioni) e almeno venti partite guardate
con qualcuno che non sei tu.

## Le stesse cose per Marmellata

| # | Cosa | Ore |
|---|---|---|
| 1 | 3 storyboard di clip verticali + marchio sulle clip | ✅ fatto (`docs/storyboard-clip.md`) |
| 2 | Soglie dei barattoli misurate con `test/bilancio.js` | ✅ fatto (0 → 9 900 punti, ~31 sessioni) |
| 3 | Barattolo della settimana, con conto alla rovescia | ✅ fatto |

## Il secondo giro

La roadmap successiva, quella che porta il gioco verso l'AAA, sta in
[roadmap-2-aaa.md](roadmap-2-aaa.md). Le prime quattro voci sono fatte:
dati di gioco in locale con export, sfida del giorno con serie, vibrazione che
rispetta "riduci movimento", tutorial di primo avvio.

## Cosa non posso fare da qui

- **Dipinti a mano** per i 12 barattoli e gli sfondi: serve un illustratore.
- **Audio registrato**: gelatina vera, vetro, cucchiai. Oggi è tutto sintetizzato.
- **Soft launch**: remote config, 6 lingue, QA su 40 dispositivi, analytics su
  server.
- **UA**: budget pubblicitario.
- **I 20 tester**: vanno trovati e ascoltati. La pagina `prova.html` è pronta e
  tira fuori i numeri da sola.
