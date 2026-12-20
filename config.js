/* =====================================================================
 *  config.js — le cose che si possono cambiare
 * ===================================================================== */
window.GAME_CONFIG = {

  titolo: 'Caramelle',
  sottotitolo: '1000 livelli',

  righe: 9,
  colonne: 9,

  /* ---------------------------------------------------------------------
   * I PEZZI. Ogni caramella è un colore più un simbolo: il colore serve a
   * riconoscerla al volo, il simbolo aiuta chi distingue male i colori.
   * Tieni sempre colori ben diversi tra loro.
   * ------------------------------------------------------------------- */
  caramelle: [
    { id: 'fragola',  nome: 'Fragola',  simbolo: '♥', color: '#ff4d6d', color2: '#c81d47', ink: '#ffffff' },
    { id: 'arancia',  nome: 'Arancia',  simbolo: '●', color: '#ff9f1c', color2: '#c96a00', ink: '#ffffff' },
    { id: 'limone',   nome: 'Limone',   simbolo: '★', color: '#ffe066', color2: '#d4a017', ink: '#7a4a00' },
    { id: 'menta',    nome: 'Menta',    simbolo: '▲', color: '#34d399', color2: '#0f8f63', ink: '#ffffff' },
    { id: 'mirtillo', nome: 'Mirtillo', simbolo: '◆', color: '#4dabf7', color2: '#1668c4', ink: '#ffffff' },
    { id: 'uva',      nome: 'Uva',      simbolo: '✚', color: '#b197fc', color2: '#6f45d6', ink: '#ffffff' }
  ],

  /* ---------------------------------------------------------------------
   * VITE E BANCO DI PROVA
   *   La vita si guadagna superando la sfida di ingegneria.
   *   A ogni vita guadagnata la sfida si allunga: 1 prova, 2, 3, 4, 5...
   *   poi si riparte da 1. Se sbagli, la sfida resta della stessa lunghezza
   *   così puoi riprovare subito.
   *   Una vita vale "mossePerVita" mosse in più quando sei a corto.
   * ------------------------------------------------------------------- */
  vite: {
    iniziali: 1,
    massimo: 5,
    mossePerVita: 5,
    proveMax: 5,
    titolo: 'Banco di prova',
    sottotitolo: 'Elettronica, come ai vecchi tempi'
  },

  /* ---------------------------------------------------------------------
   * LE DOMANDE DEL BANCO DI PROVA
   *   d = domanda, o = opzioni, g = indice della risposta giusta,
   *   s = spiegazione che compare dopo la risposta.
   *   Con tipo: 'resistore' e bande: [colori] disegna il resistore da leggere.
   *   Il gioco pesca a caso, senza ripetere la stessa domanda nella sfida.
   * ------------------------------------------------------------------- */
  domande: [
    { d: 'Un resistore da 220 Ω è attraversato da 50 mA. Quanta tensione c\'è ai suoi capi?',
      o: ['11 V', '4,4 V', '110 V', '0,22 V'], g: 0,
      s: 'Legge di Ohm: V = R · I = 220 Ω × 0,05 A = 11 V.' },

    { tipo: 'resistore', bande: ['#6b3f1d', '#141414', '#c0392b', '#c9a227'],
      d: 'Questo resistore a quattro bande: che valore ha?',
      o: ['100 Ω ± 5%', '1 kΩ ± 5%', '10 kΩ ± 5%', '1 MΩ ± 5%'], g: 1,
      s: 'Marrone 1, nero 0, rosso ×100, oro ±5%. Dunque 10 × 100 = 1 000 Ω = 1 kΩ.' },

    { d: 'Partitore: R1 = 1 kΩ in serie a R2 = 3 kΩ, in ingresso 12 V. Quanti volt su R2?',
      o: ['3 V', '4 V', '9 V', '12 V'], g: 2,
      s: 'V(R2) = 12 · 3/(1+3) = 9 V. La tensione si divide in proporzione alle resistenze.' },

    { d: 'Condensatore da 100 µF in serie a 10 kΩ: qual è la costante di tempo τ?',
      o: ['0,01 s', '0,1 s', '1 s', '10 s'], g: 2,
      s: 'τ = R · C = 10 000 Ω × 0,0001 F = 1 s.' },

    { d: 'Un diodo al silicio in conduzione: quanta tensione cade ai suoi capi?',
      o: ['Circa 0,2 V', 'Circa 0,7 V', 'Circa 5 V', 'Nessuna: è un corto'], g: 1,
      s: 'La giunzione PN al silicio conduce con circa 0,6–0,7 V. Il germanio sta sui 0,2–0,3 V.' },

    { d: 'Operazionale invertente con R1 = 10 kΩ e R2 = 100 kΩ. Quanto vale il guadagno?',
      o: ['+10', '−10', '+11', '−0,1'], g: 1,
      s: 'Av = −R2/R1 = −100 k/10 k = −10. Il segno meno è il ribaltamento di 180°.' },

    { d: 'Una porta NAND: quando porta l\'uscita a 0?',
      o: ['Con un solo ingresso a 1', 'Solo con tutti gli ingressi a 1', 'Con tutti gli ingressi a 0', 'Mai'], g: 1,
      s: 'Il NAND è un AND negato: esce 0 solo quando tutte le entrate sono a 1.' },

    { d: 'Devi misurare una corrente con il multimetro. Come lo colleghi?',
      o: ['In parallelo al carico', 'In serie, aprendo il circuito', 'In parallelo al generatore', 'Senza staccare l\'alimentazione'], g: 1,
      s: 'L\'amperometro ha resistenza quasi nulla: in serie. In parallelo farebbe un cortocircuito.' },

    { d: 'Oscilloscopio su 2 V/div, traccia alta 3 divisioni picco-picco. Quanta tensione leggi?',
      o: ['1,5 V', '3 V', '6 V', '12 V'], g: 2,
      s: '3 divisioni × 2 V/div = 6 V picco-picco.' },

    { d: 'Il teorema di Thevenin sostituisce una rete qualsiasi con…',
      o: ['Una resistenza in parallelo a un generatore di corrente',
          'Un generatore di tensione in serie a una resistenza',
          'Soltanto una resistenza equivalente',
          'Un generatore di corrente in serie a una resistenza'], g: 1,
      s: 'Tensione a vuoto in serie alla resistenza vista dai morsetti: il circuito equivalente.' },

    { d: 'Per trasferire la massima potenza a un carico, la resistenza di carico deve essere…',
      o: ['Molto più grande di quella della sorgente', 'Uguale a quella interna della sorgente',
          'Molto più piccola', 'Zero'], g: 1,
      s: 'Teorema del massimo trasferimento di potenza: R_carico = R_sorgente.' },

    { d: 'Un carico assorbe 2 A a 12 V. Quanta potenza dissipa?',
      o: ['6 W', '14 W', '24 W', '120 W'], g: 2,
      s: 'P = V · I = 12 × 2 = 24 W.' },

    { d: 'Trasformatore: 230 V sul primario con 1 000 spire, 100 spire al secondario. Quanti volt escono?',
      o: ['2,3 V', '23 V', '230 V', '2 300 V'], g: 1,
      s: 'V2 = V1 · N2/N1 = 230 · 100/1000 = 23 V.' },

    { d: 'Ponte di Wheatstone in equilibrio: quale relazione vale?',
      o: ['R1 + R2 = R3 + R4', 'R1/R2 = R3/R4', 'R1/R2 = R4/R3', 'R1 · R2 = R3 · R4'], g: 1,
      s: 'In equilibrio la tensione fra i due punti centrali è zero e vale R1/R2 = R3/R4.' },

    { d: 'Un\'attenuazione di −3 dB sulla potenza significa…',
      o: ['Il doppio della potenza', 'La metà della potenza', 'Un decimo della potenza', 'Nessuna variazione'], g: 1,
      s: '−3 dB corrisponde a metà potenza (e a 0,707 di tensione).' },

    { d: 'Convertitore A/D a 10 bit con fondo scala 5 V: quant\'è la risoluzione?',
      o: ['Circa 0,5 mV', 'Circa 4,9 mV', 'Circa 49 mV', 'Circa 5 V'], g: 1,
      s: '5 V / 2¹⁰ = 5 / 1024 ≈ 4,9 mV per gradino.' },

    { d: 'A che cosa serve il flussante quando si salda a stagno?',
      o: ['A raffreddare la punta', 'A togliere gli ossidi e far bagnare lo stagno',
          'A rendere il filo più rigido', 'A isolare la pista di rame'], g: 1,
      s: 'Il flussante pulisce l\'ossido e abbassa la tensione superficiale: la lega bagna il rame.' },

    { d: 'Che cosa fa l\'interruttore differenziale di casa?',
      o: ['Protegge dal sovraccarico', 'Stacca se parte della corrente finisce a terra',
          'Stabilizza la tensione', 'Misura i consumi'], g: 1,
      s: 'Confronta la corrente che entra con quella che torna: se la differenza supera la soglia, stacca.' },

    { d: 'Un induttore come si comporta con la corrente che lo attraversa?',
      o: ['Si oppone alle variazioni di corrente', 'Si oppone alla tensione',
          'È trasparente alla corrente continua e alternata', 'Rettifica la corrente'], g: 0,
      s: 'L = −L·di/dt: si oppone ai cambi bruschi di corrente, non alla corrente in sé.' },

    { d: 'Due resistori da 100 Ω in parallelo: quanto vale la resistenza equivalente?',
      o: ['200 Ω', '100 Ω', '50 Ω', '25 Ω'], g: 2,
      s: 'In parallelo R = (100 · 100)/(100 + 100) = 50 Ω.' },

    { d: 'Perché si mette sempre una resistenza in serie a un LED?',
      o: ['Per alzare la tensione', 'Per limitare la corrente',
          'Per far cambiare colore', 'Non serve, è una leggenda'], g: 1,
      s: 'Il LED ha una curva tensione-corrente ripidissima: senza limitazione si brucia.' },

    { d: 'Circuito RC in carica: dopo una costante di tempo τ, a che percentuale è arrivato?',
      o: ['Al 37%', 'Al 50%', 'Al 63%', 'Al 99%'], g: 2,
      s: 'Dopo 1τ il condensatore è al 63% della tensione finale; dopo 5τ si considera carico.' },

    { d: 'La potenza reattiva in che unità si misura?',
      o: ['Watt', 'Voltampere reattivi (VAR)', 'Joule', 'Farad'], g: 1,
      s: 'Attiva in watt, reattiva in VAR, apparente in VA.' },

    { d: 'Legge di Kirchhoff delle maglie: che cosa dice?',
      o: ['La somma delle correnti in un nodo è zero',
          'La somma algebrica delle tensioni lungo una maglia chiusa è zero',
          'La resistenza totale è sempre positiva',
          'La potenza entra ed esce sempre uguale'], g: 1,
      s: 'È la conservazione dell\'energia scritta lungo un percorso chiuso.' },

    { d: 'Nel simbolo di un transistor NPN, la freccia sull\'emettitore…',
      o: ['Punta verso l\'interno', 'Punta verso l\'esterno', 'Non c\'è', 'Indica la base'], g: 1,
      s: 'Punta all\'esterno: la convenzione ricorda il verso della corrente che esce.' },

    { d: 'Su un circuito stampato, a che cosa serve il serigrafico (quello stampato in bianco)?',
      o: ['A portare la corrente', 'A indicare i riferimenti dei componenti (R1, C2…)',
          'A schermare i disturbi', 'A tenere fermo il rame'], g: 1,
      s: 'È il riferimento serigrafico: nomi e sagome dei componenti, non un conduttore.' },

    { d: 'Un apparecchio non si accende. Con il tester, che cosa controlli per primo?',
      o: ['La resistenza di ogni componente', 'La tensione di alimentazione ai capi d\'ingresso',
          'La capacità dei condensatori', 'Il verso dei diodi'], g: 1,
      s: 'Prima l\'alimentazione, poi il segnale, poi i componenti: si parte sempre dalla sorgente.' },

    { d: 'Un diodo è un componente lineare?',
      o: ['Sì, come un resistore', 'No: la sua curva I-V non è una retta',
          'Solo in alternata', 'Sì, se la tensione è bassa'], g: 1,
      s: 'La giunzione è fortemente non lineare (esponenziale): per questo si parla di linearizzazione.' },

    { d: 'Due condensatori da 10 µF in serie: quanto vale il totale?',
      o: ['20 µF', '10 µF', '5 µF', '2,5 µF'], g: 2,
      s: 'In serie i condensatori si combinano come le resistenze in parallelo: 5 µF.' },

    { d: 'Un resistore da 47 Ω è attraversato da 2 A. Quanta potenza ci finisce dentro?',
      o: ['23,5 W', '94 W', '188 W', '9,4 W'], g: 2,
      s: 'P = I² · R = 2² × 47 = 188 W. Con 47 Ω e 2 A serve una resistenza di potenza.' },

    { d: 'In un nodo entrano 3 A e ne escono 1,2 A da un ramo. Quanta corrente esce dall\'altro?',
      o: ['1,8 A', '4,2 A', '3 A', '1,2 A'], g: 0,
      s: 'Prima legge di Kirchhoff: quello che entra deve uscire. 3 − 1,2 = 1,8 A.' },

    { d: 'Due resistori da 100 Ω in parallelo: che resistenza vedi ai capi?',
      o: ['200 Ω', '50 Ω', '100 Ω', '25 Ω'], g: 1,
      s: 'In parallelo due valori uguali si dimezzano: 100 / 2 = 50 Ω.' },

    { d: 'Una pila da 9 V ha 1 Ω di resistenza interna. Collegata a 8 Ω, quanti volt arrivano al carico?',
      o: ['9 V', '8 V', '4,5 V', '1 V'], g: 1,
      s: 'I = 9 / (1 + 8) = 1 A. Sul carico V = 8 Ω × 1 A = 8 V: un volt resta dentro la pila.' },

    { d: 'Un elettrodomestico assorbe 10 A a 230 V. Quanta potenza consuma?',
      o: ['23 W', '230 W', '2 300 W', '23 000 W'], g: 2,
      s: 'P = V · I = 230 × 10 = 2 300 W, cioè 2,3 kW.' },

    { d: 'Una stufa da 1 000 W resta accesa 2 ore. Quanta energia consuma?',
      o: ['2 kWh', '1 kWh', '500 Wh', '2 000 kWh'], g: 0,
      s: 'Energia = potenza × tempo = 1 kW × 2 h = 2 kWh.' },

    { d: 'In corrente continua, a regime, come si comporta un condensatore?',
      o: ['Come un corto circuito', 'Come un circuito aperto', 'Come una resistenza', 'Come un generatore'], g: 1,
      s: 'Si carica e poi non passa più corrente: a regime è un circuito aperto.' },

    { d: 'In corrente continua, a regime, come si comporta un induttore ideale?',
      o: ['Come un circuito aperto', 'Come un corto circuito', 'Come un condensatore', 'Blocca tutto'], g: 1,
      s: 'Il campo magnetico è stabile, la tensione indotta è zero: resta solo il filo, cioè un corto.' },

    { d: 'R = 1 kΩ e C = 1 µF. Quanto vale la costante di tempo τ = R · C?',
      o: ['1 µs', '1 ms', '1 s', '1 minuto'], g: 1,
      s: '10³ Ω × 10⁻⁶ F = 10⁻³ s = 1 ms: in quel tempo il condensatore arriva al 63% della carica.' },

    { d: 'Filtro RC passa-basso con R = 1 kΩ e C = 160 nF. Più o meno a che frequenza taglia?',
      o: ['160 Hz', '1 kHz', '10 kHz', '1 MHz'], g: 1,
      s: 'f = 1 / (2πRC) = 1 / (6,28 × 10³ × 160·10⁻⁹) ≈ 1 000 Hz.' },

    { d: 'Quanto cade, più o meno, ai capi di un diodo al silicio in conduzione?',
      o: ['0,2 V', '0,7 V', '1,5 V', '5 V'], g: 1,
      s: 'Circa 0,7 V. Il germanio sta sui 0,3 V, il LED molto di più e dipende dal colore.' },

    { d: 'Da quanti diodi è fatto un ponte raddrizzatore a onda intera?',
      o: ['Uno', 'Due', 'Quattro', 'Sei'], g: 2,
      s: 'Quattro diodi: due conducono nella semionda positiva, due in quella negativa.' },

    { d: 'A che cosa serve un diodo Zener in un alimentatore?',
      o: ['A raddrizzare', 'A stabilizzare la tensione', 'Ad amplificare', 'A filtrare il rumore'], g: 1,
      s: 'Lavora in inversa sulla tensione di breakdown: la tensione resta lì, stabile.' },

    { d: 'Un transistor ha β = 100 e in base entrano 1 mA. Quanta corrente va nel collettore?',
      o: ['1 mA', '10 mA', '100 mA', '1 A'], g: 2,
      s: 'IC = β · IB = 100 × 1 mA = 100 mA.' },

    { d: 'Che cosa comanda un MOSFET rispetto a un transistor bipolare?',
      o: ['La corrente di base', 'La tensione di gate', 'Il campo magnetico', 'La luce'], g: 1,
      s: 'Il MOSFET si pilota in tensione sul gate e in conduzione non assorbe corrente di comando.' },

    { d: 'Una porta AND dà uscita 1 quando…',
      o: ['Almeno un ingresso è 1', 'Tutti gli ingressi sono 1', 'Tutti gli ingressi sono 0', 'Gli ingressi sono diversi'], g: 1,
      s: 'AND = tutte le condizioni vere insieme. Con un solo ingresso a 0 l\'uscita è 0.' },

    { d: 'Perché la porta NAND è detta universale?',
      o: ['Perché è la più veloce', 'Perché con sole NAND costruisci qualsiasi altra porta', 'Perché non si guasta', 'Perché ha tre ingressi'], g: 1,
      s: 'Con le NAND si fanno NOT, AND, OR, NOR: basta combinarla con sé stessa.' },

    { d: 'Secondo De Morgan, NOT (A AND B) è uguale a…',
      o: ['(NOT A) AND (NOT B)', '(NOT A) OR (NOT B)', 'A OR B', 'A AND B'], g: 1,
      s: 'La negazione di un AND diventa un OR delle negazioni: è la regola che semplifica i circuiti.' },

    { d: 'Quanti bit di memoria tiene un flip-flop?',
      o: ['Nessuno', 'Uno', 'Otto', 'Sedici'], g: 1,
      s: 'Un flip-flop tiene un bit, cioè uno stato: è la cella base di ogni memoria.' },

    { d: 'Quanti valori diversi può rappresentare un contatore a 4 bit?',
      o: ['4', '8', '16', '32'], g: 2,
      s: '2⁴ = 16 valori, da 0 a 15.' },

    { d: 'Un amplificatore moltiplica la potenza per 100. Quanti dB sono?',
      o: ['10 dB', '20 dB', '100 dB', '2 dB'], g: 1,
      s: 'dB = 10 · log₁₀(100) = 10 × 2 = 20 dB. Per la tensione sarebbe 20 · log, ma qui è potenza.' },

    { d: 'Una sinusoide ha 10 V di picco. Quanto vale il suo valore efficace?',
      o: ['10 V', '7,07 V', '5 V', '14,1 V'], g: 1,
      s: 'V efficaci = picco / √2 = 10 / 1,414 ≈ 7,07 V. È il valore che segna il tester.' },

    { d: 'A che frequenza arriva la tensione di rete in Italia?',
      o: ['50 Hz', '60 Hz', '100 Hz', '230 Hz'], g: 0,
      s: '50 Hz in Europa, 60 Hz negli Stati Uniti. La tensione di casa è 230 V efficaci.' },

    { d: 'Un trasformatore ha 1 000 spire al primario e 100 al secondario, con 230 V in ingresso. Quanti volt escono?',
      o: ['2,3 V', '23 V', '230 V', '2 300 V'], g: 1,
      s: 'Rapporto 10:1, quindi 230 / 10 = 23 V. Il trasformatore cambia tensione, non frequenza.' },

    { d: 'In un motore in corrente continua, come lo fai girare dall\'altra parte?',
      o: ['Aumentando la tensione', 'Invertendo la tensione di alimentazione', 'Mettendo un condensatore', 'Cambiando le spazzole'], g: 1,
      s: 'Invertendo la polarità si inverte il campo: il motore gira al contrario. Con la tensione cambi solo la velocità.' },

    { d: 'Un PWM al 25% su 5 V: che tensione media ottieni?',
      o: ['5 V', '2,5 V', '1,25 V', '0,25 V'], g: 2,
      s: 'La media è duty × tensione = 0,25 × 5 = 1,25 V. È così che si dimmera un LED.' },

    { d: 'Un ADC a 10 bit su un fondo scala di 5 V: quant\'è il passo minimo?',
      o: ['Circa 5 V', 'Circa 50 mV', 'Circa 4,9 mV', 'Circa 0,5 mV'], g: 2,
      s: '5 V / 1 024 ≈ 4,9 mV: sotto quella differenza il convertitore non distingue.' },

    { d: 'Che cosa fa un operazionale montato a inseguitore (buffer)?',
      o: ['Amplifica di 10', 'Ripete la tensione con impedenza d\'ingresso altissima', 'Inverte il segnale', 'Raddrizza'], g: 1,
      s: 'Guadagno 1, ma non carica la sorgente: serve a separare due stadi.' },

    { d: 'Come si collega un multimetro per misurare la corrente?',
      o: ['In parallelo al carico', 'In serie al carico', 'Ai capi della pila', 'Non importa'], g: 1,
      s: 'In serie: la corrente deve passare dentro lo strumento. In parallelo si misura la tensione.' },

    { d: 'Perché in casa scatta l\'interruttore differenziale (il salvavita)?',
      o: ['Perché c\'è troppo carico', 'Perché parte della corrente va verso terra', 'Perché la tensione è troppo alta', 'Perché manca la messa a terra'], g: 1,
      s: 'Confronta la corrente che entra con quella che torna: se una parte va a terra, taglia in pochi millisecondi.' },

    { d: 'Un resistore da 1 kΩ ha 5 V ai capi. Quanta corrente ci passa dentro?',
      o: ['5 mA', '50 mA', '5 A', '0,5 mA'], g: 0,
      s: 'I = V / R = 5 / 1 000 = 0,005 A = 5 mA.' }
  ],

  /* ---------------------------------------------------------------------
   * LE TAPPE DELLA MAPPA. I 1000 livelli sono generati dal numero: ogni
   * tappa (10 livelli) prende uno di questi nomi, a rotazione.
   * ------------------------------------------------------------------- */
  capitoli: [
    'La fabbrica', 'Il bosco di zucchero', 'La spiaggia di caramello',
    'La montagna di panna', 'Il lago di sciroppo', 'Il mercato dei dolci',
    'Il treno di zucchero', 'La biblioteca', 'Il parco', 'La festa'
  ],

  /* ---------------------------------------------------------------------
   * LE BATTUTE DELLA VIGNETTA. Dopo ogni 3 livelli vinti (3, 6, 9, 12...)
   * esce una tavola a fumetti con una di queste battute, pescate a caso
   * senza ripetersi finché non finiscono. Aggiungine quante vuoi.
   * ------------------------------------------------------------------- */
  battute: [
    "Ho messo la sveglia a cuocere a fuoco lento. Adesso si sveglia lei.",
    "Il frigorifero ha iniziato a correre: dice che era stufo di stare al freddo.",
    "Ho perso l'autobus ieri. Oggi l'ho ritrovato dietro il divano.",
    "Il gatto mi ha chiesto il Wi-Fi. Gli ho dato la password del pesce.",
    "Ho piantato un chiodo in giardino. È nato un armadio.",
    "Mi hanno regalato una scala per scendere. Abito al piano terra.",
    "Ho comprato una bussola che punta sempre al supermercato.",
    "La pianta ha imparato a fischiare. Fischia solo canzoni tristi.",
    "Ho messo il sale nel caffè: adesso il caffè ha le idee più chiare.",
    "Il divano si è iscritto in palestra. Dice che ha le molle.",
    "Il cucchiaio non sa nuotare: per questo la minestra la bevo.",
    "Ho chiesto al pane se aveva fame. Ha risposto: \"sono un po' raffermo\".",
    "Il mio orologio corre così tanto che ieri è arrivato prima di me.",
    "Ho comprato un cuscino che sogna al posto mio. Stanotte ha dormito lui.",
    "Il frigorifero fa il rumore del mare. Dentro ci sono solo due uova.",
    "Ho insegnato al pavimento a camminare. Adesso va lui a prendere il pane.",
    "Ho messo il ventilatore a riposare: adesso soffia solo quando nessuno guarda.",
    "Il mio tostapane fa i toast alla francese. Non sa dov'è la Francia.",
    "Ho comprato un metro da sarto per misurare la pazienza. Ne avevo tre centimetri.",
    "Le forbici si sono separate: ognuna ora taglia per conto suo.",
    "Ho chiesto alla lampadina se era accesa. Ha risposto: 'dipende da te'.",
    "Il rubinetto gocciola in latino. Non capisco niente, ma è molto elegante.",
    "Ho dato da mangiare alla bilancia: adesso pesa più di prima.",
    "La mia ombra è andata in vacanza senza avvisare. Sono rimasto al buio.",
    "Ho messo una virgola nel muro: adesso la stanza respira.",
    "Il pianoforte ha perso l'appetito: suona solo note leggere.",
    "Ho comprato un ombrello per la pioggia di ieri. Non è servito a niente.",
    "Il cuscino ha il mal di testa: dice che ci appoggio pensieri pesanti.",
    "Ho piantato due virgole e sono nate delle parentesi.",
    "Il ventilatore racconta sempre la stessa storia: girare.",
    "Ho chiuso la porta a chiave e la chiave ha chiuso me.",
    "Il mio orologio ha rinunciato alle lancette. Adesso fa solo tic.",
    "Ho messo in ordine alfabetico le patate. Sono molto soddisfatto.",
    "Il telefono ha imparato a sognare. Stanotte ha chiamato un frigorifero.",
    "Ho fatto una passeggiata dentro casa e mi sono perso. Per fortuna ho mangiato.",
    "La farfalla ha scritto al lampione. Il lampione ha risposto: 'ti vedo'.",
    "Ho comprato un cacciavite per avvitare le chiacchiere.",
    "Il mio armadio si veste da solo e poi si chiude dentro.",
    "Ho messo della musica nella scatola dei biscotti: ora i biscotti ballano.",
    "Il ghiaccio mi ha chiesto di abbassare il volume del sole.",
    "Ho misurato la giornata con la riga: è lunga due sbadigli.",
    "Il mio cappello è andato al mercato e ha comprato un altro cappello.",
    "Ho detto al divano di stare fermo. Ha obbedito per tre secondi.",
    "Il microonde cucina solo pensieri: il mio è rimasto a digiuno.",
    "Le mollette del bucato hanno fatto una riunione. Trattasi di appunti.",
    "Ho comprato un libro che parla soltanto del suo indice.",
    "Il mio cucchiaio fa eccezioni: la minestra la scavalca.",
    "La bicicletta ha imparato il francese: dice 'roue' invece di girare.",
    "Il forno ha un segreto che non rivela. Come tutti i forni.",
    "Ho spolverato la polvere: si è arrabbiata ed è andata via."
  ],

  /* ---------------------------------------------------------------------
   * LE MEDAGLIE. Si sbloccano da sole quando il numero raggiunto arriva
   * alla soglia. tipo: 'vinte' livelli vinti, 'stelle' stelle raccolte,
   * 'vite' vite guadagnate al banco, 'prove' prove superate, 'serie' sfida
   * più lunga vinta, 'tavole' vignette viste, 'partite' partite giocate.
   * ------------------------------------------------------------------- */
  medaglie: [
    { id: 'prima',     nome: 'Prima caramella', testo: 'Vinci il primo livello',        tipo: 'vinte',   soglia: 1 },
    { id: 'dieci',     nome: 'Dieci e lode',    testo: 'Vinci 10 livelli',               tipo: 'vinte',   soglia: 10 },
    { id: 'cinquanta', nome: 'Mezzo secolo',    testo: 'Vinci 50 livelli',               tipo: 'vinte',   soglia: 50 },
    { id: 'cento',     nome: 'Centenario',      testo: 'Vinci 100 livelli',              tipo: 'vinte',   soglia: 100 },
    { id: 'stelle50',  nome: 'Stelle sparse',   testo: 'Raccogli 50 stelle',             tipo: 'stelle',  soglia: 50 },
    { id: 'stelle150', nome: 'Cielo pulito',    testo: 'Raccogli 150 stelle',            tipo: 'stelle',  soglia: 150 },
    { id: 'vite10',    nome: 'Officina',        testo: 'Guadagna 10 vite al banco',      tipo: 'vite',    soglia: 10 },
    { id: 'prove30',   nome: 'Vecchio ingegnere', testo: 'Supera 30 prove',              tipo: 'prove',   soglia: 30 },
    { id: 'serie5',    nome: 'Cinque di fila',  testo: 'Vinci la sfida da 5 prove',      tipo: 'serie',   soglia: 5 },
    { id: 'tavole10',  nome: 'Spettatore',      testo: 'Guarda 10 vignette',             tipo: 'tavole',  soglia: 10 }
  ],

  complimenti: [
    'Bravo! 🎉',
    'Che occhio! 👏',
    'Sei un fenomeno! ⭐',
    'Continua così! 🏆',
    'Questa la sapevi! 😄'
  ],

  ritentare: [
    'Ci sei quasi, riprova!',
    'Dai, un altro giro!',
    'Mancava poco!'
  ]
};
