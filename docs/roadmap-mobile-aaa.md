# Roadmap — un puzzle mobile AAA, carino, virale e addicting

**Documento di lavoro · dicembre 2025**

Questo non è un documento di marketing: è il piano che userei per portare un
concept da un prototipo giocabile a un gioco che scala. Contiene numeri di
mercato con le fonti, i gate da superare per spendere il budget successivo, e
cosa possiamo fare **noi** con le mani in questa settimana.

---

## 1. In sintesi

| | |
|---|---|
| **Concept** | *Marmellata* (nome di lavoro): puzzle di **fisica soffice** dove si fanno cadere e fondere gelatine dentro un barattolo, con una collezione di barattoli illustrati e un laboratorio da arredare |
| **Perché è virale** | Il momento condivisibile dura 2 secondi, si capisce **senza audio**, e il fallimento è comico invece che frustrante: esattamente il materiale che TikTok premia |
| **Perché è addicting** | loop da 60–90 secondi, "una partita in più", fusione a catena con ricompensa sonora, collezione a 60 pezzi, stagioni |
| **Perché è AAA** | non per il budget iniziale, ma per la pipeline: arte dipinta a mano, audio ASMR registrato, live ops settimanali, A/B test, telemetria, QA su 40 dispositivi |
| **Rischio principale** | il CPI del puzzle è salito ($2 Android / $3 iOS) e il mercato è saturo: si vince solo con retention da top 10% e un hook organico che abbassa il costo per installazione |
| **Primo passo concreto** | prototipo web del core loop in 10 giorni, 20 tester, gate sul "one more run" prima di scrivere una riga in Unity |

---

## 2. Dov'è il mercato (numeri veri, con fonti)

**Retention.** Il puzzle sta al top del settore come capacità di trattenere:

| Segmento | D1 | D7 | D30 |
|---|---|---|---|
| Puzzle (mediana del genere) | 31,8% | 12,2% | 5,3% |
| Top 50 puzzle | 42,8% | 25% | 7–12% |
| Migliori in assoluto (es. Farm Heroes) | — | — | fino a 31,8% |
| Ibrido-casual | ~27% | 14–15% | 7–8% |
| Media di tutto il mobile | 22% | ~4% | 0,7–0,8% |

Fonte: Gamigion (benchmark sui top 50 puzzle), GameAnalytics 2026, Adjust 2025.

**Concorrenza e domanda.** *Block Blast!* è stato il puzzle più scaricato al
mondo nel 2025 (AppMagic): meccanica "trascina, incastra, pulisci", nessuna
storia, nessun impegno, e un'esplosione organica su TikTok e Instagram.
Royal Match ha chiuso il 2025 intorno a **1,18 miliardi di dollari** con un
modello quasi solo IAP e senza pubblicità invasiva.

**Monetizzazione.** Nei migliori ibridi-casual il mix è circa **82% IAP / 18%
pubblicità**. Il rewarded video è il formato che converte di più, e serve a
monetizzare chi non paga mai. Le tre gambe: IAP (valuta dura, booster, pass),
rewarded ads (vite, mosse, doppia ricompensa), battle pass stagionale.

**Costo di acquisizione.** CPI puzzle: **$2 Android, $3 iOS** nel mondo;
negli Stati Uniti l'Android casual sta tra **$1,50 e $3,50**, con iOS 3–4 volte
più caro. L'ibrido-casual Android globale è passato da **$0,54 a $0,95** in un
anno: il doppio. Conseguenza: **non si vince comprando installazioni**, si vince
con il traffico organico e con il playable che converte.

**Perché certe cose diventano virali.** Nel 2025 il contenuto che porta
installazioni non è il trailer: è la clip grezza del giocatore. Regole che
contano: il momento deve essere chiaro nei primi **2–3 secondi**, anche senza
audio; il fallimento deve essere divertente; la condivisione deve stare
**dentro** il gioco (un tocco per esportare la clip), non fuori; e chi pubblica
va ricompensato.

---

## 3. Il concept: *Marmellata*

