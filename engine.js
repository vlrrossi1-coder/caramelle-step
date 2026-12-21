/* engine.js — logica pura del match-3.
 * Funziona sia nel browser (window.MatchEngine) sia in Node (require) per i test.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.MatchEngine = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var BASE_POINTS = 60;
  var nextId = 1;

  function key(r, c) { return r * 1000 + c; }
  function unkey(k) { return [Math.floor(k / 1000), k % 1000]; }

  function makeTile(face, special) {
    return { id: nextId++, face: face, special: special || null };
  }
  function resetIds() { nextId = 1; }

  /* ---------------------------------------------------------------- match */

  function findRuns(board) {
    var rows = board.length;
    var cols = board[0].length;
    var runs = [];
    var r, c, e, t, cells, i;

    for (r = 0; r < rows; r++) {
      c = 0;
      while (c < cols) {
        t = board[r][c];
        if (!t) { c++; continue; }
        e = c + 1;
        while (e < cols && board[r][e] && board[r][e].face === t.face) { e++; }
        if (e - c >= 3) {
          cells = [];
          for (i = c; i < e; i++) { cells.push([r, i]); }
          runs.push({ dir: 'h', face: t.face, cells: cells });
        }
        c = e;
      }
    }

    for (c = 0; c < cols; c++) {
      r = 0;
      while (r < rows) {
        t = board[r][c];
        if (!t) { r++; continue; }
        e = r + 1;
        while (e < rows && board[e][c] && board[e][c].face === t.face) { e++; }
        if (e - r >= 3) {
          cells = [];
          for (i = r; i < e; i++) { cells.push([i, c]); }
          runs.push({ dir: 'v', face: t.face, cells: cells });
        }
        r = e;
      }
    }
    return runs;
  }

  /* ------------------------------------------------------- dolcetti speciali */

  // Sceglie dove nasce un dolcetto speciale: incrocio (L/T) -> bomba,
  // fila di 5+ -> bomba, fila di 4 -> striscia (riga o colonna).
  function planSpecial(board, runs, origin) {
    var spots = new Map();
    var hRuns = [], vRuns = [], i, j, k;
    for (i = 0; i < runs.length; i++) {
      if (runs[i].dir === 'h') { hRuns.push(runs[i]); } else { vRuns.push(runs[i]); }
    }

    for (i = 0; i < hRuns.length; i++) {
      for (j = 0; j < vRuns.length; j++) {
        var cross = null;
        for (k = 0; k < hRuns[i].cells.length && !cross; k++) {
          var hc = hRuns[i].cells[k];
          for (var q = 0; q < vRuns[j].cells.length; q++) {
            var vc = vRuns[j].cells[q];
            if (vc[0] === hc[0] && vc[1] === hc[1]) { cross = hc; break; }
          }
        }
        if (cross) {
          var ck = key(cross[0], cross[1]);
          if (!spots.has(ck)) {
            spots.set(ck, {
              r: cross[0], c: cross[1],
              face: board[cross[0]][cross[1]].face,
              special: 'bomb'
            });
          }
          hRuns[i].hasSpot = true;
          vRuns[j].hasSpot = true;
        }
      }
    }

    for (i = 0; i < runs.length; i++) {
      var run = runs[i];
      if (run.hasSpot) { continue; }
      var kind = null;
      if (run.cells.length >= 5) { kind = 'bomb'; }
      else if (run.cells.length === 4) { kind = run.dir === 'h' ? 'row' : 'col'; }
      if (!kind) { continue; }

      var pos = null;
      if (origin && origin.length) {
        for (k = 0; k < run.cells.length && !pos; k++) {
          for (var o = 0; o < origin.length; o++) {
            if (origin[o][0] === run.cells[k][0] && origin[o][1] === run.cells[k][1]) { pos = run.cells[k]; break; }
          }
        }
      }
      if (!pos) {
        for (k = Math.floor(run.cells.length / 2); k < run.cells.length && !pos; k++) {
          if (!spots.has(key(run.cells[k][0], run.cells[k][1]))) { pos = run.cells[k]; }
        }
      }
      if (!pos) {
        for (k = Math.floor(run.cells.length / 2) - 1; k >= 0 && !pos; k--) {
          if (!spots.has(key(run.cells[k][0], run.cells[k][1]))) { pos = run.cells[k]; }
        }
      }
      if (!pos) { continue; }
      spots.set(key(pos[0], pos[1]), {
        r: pos[0], c: pos[1], face: board[pos[0]][pos[1]].face, special: kind
      });
    }

    return spots;
  }

  // Propaga le esplosioni: una striscia squarcia la riga/colonna, la bomba fa 3x3.
  function expand(board, cleared) {
    var rows = board.length;
    var cols = board[0].length;
    var queue = [];
    cleared.forEach(function (k) { queue.push(k); });
    var triggered = new Set();

    while (queue.length) {
      var k = queue.shift();
      var cell = unkey(k);
      var r = cell[0], c = cell[1];
      var t = board[r][c];
      if (!t || !t.special || triggered.has(k)) { continue; }
      triggered.add(k);

      var extra = [];
      var rr, cc;
      if (t.special === 'row') {
        for (cc = 0; cc < cols; cc++) { extra.push([r, cc]); }
      } else if (t.special === 'col') {
        for (rr = 0; rr < rows; rr++) { extra.push([rr, c]); }
      } else if (t.special === 'bomb') {
        for (rr = r - 1; rr <= r + 1; rr++) {
          for (cc = c - 1; cc <= c + 1; cc++) {
            if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) { extra.push([rr, cc]); }
          }
        }
      }

      for (var i = 0; i < extra.length; i++) {
        var ek = key(extra[i][0], extra[i][1]);
        if (!cleared.has(ek) && board[extra[i][0]][extra[i][1]]) {
          cleared.add(ek);
          queue.push(ek);
        }
      }
    }
    return cleared;
  }

  /* ------------------------------------------------------------- risoluzione */

  // Non modifica la board: dice solo cosa sparirebbe e cosa nascerebbe.
  function resolve(board, options) {
    options = options || {};
    var runs = findRuns(board);
    if (!runs.length) { return null; }

    var spots = planSpecial(board, runs, options.origin);
    var cleared = new Set();
    var i, j;

    for (i = 0; i < runs.length; i++) {
      for (j = 0; j < runs[i].cells.length; j++) {
        cleared.add(key(runs[i].cells[j][0], runs[i].cells[j][1]));
      }
    }
    spots.forEach(function (s) { cleared.delete(key(s.r, s.c)); });

    cleared = expand(board, cleared);
    spots.forEach(function (s) { cleared.delete(key(s.r, s.c)); });

    var cells = [];
    cleared.forEach(function (ck) { cells.push(unkey(ck)); });
    var spotList = [];
    spots.forEach(function (s) { spotList.push(s); });

    return { cells: cells, spots: spotList, runs: runs.length };
  }

  function apply(board, cells, spots) {
    var i;
    for (i = 0; i < cells.length; i++) { board[cells[i][0]][cells[i][1]] = null; }
    if (spots) {
      for (i = 0; i < spots.length; i++) {
        var s = spots[i];
        board[s.r][s.c] = makeTile(s.face, s.special);
      }
    }
  }

  /* ------------------------------------------------------------- gravità */

  // Fa cadere i dolcetti e riempie dall'alto. Ritorna i nuovi nati (per l'animazione).
  function collapse(board, faceCount, rng) {
    rng = rng || Math.random;
    var rows = board.length;
    var cols = board[0].length;
    var spawned = [];
    var c, r, b, e;

    for (c = 0; c < cols; c++) {
      var bottom = [];
      for (r = rows - 1; r >= 0; r--) {
        if (board[r][c]) { bottom.push(board[r][c]); }
      }
      var n = bottom.length;
      var empty = rows - n;

      for (r = 0; r < rows; r++) { board[r][c] = null; }
      for (b = 0; b < n; b++) { board[rows - 1 - b][c] = bottom[b]; }

      for (e = 0; e < empty; e++) {
        var t = makeTile(Math.floor(rng() * faceCount));
        board[e][c] = t;
        spawned.push({ tile: t, r: e, c: c, startR: e - empty });
      }
    }
    return spawned;
  }

  /* ------------------------------------------------------------ mosse utili */

  function trySwap(board, r1, c1, r2, c2) {
    var a = board[r1][c1];
    var b = board[r2][c2];
    if (!a || !b) { return false; }
    if (a.face === b.face) { return false; }
    board[r1][c1] = b;
    board[r2][c2] = a;
    var ok = findRuns(board).length > 0;
    board[r1][c1] = a;
    board[r2][c2] = b;
    return ok;
  }

  function hasMoves(board) {
    var rows = board.length;
    var cols = board[0].length;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (c + 1 < cols && trySwap(board, r, c, r, c + 1)) { return true; }
        if (r + 1 < rows && trySwap(board, r, c, r + 1, c)) { return true; }
      }
    }
    return false;
  }

  /* La prima mossa che vale, per il suggerimento quando uno resta fermo. */
  function findMove(board) {
    var rows = board.length;
    var cols = board[0].length;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (c + 1 < cols && trySwap(board, r, c, r, c + 1)) {
          return [[r, c], [r, c + 1]];
        }
        if (r + 1 < rows && trySwap(board, r, c, r + 1, c)) {
          return [[r, c], [r + 1, c]];
        }
      }
    }
    return null;
  }

  // Rimescola le facce finché non ci sono match e c'è almeno una mossa.
  function reshuffle(board, rng) {
    rng = rng || Math.random;
    var rows = board.length;
    var cols = board[0].length;

    for (var attempt = 0; attempt < 80; attempt++) {
      var spots = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          if (board[r][c] && !board[r][c].special) { spots.push([r, c]); }
        }
      }
      var faces = spots.map(function (p) { return board[p[0]][p[1]].face; });
      for (var i = faces.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = faces[i]; faces[i] = faces[j]; faces[j] = tmp;
      }
      for (var k = 0; k < spots.length; k++) {
        board[spots[k][0]][spots[k][1]] = makeTile(faces[k], null);
      }
      if (!findRuns(board).length && hasMoves(board)) { return true; }
    }
    return false;
  }

  /* --------------------------------------------------------------- creazione */

  function createBoard(rows, cols, faceCount, rng) {
    rng = rng || Math.random;
    var last = null;

    for (var attempt = 0; attempt < 40; attempt++) {
      var board = [];
      for (var r = 0; r < rows; r++) {
        var row = [];
        board.push(row);
        for (var c = 0; c < cols; c++) {
          var face, guard = 0;
          do {
            face = Math.floor(rng() * faceCount);
            guard++;
          } while (guard < 60 && (
            (c >= 2 && row[c - 1].face === face && row[c - 2].face === face) ||
            (r >= 2 && board[r - 1][c].face === face && board[r - 2][c].face === face)
          ));
          row.push(makeTile(face, null));
        }
      }
      last = board;
      if (!findRuns(board).length && hasMoves(board)) { return board; }
    }
    return last;
  }

  /* ---------------------------------------------------------- gelatina */
  /* La gelatina è una griglia di 0/1: 1 = cella ancora da pulire. */

  function creaGelatina(celle, righe, colonne) {
    var g = [];
    for (var r = 0; r < righe; r++) {
      var riga = [];
      for (var c = 0; c < colonne; c++) { riga.push(0); }
      g.push(riga);
    }
    if (celle) {
      for (var i = 0; i < celle.length; i++) { g[celle[i][0]][celle[i][1]] = 1; }
    }
    return g;
  }

  function contaGelatina(g) {
    var n = 0;
    for (var r = 0; r < g.length; r++) {
      for (var c = 0; c < g[r].length; c++) { if (g[r][c]) { n++; } }
    }
    return n;
  }

  function starThresholds(target) {
    return [target, Math.round(target * 1.2), Math.round(target * 1.45)];
  }

  return {
    BASE_POINTS: BASE_POINTS,
    makeTile: makeTile,
    resetIds: resetIds,
    findRuns: findRuns,
    resolve: resolve,
    apply: apply,
    collapse: collapse,
    hasMoves: hasMoves,
    findMove: findMove,
    trySwap: trySwap,
    reshuffle: reshuffle,
    createBoard: createBoard,
    creaGelatina: creaGelatina,
    contaGelatina: contaGelatina,
    starThresholds: starThresholds
  };
});
