/* test/calibra.js — gioca i livelli generati con un giocatore "distratto"
 * (prende la prima mossa valida) e misura se sono vincibili.
 *   node test/calibra.js
 */
'use strict';

var E = require('../engine.js');
var L = require('../livelli.js');

var R = 9, C = 9;

function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function primaMossa(bd) {
  for (var r = 0; r < R; r++) {
    for (var c = 0; c < C; c++) {
      if (c + 1 < C && E.trySwap(bd, r, c, r, c + 1)) { return [[r, c], [r, c + 1]]; }
      if (r + 1 < R && E.trySwap(bd, r, c, r + 1, c)) { return [[r, c], [r + 1, c]]; }
    }
  }
  return null;
}

/* Bot "attento": prova tutte le mosse valide e sceglie quella che avvicina
 * di più all'obiettivo. Assomiglia a un giocatore che guarda la plancia. */
function migliorMossa(bd, liv, gel) {
  var o = liv.obiettivo;
  var migliore = null;
  var migliorPunteggio = -1;

  function valuta(r1, c1, r2, c2) {
    var a = bd[r1][c1], b = bd[r2][c2];
    bd[r1][c1] = b; bd[r2][c2] = a;
    var res = E.resolve(bd, { origin: [[r2, c2]] });
    var punteggio = -1;
    if (res) {
      punteggio = 0;
      for (var i = 0; i < res.cells.length; i++) {
        var rr = res.cells[i][0], cc = res.cells[i][1];
        var t = bd[rr][cc];
        if (o.tipo === 'gelatina') { if (gel[rr][cc]) { punteggio += 6; } }
        else if (o.tipo === 'raccogli') { if (t && t.face === o.faccia) { punteggio += 5; } }
        punteggio += 1;
      }
      if (res.spots.length) { punteggio += 4; }
    }
    bd[r1][c1] = a; bd[r2][c2] = b;
    return punteggio;
  }

  for (var r = 0; r < R; r++) {
    for (var c = 0; c < C; c++) {
      if (c + 1 < C) {
        var p1 = valuta(r, c, r, c + 1);
        if (p1 > migliorPunteggio) { migliorPunteggio = p1; migliore = [[r, c], [r, c + 1]]; }
      }
      if (r + 1 < R) {
        var p2 = valuta(r, c, r + 1, c);
        if (p2 > migliorPunteggio) { migliorPunteggio = p2; migliore = [[r, c], [r + 1, c]]; }
      }
    }
  }
  return migliore;
}

function vinto(liv, punti, gelRimasta, raccolti) {
  var o = liv.obiettivo;
  if (o.tipo === 'punti') { return punti >= o.quantita; }
  if (o.tipo === 'gelatina') { return gelRimasta === 0; }
  return raccolti >= o.quantita;
}

function gioca(liv, seed, attento) {
  var rng = mulberry(seed);
  var board = E.createBoard(R, C, liv.facce, rng);
  var gel = E.creaGelatina(liv.gelatina, R, C);
  var gelIniziale = E.contaGelatina(gel);
  var raccolti = 0;
  var punti = 0;
  var o = liv.obiettivo;

  for (var m = 0; m < liv.mosse; m++) {
    var mv = attento ? migliorMossa(board, liv, gel) : primaMossa(board);
    if (!mv) {
      if (!E.reshuffle(board, rng)) { board = E.createBoard(R, C, liv.facce, rng); }
      mv = attento ? migliorMossa(board, liv, gel) : primaMossa(board);
      if (!mv) { continue; }
    }
    var a = board[mv[0][0]][mv[0][1]];
    var b = board[mv[1][0]][mv[1][1]];
    board[mv[0][0]][mv[0][1]] = b;
    board[mv[1][0]][mv[1][1]] = a;

    var cas = 1;
    var res = E.resolve(board, { origin: [mv[1]] });
    while (res) {
      for (var i = 0; i < res.cells.length; i++) {
        var rr = res.cells[i][0], cc = res.cells[i][1];
        var t = board[rr][cc];
        if (o.tipo === 'raccogli' && t && t.face === o.faccia) { raccolti++; }
        if (o.tipo === 'gelatina') { gel[rr][cc] = 0; }
      }
      punti += res.cells.length * E.BASE_POINTS * cas;
      E.apply(board, res.cells, res.spots);
      E.collapse(board, liv.facce, rng);
      res = E.resolve(board, { origin: [] });
      cas++;
      if (cas > 60) { break; }
    }

    if (vinto(liv, punti, E.contaGelatina(gel), raccolti)) {
      return { vinto: true, mosse: m + 1, punti: punti };
    }
  }
  return { vinto: false, mosse: liv.mosse, punti: punti, gelIniziale: gelIniziale };
}

/* ------------------------------------------------------------------ prova */

var argomento = process.argv[2];
var CAMPIONI;
if (argomento === 'tutti') {
  CAMPIONI = Array.from({ length: 40 }, function (_, i) { return 1 + i * 25; });
} else if (argomento && argomento.indexOf(',') > 0) {
  CAMPIONI = argomento.split(',').map(Number);
} else {
  CAMPIONI = [1, 5, 20, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
}
var GIRI = Number(process.argv[3] || 40);

function misura(n, attento) {
  var liv = L.genera(n);
  var vinte = 0, mosseUsate = 0, stelleTot = 0;
  for (var g = 0; g < GIRI; g++) {
    var esito = gioca(liv, 7919 + g * 131 + n, attento);
    if (esito.vinto) { vinte++; mosseUsate += esito.mosse; }
    var finale = esito.punti + (esito.vinto ? (liv.mosse - esito.mosse) * 120 : 0);
    var st = 0;
    if (finale >= liv.stelle[2]) { st = 3; }
    else if (finale >= liv.stelle[1]) { st = 2; }
    else if (finale >= liv.stelle[0]) { st = 1; }
    stelleTot += st;
  }
  return {
    liv: liv,
    pc: Math.round(vinte / GIRI * 100),
    mosse: vinte ? mosseUsate / vinte : 0,
    stelle: stelleTot / GIRI,
    vinte: vinte
  };
}

console.log('liv | tipo      | ob  | mos | ingenuo | attento | stelle');
console.log('----|-----------|-----|-----|---------|---------|-------');

var agg = {};
CAMPIONI.forEach(function (n) {
  var a = misura(n, false);
  var b = misura(n, true);
  var liv = a.liv;
  var t = liv.obiettivo.tipo;
  if (!agg[t]) { agg[t] = { v: 0, g: 0 }; }
  agg[t].v += b.vinte;
  agg[t].g += GIRI;

  console.log(
    String(n).padStart(3) + ' | ' + t.padEnd(9) + ' | ' +
    String(liv.obiettivo.quantita).padStart(3) + ' | ' +
    String(liv.mosse).padStart(3) + ' | ' +
    (String(a.pc).padStart(6) + '%  | ') +
    (String(b.pc).padStart(6) + '%  | ') +
    b.stelle.toFixed(2)
  );
});

console.log('');
Object.keys(agg).forEach(function (k) {
  console.log(k.padEnd(10), Math.round(agg[k].v / agg[k].g * 100) + '% vinte (bot attento)');
});