**Una frase.** Fai cadere gelatine colorate in un barattolo: quelle uguali che
si toccano si fondono in una più grande e più preziosa, e il barattolo è piccolo.

**Perché questo e non un altro match-3.**

| Concept valutato | Hook in 2 secondi | Profondità | Costo | Verdetto |
|---|---|---|---|---|
| Un altro match-3 tipo Candy Crush | medio | alta | alto (1000 livelli, arte enorme) | saturo, facciamo fatica a emergere |
| Puzzle di fisica soffice (*Marmellata*) | **altissimo** (la gelatina si schiaccia, fa "bloop", rimbalza) | media-alta (fisica + spazio + merge) | medio | **scelto** |
| Idle con creature da collezione | basso | media | alto (animazioni, bilanciamento) | ottimo LTV, brutto TikTok |
| Puzzle di parole | medio | alta | basso | mercato italiano difficile, hook debole |

**I tre pilastri.**

1. **Feel prima di tutto.** La gelatina deve avere peso, rimbalzo, lucido,
   suono. Se il giocatore fa "ooh" al primo secondo di gioco, il gioco è fatto a
   metà. Questo è il 70% del lavoro del prototipo.
2. **Collezione, non livelli infiniti.** 60 barattoli illustrati + 12 ricette +
   stagioni. I livelli si generano, la collezione si disegna: è lì che si spende
   in arte, ed è lì che nasce il "devo averlo".
3. **Espressione.** Il barattolo si decora, la vetrina si arreda, il risultato
   si condivide. Chi gioca deve poter dire "guarda cosa ho fatto".

**Core loop (60–90 secondi).**

```
una gelatina cade  →  la guidi  →  si incastra  →  3 uguali si fondono
        ↑                                                  ↓
   spazio che manca  ←  il barattolo si riempie  ←  punteggio + suono
```

Perdi quando la gelatina esce dal bordo del barattolo. Il "quasi perso ma mi
salvo con una fusione a catena" è il momento che si registra.

**Meta (la ragione per tornare domani).**

- **Ricette**: combinazioni speciali da scoprire (crema + fragola + cioccolato).
- **Collezione**: 60 barattoli con illustrazione, rarità, e una piccola storia.
- **Laboratorio**: si arreda con la valuta guadagnata, e modifica leggermente le
  regole (barattolo più largo, gelatina più elastica) → la meta tocca il gameplay.
- **Stagioni**: 6 settimane, battle pass, un barattolo esclusivo, classifica.

---

## 4. Viralità: il piano, non la speranza

**Nativo, dentro il gioco.**

- **Registrazione a un tocco**: ultimi 15 secondi di partita sempre in buffer;
  al momento buono compare "salva la clip" sopra il pulsante, senza menu.
- **Watermark leggero** e formato verticale già pronto.
- **Ricompensa per chi pubblica**: una valuta settimanale legata a un codice
  clip, non a unselfie: si premia la condivisione reale, non il click.
- **Modalità "sfida"**: un seed al giorno identico per tutti, così la clip è
  comparabile e nasce la rivalità ("io l'ho fatto in 12 secondi").

**Organico.**

- 3 account del gioco, 1 post al giorno, formati testati: *oddly satisfying*,
  *fail*, *speedrun*, *risposta ai commenti con una clip*.
- Seeding di 30 creator piccoli (50–300k) invece di 1 grande: costo minore,
  conversione migliore, contenuto riutilizzabile come creatività per gli ads.
- Il commento più comune diventa il contenuto del giorno dopo: è così che si
  costruisce un pubblico, non con il calendario editoriale.

**A pagamento.**

- **Playable ad** prima di tutto: il puzzle di fisica si presta (3 secondi di
  interazione vera), e i playable portano installazioni con retention migliore.
- Creatività UGC vincenti riusate come ads, con il creatore pagato.
- Target: **CPI blended sotto $1,20** con almeno il 40% di installazioni
  organiche, altrimenti il conto non torna.

---

## 5. Numeri da centrare (i gate)

Senza questi numeri non si spende il budget successivo.

