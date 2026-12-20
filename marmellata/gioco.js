/* gioco.js — il prototipo di Marmellata: barattolo, gelatine, fusione, suono.
 * Nessuna dipendenza. Canvas 2D, un pollice.
 */
(function () {
  'use strict';

  var E = window.MarmellataEngine;

  var COLORI = [
    { nome: 'lampone',   a: '#ff8fa8', b: '#e01f4e', ink: '#5c0a1f' },
    { nome: 'pistacchio', a: '#b6e57a', b: '#5aa832', ink: '#1f4210' },
    { nome: 'mirtillo',   a: '#93a3ff', b: '#3f43c9', ink: '#101448' },
    { nome: 'limone',     a: '#ffe790', b: '#f0b322', ink: '#4a3200' }
  ];

  /* ------------------------------------------------------------------ suono */

  var Suono = (function () {
    var ctx = null;
    var acceso = true;

    function pronto() {
      if (!ctx) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (C) { ctx = new C(); }
      }
      if (ctx && ctx.state === 'suspended') { ctx.resume(); }
      return ctx;
    }

    function tono(freq, durata, tipo, volume, scivola) {
      if (!acceso) { return; }
      var c = pronto();
      if (!c) { return; }
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (scivola) { o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * scivola), c.currentTime + durata); }
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(volume || 0.12, c.currentTime + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + durata);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + durata + 0.02);
    }

    return {
      accendi: function (v) { acceso = v; if (v) { pronto(); } },
      acceso: function () { return acceso; },
      caduta: function () { tono(180, 0.1, 'sine', 0.05, 0.7); },
      atterra: function (forza) { tono(120 + forza * 60, 0.09, 'triangle', 0.05 + forza * 0.05, 0.6); },
      fondi: function (livello, catena) {
        var base = 420 * Math.pow(1.22, livello) * Math.pow(1.08, Math.max(0, catena - 1));
        tono(base, 0.14, 'sine', 0.13, 1.5);
        setTimeout(function () { tono(base * 1.5, 0.1, 'triangle', 0.07, 1.2); }, 55);
      },
      persa: function () {
        tono(320, 0.3, 'sine', 0.1, 0.4);
        setTimeout(function () { tono(200, 0.45, 'sine', 0.09, 0.3); }, 160);
      },
      spingi: function () { tono(560, 0.07, 'square', 0.04, 1.3); }
    };
  })();

  /* ------------------------------------------------------------------ stato */

  var tela = document.getElementById('tela');
  var ctx = tela.getContext('2d');
  var punteggioEl = document.getElementById('punteggio');
  var recordEl = document.getElementById('record');
  var suonoBtn = document.getElementById('suono');
  var fineEl = document.getElementById('fine');
  var finePuntiEl = document.getElementById('fine-punti');
  var fineCatenaEl = document.getElementById('fine-catena');
  var rigiocaBtn = document.getElementById('rigioca');
  var giornalieraEl = document.getElementById('giornaliera');

  var MW = 400;   // larghezza logica del barattolo
  var MH = 520;   // altezza logica

  var stato = null;
  var seme = E.seedDelGiorno(new Date());
  var casuale = E.creaPrng(seme);
  var mano = null;          // gelatina che aspetta di cadere
  var prossima = null;
  var mira = MW / 2;
  var scala = 1;
  var offsetX = 0;
  var offsetY = 0;
  var particelle = [];
  var scosse = 0;
  var ultimo = 0;
  var accumulo = 0;
  var STEP = 1 / 60;
  var partite = 0;

  function coloreCasuale(rnd) {
    return Math.floor(rnd() * COLORI.length) % COLORI.length;
  }

  function nuovaMano() {
    var colore = prossima === null ? coloreCasuale(casuale) : prossima;
    prossima = coloreCasuale(casuale);
    mano = { colore: colore, livello: 0, x: mira, y: 44 };
  }

  function nuovaPartita(mantieniSeme) {
    if (!mantieniSeme) { seme = (Math.random() * 1e9) >>> 0; }
    casuale = E.creaPrng(seme);
    stato = E.creaStato({ larghezza: MW, altezza: MH, spessore: 11 });
    stato.linea = 88;
    particelle = [];
    scosse = 0;
    prossima = null;
    mira = MW / 2;
    nuovaMano();
    fineEl.hidden = true;
    partite++;
    aggiornaHud();
    mostraGiornaliera();
  }

  function mostraGiornaliera() {
    var oggi = E.seedDelGiorno(new Date());
    giornalieraEl.textContent = seme === oggi ? 'sfida di oggi' : 'partita libera';
    giornalieraEl.classList.toggle('is-oggi', seme === oggi);
  }

  /* ------------------------------------------------------------- interfaccia */

  function aggiornaHud() {
    punteggioEl.textContent = String(stato.punteggio);
    var record = Number(localStorage.getItem('marmellata-record') || 0);
    if (stato.punteggio > record) {
      record = stato.punteggio;
      localStorage.setItem('marmellata-record', String(record));
    }
    recordEl.textContent = String(record);
  }

  function fine() {
    Suono.persa();
    finePuntiEl.textContent = String(stato.punteggio);
    fineCatenaEl.textContent = String(stato.catenaMassima);
    fineEl.hidden = false;
  }

  /* ---------------------------------------------------------------- disegno */

  function adatta() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    // il canvas sta dentro la sua area, non sopra tutto lo schermo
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

  function vetro() {
    var b = stato.barattolo;
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scala, scala);

    // corpo del barattolo
    var x = b.x0, y = b.y0, w = b.x1 - b.x0, h = b.y1 - b.y0;
    var r = b.raggioAngolo;

    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x - 6, y - 6, w + 12, h + 14, r);
    } else {
      ctx.rect(x - 6, y - 6, w + 12, h + 14);
    }
    ctx.fillStyle = 'rgba(255, 244, 228, 0.06)';
    ctx.fill();

    // la linea oltre la quale si perde
    ctx.beginPath();
    ctx.moveTo(b.x0 + 6, stato.linea);
    ctx.lineTo(b.x1 - 6, stato.linea);
    ctx.setLineDash([9, 9]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 210, 160, 0.42)';
    ctx.stroke();
    ctx.setLineDash([]);

    // riflesso del vetro sulla sinistra
    var grad = ctx.createLinearGradient(x, 0, x + 46, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 2, y + 6, 42, h - 12);

    ctx.restore();
  }

  function gelatina(g, fantasma) {
    var squash = Math.min(1, g.squash || 0);
    var rx = g.r * (1 + 0.2 * squash);
    var ry = g.r * (1 - 0.2 * squash);
    var c = COLORI[g.colore];

    ctx.save();
    ctx.translate(g.x, g.y);

    // ombra sotto
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.82, rx * 0.92, ry * 0.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 4, 16, 0.28)';
    ctx.fill();

    // corpo: chiaro in alto a sinistra, pieno in basso, con un alone più limpido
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
      // velo trasparente: la gelatina è morbida, non opaca
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.16, rx * 0.8, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.fill();

      // riflesso grande e morbido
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

      // bordo luminoso in basso: la luce passa attraverso
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.18, rx * 0.82, ry * 0.66, 0, 0.6, Math.PI - 0.6);
      ctx.lineWidth = Math.max(1, rx * 0.09);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.stroke();

      // contorno
      ctx.beginPath();
      ctx.ellipse(0, 0, rx - 0.5, ry - 0.5, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.stroke();

      // le gelatine grandi brillano di più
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
    ctx.clearRect(0, 0, tela.width, tela.height);

    var scossaLaterale = scosse > 0 ? (Math.random() - 0.5) * scosse * 8 : 0;
    var scossaVert = scosse > 0 ? (Math.random() - 0.5) * scosse * 8 : 0;
    scosse = Math.max(0, scosse - 0.06);

    ctx.save();
    ctx.translate(offsetX + scossaLaterale, offsetY + scossaVert);
    ctx.scale(scala, scala);

    // fondo del barattolo
    ctx.save();
    ctx.beginPath();
    var b = stato.barattolo;
    if (ctx.roundRect) {
      ctx.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, b.raggioAngolo);
    } else {
      ctx.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    }
    var fondo = ctx.createLinearGradient(0, b.y0, 0, b.y1);
    fondo.addColorStop(0, 'rgba(255, 226, 196, 0.05)');
    fondo.addColorStop(1, 'rgba(255, 180, 140, 0.12)');
    ctx.fillStyle = fondo;
    ctx.fill();
    ctx.restore();

    // gelatine
    for (var i = 0; i < stato.gelatine.length; i++) {
      var g = stato.gelatine[i];
      if (!g.fusa) { gelatina(g, false); }
    }

    // la linea
    ctx.beginPath();
    ctx.moveTo(b.x0 + 6, stato.linea);
    ctx.lineTo(b.x1 - 6, stato.linea);
    ctx.setLineDash([9, 9]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 214, 168, 0.5)';
    ctx.stroke();
    ctx.setLineDash([]);

    // la gelatina che stai per lasciare
    if (mano && !stato.persa) {
      var finta = { x: mira, y: 38, r: E.RAGGI[mano.livello], colore: mano.colore, livello: mano.livello, squash: 0 };
      gelatina(finta, false);

      // guida a terra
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

    // pareti del barattolo sopra tutto
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(b.x0 - 3, b.y0 - 3, b.x1 - b.x0 + 6, b.y1 - b.y0 + 8, b.raggioAngolo);
    } else {
      ctx.rect(b.x0 - 3, b.y0 - 3, b.x1 - b.x0 + 6, b.y1 - b.y0 + 8);
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 236, 207, 0.3)';
    ctx.stroke();

    // riflesso del vetro
    var grad = ctx.createLinearGradient(b.x0, 0, b.x0 + 54, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(b.x0 + 1, b.y0 + 10, 46, b.y1 - b.y0 - 20);

    ctx.restore();
    vetro();
  }

  /* ----------------------------------------------------------------- ciclo */

  function passoFisica(dt) {
    var esito = E.passo(stato, dt);

    if (esito.fusioni.length) {
      for (var k = 0; k < esito.fusioni.length; k++) {
        var f = esito.fusioni[k];
        Suono.fondi(f.livello, f.catena);
        scosse = Math.min(1, 0.28 + f.catena * 0.12);

        for (var n = 0; n < 7 + f.catena * 2; n++) {
          var ang = Math.random() * Math.PI * 2;
          var vel = 60 + Math.random() * 160;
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

    if (stato && !stato.persa && fineEl.hidden) {
      accumulo += dt;
      var giri = 0;
      while (accumulo >= STEP && giri < 4) {
        passoFisica(STEP);
        accumulo -= STEP;
        giri++;
      }
    }

    if (stato) { disegna(); }
    requestAnimationFrame(ciclo);
  }

  /* ----------------------------------------------------------------- input */

  function puntoDaEvento(ev) {
    var rect = tela.getBoundingClientRect();
    var px = ev.clientX - rect.left;
    var py = ev.clientY - rect.top;
    return {
      x: (px - offsetX) / scala,
      y: (py - offsetY) / scala
    };
  }

  function muovi(ev) {
    if (!stato || stato.persa) { return; }
    var p = puntoDaEvento(ev);
    var b = stato.barattolo;
    var r = E.RAGGI[mano.livello] + 2;
    mira = Math.max(b.x0 + r, Math.min(b.x1 - r, p.x));
  }

  function lascia(ev) {
    if (!stato || stato.persa) { return; }
    if (ev) { muovi(ev); }
    var r = E.RAGGI[mano.livello];
    E.aggiungiGelatina(stato, mira, 44, mano.colore, mano.livello);
    Suono.caduta();
    nuovaMano();
  }

  tela.addEventListener('pointermove', muovi);
  tela.addEventListener('pointerdown', function (ev) { muovi(ev); });
  tela.addEventListener('pointerup', function (ev) { lascia(ev); });
  window.addEventListener('resize', adatta);
  window.addEventListener('orientationchange', function () { setTimeout(adatta, 120); });
  if (window.ResizeObserver) {
    new ResizeObserver(function () { adatta(); }).observe(tela.parentElement);
  }
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowLeft') { mira = Math.max(stato.barattolo.x0 + 20, mira - 12); }
    if (ev.key === 'ArrowRight') { mira = Math.min(stato.barattolo.x1 - 20, mira + 12); }
    if (ev.key === ' ' || ev.key === 'Enter') { lascia(null); }
  });

  rigiocaBtn.addEventListener('click', function () { nuovaPartita(false); });
  suonoBtn.addEventListener('click', function () {
    var acceso = !Suono.acceso();
    Suono.accendi(acceso);
    suonoBtn.textContent = acceso ? 'Suono acceso' : 'Suono spento';
    suonoBtn.setAttribute('aria-pressed', acceso ? 'true' : 'false');
  });

  /* ------------------------------------------------------------- esposizione */

  window.__marmellata = {
    stato: function () {
      return {
        punteggio: stato.punteggio,
        gelatine: E.contaGelatine(stato),
        persa: stato.persa,
        fusioni: stato.fusioni,
        catenaMassima: stato.catenaMassima,
        riempimento: E.riempiemento(stato),
        cima: stato.gelatine.reduce(function (m, g) {
          return Math.min(m, g.y - g.r);
        }, 9999),
        linea: stato.linea,
        vite: partite,
        seme: seme
      };
    },
    posizione: function () { return { x: mira }; },
    rilascia: function (x) {
      if (typeof x === 'number') {
        var b = stato.barattolo;
        mira = Math.max(b.x0 + 20, Math.min(b.x1 - 20, x));
      }
      lascia(null);
    },
    nuova: function () { nuovaPartita(false); },
    /** usato dai test: fa scorrere la simulazione senza dipendere dai frame */
    avanza: function (secondi) {
      var n = Math.round((secondi || 1) * 60);
      for (var i = 0; i < n && !stato.persa; i++) {
        var esito = E.passo(stato, 1 / 60);
        if (esito.fusioni.length) { aggiornaHud(); }
      }
      if (stato.persa && fineEl.hidden) { fine(); }
      return {
        punteggio: stato.punteggio,
        gelatine: E.contaGelatine(stato),
        persa: stato.persa,
        fusioni: stato.fusioni,
        cima: stato.gelatine.reduce(function (m, g) { return Math.min(m, g.y - g.r); }, 9999),
        linea: stato.linea
      };
    },
    giornaliera: function () {
      seme = E.seedDelGiorno(new Date());
      nuovaPartita(true);
    },
    /** usato dai test: una gelatina precisa, di un colore preciso */
    goccia: function (x, colore, livello) {
      E.aggiungiGelatina(stato, x, 50,
        typeof colore === 'number' ? colore : 0,
        typeof livello === 'number' ? livello : 0);
    },
    /** usato dai test: fa cadere N gelatine in colonne precise */
    riempi: function (quante) {
      for (var i = 0; i < quante; i++) {
        var b = stato.barattolo;
        var r = E.RAGGI[0];
        var x = b.x0 + r + 4 + ((i * 37) % Math.floor(b.x1 - b.x0 - 2 * r - 8));
        E.aggiungiGelatina(stato, x, 44, i % COLORI.length, 0);
      }
    }
  };

  /* ----------------------------------------------------------------- avvio */

  function avvia() {
    adatta();
    nuovaPartita(true);
    requestAnimationFrame(ciclo);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', avvia);
  } else {
    avvia();
  }
})();
