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
      s: 'P = I² · R = 2² × 47 = 188 W. Con 47 Ω e 2 A serve una resistenza di potenza.' }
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
    "Ho insegnato al pavimento a camminare. Adesso va lui a prendere il pane."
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