| Gate | Quando | Soglia per passare | Soglia per fermarsi |
|---|---|---|---|
| **One more run** | prototipo, 20 tester | ≥ 60% chiede un'altra partita senza invito | < 40% |
| **D1** | soft launch | ≥ 45% | < 35% |
| **D7** | soft launch | ≥ 20% | < 14% |
| **D30** | soft launch | ≥ 9% | < 5% |
| **Sessione media** | soft launch | ≥ 4 partite, 8–12 min | < 3 partite |
| **ARPDAU** | soft launch | ≥ $0,08 con 82/18 IAP/ads | < $0,04 |
| **CPI organico+paid** | scale | < $1,20 blended | > $2,00 |
| **Conversione pass** | stagione 1 | ≥ 2,5% dei MAU | < 1% |

I riferimenti del punto 2 dicono che D1 45% / D7 20% / D30 9% mettono il gioco
nel **top 10% del genere**, che è l'unico posto dove il puzzle mobile è
profittevole con questi CPI.

---

## 6. Arte, audio, interfaccia (il "carino")

**Direzione visiva.** Vetro, zucchero e luce morbida. Palette calda (crema,
lampone, pistacchio, mirtillo) su fondo scuro caldo. Niente gradienti
generici: materiali veri — vetro con riflesso, gelatina con sottosuperficie,
etichette di carta. Illustrazioni dei barattoli dipinte a mano (60), non
generate.

**Animazione.** La gelatina è un corpo soffice: 4–6 molle per pezzo, non un
rigido. Regola: ogni azione ha una risposta entro 80 ms. La fusione ha un
"assorbimento" con overshoot, la perdita ha un rimbalzo comico.

**Audio.** Il suono fa metà del lavoro: registrazione reale di gelatina
schiacciata, barattoli di vetro, cucchiai; + una base musicale discreta a 90
BPM che cambia con la stagione. Il "bloop" della fusione deve essere
riconoscibile a occhi chiusi — è il suono che finisce nei TikTok.

**Interfaccia.** Un pollice solo, zona bassa dello schermo, nessun menu fra due
partite: "rigioca" occupa il posto del pollice. Tre numeri soli nell'HUD, e la
collezione a un tocco dalla home.

---

## 7. Tecnologia

| Strato | Scelta | Perché |
|---|---|---|
| Prototipo | **web** (TypeScript + Canvas/WebGL) | si testa in 10 giorni, si condivide con un link, si trasforma in playable ad |
| Produzione | **Unity 6** + URP, fisica soffice custom | pipeline console/mobile, asset store, team facilmente reperibile |
| Backend | PlayFab o Firebase | profili, valuta, eventi, leaderboard gestiti |
| Analytics | GameAnalytics + Firebase | funnel, retention cohort, A/B con Remote Config |
| Live ops | Remote Config + content pipeline | stagioni senza aggiornare l'app |
| QA | device farm (40 dispositivi) + test automatici | il puzzle deve girare a 60fps su un Android da 150€ |

**Regola tecnica.** Tutto ciò che è bilanciamento sta in **dati**, non in
codice: stagioni, soglie, prezzi, frequenza rewarded. Se per cambiare un prezzo
serve una build, il gioco non è live-ops-ready.

---

## 8. Produzione: quattro fasi, tre gate

### F0 — Prototipo giocabile (2 settimane, costo quasi zero)
Obiettivo: rispondere a **una** domanda — la gelatina fa "ooh" e viene voglia di
rigiocare?
- core loop con fisica soffice, 4 colori, fusione, sconfitta
- 3 suoni provvisori (bloop, incastro, esplosione)
- 20 tester via link, questionario da 4 domande, video delle sessioni
- **uscita**: gate "one more run" ≥ 60%

### F1 — Vertical slice (8 settimane, team 4–6)
Obiettivo: dimostrare che il gioco è **bello e vendibile**, non solo divertente.
- arte finale di 1 stagione, 6 barattoli illustrati, audio registrato
- meta minimo: collezione + laboratorio con 3 upgrade
- tutorial senza testo (si impara giocando)
- playable ad giocabile in 15 secondi
- **uscita**: 3 clip TikTok da 10k view organiche, CPI playable < $1,50

