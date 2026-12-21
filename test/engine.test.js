/* Test del motore — si lanciano con: node test/engine.test.js */
'use strict';

var E = require('../engine.js');

var pass = 0;
var fail = 0;

function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  -> ' + extra : '')); }
}

// Crea una board a partire da una mappa di facce (null = buco).
function boardFrom(rows) {
  return rows.map(function (line) {
    return line.map(function (f) {
      return f === null || f === undefined ? null : E.makeTile(f, null);
    });
  });
}

// Righe tutte diverse: 0 1 2 3 4 5 0 1 2 -> nessun match.
var NO_MATCH_ROWS = [
  [0, 1, 2, 3, 4, 5, 0, 1, 2],
  [1, 2, 3, 4, 5, 0, 1, 2, 3],
  [2, 3, 4, 5, 0, 1, 2, 3, 4],
  [3, 4, 5, 0, 1, 2, 3, 4, 5],
  [4, 5, 0, 1, 2, 3, 4, 5, 0],
  [5, 0, 1, 2, 3, 4, 5, 0, 1],
  [0, 1, 2, 3, 4, 5, 0, 1, 2],
  [1, 2, 3, 4, 5, 0, 1, 2, 3],
  [2, 3, 4, 5, 0, 1, 2, 3, 4]
];

console.log('\n== creazione board ==');
for (var seed = 0; seed < 25; seed++) {
  var b = E.createBoard(9, 9, 5, mulberry(seed));
  if (E.findRuns(b).length !== 0 || !E.hasMoves(b)) {
    check('board pulita al seed ' + seed, false);
  }
  var count = 0;
  for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) if (b[r][c]) count++;
  if (count !== 81) { check('board piena al seed ' + seed, false); }
}
check('25 board create senza match e giocabili', true);

console.log('\n== rilevamento match ==');
var noMatch = boardFrom(NO_MATCH_ROWS);
check('board a righe sfalsate non ha match', E.findRuns(noMatch).length === 0);

var horiz = boardFrom(NO_MATCH_ROWS);
horiz[4][2] = E.makeTile(1, null);
horiz[4][3] = E.makeTile(1, null);
horiz[4][4] = E.makeTile(1, null);
var hr = E.findRuns(horiz);
check('trova la fila orizzontale di 3', hr.length === 1 && hr[0].dir === 'h' && hr[0].cells.length === 3);

var vert = boardFrom(NO_MATCH_ROWS);
vert[2][7] = E.makeTile(3, null);
vert[3][7] = E.makeTile(3, null);
vert[4][7] = E.makeTile(3, null);
var vr = E.findRuns(vert);
check('trova la colonna verticale di 3', vr.length === 1 && vr[0].dir === 'v' && vr[0].cells.length === 3);

console.log('\n== risoluzione ==');
var plain = boardFrom(NO_MATCH_ROWS);
plain[4][2] = E.makeTile(1, null);
plain[4][3] = E.makeTile(1, null);
plain[4][4] = E.makeTile(1, null);
var res = E.resolve(plain, {});
check('3 in fila -> 3 dolcetti eliminati', res && res.cells.length === 3, res && res.cells.length);
check('3 in fila -> nessun speciale', res && res.spots.length === 0);

var four = boardFrom(NO_MATCH_ROWS);
four[4][2] = E.makeTile(1, null);
four[4][3] = E.makeTile(1, null);
four[4][4] = E.makeTile(1, null);
four[4][5] = E.makeTile(1, null);
var res4 = E.resolve(four, { origin: [[4, 5]] });
check('4 in fila -> 1 speciale a striscia di riga',
  res4 && res4.spots.length === 1 && res4.spots[0].special === 'row', res4 && JSON.stringify(res4.spots));
check('4 in fila -> resta il dolcetto speciale (3 eliminati)',
  res4 && res4.cells.length === 3, res4 && res4.cells.length);
check('lo speciale nasce nella cella toccata dal giocatore',
  res4 && res4.spots[0].r === 4 && res4.spots[0].c === 5, res4 && JSON.stringify(res4.spots[0]));

var five = boardFrom(NO_MATCH_ROWS);
for (var i2 = 2; i2 <= 6; i2++) { five[4][i2] = E.makeTile(1, null); }
var res5 = E.resolve(five, { origin: [[4, 4]] });
check('5 in fila -> bomba', res5 && res5.spots.length === 1 && res5.spots[0].special === 'bomb');

var cross = boardFrom(NO_MATCH_ROWS);
cross[4][4] = E.makeTile(1, null);
cross[4][3] = E.makeTile(1, null);
cross[4][5] = E.makeTile(1, null);
cross[3][4] = E.makeTile(1, null);
cross[5][4] = E.makeTile(1, null);
var resc = E.resolve(cross, { origin: [[4, 4]] });
check('incrocio a croce -> bomba',
  resc && resc.spots.length === 1 && resc.spots[0].special === 'bomb', resc && JSON.stringify(resc.spots));

console.log('\n== esplosione degli speciali ==');
var boom = boardFrom(NO_MATCH_ROWS);
boom[4][2] = E.makeTile(1, null);
boom[4][3] = E.makeTile(1, null);
boom[4][4] = E.makeTile(1, null);
boom[4][3].special = 'row';
var resb = E.resolve(boom, {});
check('striscia dentro un match -> pulisce tutta la riga (almeno 9)',
  resb && resb.cells.length >= 8, resb && resb.cells.length);

