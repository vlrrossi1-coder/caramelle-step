# Roadmap 2 — verso l'AAA

La prima roadmap è chiusa: gesto, feedback, bilanciamento, capitoli, suoni,
barattolo della settimana, storyboard delle clip. Questa è la seconda, e non
riguarda più "farlo funzionare": riguarda il motivo per cui uno ci torna
domani e per cui lo consiglia a un amico.

Le stime sono **ore di lavoro**, non date.

## Cosa manca davvero a un gioco mobile AAA

Non è la grafica. È che un AAA sa sempre tre cose: come sta andando, cosa deve
fare adesso, e cosa succede se torna domani. Oggi Caramelle non lo sa.

| # | Cosa | Perché | Ore |
|---|---|---|---|
| A1 | Dati di gioco in locale: partite, durata, tasso di vittoria, export | senza numeri si bilancia a naso | 3-4 | ✅ fatto |
| A2 | Sfida del giorno con serie (streak) | è il motivo per aprire l'app domani | 4-6 | ✅ fatto |
| A3 | Haptics e rispetto di "riduci movimento" | il tocco deve rispondere, non solo suonare | 1-2 | ✅ fatto |
| A4 | Tutorial di primo avvio in tre passi | il 90% di chi arriva al livello 2 impara qui | 2-3 | ✅ fatto |
| A5 | Suoni a strati: la cascata sale, la musichetta ambient si abbassa | è ciò che fa "costoso" un casual | 3-5 | ✅ fatto (ambient sulla mappa, spento in partita e col muto) |
| A6 | Accessibilità: focus visibile, testi scalabili, contrasto | costa poco e allarga il pubblico | 2-4 | ✅ fatto (manca il test con uno screen reader vero) |
| A7 | Prova su telefono vero e 60 fps | nessun emulatore dice la verità | 2-4 | 🔶 fatto su telefono emulato (`test/dispositivo.mjs`, 61 fps, touch vero); manca l'hardware |
| A8 | Localizzazione: testi fuori dal codice, italiano e inglese | serve per uscire dall'Italia | 6-10 | ✅ fatto in versione dizionario, non è ancora un file di traduzione esterno |

Totale: **23-38 ore**. Fatte A1, A2, A3, A4 e A6; A5 a metà (la cascata ha
i suoi strati, l'ambient non c'è). Restano A7, che vuole un telefono in mano, e
A8, che è la più lunga e conviene farla quando i testi sono davvero stabili.

## Come si misura se ha funzionato

- A1: la schermata del quaderno mostra partite, durata media e tasso di
  vittoria, e il JSON si copia con un tasto.
- A2: due giorni di fila danno serie 2; saltare un giorno la riporta a 1.
- A3: con `prefers-reduced-motion` attivo non parte nessuna animazione lunga,
  e la vibrazione non c'è su desktop.
- A4: al primo avvio compare il tutorial, si chiude e non torna più.

## Quello che resta fuori, e perché

- **Arte dipinta** e **audio registrato**: servono persone, non codice.
- **Classifica online**: serve un server, quindi soldi e manutenzione.
- **Soft launch**: serve un paese, un account store e un budget.
- **UA**: serve budget pubblicitario.