### F2 — MVP e soft launch (16 settimane, team 9–12)
Obiettivo: numeri veri su un mercato piccolo (Italia, Spagna, Polonia, Canada).
- 60 barattoli, 12 ricette, 1 stagione completa, pass
- rewarded ads, IAP, salvataggio cloud, localizzazione in 6 lingue
- telemetria completa e dashboard
- **uscita**: gate D1/D7/D30 e ARPDAU del punto 5

### F3 — Scale e live ops (continuo)
- 6 settimane per stagione, 2 eventi collaterali, 1 collaborazione
- UA su 3 mercati, poi espansione; creatività rifatte ogni 2 settimane
- roadmap social: 1 clip/giorno, 30 creator al mese

**Budget indicativo** (stime, da validare con fornitori): F0 sotto 5k€; F1
120–200k€; F2 600k–1,1M€; F3 dipende dall'UA, che è la voce vera (si scala solo
se il payback a 90 giorni è sotto il 100%).

---

## 9. Rischi

| Rischio | Probabilità | Mitigazione |
|---|---|---|
| Il CPI continua a salire e il payback non torna | alta | organico prima dei soldi: si compra traffico solo dopo D7 ≥ 20% |
| La fisica soffice costa troppo in performance | media | prototipo web prima, budget di frame deciso a F1 |
| Saturazione del puzzle | media | il differenziale è il *feel*, non le meccaniche: si investe in audio e animazione |
| Dipendenza dall'algoritmo TikTok | alta | 3 account + creator seeding + ads con le stesse clip |
| Scope creep "AAA" | altissima | i gate del punto 5: niente budget senza numeri |
| Collezione costosa (60 illustrazioni) | media | 6 a F1, 24 a F2, il resto a stagioni |

---

## 10. I prossimi 10 giorni (quello che possiamo fare noi)

| Giorno | Cosa | Fatto quando |
|---|---|---|
| 1–2 | prototipo del core: barattolo, caduta, fusione, sconfitta | si gioca da un link |
| 3 | fisica soffice e 3 suoni | la gelatina rimbalza e fa rumore |
| 4 | "rigioca" istantaneo, punteggio, seed giornaliero | due partite di fila senza attrito |
| 5 | pagina di raccolta feedback + video delle sessioni | 20 tester reclutati |
| 6–7 | 3 storyboard di clip da 15 secondi (hook, fail, speedrun) | si possono girare |
| 8 | playable ad mock (15 secondi giocabili) | si apre in una pagina web |
| 9 | analisi dei test, numeri del gate | decisione scritta: si va a F1 o si cambia concept |
| 10 | se si va: brief artisti + listino fornitori | preventivo F1 |

---

## 11. Cosa riusiamo di *Caramelle*

Il gioco che abbiamo già in casa non è da buttare: è l'infrastruttura.

- **motore match-3 e generatore di livelli** (`engine.js`, `livelli.js`): base
  per il puzzle a griglia, se il prototipo di *Marmellata* non convince, si
  torna su questa strada con zero costo
- **salvataggio, vite, medaglie, statistiche**: il meta è già scritto e testato
- **PWA e service worker**: distribuzione immediata per i test con i 20 tester
- **la suite di test** (129 verifiche, end-to-end in Chrome): è il modo per non
  rompere niente mentre si prototipa veloce
- **la lezione più utile**: il "feel" (caramelle lucide, polvere, scoppio) è
  ciò che ha cambiato il gioco dal primo all'ultimo screenshot. In *Marmellata*
  quella parte è il prodotto, non la rifinitura.

---

## 11. Stato di avanzamento (aggiornato)

Tutto ciò che si può fare in codice è fatto e online:
<https://vlrrossi1-coder.github.io/caramelle-step/marmellata/>

