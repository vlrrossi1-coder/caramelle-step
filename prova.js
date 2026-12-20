/* =====================================================================
 *  prova.js — il Banco di Prova: supera N domande di ingegneria, vinci 1 vita
 *  A ogni vita guadagnata N cresce (1 → 2 → 3 → 4 → 5 → di nuovo 1).
 * ===================================================================== */
window.Prova = (function () {
  'use strict';

  var CFG = window.GAME_CONFIG;
  var S = window.Suono;
  var DATA = CFG.vite || { proveMax: 5 };
  var DOMANDE = CFG.domande || [];

  var root = null;
  var n = {};
  var callbackVinta = null;
  var callbackChiusa = null;

  var stato = {
    numero: 1,
    indice: 0,
    lista: [],
    risposta: -1,
    attivo: false,
    completata: false
  };

  /* --------------------------------------------------------------- costruzione */

  function crea() {
    root = document.createElement('div');
    root.className = 'banco';
    root.hidden = true;
    root.innerHTML =
      '<div class="banco__box" role="dialog" aria-modal="true">' +
        '<div class="banco__barra">' +
          '<i class="led" id="bp-led"></i>' +
          '<span class="banco__targa">' + (DATA.titolo || 'Banco di prova') + '</span>' +
          '<span class="banco__sub">' + (DATA.sottotitolo || '') + '</span>' +
          '<span class="banco__serie">PROVA <b id="bp-n">1</b>/<b id="bp-tot">1</b></span>' +
        '</div>' +
        '<div class="banco__seg" id="bp-seg"></div>' +
        '<div class="banco__corpo" id="bp-corpo">' +
          '<p class="banco__domanda" id="bp-domanda"></p>' +
          '<div class="banco__figura" id="bp-figura"></div>' +
          '<div class="banco__opzioni" id="bp-opzioni"></div>' +
          '<div class="banco__esito" id="bp-esito" hidden>' +
            '<p class="banco__verdetto" id="bp-verdetto"></p>' +
            '<p class="banco__spiega" id="bp-spiega"></p>' +
            '<button class="tasto tasto--primario" id="bp-azione" type="button">Avanti</button>' +
          '</div>' +
        '</div>' +
        '<div class="banco__piede">' +
          '<span class="banco__nota" id="bp-nota"></span>' +
          '<button class="tasto" id="bp-chiudi" type="button">Chiudi</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(root);

    ['led', 'n', 'tot', 'seg', 'corpo', 'domanda', 'figura', 'opzioni',
     'esito', 'verdetto', 'spiega', 'azione', 'nota', 'chiudi'].forEach(function (k) {
      n[k] = root.querySelector('#bp-' + k);
    });

    n.chiudi.addEventListener('click', function () { S.tasto(); chiudi(); });
    n.azione.addEventListener('click', function () { avanti(); });
  }

  /* ------------------------------------------------------------------ pesca */

  function pesca(quante) {
    if (!DOMANDE.length) { return []; }
    var pool = DOMANDE.map(function (d, i) { return i; });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    var q = Math.min(quante, pool.length);
    var out = [];
    for (var k = 0; k < q; k++) { out.push(DOMANDE[pool[k]]); }
    return out;
  }

  /* ---------------------------------------------------------------- rendering */

  function disegnaFigura(d) {
    if (d.tipo !== 'resistore' || !d.bande) { return; }
    var bande = d.bande.map(function (c) {
      return '<i style="background:' + c + '"></i>';
    }).join('');
    n.figura.innerHTML =
      '<div class="resistore" aria-label="resistore a quattro bande">' +
        '<span class="resistore__reoforo"></span>' +
        '<div class="resistore__corpo">' + bande + '</div>' +
        '<span class="resistore__reoforo"></span>' +
      '</div>';
  }

  function disegnaSeg() {
    n.seg.innerHTML = '';
    n.seg.style.display = stato.numero <= 1 ? 'none' : '';
    for (var i = 0; i < stato.numero; i++) {
      var s = document.createElement('i');
      if (i < stato.indice || stato.completata) { s.className = 'is-on'; }
      n.seg.appendChild(s);
    }
  }

  function render() {
    var d = stato.lista[stato.indice];
    if (!d) { return; }

    n.n.textContent = String(stato.indice + 1);
    n.tot.textContent = String(stato.numero);
    disegnaSeg();

    n.domanda.textContent = d.d;
    n.figura.innerHTML = '';
    disegnaFigura(d);

    n.opzioni.innerHTML = '';
    d.o.forEach(function (testo, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opzione';
      b.dataset.i = String(i);
      b.innerHTML =
        '<span class="opzione__tasto">' + 'ABCD'.charAt(i) + '</span>' +
        '<span class="opzione__testo">' + testo + '</span>';
      b.addEventListener('click', function () { rispondi(i); });
      n.opzioni.appendChild(b);
    });

    n.esito.hidden = true;
    n.verdetto.className = 'banco__verdetto';
    n.verdetto.textContent = '';
    n.spiega.textContent = '';
    n.nota.textContent = stato.numero === 1
      ? 'Una prova sola: rispondi bene e la vita è tua.'
      : 'Servono tutte e ' + stato.numero + ' le prove giuste per la vita.';
    n.corpo.scrollTop = 0;
  }

  /* ----------------------------------------------------------------- risposta */

  function rispondi(i) {
    if (!stato.attivo || stato.risposta !== -1) { return; }
    var d = stato.lista[stato.indice];
    if (!d) { return; }

    stato.risposta = i;
    var giusta = i === d.g;

    Array.prototype.forEach.call(n.opzioni.children, function (b) {
      var k = Number(b.dataset.i);
      b.disabled = true;
      if (k === d.g) { b.classList.add('is-giusta'); }
      else if (k === i) { b.classList.add('is-sbagliata'); }
    });

    n.esito.hidden = false;
    if (giusta) {
      S.ok();
      n.verdetto.className = 'banco__verdetto is-ok';
      n.verdetto.textContent = '✓ Prova superata';
      n.spiega.textContent = d.s || '';
      n.azione.textContent = (stato.indice + 1 >= stato.lista.length) ? 'Ritira la vita' : 'Avanti →';
      n.azione.dataset.modo = 'avanti';
      n.nota.textContent = 'Bene: ' + (stato.indice + 1) + ' di ' + stato.numero + '.';
    } else {
      S.errore();
      n.verdetto.className = 'banco__verdetto is-ko';
      n.verdetto.textContent = '✕ Prova non superata';
      n.spiega.textContent = 'La risposta giusta era: ' + d.o[d.g] + '. ' + (d.s || '');
      n.azione.textContent = 'Riprova';
      n.azione.dataset.modo = 'riprova';
      n.nota.textContent = 'Nessuna vita questa volta.';
    }
    n.esito.scrollIntoView({ block: 'nearest' });
  }

  function avanti() {
    var modo = n.azione.dataset.modo;
    if (modo === 'chiudi') { S.tasto(); chiudi(); return; }
    if (modo === 'riprova') { S.rele(); ricomincia(); return; }

    S.tasto();
    if (stato.indice + 1 >= stato.lista.length) {
      completa();
    } else {
      stato.indice++;
      stato.risposta = -1;
      render();
    }
  }

  function ricomincia() {
    stato.lista = pesca(stato.numero);
    stato.indice = 0;
    stato.risposta = -1;
    stato.completata = false;
    render();
  }

  /* ------------------------------------------------------------------ finale */

  function completa() {
    stato.completata = true;
    stato.attivo = false;
    S.ok();

    var esito = callbackVinta ? callbackVinta() : null;
    var vite = esito && typeof esito.vite === 'number' ? esito.vite : null;

    n.verdetto.className = 'banco__verdetto is-vinta';
    n.verdetto.textContent = '♥ Vita guadagnata';
    n.spiega.textContent = (vite !== null ? 'Ora hai ' + vite + (vite === 1 ? ' vita' : ' vite') + '. ' : '') +
      'La prossima volta la sfida sarà di ' + (esito && esito.prossimo ? esito.prossimo : stato.numero) +
      (esito && esito.prossimo === 1 ? ' prova' : ' prove') + '.';
    n.azione.textContent = 'Torna alle caramelle';
    n.azione.dataset.modo = 'chiudi';
    n.esito.hidden = false;
    n.esito.scrollIntoView({ block: 'nearest' });
    n.nota.textContent = 'Banco spento.';
    disegnaSeg();
  }

  /* --------------------------------------------------------------- apri/chiudi */

  function apri(numero, cb) {
    if (!root) { crea(); }
    if (!DOMANDE.length) { return false; }

    var oggi = Math.max(1, Math.min(DATA.proveMax || 5, numero || 1));
    stato.numero = oggi;
    stato.lista = pesca(oggi);
    stato.indice = 0;
    stato.risposta = -1;
    stato.completata = false;
    stato.attivo = true;
    callbackVinta = cb && cb.onVinta ? cb.onVinta : null;
    callbackChiusa = cb && cb.onChiusa ? cb.onChiusa : null;

    root.hidden = false;
    S.rele();
    render();
    return true;
  }

  function chiudi() {
    if (!root) { return; }
    root.hidden = true;
    stato.attivo = false;
    var cb = callbackChiusa;
    callbackChiusa = null;
    callbackVinta = null;
    if (cb) { cb(stato.completata); }
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && root && !root.hidden) { chiudi(); }
  });

  return {
    apri: apri,
    chiudi: chiudi,
    /** usato solo dai test automatici */
    stato: function () {
      var d = stato.lista[stato.indice] || {};
      return {
        numero: stato.numero,
        indice: stato.indice,
        giusta: typeof d.g === 'number' ? d.g : -1,
        risposta: stato.risposta,
        attivo: stato.attivo,
        completata: stato.completata,
        aperto: !!(root && !root.hidden)
      };
    }
  };
})();
