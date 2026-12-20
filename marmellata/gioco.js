/* gioco.js — Marmellata: barattolo, gelatine, fusione, collezione, laboratorio.
 * Nessuna dipendenza. Canvas 2D, un pollice.
 */
(function () {
  'use strict';

  var E = window.MarmellataEngine;
  var META = window.MarmellataMeta;
  var DATI = window.MarmellataDati || { registra: function () {}, riassunto: function () { return {}; }, esporta: function () { return '{}'; }, azzera: function () {}, elenco: function () { return []; } };

  var COLORI = [
    { nome: 'lampone',    a: '#ff8fa8', b: '#e01f4e', ink: '#5c0a1f' },
    { nome: 'pistacchio', a: '#b6e57a', b: '#5aa832', ink: '#1f4210' },
    { nome: 'mirtillo',   a: '#93a3ff', b: '#3f43c9', ink: '#101448' },
    { nome: 'limone',     a: '#ffe790', b: '#f0b322', ink: '#4a3200' }
  ];

  var MW = 400;
  var MH = 520;
  var STEP = 1 / 60;
  var CHIAVE = 'marmellata-progressi';

  /* ------------------------------------------------------------------ suono */

  var Suono = (function () {
    var ctx = null;
    var acceso = true;
    var filtro = null;

    function pronto() {
      if (!ctx) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) { return null; }
        ctx = new C();
        filtro = ctx.createBiquadFilter();
        filtro.type = 'lowpass';
        filtro.frequency.value = 4200;
        filtro.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') { ctx.resume(); }
      return ctx;
    }

    function tono(freq, durata, tipo, volume, scivola, ritardo) {
      if (!acceso) { return; }
      var c = pronto();
      if (!c) { return; }
      var t = c.currentTime + (ritardo || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (scivola) {
        o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * scivola), t + durata);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume || 0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
      o.connect(g).connect(filtro);
      o.start(t);
      o.stop(t + durata + 0.03);
    }

    function rumore(durata, centro, q, volume, tipo) {
      if (!acceso) { return; }
      var c = pronto();
      if (!c) { return; }
      var n = Math.max(1, Math.floor(c.sampleRate * durata));
      var buf = c.createBuffer(1, n, c.sampleRate);
      var dati = buf.getChannelData(0);
      for (var i = 0; i < n; i++) {
        var p = 1 - i / n;
        dati[i] = (Math.random() * 2 - 1) * p * p;
      }
      var src = c.createBufferSource();
      src.buffer = buf;
      var f = c.createBiquadFilter();
      f.type = tipo || 'bandpass';
      f.frequency.value = centro;
      f.Q.value = q || 1.2;
      var g = c.createGain();
      g.gain.value = volume;
      src.connect(f).connect(g).connect(filtro);
      src.start();
    }

    return {
      accendi: function (v) {
        acceso = v;
        try { localStorage.setItem('marmellata-suono', v ? '1' : '0'); } catch (e) {}
        if (v) { pronto(); }
      },
      acceso: function () { return acceso; },
      sblocca: function () { pronto(); },
      caduta: function () { tono(190, 0.09, 'sine', 0.045, 0.72); },
      atterra: function (forza) {
        tono(110 + forza * 70, 0.1, 'triangle', 0.05 + forza * 0.05, 0.6);
        rumore(0.11, 220 + forza * 120, 0.9, 0.06 + forza * 0.05, 'lowpass');
      },
      vetro: function () { rumore(0.14, 3200, 2.4, 0.05, 'bandpass'); },
      fondi: function (livello, catena) {
        var base = 430 * Math.pow(1.2, livello) * Math.pow(1.07, Math.max(0, catena - 1));
        tono(base, 0.15, 'sine', 0.12, 1.45);
        tono(base * 1.5, 0.1, 'triangle', 0.06, 1.2, 0.05);
        rumore(0.09, base * 1.6, 1.6, 0.05, 'bandpass');
        if (catena >= 2) { tono(base * 2, 0.08, 'sine', 0.05, 1.1, 0.1); }
      },
      persa: function () {
        tono(330, 0.26, 'sine', 0.1, 0.42);
        tono(200, 0.5, 'sine', 0.085, 0.3, 0.15);
      },
      premuto: function () {
        tono(620, 0.05, 'square', 0.035, 1.25);
        rumore(0.05, 2600, 1.8, 0.03, 'bandpass');
      },
      moneta: function () {
        tono(880, 0.09, 'triangle', 0.08, 1.2);
        tono(1320, 0.12, 'sine', 0.06, 1.1, 0.07);
      }
    };
  })();

  /* ---------------------------------------------------------------- elementi */

  var tela = document.getElementById('tela');
  var ctx = tela.getContext('2d');
  var punteggioEl = document.getElementById('punteggio');
  var recordEl = document.getElementById('record');
  var moneteEl = document.getElementById('monete');
  var moneteGiocoEl = document.getElementById('monete-gioco');
  var suonoBtn = document.getElementById('suono');
  var clipBtn = document.getElementById('clip');
  var fineEl = document.getElementById('fine');
  var finePuntiEl = document.getElementById('fine-punti');
  var fineCatenaEl = document.getElementById('fine-catena');
  var fineMoneteEl = document.getElementById('fine-monete');
  var fineMissioniEl = document.getElementById('fine-missioni');
  var fineBarattoliEl = document.getElementById('fine-barattoli');
  var rigiocaBtn = document.getElementById('rigioca');
  var fineHomeBtn = document.getElementById('fine-home');
  var giornalieraEl = document.getElementById('giornaliera');

  var schermate = {
    home: document.getElementById('schermata-home'),
    gioco: document.getElementById('schermata-gioco'),
    collezione: document.getElementById('schermata-collezione'),
    laboratorio: document.getElementById('schermata-laboratorio'),
    dati: document.getElementById('schermata-dati')
  };

  var homeMigliorEl = document.getElementById('home-miglior');
  var homeBarattoliEl = document.getElementById('home-barattoli');
  var collGridEl = document.getElementById('coll-grid');
  var collNotaEl = document.getElementById('coll-nota');
  var stagioneEl = document.getElementById('home-stagione');
  var stagioneArteEl = document.getElementById('stagione-arte');
  var stagioneNomeEl = document.getElementById('stagione-nome');
  var stagioneNumeriEl = document.getElementById('stagione-numeri');
  var stagioneBarraEl = document.getElementById('stagione-barra');
  var stagioneNotaEl = document.getElementById('stagione-nota');
  var vetrinaEl = document.getElementById('home-vetrina');
  var vetrinaArteEl = document.getElementById('vetrina-arte');
  var vetrinaNomeEl = document.getElementById('vetrina-nome');
  var vetrinaNumeriEl = document.getElementById('vetrina-numeri');
  var vetrinaBarraEl = document.getElementById('vetrina-barra');
  var datiRigheEl = document.getElementById('dati-righe');
  var datiTestoEl = document.getElementById('dati-testo');
  var labListaEl = document.getElementById('lab-lista');
  var labArteEl = document.getElementById('lab-arte');
  var labArteVasoEl = document.getElementById('lab-arte-vaso');
  var labArteTestoEl = document.getElementById('lab-arte-testo');
  var labMoneteEl = document.getElementById('lab-monete');
  var missioniListaEl = document.getElementById('missioni-lista');

  /* ------------------------------------------------------------------ stato */

  var progressi = META.statoIniziale();
  var schermata = 'home';
  var stato = null;
  var seme = E.seedDelGiorno(new Date());
  var casuale = E.creaPrng(seme);
  var mano = null;
  var prossima = null;
  var mira = MW / 2;
  var scala = 1;
  var offsetX = 0;
  var offsetY = 0;
  var particelle = [];
  var scosse = 0;
  var pausaWow = 0;
  var ultimo = 0;
  var accumulo = 0;
  var partite = 0;
  var inCorso = false;
  var contaLivello = [0, 0, 0, 0, 0];
  var inizioPartita = 0;
  var fps = 60;
  var visibile = true;
  var clip = null;

  /* ---------------------------------------------------------------- salvataggio */

  function carica() {
    try {
      progressi = META.normalizza(JSON.parse(localStorage.getItem(CHIAVE) || 'null'));
    } catch (e) { progressi = META.statoIniziale(); }
  }

  function salva() {
    try { localStorage.setItem(CHIAVE, JSON.stringify(progressi)); } catch (e) {}
  }

  /* --------------------------------------------------------------- schermate */

  function mostra(nome) {
    schermata = nome;
    Object.keys(schermate).forEach(function (k) {
      if (schermate[k]) { schermate[k].hidden = k !== nome; }
    });
    if (nome === 'home') { disegnaHome(); }
    if (nome === 'collezione') { disegnaCollezione(); }
    if (nome === 'laboratorio') { disegnaLaboratorio(); }
    if (nome === 'dati') { disegnaDati(); }
    if (nome === 'gioco') { adatta(); }
  }

  function disegnaHome() {
    homeMigliorEl.textContent = String(progressi.totali.migliorPunteggio || 0);
    moneteEl.textContent = String(progressi.monete || 0);
    var sbloccati = META.barattoliSbloccati(progressi);
    homeBarattoliEl.textContent = sbloccati.length + '/' + META.BARATTOLI.length;
    disegnaMissioni();
    disegnaVetrina();
    disegnaStagione();
  }

  /* il barattolo della settimana: cambia ogni lunedì e va preso in fretta */
  function disegnaStagione() {
    if (!stagioneEl) { return; }
    var st = META.stagioneDi(new Date());
    var punti = META.puntiStagione(progressi, new Date());
    var preso = punti >= st.soglia;

    stagioneEl.hidden = false;
    stagioneEl.classList.toggle('is-preso', preso);
    stagioneEl.style.setProperty('--tinta-stagione', st.colore);
    stagioneArteEl.innerHTML = window.MarmellataBarattoli
      ? window.MarmellataBarattoli.disegna('stagione-' + st.id, st.colore, st.nome, preso)
      : '';
    stagioneNomeEl.textContent = st.nome;
    stagioneNumeriEl.textContent = Math.min(punti, st.soglia) + ' / ' + st.soglia + ' punti';
    stagioneNotaEl.textContent = preso
      ? 'preso questa settimana'
      : 'resta' + (st.giorniRimasti === 1 ? ' 1 giorno' : 'no ' + st.giorniRimasti + ' giorni');
    if (stagioneBarraEl) {
      stagioneBarraEl.style.width =
        (Math.min(1, punti / st.soglia) * 100).toFixed(1) + '%';
      stagioneBarraEl.style.background = st.colore;
    }
  }

  /* la vetrina in home: il prossimo vasetto, per far venire voglia di prenderlo */
  function disegnaVetrina() {
    if (!vetrinaEl) { return; }
    var dopo = META.barattoloDopo(progressi);
    if (!dopo.prossimo) {
      vetrinaEl.hidden = true;
      return;
    }
    var b = dopo.prossimo;
    var punti = progressi.totali.punti || 0;
    var quanto = Math.max(0, Math.min(1, punti / b.soglia));
    vetrinaEl.hidden = false;
    vetrinaArteEl.innerHTML = window.MarmellataBarattoli
      ? window.MarmellataBarattoli.disegna(b.id, b.colore, b.nome, false)
      : '';
    vetrinaNomeEl.textContent = b.nome;
    vetrinaNumeriEl.textContent = punti + ' / ' + b.soglia + ' punti';
    if (vetrinaBarraEl) {
      vetrinaBarraEl.style.width = (quanto * 100).toFixed(1) + '%';
      vetrinaBarraEl.style.background = b.colore;
    }
  }

  function disegnaMissioni() {
    if (!missioniListaEl) { return; }
    missioniListaEl.innerHTML = META.MISSIONI.map(function (m) {
      var presa = !!progressi.missioni[m.id];
      return '<li class="missione' + (presa ? ' is-fatta' : '') + '">' +
        '<span class="missione__nome">' + m.nome + '</span>' +
        '<span class="missione__testo">' + m.testo + '</span>' +
        '<span class="missione__premio">' + (presa ? 'fatta' : '+' + m.monete + ' monete') + '</span>' +
        '</li>';
    }).join('');
  }

  function disegnaCollezione() {
    var sbloccati = META.barattoliSbloccati(progressi).map(function (b) { return b.id; });
    collGridEl.innerHTML = META.BARATTOLI.map(function (b) {
      var preso = sbloccati.indexOf(b.id) >= 0;
      var arte = window.MarmellataBarattoli
        ? window.MarmellataBarattoli.disegna(b.id, b.colore, b.nome, preso)
        : '';
      return '<li class="barattolo' + (preso ? ' is-preso' : '') + '">' +
        '<span class="barattolo__arte">' + arte + '</span>' +
        '<strong class="barattolo__nome">' + b.nome + '</strong>' +
        '<span class="barattolo__soglia">' +
          (preso ? 'sbloccato' : b.soglia + ' punti') + '</span>' +
        '</li>';
    }).join('');

    var dopo = META.barattoloDopo(progressi);
    collNotaEl.textContent = dopo.prossimo
      ? 'Prossimo: ' + dopo.prossimo.nome + ' a ' + dopo.prossimo.soglia + ' punti totali. ' +
        'Ne hai ' + (progressi.totali.punti || 0) + '.'
      : 'Li hai trovati tutti.';
  }

  function disegnaDati() {
    if (!datiRigheEl) { return; }
    var r = DATI.riassunto();
    var righe = [
      ['Avvii', r.avvii],
      ['Partite', r.partite],
      ['Partite per sessione', r.partitePerSessione],
      ['Rigiocate', r.rigiocate],
      ['Clip salvate', r.clip],
      ['Acquisti', r.acquisti],
      ['Durata media (s)', r.durataMedia],
      ['Punteggio mediano', r.punteggioMediano],
      ['Fusioni mediane', r.fusioniMediane]
    ];
    datiRigheEl.innerHTML = righe.map(function (x) {
      return '<div class="dati-riga"><span>' + x[0] + '</span><strong>' + x[1] + '</strong></div>';
    }).join('');
    if (datiTestoEl) {
      datiTestoEl.value = DATI.esporta();
    }
  }

  function disegnaLaboratorio() {
    labMoneteEl.textContent = String(progressi.monete || 0);
    labListaEl.innerHTML = META.MIGLIORIE.map(function (m) {
      var liv = META.livelloMiglioria(progressi, m.id);
      var costo = META.prossimoCosto(progressi, m.id);
      var massimo = liv >= m.livelli.length;
      var puo = costo !== null && progressi.monete >= costo;
      return '<li class="miglioria">' +
        '<div class="miglioria__testo">' +
          '<strong>' + m.nome + '</strong>' +
          '<span>' + m.testo + '</span>' +
          '<span class="miglioria__livello">livello ' + liv + '/' + m.livelli.length + '</span>' +
        '</div>' +
        '<button class="miglioria__compra" type="button" data-compra="' + m.id + '"' +
          (massimo || !puo ? ' disabled' : '') + '>' +
          (massimo ? 'al massimo' : costo + ' monete') +
        '</button>' +
      '</li>';
    }).join('');

    Array.prototype.forEach.call(labListaEl.querySelectorAll('[data-compra]'), function (b) {
      b.addEventListener('click', function () {
        if (!compraMiglioria(b.dataset.compra)) { Suono.premuto(); }
      });
    });

    // il barattolo più raro trovato finora, per ricordare perché si gioca
    var presi = META.barattoliSbloccati(progressi);
    var ultimo = presi[presi.length - 1];
    if (ultimo && labArteEl && window.MarmellataBarattoli) {
      labArteEl.hidden = false;
      labArteVasoEl.innerHTML = window.MarmellataBarattoli
        .disegna(ultimo.id, ultimo.colore, ultimo.nome, true);
      labArteTestoEl.textContent = 'Il tuo barattolo più raro: ' + ultimo.nome +
        '. Ne hai ' + presi.length + ' su ' + META.BARATTOLI.length + '.';
    } else if (labArteEl) {
      labArteEl.hidden = true;
    }
  }

  /* compraMiglioria: un solo posto dove passa ogni acquisto, cosi il suono,
   * il salvataggio e il dato registrato restano d'accordo anche quando la
   * miglioria si compra dall'API o da un test. */
  function compraMiglioria(id) {
    var esito = META.compra(progressi, id);
    if (!esito.fatto) { return false; }
    Suono.moneta();
    DATI.registra('acquisto', { miglioria: id, costo: esito.costo });
    salva();
    disegnaLaboratorio();
    moneteEl.textContent = String(progressi.monete);
    return true;
  }

  /* ---------------------------------------------------------------- partita */

  function coloreCasuale() { return Math.floor(casuale() * COLORI.length) % COLORI.length; }

  function nuovaMano() {
    var colore = prossima === null ? coloreCasuale() : prossima;
    prossima = coloreCasuale();
    var livello = 0;
    if (stato.fortuna > 0 && casuale() < stato.fortuna) { livello = 1; }
    mano = { colore: colore, livello: livello, x: mira };
  }

  function nuovaPartita(giornaliera) {
    if (!giornaliera) { seme = (Math.random() * 1e9) >>> 0; }
    casuale = E.creaPrng(seme);

    var mod = META.modificatori(progressi);
    stato = E.creaStato({ larghezza: MW, altezza: MH, spessore: 11 });
    stato.linea = 88;
    stato.tolleranza = mod.tolleranza;
    stato.bonusPunti = mod.bonusPunti;
    stato.fortuna = mod.fortuna;

    particelle = [];
    scosse = 0;
    pausaWow = 0;
    accumulo = 0;
    contaLivello = [0, 0, 0, 0, 0];
    prossima = null;
    mira = MW / 2;
    nuovaMano();

    fineEl.hidden = true;
    inCorso = true;
    inizioPartita = Date.now();
    partite++;
    DATI.registra('partita', { giornaliera: !!giornaliera });
    aggiornaHud();
    mostraGiornaliera();
    mostra('gioco');
    Suono.sblocca();
  }

  function mostraGiornaliera() {
    var oggi = E.seedDelGiorno(new Date());
    giornalieraEl.textContent = seme === oggi ? 'sfida di oggi' : 'partita libera';
    giornalieraEl.classList.toggle('is-oggi', seme === oggi);
  }

  function aggiornaHud() {
    if (!stato) { return; }
    punteggioEl.textContent = String(stato.punteggio);
    recordEl.textContent = String(progressi.totali.migliorPunteggio || 0);
    moneteEl.textContent = String(progressi.monete || 0);
    if (moneteGiocoEl) { moneteGiocoEl.textContent = String(progressi.monete || 0); }
  }

  function fine() {
    inCorso = false;
    Suono.persa();

    DATI.registra('fine', {
      punteggio: stato.punteggio,
      fusioni: stato.fusioni,
      catena: stato.catenaMassima,
      durata: Math.round((Date.now() - inizioPartita) / 1000)
    });

    var esito = META.chiudiPartita(progressi, {
      punteggio: stato.punteggio,
      fusioni: stato.fusioni,
      catena: stato.catenaMassima
    });
    META.aggiungiPuntiStagione(progressi, stato.punteggio);
    salva();

    finePuntiEl.textContent = String(stato.punteggio);
    fineCatenaEl.textContent = String(stato.catenaMassima);
    fineMoneteEl.textContent = '+' + esito.monete;

    fineMissioniEl.innerHTML = esito.missioni.length
      ? esito.missioni.map(function (m) { return '<li>' + m.nome + ' · +' + m.monete + '</li>'; }).join('')
      : '<li class="vuoto">nessuna missione questa volta</li>';

    fineBarattoliEl.innerHTML = esito.barattoli.length
      ? esito.barattoli.map(function (b) { return '<li>Nuovo barattolo: ' + b.nome + '</li>'; }).join('')
      : (esito.prossimo
        ? '<li class="vuoto">ancora ' + Math.max(0, esito.prossimo.soglia - (progressi.totali.punti || 0)) +
          ' punti per ' + esito.prossimo.nome + '</li>'
        : '<li class="vuoto">collezione completa</li>');

    fineEl.hidden = false;
    if (esito.barattoli.length || esito.missioni.length) { Suono.moneta(); }
  }

  /* il marchio sulle clip: compare solo mentre si registra, così il video che
   * gira in chat dice da dove viene */
  function disegnaMarchio() {
    var w = tela.clientWidth || 0;
    var h = tela.clientHeight || 0;
    if (!w || !h) { return; }
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '600 11px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = 'rgba(255, 236, 207, 0.86)';
    ctx.fillText('marmellata', w - 14, h - 12);
    ctx.beginPath();
    ctx.arc(w - 14 - ctx.measureText('marmellata').width - 8, h - 15.5, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 168, 120, 0.95)';
    ctx.fill();
    ctx.restore();
  }

  /* ---------------------------------------------------------------- disegno */

  function adatta() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var campo = tela.parentElement;
    var w = campo.clientWidth || window.innerWidth;
    var h = campo.clientHeight || Math.max(240, window.innerHeight - 150);

    tela.width = Math.floor(w * dpr);
    tela.height = Math.floor(h * dpr);
    tela.style.width = w + 'px';
    tela.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var margineW = 18;
    var margineH = 10;
    scala = Math.min((w - margineW * 2) / MW, (h - margineH * 2) / MH);
    offsetX = (w - MW * scala) / 2;
    offsetY = (h - MH * scala) / 2;
  }

  function gelatina(g, fantasma) {
    var rx = g.r * (g.deformX || 1);
    var ry = g.r * (g.deformY || 1);
    var c = COLORI[g.colore];

    ctx.save();
    ctx.translate(g.x, g.y);

    // ombra
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.86, rx * 0.9, ry * 0.36, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 4, 16, 0.26)';
    ctx.fill();

    var grad = ctx.createRadialGradient(-rx * 0.34, -ry * 0.46, rx * 0.08, 0, 0, rx * 1.2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.14, c.a);
    grad.addColorStop(0.62, c.b);
    grad.addColorStop(1, c.ink);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fantasma ? 'rgba(255,255,255,0.10)' : grad;
    ctx.fill();

    if (!fantasma) {
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.16, rx * 0.8, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.fill();

      var rif = ctx.createRadialGradient(
        -rx * 0.3, -ry * 0.42, rx * 0.02,
        -rx * 0.3, -ry * 0.42, rx * 0.62
      );
      rif.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      rif.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.beginPath();
      ctx.ellipse(-rx * 0.3, -ry * 0.42, rx * 0.52, ry * 0.38, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = rif;
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(0, ry * 0.18, rx * 0.82, ry * 0.66, 0, 0.6, Math.PI - 0.6);
      ctx.lineWidth = Math.max(1, rx * 0.09);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, rx - 0.5, ry - 0.5, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.stroke();

      if (g.livello >= 3) {
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 1.1, ry * 1.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 240, 200, ' + (0.04 + g.livello * 0.02) + ')';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function disegnaParticelle(dt) {
    for (var i = particelle.length - 1; i >= 0; i--) {
      var p = particelle[i];
      p.vita -= dt;
      if (p.vita <= 0) { particelle.splice(i, 1); continue; }
      p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var a = Math.max(0, p.vita / p.vitaMax);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2);
      ctx.fillStyle = p.colore;
      ctx.globalAlpha = a;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function disegna() {
    if (!stato) { return; }
    ctx.clearRect(0, 0, tela.width, tela.height);

    var sx = scosse > 0 ? (Math.random() - 0.5) * scosse * 9 : 0;
    var sy = scosse > 0 ? (Math.random() - 0.5) * scosse * 9 : 0;
    scosse = Math.max(0, scosse - 0.06);

    ctx.save();
    ctx.translate(offsetX + sx, offsetY + sy);
    ctx.scale(scala, scala);

    var b = stato.barattolo;

    // fondo
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, b.raggioAngolo);
    } else {
      ctx.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    }
    var fondo = ctx.createLinearGradient(0, b.y0, 0, b.y1);
    fondo.addColorStop(0, 'rgba(255, 226, 196, 0.07)');
    fondo.addColorStop(0.55, 'rgba(255, 200, 160, 0.12)');
    fondo.addColorStop(1, 'rgba(255, 170, 130, 0.24)');
    ctx.fillStyle = fondo;
    ctx.fill();

    // ombra in fondo: le gelatine devono sembrare dentro qualcosa
    ctx.save();
    ctx.clip();
    var ombra = ctx.createLinearGradient(0, b.y1 - 150, 0, b.y1);
    ombra.addColorStop(0, 'rgba(0, 0, 0, 0)');
    ombra.addColorStop(1, 'rgba(40, 10, 20, 0.42)');
    ctx.fillStyle = ombra;
    ctx.fillRect(b.x0, b.y1 - 150, b.x1 - b.x0, 150);

    var calore = ctx.createRadialGradient(
      (b.x0 + b.x1) / 2, b.y1, 0,
      (b.x0 + b.x1) / 2, b.y1, (b.x1 - b.x0) * 0.9);
    calore.addColorStop(0, 'rgba(255, 176, 138, 0.14)');
    calore.addColorStop(1, 'rgba(255, 176, 138, 0)');
    ctx.fillStyle = calore;
    ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    ctx.restore();

    // spessore del vetro, appena dentro il bordo
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(b.x0 + 4, b.y0 + 4, b.x1 - b.x0 - 8, b.y1 - b.y0 - 6,
        Math.max(2, b.raggioAngolo - 4));
    } else {
      ctx.rect(b.x0 + 4, b.y0 + 4, b.x1 - b.x0 - 8, b.y1 - b.y0 - 6);
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // gelatine
    for (var i = 0; i < stato.gelatine.length; i++) {
      if (!stato.gelatine[i].fusa) { gelatina(stato.gelatine[i], false); }
    }

    // linea
    ctx.beginPath();
    ctx.moveTo(b.x0 + 6, stato.linea);
    ctx.lineTo(b.x1 - 6, stato.linea);
    ctx.setLineDash([9, 9]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = (stato.gelatine.some(function (g) { return g.sopra > 0.2; }))
      ? 'rgba(255, 120, 140, 0.9)'
      : 'rgba(255, 214, 168, 0.5)';
    ctx.stroke();
    ctx.setLineDash([]);

    // la gelatina che stai per lasciare
    if (mano && !stato.persa) {
      gelatina({
        x: mira, y: 38, r: E.RAGGI[mano.livello],
        colore: mano.colore, livello: mano.livello, deformX: 1, deformY: 1
      }, false);

      ctx.beginPath();
      ctx.moveTo(mira, 60);
      ctx.lineTo(mira, stato.linea - 4);
      ctx.setLineDash([4, 10]);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(255, 236, 207, 0.22)';
      ctx.stroke();
      ctx.setLineDash([]);
    }

    disegnaParticelle(1 / 60);

    // vetro sopra
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(b.x0 - 3, b.y0 - 3, b.x1 - b.x0 + 6, b.y1 - b.y0 + 8, b.raggioAngolo);
    } else {
      ctx.rect(b.x0 - 3, b.y0 - 3, b.x1 - b.x0 + 6, b.y1 - b.y0 + 8);
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 236, 207, 0.32)';
    ctx.stroke();

    // bocca del barattolo: una riga chiara in cima, come il bordo del vetro
    ctx.beginPath();
    ctx.moveTo(b.x0 + 14, b.y0 + 1);
    ctx.lineTo(b.x1 - 14, b.y0 + 1);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 236, 207, 0.22)';
    ctx.stroke();

    var grad = ctx.createLinearGradient(b.x0, 0, b.x0 + 54, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(b.x0 + 1, b.y0 + 10, 46, b.y1 - b.y0 - 20);

    ctx.restore();

    if (clip && clip.rec && clip.rec.state === 'recording') { disegnaMarchio(); }
  }

  /* ----------------------------------------------------------------- ciclo */

  function passoFisica(dt) {
    var esito = E.passo(stato, dt);

    if (esito.fusioni.length) {
      for (var k = 0; k < esito.fusioni.length; k++) {
        var f = esito.fusioni[k];
        contaLivello[f.livello] = (contaLivello[f.livello] || 0) + 1;
        Suono.fondi(f.livello, f.catena);
        scosse = Math.min(1, 0.3 + f.catena * 0.14);
        if (f.catena >= 2) { pausaWow = 45; }

        var quante = Math.round((7 + f.catena * 2) * (fps < 45 ? 0.5 : 1));
        for (var n = 0; n < quante; n++) {
          var ang = Math.random() * Math.PI * 2;
          var vel = 60 + Math.random() * 170;
          particelle.push({
            x: f.x, y: f.y,
            vx: Math.cos(ang) * vel,
            vy: Math.sin(ang) * vel - 60,
            r: 2 + Math.random() * 3.4,
            colore: COLORI[f.colore].a,
            vita: 0.5 + Math.random() * 0.4,
            vitaMax: 0.9
          });
        }
      }
      aggiornaHud();
    }

    if (esito.persa && fineEl.hidden) { fine(); }
  }

  function ciclo(ora) {
    var dt = ultimo ? Math.min(0.05, (ora - ultimo) / 1000) : 0.016;
    ultimo = ora;
    if (dt > 0) { fps = fps * 0.9 + (1 / dt) * 0.1; }

    if (schermata === 'gioco' && stato) {
      if (pausaWow > 0) {
        pausaWow -= dt * 1000;
      } else if (!stato.persa && fineEl.hidden && visibile) {
        accumulo += dt;
        var giri = 0;
        while (accumulo >= STEP && giri < 4) {
          passoFisica(STEP);
          accumulo -= STEP;
          giri++;
        }
      }
      disegna();
    }

    requestAnimationFrame(ciclo);
  }

  /* ------------------------------------------------------------------ input */

  function puntoDaEvento(ev) {
    var rect = tela.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left - offsetX) / scala,
      y: (ev.clientY - rect.top - offsetY) / scala
    };
  }

  function muovi(ev) {
    if (!stato || stato.persa || schermata !== 'gioco') { return; }
    var p = puntoDaEvento(ev);
    var b = stato.barattolo;
    var r = E.RAGGI[mano.livello] + 2;
    mira = Math.max(b.x0 + r, Math.min(b.x1 - r, p.x));
  }

  function lascia(ev) {
    if (!stato || stato.persa || schermata !== 'gioco') { return; }
    if (ev) { muovi(ev); }
    E.aggiungiGelatina(stato, mira, 44, mano.colore, mano.livello);
    Suono.caduta();
    nuovaMano();
  }

  tela.addEventListener('pointermove', muovi);
  tela.addEventListener('pointerdown', function (ev) { muovi(ev); Suono.sblocca(); });
  tela.addEventListener('pointerup', function (ev) { lascia(ev); });
  window.addEventListener('resize', adatta);
  window.addEventListener('orientationchange', function () { setTimeout(adatta, 120); });
  if (window.ResizeObserver) {
    new ResizeObserver(function () { if (schermata === 'gioco') { adatta(); } }).observe(tela.parentElement);
  }
  document.addEventListener('visibilitychange', function () {
    visibile = !document.hidden;
    ultimo = 0;
  });
  window.addEventListener('keydown', function (ev) {
    if (schermata !== 'gioco' || !stato) { return; }
    if (ev.key === 'ArrowLeft') { mira = Math.max(stato.barattolo.x0 + 20, mira - 12); }
    if (ev.key === 'ArrowRight') { mira = Math.min(stato.barattolo.x1 - 20, mira + 12); }
    if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); lascia(null); }
  });

  /* -------------------------------------------------------- clip condivisibile */

  function avviaClip() {
    if (!tela.captureStream || !window.MediaRecorder) { return; }
    var tipo = window.MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9' : 'video/webm';
    var flusso;
    try { flusso = tela.captureStream(30); } catch (e) { return; }
    var rec;
    try {
      rec = new window.MediaRecorder(flusso, { mimeType: tipo, videoBitsPerSecond: 2500000 });
    } catch (e) { return; }

    var pezzi = [];
    rec.ondataavailable = function (e) {
      if (!e.data || !e.data.size) { return; }
      pezzi.push({ quando: Date.now(), dato: e.data });
      var taglio = Date.now() - 12000;
      pezzi = pezzi.filter(function (p) { return p.quando >= taglio; });
    };
    rec.start(1000);
    clip = { rec: rec, pezzi: function () { return pezzi; } };
  }

  function salvaClip() {
    if (!clip || !clip.pezzi().length) {
      clipBtn.textContent = 'clip non disponibile';
      return;
    }
    var blob = new Blob(clip.pezzi().map(function (p) { return p.dato; }), { type: 'video/webm' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'marmellata-' + Date.now() + '.webm';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    Suono.moneta();
    DATI.registra('clip');
    clipBtn.textContent = 'clip salvata';
    setTimeout(function () { clipBtn.textContent = 'Salva clip'; }, 2200);
  }

  /* ------------------------------------------------------------------ pulsanti */

  function collega(id, azione) {
    var el = document.getElementById(id);
    if (el) { el.addEventListener('click', function () { Suono.premuto(); azione(); }); }
  }

  collega('home-gioca', function () { nuovaPartita(false); });
  collega('home-oggi', function () {
    seme = E.seedDelGiorno(new Date());
    nuovaPartita(true);
  });
  collega('home-collezione', function () { mostra('collezione'); });
  collega('home-laboratorio', function () { mostra('laboratorio'); });
  collega('coll-indietro', function () { mostra('home'); });
  collega('lab-indietro', function () { mostra('home'); });
  collega('home-dati', function () { mostra('dati'); });
  collega('dati-indietro', function () { mostra('home'); });
  collega('gioco-indietro', function () { inCorso = false; mostra('home'); });

  rigiocaBtn.addEventListener('click', function () {
    DATI.registra('rigioca');
    nuovaPartita(false);
  });
  fineHomeBtn.addEventListener('click', function () { mostra('home'); });
  clipBtn.addEventListener('click', function () { Suono.premuto(); salvaClip(); });

  var datiScaricaBtn = document.getElementById('dati-scarica');
  if (datiScaricaBtn) {
    datiScaricaBtn.addEventListener('click', function () {
      var blob = new Blob([DATI.esporta()], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'marmellata-dati-' + Date.now() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    });
  }
  var datiAzzeraBtn = document.getElementById('dati-azzera');
  if (datiAzzeraBtn) {
    datiAzzeraBtn.addEventListener('click', function () {
      DATI.azzera();
      disegnaDati();
    });
  }

  suonoBtn.addEventListener('click', function () {
    var acceso = !Suono.acceso();
    Suono.accendi(acceso);
    suonoBtn.textContent = acceso ? 'Suono acceso' : 'Suono spento';
    suonoBtn.setAttribute('aria-pressed', acceso ? 'true' : 'false');
  });

  /* -------------------------------------------------------------- esposizione */

  window.__marmellata = {
    stato: function () {
      if (!stato) { return { punteggio: 0, gelatine: 0, persa: false, fusioni: 0, catenaMassima: 0, riempimento: 0, cima: 9999, linea: 88, seme: seme }; }
      return {
        punteggio: stato.punteggio,
        gelatine: E.contaGelatine(stato),
        persa: stato.persa,
        fusioni: stato.fusioni,
        catenaMassima: stato.catenaMassima,
        riempimento: E.riempiemento(stato),
        cima: stato.gelatine.reduce(function (m, g) { return Math.min(m, g.y - g.r); }, 9999),
        linea: stato.linea,
        tolleranza: stato.tolleranza,
        bonusPunti: stato.bonusPunti,
        vite: partite,
        seme: seme
      };
    },
    schermata: function () { return schermata; },
    vai: function (nome) { mostra(nome); },
    gioca: function (giornaliera) { nuovaPartita(!!giornaliera); },
    progressi: function () { return JSON.parse(JSON.stringify(progressi)); },
    compra: function (id) {
      var esito = META.compra(progressi, id);
      if (esito.fatto) {
        DATI.registra('acquisto', { miglioria: id, costo: esito.costo });
        salva();
        disegnaLaboratorio();
        moneteEl.textContent = String(progressi.monete);
      }
      return esito;
    },
    rilascia: function (x) {
      if (typeof x === 'number' && stato) {
        var b = stato.barattolo;
        mira = Math.max(b.x0 + 20, Math.min(b.x1 - 20, x));
      }
      lascia(null);
    },
    goccia: function (x, colore, livello) {
      if (!stato) { return; }
      E.aggiungiGelatina(stato, x, 50,
        typeof colore === 'number' ? colore : 0,
        typeof livello === 'number' ? livello : 0);
    },
    nuova: function () { nuovaPartita(false); },
    giornaliera: function () {
      seme = E.seedDelGiorno(new Date());
      nuovaPartita(true);
    },
    avanza: function (secondi) {
      if (!stato) { return null; }
      var n = Math.round((secondi || 1) * 60);
      for (var i = 0; i < n && !stato.persa; i++) {
        var esito = E.passo(stato, 1 / 60);
        if (esito.fusioni.length) { aggiornaHud(); }
      }
      if (stato.persa && fineEl.hidden) { fine(); }
      return this.stato();
    },
    clip: function () {
      return {
        supportata: !!(tela.captureStream && window.MediaRecorder),
        attiva: !!(clip && clip.rec && clip.rec.state === 'recording'),
        pezzi: clip ? clip.pezzi().length : 0
      };
    },
    fps: function () { return Math.round(fps); },
    dati: function () { return DATI.riassunto(); },
    eventi: function () { return DATI.elenco().length; }
  };

  /* ------------------------------------------------------------------- avvio */

  function registraServiceWorker() {
    if (!('serviceWorker' in navigator)) { return; }
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') { return; }
    navigator.serviceWorker.register('sw.js').catch(function () { /* niente */ });
  }

  function avvia() {
    registraServiceWorker();
    DATI.registra('avvio', { schermo: window.innerWidth + 'x' + window.innerHeight });
    var salvato = null;
    try { salvato = localStorage.getItem('marmellata-suono'); } catch (e) {}
    var acceso = salvato !== '0';
    Suono.accendi(acceso);
    suonoBtn.textContent = acceso ? 'Suono acceso' : 'Suono spento';
    suonoBtn.setAttribute('aria-pressed', acceso ? 'true' : 'false');

    carica();
    adatta();
    mostra('home');
    avviaClip();
    requestAnimationFrame(ciclo);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', avvia);
  } else {
    avvia();
  }
})();