| Fase | Cosa | Stato |
|---|---|---|
| F0 prototipo | core loop, fisica soffice, fusioni, sconfitta | ✅ fatto e online |
| F0 feel | molle per gelatina, schiacciamento sugli urti, hit-stop sulle catene | ✅ fatto |
| F0 clip | ultimi 12 secondi esportabili in `.webm` | ✅ fatto, versione grezza |
| F1 meta | 12 barattoli, 3 migliorie a 3 livelli, 3 missioni, monete, salvataggi | ✅ fatto |
| F1 arte | 12 vasetti illustrati in SVG generati da seme + vetrina del prossimo barattolo | ✅ fatto in codice (versione procedurale) |
| F1 audio | due voci sintetizzate, rumore filtrato sugli urti, suoni di moneta e fusioni | ✅ fatto in codice (materico, non registrato) |
| F1 sfida | seme del giorno condiviso, record locale | ✅ fatto (manca la classifica online) |
| F1 PWA | manifest, service worker, icona | ✅ fatto |
| F1 playable ad | `playable.html`: 15 secondi, riusa il motore, CTA finale | ✅ fatto |
| F2 analytics | schermata dati: avvii, partite, rigiocate, acquisti, clip, durata, punteggio | ✅ fatto in locale (JSON esportabile) |
| F2 test 20 persone | `prova.html`: legge i dati, chiede voglia di rigiocare, feel, chiarezza | ✅ pronto da mandare |
| F1 dipinti a mano | illustrazioni dipinte, sfondi stagionali, personaggi | ⛔ richiede un illustratore |
| F1 audio in studio | gelatina vera, vetro, cucchiai | ⛔ richiede un sound designer |
| F2 soft launch | remote config, 6 lingue, 40 dispositivi, analytics su server | ⛔ richiede infrastruttura e QA |
| F3 scale | UA, stagioni, creator | ⛔ richiede budget |

**Gate F0.** Il test con 20 persone si può fare adesso: si manda il link di
`prova.html`, che a fine sessione tira fuori i numeri veri (partite, rigiocate,
durata) insieme alle risposte. La soglia resta **"one more run" ≥ 60%**.

**Cosa il codice misura da solo**: avvii, partite, partite finite, rigiocate,
acquisti, clip salvate, durata media, punteggio mediano. Nella schermata dati
c'è il pulsante che copia o scarica il JSON; `prova.html` lo impacchetta con il
questionario. Per i 20 tester basta questo, senza server.

**Il prossimo passo umano**, in ordine: mandare il link a 20 persone, guardare
dove si arrendono, poi 3 storyboard di clip, poi un illustratore per alzare il
tetto dell'arte.

## Fonti

- Gamigion — benchmark sui top 50 puzzle: https://www.gamigion.com/benchmarks-from-the-top-50-mobile-puzzle-games/
- GameAnalytics — 2026 Mobile & PC Gaming Benchmarks: https://www.gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks
- Adjust / GameBiz — benchmark UA e retention 2026: https://www.gamebizconsulting.com/blog/mobile-game-user-acquisition-stats-trends-2026
- BriefGlance — Block Blast, il puzzle più scaricato del 2025: https://briefglance.com/articles/block-blast-how-simplicity-conquered-the-global-mobile-game-charts
- Deconstructor of Fun — il playbook post-Block Blast: https://www.deconstructoroffun.com/blog/2026/1/19/from-tetris-to-block-blast-why-block-puzzles-never-stop-printing
- AppSamurai — monetization playbook casual e ibrido-casual: https://appsamurai.com/playbooks/monetization-playbook/
- Game Growth Advisor — modelli F2P a confronto: https://gamegrowthadvisor.com/blog/2026-04-02-f2p-monetization-models-comparison-2026/
- Game Growth Advisor — CPI per genere e mercato: https://gamegrowthadvisor.com/blog/2026-03-17-user-acquisition-cpi-benchmarks-2026/
- Liftoff — 2025 Casual Gaming Apps Report: https://liftoff.ai/2025-casual-gaming-apps-report/
- TokPortal — strategia TikTok organica per giochi: https://www.tokportal.com/verticals/tiktok-organic-strategy-mobile-games
- SuperScale — strategie virali che convertono: https://superscale.ai/learn/gaming-app-marketing-viral-strategies-that-convert/
