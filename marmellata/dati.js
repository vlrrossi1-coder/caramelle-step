/* dati.js — le misurazioni del test, in locale.
 * Niente server: gli eventi stanno in localStorage e si esportano in JSON.
 * Serve per il gate F0: quante partite fa una persona, se rigioca, dove muore.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.MarmellataDati = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CHIAVE = 'marmellata-dati';
  var MAX = 800;

  function leggiTesto(chiave) {
    try { return localStorage.getItem(chiave); } catch (e) { return null; }
  }

  function scriviTesto(chiave, valore) {
    try { localStorage.setItem(chiave, valore); return true; } catch (e) { return false; }
  }

  function carica() {
    var testo = leggiTesto(CHIAVE);
    if (!testo) { return []; }
    try {
      var lista = JSON.parse(testo);
      return Array.isArray(lista) ? lista : [];
    } catch (e) { return []; }
  }

  var eventi = carica();

  function registra(nome, extra) {
    var ev = {
      t: Date.now(),
      e: String(nome || '?'),
      d: extra && typeof extra === 'object' ? extra : null
    };
    eventi.push(ev);
    if (eventi.length > MAX) { eventi = eventi.slice(-MAX); }
    scriviTesto(CHIAVE, JSON.stringify(eventi));
    return ev;
  }

  function elenco() { return eventi.slice(); }

  function azzera() {
    eventi = [];
    scriviTesto(CHIAVE, '[]');
  }

  function mediana(numeri) {
    if (!numeri.length) { return 0; }
    var ordinati = numeri.slice().sort(function (a, b) { return a - b; });
    var mezzo = Math.floor(ordinati.length / 2);
    return ordinati.length % 2
      ? ordinati[mezzo]
      : Math.round((ordinati[mezzo - 1] + ordinati[mezzo]) / 2);
  }

  // il riassunto che serve al gate: partite per sessione, rigiocate, durata
  function riassunto() {
    var avvii = eventi.filter(function (e) { return e.e === 'avvio'; });
    var partite = eventi.filter(function (e) { return e.e === 'partita'; });
    var fini = eventi.filter(function (e) { return e.e === 'fine'; });
    var rigiocate = eventi.filter(function (e) { return e.e === 'rigioca'; });
    var clip = eventi.filter(function (e) { return e.e === 'clip'; });
    var acquisti = eventi.filter(function (e) { return e.e === 'acquisto'; });

    var perSessione = avvii.length ? partite.length / avvii.length : 0;

    var durate = [];
    for (var i = 0; i < fini.length; i++) {
      var d = fini[i].d;
      if (d && typeof d.durata === 'number') { durate.push(d.durata); }
    }

    var punteggi = fini.map(function (f) { return (f.d && f.d.punteggio) || 0; });
    var fusioni = fini.map(function (f) { return (f.d && f.d.fusioni) || 0; });

    return {
      avvii: avvii.length,
      partite: partite.length,
      finite: fini.length,
      rigiocate: rigiocate.length,
      clip: clip.length,
      acquisti: acquisti.length,
      partitePerSessione: Math.round(perSessione * 100) / 100,
      // "un'altra partita senza che glielo si dica": chi ne fa più di una
      tassoRigioca: partite.length > avvii.length
        ? Math.round(((partite.length - avvii.length) / Math.max(1, avvii.length)) * 100) / 100
        : 0,
      durataMedia: durate.length
        ? Math.round(durate.reduce(function (a, b) { return a + b; }, 0) / durate.length)
        : 0,
      punteggioMediano: mediana(punteggi),
      fusioniMediane: mediana(fusioni)
    };
  }

  function esporta() {
    return JSON.stringify({
      versione: 1,
      quando: new Date().toISOString(),
      riassunto: riassunto(),
      eventi: eventi
    }, null, 2);
  }

  return {
    registra: registra,
    elenco: elenco,
    azzera: azzera,
    riassunto: riassunto,
    esporta: esporta
  };
});
