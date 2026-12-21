# Roadmap 3 — il gioco che ti tiene

La seconda roadmap ha chiuso i buchi ("il gioco sa come sta andando, cosa fare
adesso, cosa succede domani"). Questa è quella che decide se uno ci resta una
settimana o un pomeriggio: contenuti, aiuti al momento giusto, e una ragione per
tornare che non sia una notifica.

Le stime sono **ore di lavoro**, non date.

| # | Cosa | Perché | Ore | Stato |
|---|---|---|---|---|
| B1 | Suggerimento dopo sei secondi di fermo | chi si blocca chiude l'app, non chiede aiuto | 2-3 | ✅ fatto |
| B2 | Aiuto a fine partita: +3 mosse, una volta, solo dopo due sconfitte di fila | il muro che fa abbandonare è sempre lo stesso livello | 3-4 | |
| B3 | Livello "boss" ogni dieci, con obiettivo doppio e ricompensa | dà un traguardo dentro il capitolo | 6-8 | |
| B4 | Album delle speciali: quante strisce e bombe hai fatto | collezione che non costa contenuti nuovi | 3-4 | |
| B5 | Evento della settimana con una regola diversa (es. solo 4 colori) | riapre il gioco a chi l'ha lasciato | 8-12 | |
| B6 | Tutorial a mano guidata: la prima mossa la fa il gioco, la seconda la fai tu | l'overlay si legge, la mano si impara | 4-6 | |
| B7 | Confronto dati/bilanciamento: esporta, misura, ritara | chiude il cerchio aperto con A1 | 3-5 | |
| B8 | Contenuti veri: dipinti, musica in studio, voci | serve chi li fa | 40+ | |

## Regola che vale per tutte

Ogni voce deve finire con un test che la misura, altrimenti non è fatta: il
progetto ha già 300 e passa controlli e questa è la ragione per cui i bug si
trovano prima di te.

## Fatto adesso

B1: `E.findMove()` nel motore, timer di sei secondi in partita, due caramelle
che si illuminano per due secondi e mezzo, nessun suggerimento quando il
tabellone è occupato o il pannello è aperto. Tre test sul motore, due nel giro
completo in Chrome vero.
