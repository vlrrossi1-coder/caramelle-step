/* =====================================================================
 *  livelli.js — i 1000 livelli, generati dal numero.
 *  Stesso numero = stesso livello, sempre. Si può usare in Node per i test.
 * ===================================================================== */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.Livelli = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TOTALE = 1000;
  var PER_CAPITOLO = 10;
  var RIGHE = 9;
  var COLONNE = 9;

  /* PRNG deterministico: lo stesso seme dà sempre la stessa sequenza */
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function arrotonda50(v) { return Math.max(50, Math.round(v / 50) * 50); }

  /* I numeri che decidono quanto è difficile un livello. Stanno qui, in un
   * posto solo, perché il bilanciamento si fa cambiando questi e misurando con
   * `node test/calibra.js`, non a naso. */
  var TARATURA = {
    mosse: 24,              // mosse al primo livello
    mosseInFondo: 6,        // quante se ne tolgono scorrendo i mille livelli
    obiettivoPunti: 1.8,   // quanta parte del punteggio atteso serve per vincere
    puntoPerMossa: 130,     // quanto rende una mossa all'inizio
    puntoCrescita: 90,      // quanto sale nei primi 40 livelli
    puntoFondo: 90,         // quanto sale ancora verso il millesimo
    raccogliBase: 18,
    raccogliCrescita: 4,
    raccogliMax: 23,
    gelatinaBase: 13,
    gelatinaCrescita: 5,
    gelatinaMax: 18,
    gelatinaMosse: 4,
    gelatinaMosseCrescita: 3
  };

  /* Macchia di gelatina: celle contigue, scelte a caso partendo da un seme.
   * Resta dentro l'anello 1..7: le celle sul bordo estremo del tabellone
   * stanno in pochissime combinazioni e diventano quasi impulibili. */
  var BORDO = 1;

  function macchia(quante, rnd) {
    var celle = {};
    var lista = [];
    var r0 = 2 + Math.floor(rnd() * 3);
    var c0 = 2 + Math.floor(rnd() * 3);

    function aggiungi(r, c) {
      var k = r * 100 + c;
      if (celle[k]) { return false; }
      celle[k] = true;
      lista.push([r, c]);
      return true;
    }

    aggiungi(r0, c0);
    var guardia = 0;
    while (lista.length < quante && guardia < 4000) {
      guardia++;
      var base = lista[Math.floor(rnd() * lista.length)];
      var dir = Math.floor(rnd() * 4);
      var r = base[0] + (dir === 0 ? -1 : dir === 1 ? 1 : 0);
      var c = base[1] + (dir === 2 ? -1 : dir === 3 ? 1 : 0);
      if (r < BORDO || c < BORDO || r >= RIGHE - BORDO || c >= COLONNE - BORDO) { continue; }
      aggiungi(r, c);
    }
    return lista;
  }

  /* ------------------------------------------------------------ il livello */

  function genera(n) {
    n = Math.max(1, Math.min(TOTALE, Math.round(n || 1)));
    var rnd = mulberry32(Math.imul(n, 2654435761) >>> 0);
    var t = (n - 1) / (TOTALE - 1);          // 0 al primo livello, 1 all'ultimo

    // quante facce diverse: si parte con 5, poi quasi sempre 6
    var facce = (n > 12 && rnd() < 0.65) ? 6 : 5;

    // quante mosse: generose all'inizio, più strette alla fine
    var mosse = Math.max(16, Math.round(TARATURA.mosse - TARATURA.mosseInFondo * t));
    if (n > 20 && rnd() < 0.2) { mosse -= 2; }

    // che tipo di obiettivo
    var tipo = 'punti';
    if (n > 8) {
      var r = rnd();
      if (r < 0.24) { tipo = 'gelatina'; }
      else if (r < 0.58) { tipo = 'raccogli'; }
    }
    if (tipo === 'gelatina') {
      mosse += TARATURA.gelatinaMosse + Math.round(TARATURA.gelatinaMosseCrescita * t);
    }

    var perMossa = TARATURA.puntoPerMossa +
      TARATURA.puntoCrescita * Math.min(1, (n - 1) / 40) +
      TARATURA.puntoFondo * t;
    var base = mosse * perMossa;

    /* i primi dieci livelli sono il tutorial: chiedono meno, e si stringono
     * piano piano fino alla difficoltà piena */
    var rampa = n <= 10 ? 0.55 + 0.45 * ((n - 1) / 9) : 1;

    var obiettivo = { tipo: tipo, quantita: 0, faccia: 0 };
    var gelatina = null;

    if (tipo === 'punti') {
      obiettivo.quantita = arrotonda50(base * TARATURA.obiettivoPunti * rampa);
    } else if (tipo === 'gelatina') {
      obiettivo.quantita = Math.min(TARATURA.gelatinaMax,
        Math.round(TARATURA.gelatinaBase + TARATURA.gelatinaCrescita * t));
      gelatina = macchia(obiettivo.quantita, rnd);
      obiettivo.quantita = gelatina.length;
    } else {
      obiettivo.quantita = Math.min(TARATURA.raccogliMax,
        Math.round(TARATURA.raccogliBase + TARATURA.raccogliCrescita * t));
      obiettivo.faccia = Math.floor(rnd() * facce);
    }

    /* ogni dieci livelli c'è un boss: chiede di più e dà tre mosse in più */
    var boss = n % 10 === 0;
    if (boss) {
      mosse = Math.min(30, mosse + 3);
      if (tipo === 'punti') {
        obiettivo.quantita = arrotonda50(obiettivo.quantita * 1.3);
      } else if (tipo === 'raccogli') {
        obiettivo.quantita = Math.min(25, obiettivo.quantita + 2);
      }
    }

    /* Le stelle si misurano da quello che chiede il livello: la prima è
     * l'obiettivo, la seconda un margine, la terza una partita davvero buona.
     * Per gelatina e raccolta l'obiettivo non è in punti, quindi si parte dal
     * punteggio atteso. */
    var primoGradino = obiettivo.tipo === 'punti' ? obiettivo.quantita : base;
    var stelle = [
      arrotonda50(primoGradino),
      arrotonda50(primoGradino * 1.22),
      arrotonda50(primoGradino * 1.5)
    ];
    if (stelle[0] === stelle[1]) { stelle[1] = stelle[0] + 50; }
    if (stelle[1] === stelle[2]) { stelle[2] = stelle[1] + 50; }

    return {
      numero: n,
      capitolo: Math.floor((n - 1) / PER_CAPITOLO),
      facce: facce,
      mosse: mosse,
      obiettivo: obiettivo,
      boss: boss,
      gelatina: gelatina,
      stelle: stelle
    };
  }

  /* -------------------------------------------------------------- mappa */

  function pagina(n) { return Math.floor((n - 1) / PER_CAPITOLO); }

  function livelliDellaPagina(p) {
    var out = [];
    for (var i = 0; i < PER_CAPITOLO; i++) {
      var n = p * PER_CAPITOLO + i + 1;
      if (n > TOTALE) { break; }
      out.push(n);
    }
    return out;
  }

  return {
    TARATURA: TARATURA,
    TOTALE: TOTALE,
    PER_CAPITOLO: PER_CAPITOLO,
    PER_PAGINA: PER_CAPITOLO,
    genera: genera,
    pagina: pagina,
    livelliDellaPagina: livelliDellaPagina
  };
});
