/* =====================================================================
 *  game.js — mappa dei livelli, partita, obiettivi
 * ===================================================================== */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG;
  var E = window.MatchEngine;
  var S = window.Suono;
  var DATI = window.Dati || { registra: function () {}, riassunto: function () { return {}; }, esporta: function () { return '{}'; } };
  var L = window.Livelli;

  var ROWS = CFG.righe;
  var COLS = CFG.colonne;
  var PEZZI = CFG.caramelle;
  var CAPITOLI = CFG.capitoli || ['Tappa'];
  var TINTE = CFG.tinte || [];
  var SALVATAGGIO = 'caramelle-v1';
  var BONUS_MOSSA = 120;

  /* ------------------------------------------------------------- elementi */

  var elMappa = document.getElementById('schermata-mappa');
  var elGioco = document.getElementById('schermata-gioco');

  var mappaTitolo = document.getElementById('mappa-titolo');
  var mappaSottotitolo = document.getElementById('mappa-sottotitolo');
  var mappaNodi = document.getElementById('mappa-nodi');
  var capitoliFila = document.getElementById('capitoli-fila');
  var tappaNome = document.getElementById('tappa-nome');
  var tappaNum = document.getElementById('tappa-num');
  var tappaPrev = document.getElementById('tappa-prev');
  var tappaNext = document.getElementById('tappa-next');
  var btnGioca = document.getElementById('btn-gioca');

  var boardEl = document.getElementById('board');
  var livelloNomeEl = document.getElementById('level-name');
  var livelloNumEl = document.getElementById('level-num');
  var goalLabel = document.getElementById('goal-label');
  var goalValue = document.getElementById('goal-value');
  var scoreMini = document.getElementById('score');
  var mosseEl = document.getElementById('moves');
  var mosseBox = document.getElementById('moves-box');
  var barFill = document.getElementById('progress-fill');
  var stelleHud = Array.prototype.slice.call(document.querySelectorAll('#stars .star'));

  var overlay = document.getElementById('overlay');
  var cardStars = document.getElementById('card-stars');
  var cardTitle = document.getElementById('card-title');
  var cardMsg = document.getElementById('card-msg');
  var cardScore = document.getElementById('card-score');
  var btnPrimary = document.getElementById('btn-primary');
  var btnSecondary = document.getElementById('btn-secondary');
  var btnTerzo = document.getElementById('btn-terzo');

  var toastEl = document.getElementById('toast');
  var btnAudio = document.getElementById('btn-audio');
  var btnRestart = document.getElementById('btn-restart');
  var btnMappa = document.getElementById('btn-mappa');

  var pulsantiVite = Array.prototype.slice.call(document.querySelectorAll('[data-vite]'));
  var numeriVite = Array.prototype.slice.call(document.querySelectorAll('[data-vite-num]'));

  var vignettaEl = document.getElementById('vignetta');
  var vignettaNum = document.getElementById('vignetta-num');
  var vignettaTesto = document.getElementById('vignetta-testo');
  var btnVignetta = document.getElementById('btn-vignetta');

  var statsPannello = document.getElementById('statistiche');
  var statRighe = document.getElementById('stat-righe');
  var statMedaglie = document.getElementById('stat-medaglie');
  var datiRighe = document.getElementById('dati-righe');
  var btnSfida = document.getElementById('btn-sfida');
  var btnLingua = document.getElementById('btn-lingua');
  var LINGUA = window.Lingua || null;
  var sfidaSerieEl = document.getElementById('sfida-serie');
  var tutorialEl = document.getElementById('tutorial');
  var tutorialOk = document.getElementById('tutorial-ok');
  var btnDati = document.getElementById('btn-dati');
  var btnStat = document.getElementById('btn-stat');
  var btnStatChiudi = document.getElementById('btn-stat-chiudi');

  /* ---------------------------------------------------------------- stato */

  var board = [];
  var elements = new Map();      // id caramella -> nodo DOM

  var livello = null;            // definizione del livello in corso
  var gel = null;                // griglia gelatina (0/1) o null
  var gelTotale = 0;
  var raccolti = 0;
  var punti = 0;
  var mosse = 0;
  var inSfida = false;
  var attesaMossa = null;
  var suggerite = [];

  var cellSize = 56;
  var busy = false;
  var selected = null;

  var progresso = { sbloccato: 1, stelle: {} };
  var tappa = 0;
  var schermata = 'mappa';
  var _ultimoObiettivo = '';

  var vite = 0;
  var prossimaProva = 1;
  var mazzoBattute = [];
  var tavole = 0;

  var stats = { partite: 0, vinte: 0, stelle: 0, vite: 0, prove: 0, serie: 0, tavole: 0 };
  var medagliePrese = {};

  /* -------------------------------------------------------------- utility */

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function toast(testo, forte) {
    toastEl.textContent = testo;
    toastEl.hidden = false;
    toastEl.classList.toggle('is-forte', !!forte);
    toastEl.classList.remove('is-on');
    void toastEl.offsetWidth;
    toastEl.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.hidden = true; }, 950);
  }

  function testaOcoda(lista) {
    if (!lista || !lista.length) { return ''; }
    if (!testaOcoda._i) { testaOcoda._i = 0; }
    var v = lista[testaOcoda._i % lista.length];
    testaOcoda._i++;
    return v;
  }

  function mostraSchermata(nome) {
    schermata = nome;
    elMappa.hidden = nome !== 'mappa';
    elGioco.hidden = nome !== 'gioco';
  }

  /* -------------------------------------------------------------- misura */

  function layout() {
    if (schermata !== 'gioco') { return; }
    var stage = elGioco.querySelector('.stage');
    var w = stage.clientWidth;
    var h = stage.clientHeight;
    var nuova = Math.floor(Math.min(w / COLS, h / ROWS));
    cellSize = Math.max(26, Math.min(64, nuova));
    document.documentElement.style.setProperty('--cell', cellSize + 'px');
    boardEl.style.width = cellSize * COLS + 'px';
    boardEl.style.height = cellSize * ROWS + 'px';

    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var t = board[r] && board[r][c];
        if (!t) { continue; }
        var el = elements.get(t.id);
        if (el) { place(el, r, c, false); }
      }
    }
  }

  function place(el, r, c, anima) {
    if (!anima) { el.style.transition = 'none'; }
    el.style.transform = 'translate(' + (c * cellSize) + 'px,' + (r * cellSize) + 'px)';
    if (!anima) {
      void el.offsetWidth;
      el.style.transition = '';
    }
  }

  /* ---------------------------------------------------------------- render */

  function creaTileEl(tile) {
    var p = PEZZI[tile.face];
    var el = document.createElement('div');
    el.className = 'tile';
    el.dataset.id = tile.id;
    el.dataset.pezzo = tile.face;
    el.style.setProperty('--face', p.color);
    el.style.setProperty('--face2', p.color2 || p.color);
    el.style.setProperty('--ink', p.ink || '#ffffff');
    if (tile.special === 'row') { el.classList.add('tile--row'); }
    if (tile.special === 'col') { el.classList.add('tile--col'); }
    if (tile.special === 'bomb') { el.classList.add('tile--bomb'); }

    var inner = document.createElement('div');
    inner.className = 'tile__inner';

    var simbolo = document.createElement('span');
    simbolo.className = 'tile__simbolo';
    simbolo.textContent = p.simbolo;
    inner.appendChild(simbolo);

    el.appendChild(inner);
    return el;
  }

  function renderAll(spawnMap, quieto) {
    var visti = new Set();
    var r, c;

    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        var t = board[r][c];
        if (!t) { continue; }
        visti.add(t.id);
        var el = elements.get(t.id);
        if (!el) {
          el = creaTileEl(t);
          elements.set(t.id, el);
          boardEl.appendChild(el);
          var partenza = spawnMap && spawnMap.has(t.id) ? spawnMap.get(t.id) : r;
          place(el, partenza, c, false);
          place(el, r, c, true);
          if (!quieto) { el.classList.add('is-new'); }
        } else {
          place(el, r, c, true);
        }
        el.classList.toggle('is-gel', !!(gel && gel[r][c]));
      }
    }

    elements.forEach(function (el, id) {
      if (!visti.has(id)) {
        el.remove();
        elements.delete(id);
      }
    });

    if (selected) { evidenzia(selected[0], selected[1], true); }
  }

  function evidenzia(r, c, on) {
    var t = board[r] && board[r][c];
    if (!t) { return; }
    var el = elements.get(t.id);
    if (el) { el.classList.toggle('is-selected', !!on); }
  }

  function setSelected(p) {
    if (selected) { evidenzia(selected[0], selected[1], false); }
    selected = p;
    if (p) { evidenzia(p[0], p[1], true); }
  }

  /* ------------------------------------------------------------------ hud */

  function calcolaStelle() {
    var st = livello.stelle;
    var n = 0;
    if (punti >= st[2]) { n = 3; }
    else if (punti >= st[1]) { n = 2; }
    else if (punti >= st[0]) { n = 1; }
    return n;
  }

  function scriviObiettivo(etichetta, valoreHtml) {
    goalLabel.textContent = etichetta;
    if (valoreHtml !== _ultimoObiettivo) {
      goalValue.innerHTML = valoreHtml;
      _ultimoObiettivo = valoreHtml;
    }
  }

  function aggiornaHud() {
    if (!livello) { return; }
    var o = livello.obiettivo;
    var quota = 0;
    var etichetta = 'Punti';
    var valore = '0';

    livelloNumEl.textContent = String(livello.numero);
    livelloNomeEl.textContent = (livello.boss ? 'Boss · ' : '') +
      (CAPITOLI[livello.capitolo % CAPITOLI.length] || ('Tappa ' + (livello.capitolo + 1)));

    mosseEl.textContent = String(Math.max(0, mosse));
    mosseBox.classList.toggle('is-low', mosse <= 5);

    if (o.tipo === 'punti') {
      etichetta = T('Punti');
      valore = punti.toLocaleString('it-IT') + ' / ' +
        o.quantita.toLocaleString('it-IT');
      quota = o.quantita ? punti / o.quantita : 0;
      scoreMini.hidden = true;
    } else if (o.tipo === 'gelatina') {
      var puliti = gelTotale - E.contaGelatina(gel);
      etichetta = T('Gelatina');
      valore = puliti + '/' + gelTotale;
      quota = gelTotale ? puliti / gelTotale : 1;
      scoreMini.hidden = false;
    } else {
      var p = PEZZI[o.faccia];
      etichetta = T('Raccogli');
      valore = '<span class="goal__simbolo" style="color:' + p.color + '">' +
        p.simbolo + '</span> ' + raccolti + '/' + o.quantita;
      quota = o.quantita ? raccolti / o.quantita : 0;
      scoreMini.hidden = false;
    }

    scriviObiettivo(etichetta, valore);
    barFill.style.width = (Math.min(1, Math.max(0, quota)) * 100).toFixed(1) + '%';
    scoreMini.textContent = punti.toLocaleString('it-IT');

    var stelle = calcolaStelle();
    stelleHud.forEach(function (s, i) { s.classList.toggle('is-on', i < stelle); });
  }

  /* --------------------------------------------------------------- obiettivo */

  function obiettivoRaggiunto() {
    if (!livello) { return false; }
    var o = livello.obiettivo;
    if (o.tipo === 'punti') { return punti >= o.quantita; }
    if (o.tipo === 'gelatina') { return E.contaGelatina(gel) === 0; }
    return raccolti >= o.quantita;
  }

  function descriviObiettivo() {
    var o = livello.obiettivo;
    if (o.tipo === 'punti') { return 'Punti ' + o.quantita.toLocaleString('it-IT'); }
    if (o.tipo === 'gelatina') { return 'Gelatina ' + gelTotale; }
    return 'Raccogli ' + o.quantita + ' ' + PEZZI[o.faccia].nome;
  }

  /* ---------------------------------------------------------------- livelli */

  function iniziaLivello(n, opzioni) {
    inSfida = !!(opzioni && opzioni.sfida);
    n = Math.max(1, Math.min(L.TOTALE, Math.round(n)));
    livello = L.genera(n);
    punti = 0;
    mosse = livello.mosse + ((opzioni && opzioni.bonusMosse) || 0);
    raccolti = 0;
    gel = livello.gelatina ? E.creaGelatina(livello.gelatina, ROWS, COLS) : null;
    gelTotale = livello.gelatina ? livello.gelatina.length : 0;

    board = E.createBoard(ROWS, COLS, livello.facce, Math.random);
    elements.forEach(function (el) { el.remove(); });
    elements.clear();
    selected = null;
    busy = false;
    overlay.hidden = true;
    _ultimoObiettivo = '';

    DATI.registra('partita', { livello: n });
    if (S.ambient) { S.ambient(false); }
    mostraSchermata('gioco');
    mostraTutorial();
    programmaSuggerimento();
    layout();
    renderAll(null, true);
    aggiornaHud();
  }

  /* --------------------------------------------------------------- stelle */

  var STELLA_PIENA = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 3.3l2.75 5.6 6.15.9-4.45 4.35 1.05 6.15L12 17.4l-5.5 2.9 ' +
    '1.05-6.15L3.1 9.8l6.15-.9z" fill="currentColor"/></svg>';

  var STELLA_VUOTA = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 3.3l2.75 5.6 6.15.9-4.45 4.35 1.05 6.15L12 17.4l-5.5 2.9 ' +
    '1.05-6.15L3.1 9.8l6.15-.9z" fill="none" stroke="currentColor" stroke-width="1.6" ' +
    'stroke-linejoin="round"/></svg>';

  /* ------------------------------------------------------- polvere di zucchero */

  function polvere(r, c, colore) {
    for (var i = 0; i < 4; i++) {
      var p = document.createElement('i');
      p.className = 'polvere';
      var ang = (i / 4) * Math.PI * 2 + Math.random() * 0.7;
      var dist = cellSize * (0.5 + Math.random() * 0.55);
      p.style.left = (c * cellSize + cellSize / 2) + 'px';
      p.style.top = (r * cellSize + cellSize / 2) + 'px';
      p.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      p.style.setProperty('--dy', (Math.sin(ang) * dist + cellSize * 0.3).toFixed(1) + 'px');
      p.style.background = colore;
      boardEl.appendChild(p);
      setTimeout(function () { p.remove(); }, 540);
    }
  }

  /* la scia: quattro granelli che corrono dal dolcetto verso il vicino,
   * così lo scambio si legge come un movimento e non come un salto */
  function scia(r1, c1, r2, c2, colore) {
    var dr = (r2 - r1) * cellSize;
    var dc = (c2 - c1) * cellSize;
    for (var i = 0; i < 4; i++) {
      var p = document.createElement('i');
      p.className = 'scia';
      p.style.left = (c1 * cellSize + cellSize / 2) + 'px';
      p.style.top = (r1 * cellSize + cellSize / 2) + 'px';
      var sfasamento = 0.18 + Math.random() * 0.22;
      p.style.setProperty('--dx', (dc * sfasamento).toFixed(1) + 'px');
      p.style.setProperty('--dy', (dr * sfasamento).toFixed(1) + 'px');
      p.style.setProperty('--ritardo', (i * 24) + 'ms');
      p.style.background = colore;
      boardEl.appendChild(p);
      setTimeout(function (nodo) { return function () { nodo.remove(); }; }(p), 460);
    }
  }

  function coloreDi(tile) {
    if (!tile) { return '#fff'; }
    var faccia = PEZZI[tile.face % PEZZI.length];
    return faccia ? (faccia.color || '#fff') : '#fff';
  }

  /* ------------------------------------------------------------- cascate */

  async function risolviCascate(primo) {
    var res = primo;
    var cascata = 1;
    var o = livello.obiettivo;

    while (res) {
      punti += res.cells.length * E.BASE_POINTS * cascata;

      res.cells.forEach(function (cell) {
        var t = board[cell[0]][cell[1]];
        if (t && o.tipo === 'raccogli' && t.face === o.faccia) { raccolti++; }
        if (gel && gel[cell[0]][cell[1]]) { gel[cell[0]][cell[1]] = 0; }
        var el = t && elements.get(t.id);
        if (el) { el.classList.add('is-clearing'); }
        if (t) {
          var faccia = CFG.caramelle[t.face % CFG.caramelle.length];
          polvere(cell[0], cell[1], faccia ? faccia.color : '#fff');
        }
      });

      res.spots.forEach(function (s) {
        var t = board[s.r][s.c];
        var el = t && elements.get(t.id);
        if (el) { el.classList.add('is-blessed'); }
      });

      aggiornaHud();
      if (res.spots.length) { S.beep(1050, 0.16, 'triangle', 0.05); }
      if (cascata > 1) { S.cascata(cascata); }
      if (cascata === 3) { toast('Combo ×3', true); }
      if (cascata === 5) { toast('Combo ×5', true); }
      if (cascata >= 7) { toast('Incredibile!', true); }

      await wait(175);

      E.apply(board, res.cells, res.spots);
      var nati = E.collapse(board, livello.facce, Math.random);
      var mappa = new Map();
      nati.forEach(function (s) { mappa.set(s.tile.id, s.startR); });
      renderAll(mappa);
      aggiornaHud();

      await wait(210);
      res = E.resolve(board, { origin: [] });
      cascata++;
    }
  }

  /* -------------------------------------------------------------- un turno */

  async function tentaScambio(r1, c1, r2, c2) {
    if (busy) { return; }
    var a = board[r1][c1];
    var b = board[r2][c2];
    if (!a || !b) { return; }

    busy = true;
    setSelected(null);

    var elA = elements.get(a.id);
    var elB = elements.get(b.id);
    scia(r1, c1, r2, c2, coloreDi(a));
    scia(r2, c2, r1, c1, coloreDi(b));
    if (elA) { elA.classList.add('is-swapping'); }
    if (elB) { elB.classList.add('is-swapping'); }

    board[r1][c1] = b;
    board[r2][c2] = a;
    renderAll(null);

    await wait(205);

    if (elA) { elA.classList.remove('is-swapping'); }
    if (elB) { elB.classList.remove('is-swapping'); }

    var res = E.resolve(board, { origin: [[r2, c2], [r1, c1]] });

    if (!res) {
      board[r1][c1] = a;
      board[r2][c2] = b;
      renderAll(null);
      boardEl.classList.add('is-shaking');
      setTimeout(function () { boardEl.classList.remove('is-shaking'); }, 320);
      [elA, elB].forEach(function (nodo) {
        if (!nodo) { return; }
        nodo.classList.add('is-reject');
        setTimeout(function () { nodo.classList.remove('is-reject'); }, 360);
      });
      S.rifiuto();
      vibra([18, 40, 18]);
      await wait(240);
      busy = false;
      return;
    }

    mosse--;
    aggiornaHud();
    mosseBox.classList.add('is-tick');
    setTimeout(function () { mosseBox.classList.remove('is-tick'); }, 170);
    S.scambio();

    await risolviCascate(res);
    await fineTurno();
    programmaSuggerimento();

    busy = false;
  }

  async function fineTurno() {
    if (obiettivoRaggiunto()) {
      await wait(260);
      vittoria();
      return;
    }

    if (!E.hasMoves(board)) {
      toast('Mescolo le caramelle');
      await wait(280);
      if (!E.reshuffle(board, Math.random)) {
        board = E.createBoard(ROWS, COLS, livello.facce, Math.random);
        elements.forEach(function (el) { el.remove(); });
        elements.clear();
      }
      renderAll(null);
      await wait(320);
    }

    if (mosse <= 0) {
      await wait(220);
      sconfitta();
    }
  }

  /* --------------------------------------------------------- fine livello */

  function mostraCard(opz) {
    cardStars.textContent = '';
    var stelle = opz.stelle || 0;
    for (var i = 0; i < 3; i++) {
      var s = document.createElement('span');
      s.className = 'star' + (i < stelle ? ' is-on' : '');
      s.innerHTML = STELLA_PIENA;
      cardStars.appendChild(s);
      if (i < stelle) {
        (function (nodo, k) {
          setTimeout(function () { nodo.classList.add('is-appear'); }, 120 + k * 140);
        })(s, i);
      }
    }

    cardTitle.textContent = opz.titolo;
    cardMsg.textContent = opz.msg || '';
    cardScore.textContent = opz.dettaglio || '';

    btnPrimary.textContent = opz.primario.testo;
    btnPrimary.onclick = opz.primario.azione;

    if (opz.secondario) {
      btnSecondary.hidden = false;
      btnSecondary.textContent = opz.secondario.testo;
      btnSecondary.onclick = opz.secondario.azione;
    } else {
      btnSecondary.hidden = true;
    }

    btnTerzo.hidden = !opz.terzo;
    if (opz.terzo) {
      btnTerzo.textContent = opz.terzo.testo;
      btnTerzo.onclick = opz.terzo.azione;
    }

    overlay.hidden = false;
  }

  DATI.registra('avvio');

  /* ------------------------------------------------------------- sfida e serie */

  function T(testo) {
    return (LINGUA && LINGUA.traduci(testo)) || testo;
  }

  function applicaLingua() {
    if (LINGUA) { LINGUA.applica(); }
    if (btnLingua) { btnLingua.textContent = LINGUA && LINGUA.attuale() === 'en' ? 'IT' : 'EN'; }
  }

  function giornoChiave() {
    var d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function ieriChiave() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function numeroDelGiorno() {
    var d = new Date();
    var giorni = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return giorni;
  }

  /* Il livello della sfida è lo stesso per tutti oggi, e sta dentro i livelli
   * che hai già sbloccato: così non è mai impossibile. */
  function livelloDellaSfida() {
    var quanti = Math.max(1, Math.min(L.TOTALE, progresso.sbloccato));
    return 1 + (numeroDelGiorno() * 37) % quanti;
  }

  function serieAttuale() {
    var s = progresso.serie || {};
    return typeof s.giorni === 'number' ? s.giorni : 0;
  }

  function segnaSfida() {
    var oggi = giornoChiave();
    var s = progresso.serie || { ultimo: '', giorni: 0 };
    if (s.ultimo === oggi) { return serieAttuale(); }
    s.giorni = s.ultimo === ieriChiave() ? (s.giorni || 0) + 1 : 1;
    s.ultimo = oggi;
    progresso.serie = s;
    salva();
    aggiornaSfida();
    return s.giorni;
  }

  function aggiornaSfida() {
    if (!btnSfida) { return; }
    var st = progresso.serie || {};
    sfidaSerieEl.textContent = T('serie') + ' ' +
      (st.ultimo === giornoChiave() ? (st.giorni || 0) : 0) +
      ' · ' + T('livello') + ' ' + livelloDellaSfida();
  }

  /* il suggerimento: se resti fermo sei secondi, il gioco ti mostra una
   * mossa buona. Non gioca al posto tuo, indica solo. */
  function pulisciSuggerimento() {
    suggerite.forEach(function (el) { el.classList.remove('is-hint'); });
    suggerite = [];
  }

  function programmaSuggerimento() {
    clearTimeout(attesaMossa);
    pulisciSuggerimento();
    attesaMossa = setTimeout(function () {
      if (busy || !livello || schermata !== 'gioco' || overlay.hidden === false) { return; }
      var mossa = E.findMove(board);
      if (!mossa) { return; }
      suggerite = mossa.map(function (p) {
        var t = board[p[0]][p[1]];
        var el = t && elements.get(t.id);
        if (el) { el.classList.add('is-hint'); }
        return el;
      }).filter(Boolean);
      setTimeout(pulisciSuggerimento, 2400);
    }, 6000);
  }

  function vibra(quanto) {
    if (!navigator.vibrate) { return; }
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
      navigator.vibrate(quanto);
    } catch (e) { /* niente vibrazione, pazienza */ }
  }

  function mostraTutorial() {
    if (!tutorialEl || progresso.visto) { return; }
    tutorialEl.hidden = false;
    applicaLingua();
  }

  function chiudiTutorial() {
    if (!tutorialEl) { return; }
    tutorialEl.hidden = true;
    progresso.visto = true;
    salva();
    S.tasto();
  }

  function vittoria() {
    var bonus = Math.max(0, mosse) * BONUS_MOSSA;
    punti += bonus;
    var stelle = Math.max(1, calcolaStelle());
    var n = livello.numero;

    progresso.stelle[n] = Math.max(progresso.stelle[n] || 0, stelle);
    if (n < L.TOTALE && n + 1 > progresso.sbloccato) { progresso.sbloccato = n + 1; }

    stats.partite++;
    stats.vinte++;
    progresso.sconfitte = 0;
    progresso.aiutoUsato = false;
    DATI.registra('fine', { vinto: true, livello: n, punti: punti, mosse: mosse });
    if (inSfida) {
      var serie = segnaSfida();
      setTimeout(function () { toast('Sfida di oggi: serie ' + serie, true); }, 520);
    }
    vibra(35);
    stats.stelle = contaStelle();
    controllaMedaglie();
    salva();
    aggiornaHud();

    var ultimo = n >= L.TOTALE;

    S.ok();
    setTimeout(function () { S.beep(1320, 0.2, 'triangle', 0.05); }, 260);

    mostraCard({
      titolo: ultimo ? 'Hai finito tutti i livelli!' : 'Livello completato!',
      msg: ultimo ? 'Mille livelli. Finiti tutti.' : testaOcoda(CFG.complimenti),
      stelle: stelle,
      dettaglio: 'Punti ' + punti.toLocaleString('it-IT') +
        (bonus ? ' · bonus +' + bonus.toLocaleString('it-IT') : ''),
      primario: ultimo
        ? { testo: 'Torna alla mappa', azione: apriMappa }
        : {
            testo: 'Livello ' + (n + 1),
            azione: function () {
              if (n % 3 === 0) {
                mostraVignetta(function () { iniziaLivello(n + 1); });
              } else {
                iniziaLivello(n + 1);
              }
            }
          },
      terzo: (progresso.sconfitte || 0) >= 2 && !progresso.aiutoUsato
        ? {
            testo: 'Riprova con +3 mosse',
            azione: function () {
              progresso.aiutoUsato = true;
              salva();
              iniziaLivello(livello ? livello.numero : 1, { bonusMosse: 3 });
            }
          }
        : null,
      secondario: ultimo ? null : { testo: 'Mappa', azione: apriMappa }
    });
  }

  function sconfitta() {
    stats.partite++;
    progresso.sconfitte = (progresso.sconfitte || 0) + 1;
    DATI.registra('fine', {
      vinto: false,
      livello: livello ? livello.numero : 0,
      punti: punti,
      mosse: 0
    });
    salva();
    S.beep(320, 0.18, 'sine', 0.05);
    setTimeout(function () { S.beep(240, 0.22, 'sine', 0.05); }, 170);

    mostraCard({
      titolo: 'Mancava poco…',
      msg: testaOcoda(CFG.ritentare),
      stelle: 0,
      dettaglio: descriviObiettivo() + ' · punti ' + punti.toLocaleString('it-IT'),
      primario: vite > 0
        ? {
            testo: 'Usa una vita · +' + ((CFG.vite && CFG.vite.mossePerVita) || 5) + ' mosse',
            azione: usaVita
          }
        : { testo: 'Riprova', azione: function () { iniziaLivello(livello.numero); } },
      secondario: vite > 0
        ? { testo: 'Riprova', azione: function () { iniziaLivello(livello.numero); } }
        : (window.Prova ? { testo: '🔧 Banco di prova', azione: apriBancoDaPannello } : null),
      terzo: { testo: 'Torna alla mappa', azione: apriMappa }
    });
  }

  /* ------------------------------------------------------------ statistiche */

  function contaStelle() {
    var t = 0;
    Object.keys(progresso.stelle).forEach(function (k) { t += progresso.stelle[k] || 0; });
    return t;
  }

  function valoreMedaglia(m) {
    if (m.tipo === 'vinte') { return stats.vinte; }
    if (m.tipo === 'stelle') { return stats.stelle; }
    if (m.tipo === 'vite') { return stats.vite; }
    if (m.tipo === 'prove') { return stats.prove; }
    if (m.tipo === 'serie') { return stats.serie; }
    if (m.tipo === 'tavole') { return stats.tavole; }
    if (m.tipo === 'partite') { return stats.partite; }
    return 0;
  }

  function controllaMedaglie() {
    var lista = CFG.medaglie || [];
    var nuova = null;
    lista.forEach(function (m) {
      if (medagliePrese[m.id]) { return; }
      if (valoreMedaglia(m) >= m.soglia) {
        medagliePrese[m.id] = true;
        if (!nuova) { nuova = m; }
      }
    });
    if (nuova) {
      salva();
      setTimeout(function () {
        S.ok();
        toast('Medaglia: ' + nuova.nome, true);
      }, 640);
    }
    return nuova;
  }

  function disegnaStatistiche() {
    var righe = [
      ['Livelli vinti', stats.vinte],
      ['Partite giocate', stats.partite],
      ['Stelle raccolte', stats.stelle],
      ['Vite guadagnate', stats.vite],
      ['Prove superate', stats.prove],
      ['Vignette viste', stats.tavole]
    ];
    var n = DATI.riassunto();
    if (datiRighe) {
      var numeri = [
        ['Partite avviate', n.partite || 0],
        ['Portate a termine', n.finite || 0],
        ['Vinte', (n.vintePc || 0) + '%'],
        ['Abbandonate', n.abbandoni || 0],
        ['Durata media', (n.durataMedia || 0) + ' s'],
        ['Livello più giocato', n.livelloPiuGiocato || '-']
      ];
      datiRighe.innerHTML = numeri.map(function (r) {
        return '<div class="stat-riga"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
      }).join('');
    }

    statRighe.innerHTML = righe.map(function (r) {
      return '<div class="stat-riga"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
    }).join('');

    var lista = CFG.medaglie || [];
    statMedaglie.innerHTML = lista.map(function (m) {
      var presa = !!medagliePrese[m.id];
      var quanti = valoreMedaglia(m);
      return '<div class="medaglia' + (presa ? ' is-presa' : '') + '">' +
        '<span class="medaglia__anello"><span class="medaglia__num">' +
          (presa ? '✓' : m.soglia) + '</span></span>' +
        '<strong class="medaglia__nome">' + m.nome + '</strong>' +
        '<span class="medaglia__testo">' + m.testo + '</span>' +
        '<span class="medaglia__stato">' +
          (presa ? 'presa' : Math.min(quanti, m.soglia) + '/' + m.soglia) +
        '</span>' +
        '</div>';
    }).join('');
  }

  function apriStatistiche() {
    if (!statsPannello) { return; }
    disegnaStatistiche();
    statsPannello.hidden = false;
    S.tasto();
  }

  function chiudiStatistiche() {
    if (!statsPannello) { return; }
    statsPannello.hidden = true;
  }

  /* -------------------------------------------------------------- salvataggio */

  function leggiProgresso() {
    try {
      var d = JSON.parse(localStorage.getItem(SALVATAGGIO) || '{}') || {};
      if (!d.stelle || typeof d.stelle !== 'object') { d.stelle = {}; }
      if (!d.stats || typeof d.stats !== 'object') { d.stats = {}; }
      if (!d.medaglie || typeof d.medaglie !== 'object') { d.medaglie = {}; }
      return d;
    } catch (e) { return { sbloccato: 1, stelle: {} }; }
  }

  function salva(extra) {
    var dati = leggiProgresso();
    dati.sbloccato = progresso.sbloccato;
    dati.stelle = progresso.stelle;
    dati.vite = vite;
    dati.prossimaProva = prossimaProva;
    dati.stats = stats;
    dati.medaglie = medagliePrese;
    dati.serie = progresso.serie || null;
    dati.sconfitte = progresso.sconfitte || 0;
    dati.aiutoUsato = !!progresso.aiutoUsato;
    dati.visto = !!progresso.visto;
    if (extra && extra.hintVisto) { dati.hintVisto = true; }
    try { localStorage.setItem(SALVATAGGIO, JSON.stringify(dati)); } catch (e) { /* niente */ }
  }

  /* --------------------------------------------------------------- vite */

  function aggiornaVite() {
    var max = (CFG.vite && CFG.vite.massimo) || 5;
    numeriVite.forEach(function (el) { el.textContent = String(vite); });
    pulsantiVite.forEach(function (b) {
      b.classList.toggle('is-vuoto', vite <= 0);
      b.classList.toggle('is-pieno', vite > 0);
      b.title = vite >= max
        ? 'Hai tutte le vite'
        : 'Banco di prova: ' + prossimaProva + (prossimaProva === 1 ? ' prova' : ' prove') + ' per una vita';
    });
  }

  function apriBanco(dopo) {
    if (!window.Prova) { return; }
    busy = true;
    setSelected(null);
    window.Prova.apri(prossimaProva, {
      onVinta: function () {
        var max = (CFG.vite && CFG.vite.massimo) || 5;
        if (vite < max) { vite++; }
        var limite = (CFG.vite && CFG.vite.proveMax) || 5;
        stats.vite++;
        stats.prove += prossimaProva;
        stats.serie = Math.max(stats.serie, prossimaProva);
        prossimaProva = prossimaProva >= limite ? 1 : prossimaProva + 1;
        aggiornaVite();
        controllaMedaglie();
        salva();
        return { vite: vite, prossimo: prossimaProva };
      },
      onChiusa: function () {
        busy = false;
        aggiornaVite();
        if (dopo) { dopo(); }
      }
    });
    aggiornaVite();
  }

  function usaVita() {
    if (vite <= 0 || busy) { return; }
    var q = (CFG.vite && CFG.vite.mossePerVita) || 5;
    vite--;
    mosse += q;
    aggiornaVite();
    salva();
    overlay.hidden = true;
    aggiornaHud();
    S.beep(880, 0.12, 'triangle', 0.06);
    toast('+' + q + ' mosse');
    busy = false;
  }

  function apriBancoDaPannello() {
    overlay.hidden = true;
    apriBanco(function () {
      if (mosse <= 0 && !obiettivoRaggiunto()) { sconfitta(); }
    });
  }

  /* ----------------------------------------------------------- vignette */

  function prossimaBattuta() {
    var lista = CFG.battute || [];
    if (!lista.length) { return null; }
    if (!mazzoBattute.length) {
      mazzoBattute = lista.slice();
      for (var i = mazzoBattute.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = mazzoBattute[i];
        mazzoBattute[i] = mazzoBattute[j];
        mazzoBattute[j] = t;
      }
    }
    return mazzoBattute.pop();
  }

  function mostraVignetta(poi) {
    var testo = prossimaBattuta();
    if (!testo) { poi(); return; }
    tavole++;
    stats.tavole++;
    controllaMedaglie();
    salva();
    vignettaNum.textContent = 'Vignetta ' + tavole;
    vignettaTesto.textContent = testo;
    overlay.hidden = true;
    vignettaEl.hidden = false;
    vignettaEl.classList.remove('is-on');
    void vignettaEl.offsetWidth;
    vignettaEl.classList.add('is-on');
    btnVignetta.onclick = function () {
      S.tasto();
      vignettaEl.hidden = true;
      btnVignetta.onclick = null;
      poi();
    };
  }

  /* --------------------------------------------------------------- mappa */

  function stelleHtml(n) {
    var out = '';
    for (var i = 0; i < 3; i++) {
      out += '<span class="' + (i < n ? '' : 'spenta') + '">' +
        (i < n ? STELLA_PIENA : STELLA_VUOTA) + '</span>';
    }
    return out;
  }

  function tintaDi(capitolo) {
    return TINTE[capitolo % TINTE.length] || '#ffb347';
  }

  /* la medaglietta di un capitolo: si riempie quando il capitolo è finito */
  function disegnaCapitoli() {
    if (!capitoliFila) { return; }
    var sbloccato = progresso.sbloccato;
    var paginaCorrente = tappa;
    capitoliFila.textContent = '';

    CAPITOLI.forEach(function (nome, i) {
      var primo = i * 10 + 1;
      var ultimo = primo + 9;
      var fatto = sbloccato > ultimo;
      var iniziato = sbloccato > primo;
      var ora = i === paginaCorrente;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'capitolo' +
        (fatto ? ' is-fatto' : '') +
        (iniziato && !fatto ? ' is-iniziato' : '') +
        (ora ? ' is-ora' : '');
      b.style.setProperty('--tinta', tintaDi(i));
      b.title = nome + ' — livelli ' + primo + '–' + ultimo +
        (fatto ? ' (finito)' : iniziato ? ' (in corso)' : ' (da sbloccare)');
      b.setAttribute('aria-label', nome);
      b.innerHTML = '<span class="capitolo__punto"></span>' +
        '<span class="capitolo__num">' + (i + 1) + '</span>';
      if (fatto) {
        b.innerHTML += '<svg class="capitolo__spunta" viewBox="0 0 24 24" aria-hidden="true">' +
          '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" ' +
          'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      }
      b.addEventListener('click', function () {
        S.tasto();
        tappa = i;
        disegnaMappa();
      });
      capitoliFila.appendChild(b);
    });
  }

  function disegnaMappa() {
    var numeri = L.livelliDellaPagina(tappa);
    var sbloccato = progresso.sbloccato;

    tappaNome.textContent = CAPITOLI[tappa % CAPITOLI.length] || ('Tappa ' + (tappa + 1));
    var tinta = tintaDi(tappa);
    document.documentElement.style.setProperty('--tinta-capitolo', tinta);
    disegnaCapitoli();
    applicaLingua();
    if (numeri.length) {
      tappaNum.textContent = numeri[0] + ' – ' + numeri[numeri.length - 1] +
        ' di ' + L.TOTALE;
    }

    var ultimaTappa = L.pagina(sbloccato);
    tappaPrev.disabled = tappa <= 0;
    tappaNext.disabled = tappa >= ultimaTappa;

    mappaNodi.textContent = '';
    numeri.forEach(function (n, i) {
      var fatto = n < sbloccato;
      var corrente = n === sbloccato;
      var chiuso = n > sbloccato;

      var nodo = document.createElement('button');
      nodo.type = 'button';
      nodo.className = 'nodo ' + (chiuso ? 'nodo--chiuso' : (fatto ? 'nodo--fatto' : 'nodo--corrente'));
      nodo.dataset.livello = String(n);
      nodo.style.gridRow = String(i < 5 ? 1 : 2);
      nodo.style.gridColumn = String(i < 5 ? i + 1 : 10 - i);

      if (chiuso) {
        nodo.disabled = true;
        nodo.innerHTML = '<svg class="nodo__lucchetto" viewBox="0 0 24 24" aria-hidden="true">' +
          '<path d="M7.5 10V7.4a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="currentColor" ' +
          'stroke-width="2" stroke-linecap="round"/>' +
          '<rect x="4.8" y="10" width="14.4" height="9.6" rx="3.2" fill="none" ' +
          'stroke="currentColor" stroke-width="2"/></svg>';
      } else {
        nodo.innerHTML =
          '<span class="nodo__num">' + n + '</span>' +
          '<span class="nodo__stelle">' + stelleHtml(progresso.stelle[n] || 0) + '</span>';
        nodo.title = 'Livello ' + n;
        nodo.addEventListener('click', function () {
          S.tasto();
          iniziaLivello(n);
        });
      }

      mappaNodi.appendChild(nodo);
    });

    if (sbloccato > L.TOTALE) {
      btnGioca.textContent = 'Hai finito tutti i livelli!';
      btnGioca.disabled = true;
    } else {
      btnGioca.textContent = '▶ Gioca il livello ' + sbloccato;
      btnGioca.disabled = false;
    }
  }

  function apriMappa() {
    if (S.ambient) { S.ambient(true); }
    overlay.hidden = true;
    tappa = L.pagina(progresso.sbloccato);
    mostraSchermata('mappa');
    disegnaMappa();
    aggiornaSfida();
  }

  /* ---------------------------------------------------------------- input */

  function cellDaEvento(ev) {
    var rect = boardEl.getBoundingClientRect();
    var c = Math.floor((ev.clientX - rect.left) / cellSize);
    var r = Math.floor((ev.clientY - rect.top) / cellSize);
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) { return null; }
    return [r, c];
  }

  /* Trascinare è il gesto principale: prendi un dolcetto, portalo verso il
   * vicino e appena superi metà cella lo scambio parte da solo. Il tocco secco
   * resta per chi preferisce toccare due volte, e per i test. */

  var trascina = null;

  function tileIn(r, c) {
    var t = board[r] && board[r][c];
    return t ? elements.get(t.id) : null;
  }

  function posaTile(el, r, c) {
    el.style.transform = 'translate(' + (c * cellSize) + 'px,' + (r * cellSize) + 'px)';
  }

  function vicinoIn(r, c, dr, dc) {
    var rr = r + dr, cc = c + dc;
    if (rr < 0 || cc < 0 || rr >= ROWS || cc >= COLS) { return null; }
    var el = tileIn(rr, cc);
    return el ? { el: el, r: rr, c: cc } : null;
  }

  function spingiVicino(t, dx, dy) {
    var dr = 0, dc = 0, quanto = 0;
    if (t.asse === 'x') { dc = dx > 0 ? 1 : -1; quanto = Math.abs(dx); }
    else { dr = dy > 0 ? 1 : -1; quanto = Math.abs(dy); }

    var v = vicinoIn(t.r, t.c, dr, dc);
    if (t.vicino && (!v || t.vicino.el !== v.el)) {
      t.vicino.el.classList.remove('is-target');
      posaTile(t.vicino.el, t.vicino.r, t.vicino.c);
      t.vicino = null;
    }
    if (!v) { return; }

    t.vicino = v;
    v.el.classList.add('is-target');
    var spinta = Math.min(quanto, cellSize) * 0.2;
    v.el.style.transform = 'translate(' + (v.c * cellSize - dc * spinta) + 'px,' +
      (v.r * cellSize - dr * spinta) + 'px)';
  }

  function fineTrascina(riporta) {
    var t = trascina;
    trascina = null;
    if (!t) { return; }
    t.el.classList.remove('is-dragging');
    if (riporta) {
      void t.el.offsetWidth;
      posaTile(t.el, t.r, t.c);
    }
    if (t.vicino) {
      t.vicino.el.classList.remove('is-target');
      posaTile(t.vicino.el, t.vicino.r, t.vicino.c);
      t.vicino = null;
    }
  }

  boardEl.addEventListener('pointerdown', function (ev) {
    if (busy) { return; }
    var p = cellDaEvento(ev);
    if (!p) { return; }
    ev.preventDefault();

    if (selected) {
      if (selected[0] === p[0] && selected[1] === p[1]) {
        setSelected(null);
        return;
      }
      if (Math.abs(selected[0] - p[0]) + Math.abs(selected[1] - p[1]) === 1) {
        var da = selected;
        setSelected(null);
        tentaScambio(da[0], da[1], p[0], p[1]);
        return;
      }
    }

    var el = tileIn(p[0], p[1]);
    if (!el) { return; }
    trascina = {
      r: p[0], c: p[1], el: el,
      x0: ev.clientX, y0: ev.clientY,
      asse: null, vicino: null
    };
    S.presa();
    pulisciSuggerimento();
    clearTimeout(attesaMossa);
    try { boardEl.setPointerCapture(ev.pointerId); } catch (e) {}
  });

  boardEl.addEventListener('pointermove', function (ev) {
    if (!trascina || busy) { return; }
    var dx = ev.clientX - trascina.x0;
    var dy = ev.clientY - trascina.y0;

    if (!trascina.asse) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { return; }
      trascina.asse = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      trascina.el.classList.add('is-dragging');
      setSelected(null);
    }

    var limite = cellSize * 1.05;
    if (trascina.asse === 'x') {
      dx = Math.max(-limite, Math.min(limite, dx));
      dy = 0;
    } else {
      dy = Math.max(-limite, Math.min(limite, dy));
      dx = 0;
    }

    trascina.el.style.transform = 'translate(' +
      (trascina.c * cellSize + dx) + 'px,' +
      (trascina.r * cellSize + dy) + 'px)';
    spingiVicino(trascina, dx, dy);

    var soglia = Math.max(16, cellSize * 0.42);
    var quanto = trascina.asse === 'x' ? Math.abs(dx) : Math.abs(dy);
    if (quanto < soglia) { return; }

    var dr = trascina.asse === 'y' ? (dy > 0 ? 1 : -1) : 0;
    var dc = trascina.asse === 'x' ? (dx > 0 ? 1 : -1) : 0;
    var r2 = trascina.r + dr, c2 = trascina.c + dc;
    if (r2 < 0 || c2 < 0 || r2 >= ROWS || c2 >= COLS) { return; }

    var r1 = trascina.r, c1 = trascina.c;
    fineTrascina(true);
    tentaScambio(r1, c1, r2, c2);
  });

  boardEl.addEventListener('pointerup', function (ev) {
    if (!trascina) { return; }
    var t = trascina;
    var dx = ev.clientX - t.x0;
    var dy = ev.clientY - t.y0;
    var mosso = Math.abs(dx) > 8 || Math.abs(dy) > 8;
    fineTrascina(true);

    if (mosso) { setSelected(null); return; }
    if (selected && selected[0] === t.r && selected[1] === t.c) {
      setSelected(null);
    } else {
      setSelected([t.r, t.c]);
    }
  });

  boardEl.addEventListener('pointercancel', function () {
    fineTrascina(true);
    setSelected(null);
  });

  /* ------------------------------------------------------------- pulsanti */

  btnAudio.addEventListener('click', function () {
    S.acceso = !S.acceso;
    btnAudio.classList.toggle('is-off', !S.acceso);
    btnAudio.textContent = S.acceso ? '🔊 Suoni' : '🔇 Muto';
    if (S.acceso) { S.beep(700, 0.1, 'sine', 0.05); }
  });

  btnRestart.addEventListener('click', function () {
    if (busy || !livello) { return; }
    iniziaLivello(livello.numero);
  });

  btnMappa.addEventListener('click', function () {
    if (busy) { return; }
    apriMappa();
  });

  btnGioca.addEventListener('click', function () {
    if (progresso.sbloccato > L.TOTALE) { return; }
    S.tasto();
    iniziaLivello(progresso.sbloccato);
  });

  pulsantiVite.forEach(function (b) {
    b.addEventListener('click', function () {
      if (busy) { return; }
      var max = (CFG.vite && CFG.vite.massimo) || 5;
      if (vite >= max) {
        S.tasto();
        toast('Hai già tutte le vite');
        return;
      }
      apriBanco(function () {
        if (schermata === 'gioco' && mosse <= 0 && !obiettivoRaggiunto()) { sconfitta(); }
      });
    });
  });

  tappaPrev.addEventListener('click', function () {
    if (tappa > 0) { tappa--; S.tasto(); disegnaMappa(); }
  });

  tappaNext.addEventListener('click', function () {
    if (tappa < L.pagina(progresso.sbloccato)) { tappa++; S.tasto(); disegnaMappa(); }
  });

  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', function () { setTimeout(layout, 180); });

  /* ------------------------------------------------------- hook di sviluppo
   * Serve ai test automatici (test/drive.mjs) e a chi vuole curiosare dalla
   * console del browser. È in sola lettura: non modifica la partita.
   * ------------------------------------------------------------------- */

  function scaricaDati(testo) {
    try {
      var blob = new Blob([testo], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'caramelle-dati.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      toast('Dati scaricati');
    } catch (e) { toast('Non riesco a esportare'); }
  }

  window.__dolcetti = {
    board: function () {
      return board.map(function (riga) {
        return riga.map(function (t) {
          return t ? { face: t.face, special: t.special } : null;
        });
      });
    },
    riavvia: function () { iniziaLivello(livello ? livello.numero : 1); },
    trascina: function () {
      return trascina
        ? { r: trascina.r, c: trascina.c, asse: trascina.asse, vicino: !!trascina.vicino }
        : null;
    },
    dati: function () { return DATI.riassunto(); },
    sfida: function () {
      return {
        livello: livelloDellaSfida(),
        serie: serieAttuale(),
        oggi: giornoChiave()
      };
    },
    aiuto: function () {
      return { sconfitte: progresso.sconfitte || 0, usato: !!progresso.aiutoUsato };
    },
    tutorial: function () { return !!(tutorialEl && !tutorialEl.hidden); },
    lingua: function () { return LINGUA ? LINGUA.attuale() : 'it'; },
    cambiaLingua: function () { return LINGUA ? LINGUA.cambia() : 'it'; },
    eventi: function () { return DATI.elenco().length; },
    stato: function () {
      var rect = boardEl.getBoundingClientRect();
      return {
        schermata: schermata,
        livello: livello ? livello.numero : 0,
        obiettivo: livello ? livello.obiettivo.tipo : null,
        quantita: livello ? livello.obiettivo.quantita : 0,
        faccia: livello ? livello.obiettivo.faccia : 0,
        gelRimasti: gel ? E.contaGelatina(gel) : 0,
        gelTotale: gelTotale,
        raccolti: raccolti,
        punteggio: punti,
        mosse: mosse,
        vite: vite,
        prossimaProva: prossimaProva,
        sbloccato: progresso.sbloccato,
        cella: cellSize,
        occupato: busy,
        occupate: document.querySelectorAll('.tile').length,
        overlay: !overlay.hidden,
        x: rect.left,
        y: rect.top,
        w: rect.width,
        h: rect.height
      };
    },
    gel: function () {
      return gel ? gel.map(function (r) { return r.slice(); }) : null;
    },
    livello: function (n) { return window.Livelli.genera(n); },
    mappa: function () {
      return {
        tappa: tappa,
        nodi: Array.prototype.map.call(mappaNodi.children, function (n) {
          return {
            livello: Number(n.dataset.livello),
            classe: n.className,
            disabilitato: n.disabled
          };
        })
      };
    },
    vai: function (n) { iniziaLivello(n); return true; },
    statistiche: function () {
      return {
        stats: {
          partite: stats.partite, vinte: stats.vinte, stelle: stats.stelle,
          vite: stats.vite, prove: stats.prove, serie: stats.serie, tavole: stats.tavole
        },
        medaglie: Object.keys(medagliePrese),
        aperto: !!(statsPannello && !statsPannello.hidden)
      };
    },
    vignetta: function () {
      return {
        visibile: !!(vignettaEl && !vignettaEl.hidden),
        testo: vignettaTesto ? vignettaTesto.textContent : '',
        etichetta: vignettaNum ? vignettaNum.textContent : ''
      };
    }
  };

  /* ----------------------------------------------------------------- avvio */

  function avvia() {
    if ('serviceWorker' in navigator &&
        (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* niente */ });
    }

    mappaTitolo.textContent = CFG.titolo || 'Caramelle';
    mappaSottotitolo.textContent = CFG.sottotitolo || '';
    document.title = CFG.titolo || 'Caramelle';

    var dati = leggiProgresso();
    vite = typeof dati.vite === 'number' ? dati.vite : ((CFG.vite && CFG.vite.iniziali) || 0);
    prossimaProva = dati.prossimaProva || 1;
    progresso.sbloccato = Math.max(1, Math.min(L.TOTALE + 1, dati.sbloccato || 1));
    progresso.stelle = dati.stelle || {};
    stats = Object.assign({
      partite: 0, vinte: 0, stelle: 0, vite: 0, prove: 0, serie: 0, tavole: 0
    }, dati.stats || {});
    stats.stelle = contaStelle();
    medagliePrese = dati.medaglie || {};
    progresso.serie = dati.serie || null;
    progresso.sconfitte = dati.sconfitte || 0;
    progresso.aiutoUsato = !!dati.aiutoUsato;
    progresso.visto = !!dati.visto;

    if (btnStat) { btnStat.addEventListener('click', apriStatistiche); }

    if (btnSfida) {
      btnSfida.addEventListener('click', function () {
        S.tasto();
        iniziaLivello(livelloDellaSfida(), { sfida: true });
      });
      aggiornaSfida();
    }

    if (tutorialOk) { tutorialOk.addEventListener('click', chiudiTutorial); }

    if (btnLingua) {
      btnLingua.addEventListener('click', function () {
        if (!LINGUA) { return; }
        S.tasto();
        LINGUA.cambia();
        aggiornaSfida();
        aggiornaHud();
        if (statsPannello && !statsPannello.hidden) { disegnaStatistiche(); }
        applicaLingua();
      });
    }

    applicaLingua();

    if (btnDati) {
      btnDati.addEventListener('click', function () {
        S.tasto();
        var testo = DATI.esporta();
        var fatto = function () {
          btnDati.textContent = 'Copiato';
          toast('Dati copiati');
          setTimeout(function () { btnDati.textContent = 'Copia i dati'; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(testo).then(fatto, function () { scaricaDati(testo); });
        } else {
          scaricaDati(testo);
        }
      });
    }
    if (btnStatChiudi) { btnStatChiudi.addEventListener('click', function () { S.tasto(); chiudiStatistiche(); }); }
    if (statsPannello) {
      statsPannello.addEventListener('click', function (ev) {
        if (ev.target === statsPannello) { chiudiStatistiche(); }
      });
    }

    aggiornaVite();
    apriMappa();

    if (!dati.hintVisto) {
      setTimeout(function () {
        toast('Tocca ♥ per una vita');
        salva({ hintVisto: true });
      }, 1400);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', avvia);
  } else {
    avvia();
  }
})();