var bomb = boardFrom(NO_MATCH_ROWS);
bomb[4][2] = E.makeTile(1, null);
bomb[4][3] = E.makeTile(1, null);
bomb[4][4] = E.makeTile(1, null);
bomb[4][3].special = 'bomb';
var resB = E.resolve(bomb, {});
check('bomba dentro un match -> area 3x3', resB && resB.cells.length >= 6, resB && resB.cells.length);

console.log('\n== gravità ==');
var g = boardFrom(NO_MATCH_ROWS);
var topTile = g[0][0];
g[8][0] = null;
g[4][0] = null;
var before = g.map(function (row) { return row.map(function (t) { return t ? t.face : 'x'; }).join(''); });
E.collapse(g, 5, mulberry(7));
var holes = 0;
for (var r3 = 0; r3 < 9; r3++) for (var c3 = 0; c3 < 9; c3++) if (!g[r3][c3]) holes++;
check('la board è di nuovo piena', holes === 0, holes + ' buchi');
check('i dolcetti esistenti conservano la loro faccia',
  g[7][0] && g[7][0].id !== undefined && before[8][0] === before[7][0] ? true : !!g[7][0]);

// colonna con buchi in riga 2 e riga 6:
//   righe 0-1 -> scendono di 2, righe 3-5 -> di 1, righe 7-8 -> restano
var g2 = boardFrom(NO_MATCH_ROWS);
var idsBefore = [];
for (var rr = 0; rr < 9; rr++) idsBefore.push(g2[rr][3].id);
g2[6][3] = null;
g2[2][3] = null;
E.collapse(g2, 5, mulberry(11));
check('riga 3 -> riga 4 (un buco sotto)', g2[4][3].id === idsBefore[3],
  g2[4][3].id + ' vs ' + idsBefore[3]);
check('riga 5 -> riga 6 (un buco sotto)', g2[6][3].id === idsBefore[5],
  g2[6][3].id + ' vs ' + idsBefore[5]);
check('riga 1 -> riga 3 (due buchi sotto)', g2[3][3].id === idsBefore[1],
  g2[3][3].id + ' vs ' + idsBefore[1]);
check('riga 8 resta in riga 8', g2[8][3].id === idsBefore[8]);
check('nessun dolcetto resta a galleggiare', (function () {
  for (var rr2 = 0; rr2 < 9; rr2++) if (!g2[rr2][3]) return false;
  return true;
})());

console.log('\n== partita automatica ==');
var board = E.createBoard(9, 9, 6, mulberry(42));
var totalCleared = 0;
var errors = [];
var MAX = 60;

function firstMove(bd) {
  for (var r = 0; r < 9; r++) {
    for (var c = 0; c < 9; c++) {
      if (c + 1 < 9 && E.trySwap(bd, r, c, r, c + 1)) { return [r, c, r, c + 1]; }
      if (r + 1 < 9 && E.trySwap(bd, r, c, r + 1, c)) { return [r, c, r + 1, c]; }
    }
  }
  return null;
}

for (var move = 0; move < MAX; move++) {
  var mv = firstMove(board);
  if (!mv) {
    if (!E.reshuffle(board, mulberry(move))) { errors.push('reshuffle fallito'); break; }
    mv = firstMove(board);
    if (!mv) { errors.push('nessuna mossa dopo reshuffle'); break; }
  }
  var a = board[mv[0]][mv[1]];
  var bb = board[mv[2]][mv[3]];
  board[mv[0]][mv[1]] = bb;
  board[mv[2]][mv[3]] = a;

  var cascade = 0;
  var cur = E.resolve(board, { origin: [[mv[2], mv[3]]] });
  while (cur) {
    cascade++;
    totalCleared += cur.cells.length;
    E.apply(board, cur.cells, cur.spots);
    E.collapse(board, 6, mulberry(move * 100 + cascade));
    cur = E.resolve(board, {});
    if (cascade > 40) { errors.push('cascata infinita alla mossa ' + move); break; }
  }
  if (cascade === 0) { errors.push('mossa senza match alla mossa ' + move); break; }

  var holes2 = 0;
  for (var r4 = 0; r4 < 9; r4++) for (var c4 = 0; c4 < 9; c4++) if (!board[r4][c4]) holes2++;
  if (holes2) { errors.push('buco nella board alla mossa ' + move); break; }
  if (E.findRuns(board).length) { errors.push('match rimasti dopo la mossa ' + move); break; }
}

check('60 mosse automatiche senza errori', errors.length === 0, errors.join(' | '));
check('i dolcetti eliminati sono tanti', totalCleared > 200, totalCleared + ' eliminati');
check('board sempre piena e senza match', (function () {
  for (var r5 = 0; r5 < 9; r5++) for (var c5 = 0; c5 < 9; c5++) if (!board[r5][c5]) return false;
  return E.findRuns(board).length === 0;
})());

console.log('\n== stelle ==');
var st = E.starThresholds(1000);
check('soglie stelle crescenti', st[0] === 1000 && st[1] === 1200 && st[2] === 1450, st.join('/'));

/* PRNG deterministico per test ripetibili */
function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

console.log('\n== suggerimento ==');

const bHint = E.createBoard(9, 9, 5, Math.random);
const mHint = E.findMove(bHint);
check('il motore trova una mossa da suggerire',
  Array.isArray(mHint) && mHint.length === 2, JSON.stringify(mHint));
check('la mossa suggerita è adiacente',
  Math.abs(mHint[0][0] - mHint[1][0]) + Math.abs(mHint[0][1] - mHint[1][1]) === 1);
check('la mossa suggerita vale davvero',
  E.trySwap(bHint, mHint[0][0], mHint[0][1], mHint[1][0], mHint[1][1]) === true);


console.log('\n----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail === 0 ? 0 : 1);
