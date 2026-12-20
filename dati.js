/* =====================================================================
 *  dati.js — i numeri del gioco, tenuti in locale.
 *  Niente server, niente cookie: solo un registro di eventi in localStorage
 *  che si può leggere dal quaderno e esportare in JSON.
 * ===================================================================== */
window.Dati = (function () {
  'use strict';

  var CHIAVE = 'caramelle-dati';
  var MAX = 400;
  var eventi = carica();

  function carica() {
    try {
      var grezzo = localStorage.getItem(CHIAVE);
      if (!grezzo) { return []; }
      var lista = JSON.parse(grezzo);
      return Array.isArray(lista) ? lista : [];
    } catch (e) { return []; }
  }

  function scrivi() {
    try { localStorage.setItem(CHIAVE, JSON.stringify(eventi)); } catch (e) { /* pieno o vietato */ }
  }

  /** Registra un evento: { e: 'partita', ... } con il momento dentro. */
  function registra(evento, extra) {
    var ev = { e: evento, t: Date.now() };
    if (extra && typeof extra === 'object') {
      Object.keys(extra).forEach(function (k) { ev[k] = extra[k]; });
    }
    eventi.push(ev);
    if (eventi.length > MAX) { eventi = eventi.slice(-MAX); }
    scrivi();
    return ev;
  }

  function elenco() { return eventi.slice(); }

  function quanti(tipo) {
    return eventi.filter(function (e) { return e.e === tipo; }).length;
  }

  function riassunto() {
    var partite = eventi.filter(function (e) { return e.e === 'partita'; });
    var fini = eventi.filter(function (e) { return e.e === 'fine'; });
    var vinte = fini.filter(function (e) { return e.vinto; }).length;
    var durate = fini.filter(function (e) { return typeof e.durata === 'number'; });
    var somma = durate.reduce(function (n, e) { return n + e.durata; }, 0);
    var perLivello = {};
    partite.forEach(function (e) {
      if (!e.livello) { return; }
      perLivello[e.livello] = (perLivello[e.livello] || 0) + 1;
    });
    var piuGiocato = 0;
    Object.keys(perLivello).forEach(function (k) {
      if (perLivello[k] > (perLivello[piuGiocato] || 0)) { piuGiocato = Number(k); }
    });

    return {
      avvii: quanti('avvio'),
      partite: partite.length,
      finite: fini.length,
      vinte: vinte,
      vintePc: fini.length ? Math.round(vinte / fini.length * 100) : 0,
      abbandoni: Math.max(0, partite.length - fini.length),
      durataMedia: durate.length ? Math.round(somma / durate.length) : 0,
      livelloPiuGiocato: piuGiocato || null,
      eventi: eventi.length
    };
  }

  function esporta() {
    return JSON.stringify({
      gioco: 'Caramelle',
      quando: new Date().toISOString(),
      riassunto: riassunto(),
      eventi: eventi
    }, null, 2);
  }

  function azzera() {
    eventi = [];
    scrivi();
  }

  return {
    CHIAVE: CHIAVE,
    registra: registra,
    elenco: elenco,
    quanti: quanti,
    riassunto: riassunto,
    esporta: esporta,
    azzera: azzera
  };
})();
