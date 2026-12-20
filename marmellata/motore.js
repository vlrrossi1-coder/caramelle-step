/* motore.js — la fisica e le regole di Marmellata, senza DOM.
 * Gira nel browser (window.MarmellataEngine) e in Node (require) per i test.
 *
 * Regole: le gelatine cadono nel barattolo, quelle uguali che si toccano si
 * fondono in una più grande. Se una gelatina resta sopra la linea per troppo
 * tempo, la partita è persa.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.MarmellataEngine = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* --------------------------------------------------------------- costanti */

  // raggio per livello: 0 più piccolo, 4 più grande
  var RAGGI = [13, 18, 25, 34, 45];

  var MAX_LIVELLO = RAGGI.length - 1;

  var GRAVITA = 1900;
  var ATTRITO_ARIA = 0.998;
  var RIMBALZO = 0.16;
  var ATTRITO_CONTATTO = 0.14;
  var TOLLERANZA_FUSIONE = 1.04;   // si fondono appena si sfiorano

  var TEMPO_SOPRA_LINEA = 1.6;   // secondi sopra la linea prima di perdere
  var TEMPO_APPENA_NATA = 0.55;  // non può far perdere appena creata

  /* ------------------------------------------------------------------ caso */

  // mulberry32: piccolo, veloce, deterministico
  function creaPrng(seme) {
    var a = (seme >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // il seme del giorno: tutti giocano la stessa sequenza
  function seedDelGiorno(data) {
    var d = data || new Date();
    var anno = d.getFullYear();
    var mese = d.getMonth() + 1;
    var giorno = d.getDate();
    return (anno * 10000 + mese * 100 + giorno) >>> 0;
  }

  /* --------------------------------------------------------------- punteggi */

  // fondere due gelatine vale tanto più quanto sono grandi; le catene pagano
  function punteggioFusione(livello, catena) {
    var base = [2, 5, 12, 26, 55][livello] || 60;
    var moltiplicatore = 1 + Math.max(0, (catena || 1) - 1) * 0.5;
    return Math.round(base * moltiplicatore);
  }

  /* ------------------------------------------------------------------ stato */

  function creaStato(opzioni) {
    var o = opzioni || {};
    var larghezza = o.larghezza || 360;
    var altezza = o.altezza || 560;
    var spessore = o.spessore || 10;

    return {
      larghezza: larghezza,
      altezza: altezza,
      // il barattolo: pareti dentro cui rimbalzano le gelatine
      barattolo: {
        x0: spessore,
        x1: larghezza - spessore,
        y0: spessore,
        y1: altezza - spessore,
        raggioAngolo: 26
      },
      linea: altezza * 0.18,   // sopra questa riga per troppo tempo: persa
      // modificatori del laboratorio
      tolleranza: TEMPO_SOPRA_LINEA,
      bonusPunti: 1,
      fortuna: 0,              // probabilità che la gelatina nasca già grande
      gelatine: [],
      punteggio: 0,
      fusioni: 0,
      catenaMassima: 0,
      persa: false,
      tempo: 0,
      prossimoId: 1
    };
  }

  function creaGelatina(id, x, y, colore, livello) {
    var r = RAGGI[livello];
    return {
      id: id,
      x: x, y: y,
      vx: 0, vy: 0,
      colore: colore,
      livello: livello,
      r: r,
      massa: r * r,
      tempo: 0,
      sopra: 0,      // secondi passati sopra la linea
      // deformazione a molla: due assi con la loro velocità, tendono a 1
      deformX: 1,
      deformY: 1,
      velX: 0,
      velY: 0,
      fusa: false
    };
  }

  function aggiungiGelatina(stato, x, y, colore, livello) {
    var g = creaGelatina(stato.prossimoId++, x, y, colore, livello || 0);
    stato.gelatine.push(g);
    return g;
  }

  /* ---------------------------------------------------------------- fisica */

  function limiti(g, b) {
    var r = g.r;
    if (g.x - r < b.x0) {
      g.x = b.x0 + r; g.vx = Math.abs(g.vx) * RIMBALZO;
      g.deformX = 0.88; g.velX = 0.6;
    }
    if (g.x + r > b.x1) {
      g.x = b.x1 - r; g.vx = -Math.abs(g.vx) * RIMBALZO;
      g.deformX = 0.88; g.velX = -0.6;
    }
    if (g.y - r < b.y0) {
      g.y = b.y0 + r; g.vy = Math.abs(g.vy) * RIMBALZO;
      g.deformY = 0.88; g.velY = 0.6;
    }
  }

  function coppia(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var d2 = dx * dx + dy * dy;
    var somma = a.r + b.r;
    if (d2 >= somma * somma) { return null; }
    if (d2 < 0.0001) {
      // due gelatine esattamente una sopra l'altra: senza una direzione
      // scelta a mano non si separerebbero mai e il mucchio affonderebbe
      var ang = (a.id * 2.399 + b.id * 1.618) % (Math.PI * 2);
      return { dx: Math.cos(ang), dy: Math.sin(ang), d: 0, somma: somma };
    }
    var d = Math.sqrt(d2);
    return { dx: dx / d, dy: dy / d, d: d, somma: somma };
  }

  function separa(a, b, info, spinta) {
    var mTot = a.massa + b.massa;
    var correzione = (info.somma - info.d) * (spinta || 0.5);
    var qa = (b.massa / mTot) * correzione;
    var qb = (a.massa / mTot) * correzione;
    a.x -= info.dx * qa; a.y -= info.dy * qa;
    b.x += info.dx * qb; b.y += info.dy * qb;
  }

  function rimbalza(a, b, info) {
    var rvx = b.vx - a.vx;
    var rvy = b.vy - a.vy;
    var normale = rvx * info.dx + rvy * info.dy;
    if (normale > 0) { return; }
    var mTot = a.massa + b.massa;
    var j = (-(1 + RIMBALZO) * normale) / (1 / a.massa + 1 / b.massa);
    a.vx -= (j / a.massa) * info.dx;
    a.vy -= (j / a.massa) * info.dy;
    b.vx += (j / b.massa) * info.dx;
    b.vy += (j / b.massa) * info.dy;

    // attrito: frena la componente tangenziale
    var tx = -info.dy, ty = info.dx;
    var vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
    var jt = (-vt * ATTRITO_CONTATTO) / (1 / a.massa + 1 / b.massa);
    a.vx -= (jt / a.massa) * tx * -1;
    a.vy -= (jt / a.massa) * ty * -1;
    b.vx += (jt / b.massa) * tx * -1;
    b.vy += (jt / b.massa) * ty * -1;

    if (normale < -520) {
      var botta = Math.min(0.2, (Math.abs(normale) - 520) / 2600);
      schiaccia(a, botta);
      schiaccia(b, botta);
    }
  }

  function fondi(stato, a, b) {
    var livello = Math.min(a.livello + 1, MAX_LIVELLO);
    var x = (a.x + b.x) / 2;
    var y = (a.y + b.y) / 2;

    // le due gelatine spariscono, una nuova nasce al posto loro
    a.fusa = true;
    b.fusa = true;

    var nuova = creaGelatina(stato.prossimoId++, x, y, a.colore, livello);
    nuova.vy = (a.vy + b.vy) * 0.35;
    nuova.vx = (a.vx + b.vx) * 0.35;
    nuova.deformX = 0.84;
    nuova.deformY = 1.18;
    nuova.velX = 1.6;
    nuova.velY = -1;
    nuova.appenaFusa = true;
    stato.gelatine.push(nuova);

    return nuova;
  }

  // una molla smorzata riporta la gelatina alla sua forma: è questo che la fa
  // sembrare morbida invece che rigida
  function molla(p, dt) {
    var K = 260;
    var SMORZA = 17;

    p.velX += (1 - p.deformX) * K * dt;
    p.velX -= p.velX * SMORZA * dt;
    p.deformX += p.velX * dt;

    p.velY += (1 - p.deformY) * K * dt;
    p.velY -= p.velY * SMORZA * dt;
    p.deformY += p.velY * dt;

    // niente molle fuori controllo
    if (p.deformX < 0.72) { p.deformX = 0.72; p.velX = 0; }
    if (p.deformX > 1.32) { p.deformX = 1.32; p.velX = 0; }
    if (p.deformY < 0.72) { p.deformY = 0.72; p.velY = 0; }
    if (p.deformY > 1.32) { p.deformY = 1.32; p.velY = 0; }
  }

  function schiaccia(p, forza) {
    var q = Math.min(0.42, forza);
    p.deformY = 1 - q;
    p.deformX = 1 + q * 0.8;
  }

  /* un passo di fisica. dt in secondi (consigliato 1/120) */
  function passo(stato, dt) {
    if (stato.persa) { return { fusioni: [], persa: true }; }

    var g = stato.gelatine;
    var b = stato.barattolo;
    var eventi = [];
    var i, j, p;

    stato.tempo += dt;

    // integra
    for (i = 0; i < g.length; i++) {
      p = g[i];
      if (p.fusa) { continue; }
      p.tempo += dt;
      p.vy += GRAVITA * dt;
      p.vx *= ATTRITO_ARIA;
      p.vy *= ATTRITO_ARIA;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      molla(p, dt);
      limiti(p, b);

      // il fondo
      if (p.y + p.r > b.y1) {
        p.y = b.y1 - p.r;
        if (Math.abs(p.vy) > 320) { schiaccia(p, Math.min(0.16, Math.abs(p.vy) / 3200)); }
        p.vy = -Math.abs(p.vy) * RIMBALZO;
        p.vx *= 0.86;
      }
    }

    // collisioni fra gelatine: quattro giri di rilassamento, altrimenti in un
    // mucchio stretto i corpi si compenetrano e la pila "affonda" nel fondo
    for (var giro = 0; giro < 4; giro++) {
      for (i = 0; i < g.length; i++) {
        if (g[i].fusa) { continue; }
        for (j = i + 1; j < g.length; j++) {
          if (g[j].fusa) { continue; }
          var info = coppia(g[i], g[j]);
          if (!info) { continue; }
          separa(g[i], g[j], info, 0.5);
          if (giro === 0) { rimbalza(g[i], g[j], info); }
          limiti(g[i], b);
          limiti(g[j], b);
        }
      }
    }

    // fusioni, dopo che si sono assestate
    var catena = 0;
    var fatte = [];
    var ancora = true;
    var guardia = 0;

    while (ancora && guardia < 40) {
      ancora = false;
      guardia++;
      for (i = 0; i < g.length; i++) {
        if (g[i].fusa) { continue; }
        for (j = i + 1; j < g.length; j++) {
          if (g[j].fusa) { continue; }
          var a = g[i], c = g[j];
          if (a.colore !== c.colore || a.livello !== c.livello) { continue; }
          if (a.livello >= MAX_LIVELLO) { continue; }
          var dist = Math.hypot(c.x - a.x, c.y - a.y);
          if (dist > (a.r + c.r) * TOLLERANZA_FUSIONE) { continue; }

          catena++;
          var nuova = fondi(stato, a, c);
          var punti = Math.round(punteggioFusione(a.livello, catena) * (stato.bonusPunti || 1));
          stato.punteggio += punti;
          stato.fusioni++;
          if (catena > stato.catenaMassima) { stato.catenaMassima = catena; }
          fatte.push({
            x: nuova.x, y: nuova.y, r: nuova.r, colore: nuova.colore,
            livello: nuova.livello, catena: catena, punti: punti
          });
          ancora = true;
        }
      }
      // le fuse escono dal tavolo
      g = stato.gelatine = stato.gelatine.filter(function (t) { return !t.fusa; });
    }

    // linea: chi resta sopra troppo a lungo fa perdere la partita
    var sopra = false;
    for (i = 0; i < g.length; i++) {
      p = g[i];
      if (p.tempo < TEMPO_APPENA_NATA) { continue; }
      if (p.y - p.r < stato.linea) {
        p.sopra += dt;
        if (p.sopra > (stato.tolleranza || TEMPO_SOPRA_LINEA)) { stato.persa = true; }
        sopra = true;
      } else {
        p.sopra = Math.max(0, p.sopra - dt * 2);
      }
    }

    for (i = 0; i < g.length; i++) { delete g[i].appenaFusa; }

    return { fusioni: fatte, persa: stato.persa, sopra: sopra };
  }

  /* --------------------------------------------------------------- utility */

  function contaGelatine(stato) {
    return stato.gelatine.filter(function (t) { return !t.fusa; }).length;
  }

  function riempiemento(stato) {
    // quanto è pieno il barattolo, 0..1 (area delle gelatine / area utile)
    var b = stato.barattolo;
    var area = (b.x1 - b.x0) * (b.y1 - b.y0);
    var somma = 0;
    stato.gelatine.forEach(function (g) {
      if (!g.fusa) { somma += Math.PI * g.r * g.r; }
    });
    return Math.min(1, somma / area);
  }

  return {
    RAGGI: RAGGI,
    MAX_LIVELLO: MAX_LIVELLO,
    GRAVITA: GRAVITA,
    TEMPO_SOPRA_LINEA: TEMPO_SOPRA_LINEA,
    creaPrng: creaPrng,
    seedDelGiorno: seedDelGiorno,
    punteggioFusione: punteggioFusione,
    creaStato: creaStato,
    aggiungiGelatina: aggiungiGelatina,
    passo: passo,
    contaGelatine: contaGelatine,
    riempiemento: riempiemento
  };
});
