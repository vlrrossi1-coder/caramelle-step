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
    var mosse = Math.round(24 - 5 * t);
    if (n > 20 && rnd() < 0.2) { mosse -= 2; }

    // che tipo di obiettivo
    var tipo = 'punti';
    if (n > 8) {
      var r = rnd();
      if (r < 0.24) { tipo = 'gelatina'; }
      else if (r < 0.58) { tipo = 'raccogli'; }
    }
    if (tipo === 'gelatina') { mosse += 5 + Math.round(3 * t); }

    var perMossa = 130 + 90 * Math.min(1, (n - 1) / 40) + 90 * t;
    var base = mosse * perMossa;

    var obiettivo = { tipo: tipo, quantita: 0, faccia: 0 };
    var gelatina = null;

    if (tipo === 'punti') {
      obiettivo.quantita = arrotonda50(base * 0.85);
    } else if (tipo === 'gelatina') {
      obiettivo.quantita = Math.min(16, Math.round(8 + 8 * t));
      gelatina = macchia(obiettivo.quantita, rnd);
      obiettivo.quantita = gelatina.length;
    } else {
      obiettivo.quantita = Math.min(21, Math.round(7 + 14 * t));
      obiettivo.faccia = Math.floor(rnd() * facce);
    }

    return {
      numero: n,
      capitolo: Math.floor((n - 1) / PER_CAPITOLO),
      facce: facce,
      mosse: mosse,
      obiettivo: obiettivo,
      gelatina: gelatina,
      stelle: [
        arrotonda50(base * 0.85),
        arrotonda50(base * 1.15),
        arrotonda50(base * 1.45)
      ]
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
    TOTALE: TOTALE,
    PER_CAPITOLO: PER_CAPITOLO,
    PER_PAGINA: PER_CAPITOLO,
    genera: genera,
    pagina: pagina,
    livelliDellaPagina: livelliDellaPagina
  };
});
