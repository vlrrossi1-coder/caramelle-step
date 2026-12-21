/* =====================================================================
 *  lingua.js — due lingue, italiano e inglese, senza build step.
 *  Non si riscrive il gioco: si traducono le frasi che si vedono, per testo
 *  intero, e si tiene la scelta in localStorage.
 * ===================================================================== */
window.Lingua = (function () {
  'use strict';

  var CHIAVE = 'caramelle-lingua';
  var attuale = 'it';

  var DIZ = {
    // testata e mappa
    'Caramelle': 'Caramelle',
    '1000 livelli': '1000 levels',
    'Statistiche e medaglie': 'Stats and medals',
    'Sfida di oggi': "Today's challenge",
    'La fabbrica': 'The factory',
    'Il bosco di zucchero': 'The sugar wood',
    'La spiaggia di caramello': 'Caramel beach',
    'La montagna di panna': 'The cream mountain',
    'Il lago di sciroppo': 'The syrup lake',
    'Il mercato dei dolci': 'The sweets market',
    'Il treno di zucchero': 'The sugar train',
    'La biblioteca': 'The library',
    'Il parco': 'The park',
    'La festa': 'The party',
    'Tappa precedente': 'Previous chapter',
    'Tappa successiva': 'Next chapter',
    'Gioca': 'Play',

    // hud
    'mosse': 'moves',
    'Punti': 'Points',
    'Gelatina': 'Jelly',
    'Raccogli': 'Collect',
    'Mappa': 'Map',
    'Suoni': 'Sound',
    'Ricomincia': 'Restart',
    'Attiva o disattiva i suoni': 'Sound on or off',
    'Apri il banco di prova': 'Open the test bench',
    'Banco di prova: supera le prove e guadagna una vita':
      'Test bench: pass the questions and earn a life',

    // quaderno
    'Il quaderno': 'The notebook',
    'Medaglie': 'Medals',
    'X': 'X',
    'Chiudi': 'Close',
    'Numeri del gioco': 'Game numbers',
    'Copia i dati': 'Copy the data',
    'Copiato': 'Copied',
    'Livelli vinti': 'Levels won',
    'Partite giocate': 'Games played',
    'Stelle raccolte': 'Stars collected',
    'Vite guadagnate': 'Lives earned',
    'Prove superate': 'Tests passed',
    'Vignette viste': 'Comics seen',
    'Partite avviate': 'Games started',
    'Portate a termine': 'Finished',
    'Vinte': 'Won',
    'Abbandonate': 'Abandoned',
    'Durata media': 'Average length',
    'Livello più giocato': 'Most played level',

    // pannello finale
    'Livello completato!': 'Level complete!',
    'Continua': 'Continue',
    'Torna alla mappa': 'Back to the map',
    'Mancava poco…': 'So close…',
    'Riprova': 'Try again',

    // tutorial
    'Come si gioca': 'How to play',
    'Ho capito': 'Got it',

    // sfida
    'serie': 'streak',
    'livello': 'level'
  };

  /* frasi che cambiano numero: si traducono per forma, non per elenco */
  var REGOLE = [
    [/^Livelli (\d+) – (\d+) di (\d+)$/, 'Levels $1 – $2 of $3', 'Livelli $1 – $2 di $3'],
    [/^Livello (\d+)$/, 'Level $1', 'Livello $1'],
    [/^Gioca il livello (\d+)$/, 'Play level $1', 'Gioca il livello $1'],
    [/^serie (\d+) · livello (\d+)$/, 'streak $1 · level $2', 'serie $1 · livello $2'],
    [/^(\d+) mosse$/, '$1 moves', '$1 mosse']
  ];

  function carica() {
    try {
      var v = localStorage.getItem(CHIAVE);
      attuale = v === 'en' ? 'en' : 'it';
    } catch (e) { attuale = 'it'; }
    document.documentElement.lang = attuale;
  }

  function salva() {
    try { localStorage.setItem(CHIAVE, attuale); } catch (e) { /* niente */ }
  }

  function traduci(testo) {
    if (attuale === 'it') { return null; }
    var pulito = testo.trim();
    if (!pulito) { return null; }
    if (Object.prototype.hasOwnProperty.call(DIZ, pulito)) {
      return DIZ[pulito];
    }
    for (var i = 0; i < REGOLE.length; i++) {
      var m = pulito.match(REGOLE[i][0]);
      if (m) { return m[0].replace(REGOLE[i][0], REGOLE[i][1]); }
    }
    return null;
  }

  /* torna all'italiano una frase già tradotta (per il cambio al volo) */
  function ritraduci(testo) {
    var pulito = testo.trim();
    var chiavi = Object.keys(DIZ);
    for (var i = 0; i < chiavi.length; i++) {
      if (DIZ[chiavi[i]] === pulito) { return chiavi[i]; }
    }
    for (var k = 0; k < REGOLE.length; k++) {
      var m = pulito.match(REGOLE[k][1].replace(/\$(\d)/g, '(.+)'));
      if (m) {
        var orig = REGOLE[k][2];
        return orig.replace(/\$(\d)/g, function (_, n) { return m[Number(n)]; });
      }
    }
    return null;
  }

  function applicaNodo(nodo) {
    if (!nodo || nodo.nodeType !== 3) { return; }
    var padre = nodo.parentElement;
    if (!padre) { return; }
    if (/^(SCRIPT|STYLE|OPTION)$/.test(padre.tagName)) { return; }
    var attualeTesto = nodo.nodeValue;
    var tradotto = traduci(attualeTesto);
    if (tradotto !== null) {
      nodo.nodeValue = attualeTesto.replace(attualeTesto.trim(), tradotto);
      return;
    }
    if (attuale === 'it') {
      var indietro = ritraduci(attualeTesto);
      if (indietro !== null) {
        nodo.nodeValue = attualeTesto.replace(attualeTesto.trim(), indietro);
      }
    }
  }

  function applicaAttributi(el) {
    ['title', 'aria-label', 'placeholder', 'alt'].forEach(function (attr) {
      var v = el.getAttribute && el.getAttribute(attr);
      if (!v) { return; }
      var tradotto = traduci(v);
      if (tradotto !== null) { el.setAttribute(attr, tradotto); return; }
      if (attuale === 'it') {
        var indietro = ritraduci(v);
        if (indietro !== null) { el.setAttribute(attr, indietro); }
      }
    });
  }

  /** Traduce tutto quello che c'è adesso nella pagina. */
  function applica() {
    var radice = document.body;
    if (!radice) { return; }
    var cammino = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT, null);
    var nodo;
    while ((nodo = cammino.nextNode())) { applicaNodo(nodo); }
    var tutti = radice.querySelectorAll('[title], [aria-label], [placeholder], [alt]');
    for (var i = 0; i < tutti.length; i++) { applicaAttributi(tutti[i]); }
  }

  function cambia() {
    attuale = attuale === 'it' ? 'en' : 'it';
    document.documentElement.lang = attuale;
    salva();
    applica();
    return attuale;
  }

  carica();

  return {
    CHIAVE: CHIAVE,
    attuale: function () { return attuale; },
    cambia: cambia,
    applica: applica,
    traduci: traduci,
    DIZ: DIZ
  };
})();
