/* meta.js — barattoli da collezione, migliorie del laboratorio, missioni.
 * Logica pura, senza DOM: si testa in Node e si usa nel gioco.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.MarmellataMeta = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ------------------------------------------------------- barattoli (12) */

  // ognuno si sblocca a una soglia di "punti totali accumulati in carriera"
  var BARATTOLI = [
    { id: 'crema',      nome: 'Crema',           colore: '#ffe0b0', soglia: 0,    etichetta: 'la prima' },
    { id: 'lampone',    nome: 'Lampone',         colore: '#ff6f8d', soglia: 300,  etichetta: 'confettura' },
    { id: 'pistacchio', nome: 'Pistacchio',      colore: '#a8d96b', soglia: 650,  etichetta: 'verde' },
    { id: 'mirtillo',   nome: 'Mirtillo',        colore: '#7b86ef', soglia: 1100,  etichetta: 'blu' },
    { id: 'limone',     nome: 'Limone',          colore: '#ffd75e', soglia: 1600,  etichetta: 'giallo' },
    { id: 'cioccolato', nome: 'Cioccolato',      colore: '#b07446', soglia: 2250, etichetta: 'fondo' },
    { id: 'pesca',      nome: 'Pesca',           colore: '#ffb08a', soglia: 3050, etichetta: 'estate' },
    { id: 'menta',      nome: 'Menta',           colore: '#8ef0d0', soglia: 4000, etichetta: 'fresca' },
    { id: 'vaniglia',   nome: 'Vaniglia',        colore: '#f3e7c8', soglia: 5100, etichetta: 'classica' },
    { id: 'ribes',      nome: 'Ribes',           colore: '#e0577f', soglia: 6400, etichetta: 'acidula' },
    { id: 'ambra',      nome: 'Ambra',           colore: '#ffb347', soglia: 8000, etichetta: 'rara' },
    { id: 'notte',      nome: 'Notte stellata',  colore: '#5b6ee8', soglia: 9900, etichetta: 'di lusso' }
  ];

  /* -------------------------------------------------------- migliorie (3) */

  var MIGLIORIE = [
    {
      id: 'mano',
      nome: 'Mano ferma',
      testo: 'Un po\' più di tempo prima che il barattolo si chiuda.',
      livelli: [0.4, 0.8, 1.2],   // secondi in più alla tolleranza
      costo: [20, 60, 150]
    },
    {
      id: 'generosa',
      nome: 'Gelatina generosa',
      testo: 'Ogni fusione vale un po\' di più.',
      livelli: [0.1, 0.2, 0.35],  // moltiplicatore aggiuntivo
      costo: [25, 70, 170]
    },
    {
      id: 'fortunata',
      nome: 'Vasetto fortunato',
      testo: 'Ogni tanto la gelatina che cade è già grande.',
      livelli: [0.06, 0.12, 0.2], // probabilità
      costo: [30, 80, 200]
    }
  ];

  /* ---------------------------------------------------------- missioni (3) */

  var MISSIONI = [
    { id: 'fusioni10', nome: 'Dieci fusioni', testo: 'Fai 10 fusioni in una partita', tipo: 'fusioni', soglia: 10, monete: 12 },
    { id: 'catena3',   nome: 'Catena da tre', testo: 'Fai una catena da 3 fusioni', tipo: 'catena', soglia: 3, monete: 18 },
    { id: 'punti200',  nome: 'Duecento',     testo: 'Arriva a 200 punti in una partita', tipo: 'punteggio', soglia: 200, monete: 15 }
  ];

  /* ------------------------------------------------------------- utility */

  /* ------------------------------------------------------------ stagioni */

  /* Un barattolo a tempo: cambia ogni lunedì, si sblocca accumulando punti
   * nella settimana e poi sparisce. Serve a dare un motivo per tornare. */
  var STAGIONI = [
    { id: 'zucchero',  nome: 'Zucchero filato', colore: '#f7c8ff' },
    { id: 'cannella',  nome: 'Cannella',        colore: '#e2a06a' },
    { id: 'melograno', nome: 'Melograno',       colore: '#e2536c' },
    { id: 'zenzero',   nome: 'Zenzero',         colore: '#ffe6a7' }
  ];
  var SOGLIA_STAGIONE = 400;
  var GIORNO = 86400000;

  function lunediDi(data) {
    var d = new Date(Date.UTC(
      (data || new Date()).getFullYear(),
      (data || new Date()).getMonth(),
      (data || new Date()).getDate()
    ));
    var giorno = (d.getUTCDay() + 6) % 7;   // lunedì = 0
    d.setUTCDate(d.getUTCDate() - giorno);
    return d;
  }

  function stagioneDi(data) {
    var lunedi = lunediDi(data);
    var chiave = lunedi.toISOString().slice(0, 10);
    var numero = Math.floor(lunedi.getTime() / (7 * GIORNO));
    var s = STAGIONI[Math.abs(numero) % STAGIONI.length];
    return {
      id: s.id,
      nome: s.nome,
      colore: s.colore,
      soglia: SOGLIA_STAGIONE,
      chiave: chiave,
      giorniRimasti: 7 - ((new Date(data || new Date()).getDay() + 6) % 7)
    };
  }

  function puntiStagione(progressi, data) {
    var chiave = stagioneDi(data).chiave;
    var st = progressi && progressi.stagione;
    if (!st || st.chiave !== chiave) { return 0; }
    return st.punti || 0;
  }

  function aggiungiPuntiStagione(progressi, punti, data) {
    var chiave = stagioneDi(data).chiave;
    if (!progressi.stagione || progressi.stagione.chiave !== chiave) {
      progressi.stagione = { chiave: chiave, punti: 0 };
    }
    progressi.stagione.punti += Math.max(0, Math.round(punti || 0));
    return progressi.stagione.punti;
  }

  function stagioneSbloccata(progressi, data) {
    return puntiStagione(progressi, data) >= stagioneDi(data).soglia;
  }

  function statoIniziale() {
    return {
      totali: { partite: 0, punti: 0, fusioni: 0, catene: 0, migliorPunteggio: 0 },
      monete: 0,
      migliorie: { mano: 0, generosa: 0, fortunata: 0 },
      missioni: {},
      barattoli: { crema: true },
      stagione: null,
      visto: false
    };
  }

  function normalizza(dati) {
    var base = statoIniziale();
    if (!dati || typeof dati !== 'object') { return base; }
    base.totali = Object.assign(base.totali, dati.totali || {});
    base.monete = typeof dati.monete === 'number' ? dati.monete : 0;
    base.migliorie = Object.assign(base.migliorie, dati.migliorie || {});
    base.missioni = dati.missioni || {};
    base.barattoli = Object.assign({ crema: true }, dati.barattoli || {});
    base.stagione = dati.stagione && dati.stagione.chiave
      ? { chiave: dati.stagione.chiave, punti: dati.stagione.punti || 0 }
      : null;
    base.visto = !!dati.visto;
    return base;
  }

  // barattoli sbloccati in base ai punti totali
  function barattoliSbloccati(progressi) {
    var punti = (progressi && progressi.totali && progressi.totali.punti) || 0;
    return BARATTOLI.filter(function (b) { return punti >= b.soglia; });
  }

  function barattoloDopo(progressi) {
    var sbloccati = barattoliSbloccati(progressi);
    var ultimo = sbloccati[sbloccati.length - 1] || null;
    var prossimo = BARATTOLI.find(function (b) { return !sbloccati.some(function (s) { return s.id === b.id; }); });
    return { ultimo: ultimo, prossimo: prossimo || null };
  }

  // monete a fine partita: un po' dal punteggio, un po' dalle fusioni
  function guadagnoMonete(punteggio, fusioni) {
    return Math.max(1, Math.round((punteggio || 0) / 8 + (fusioni || 0)));
  }

  function livelloMiglioria(progressi, id) {
    return (progressi && progressi.migliorie && progressi.migliorie[id]) || 0;
  }

  function prossimoCosto(progressi, id) {
    var m = MIGLIORIE.find(function (x) { return x.id === id; });
    if (!m) { return null; }
    var liv = livelloMiglioria(progressi, id);
    if (liv >= m.livelli.length) { return null; }
    return m.costo[liv];
  }

  function compra(progressi, id) {
    var costo = prossimoCosto(progressi, id);
    if (costo === null) { return { fatto: false, motivo: 'al massimo' }; }
    if ((progressi.monete || 0) < costo) { return { fatto: false, motivo: 'monete' }; }
    progressi.monete -= costo;
    progressi.migliorie[id] = livelloMiglioria(progressi, id) + 1;
    return { fatto: true, costo: costo, livello: progressi.migliorie[id] };
  }

  // traduce le migliorie comprate nei numeri che il motore capisce
  function modificatori(progressi) {
    var mano = livelloMiglioria(progressi, 'mano');
    var generosa = livelloMiglioria(progressi, 'generosa');
    var fortunata = livelloMiglioria(progressi, 'fortunata');

    var m = MIGLIORIE[0], g = MIGLIORIE[1], f = MIGLIORIE[2];
    return {
      tolleranza: 1.6 + (mano ? m.livelli[mano - 1] : 0),
      bonusPunti: 1 + (generosa ? g.livelli[generosa - 1] : 0),
      fortuna: fortunata ? f.livelli[fortunata - 1] : 0
    };
  }

  // missioni centrate in questa partita
  function missioniVinte(partita) {
    return MISSIONI.filter(function (m) {
      var v = 0;
      if (m.tipo === 'fusioni') { v = partita.fusioni || 0; }
      if (m.tipo === 'catena') { v = partita.catena || 0; }
      if (m.tipo === 'punteggio') { v = partita.punteggio || 0; }
      return v >= m.soglia;
    });
  }

  function segnaMissioni(progressi, partita) {
    var vinte = missioniVinte(partita);
    var nuove = [];
    var monete = 0;
    vinte.forEach(function (m) {
      if (!progressi.missioni[m.id]) {
        progressi.missioni[m.id] = true;
        nuove.push(m);
        monete += m.monete;
      }
    });
    progressi.monete += monete;
    return { nuove: nuove, monete: monete };
  }

  // registra una partita conclusa e aggiorna i barattoli
  function chiudiPartita(progressi, partita) {
    var ha = barattoliSbloccati(progressi).map(function (b) { return b.id; });

    progressi.totali.partite = (progressi.totali.partite || 0) + 1;
    progressi.totali.punti = (progressi.totali.punti || 0) + (partita.punteggio || 0);
    progressi.totali.fusioni = (progressi.totali.fusioni || 0) + (partita.fusioni || 0);
    if ((partita.catena || 0) > (progressi.totali.catene || 0)) {
      progressi.totali.catene = partita.catena || 0;
    }
    if ((partita.punteggio || 0) > (progressi.totali.migliorPunteggio || 0)) {
      progressi.totali.migliorPunteggio = partita.punteggio || 0;
    }

    var monete = guadagnoMonete(partita.punteggio, partita.fusioni);
    progressi.monete += monete;

    var missioni = segnaMissioni(progressi, partita);

    var ora = barattoliSbloccati(progressi).map(function (b) { return b.id; });
    var nuovi = ora.filter(function (id) { return ha.indexOf(id) === -1; });
    nuovi.forEach(function (id) { progressi.barattoli[id] = true; });

    return {
      monete: monete + missioni.monete,
      missioni: missioni.nuove,
      barattoli: nuovi.map(function (id) {
        return BARATTOLI.find(function (b) { return b.id === id; });
      }),
      prossimo: barattoloDopo(progressi).prossimo
    };
  }

  return {
    BARATTOLI: BARATTOLI,
    MIGLIORIE: MIGLIORIE,
    MISSIONI: MISSIONI,
    statoIniziale: statoIniziale,
    normalizza: normalizza,
    barattoliSbloccati: barattoliSbloccati,
    barattoloDopo: barattoloDopo,
    guadagnoMonete: guadagnoMonete,
    livelloMiglioria: livelloMiglioria,
    prossimoCosto: prossimoCosto,
    compra: compra,
    modificatori: modificatori,
    missioniVinte: missioniVinte,
    segnaMissioni: segnaMissioni,
    chiudiPartita: chiudiPartita,
    STAGIONI: STAGIONI,
    SOGLIA_STAGIONE: SOGLIA_STAGIONE,
    stagioneDi: stagioneDi,
    puntiStagione: puntiStagione,
    aggiungiPuntiStagione: aggiungiPuntiStagione,
    stagioneSbloccata: stagioneSbloccata
  };
});
