/* test/livelli.test.js — controlla i 1000 livelli generati.
 *   node test/livelli.test.js
 */
'use strict';

var L = require('../livelli.js');

var pass = 0, fail = 0;

function check(nome, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + nome); }
  else { fail++; console.log('  FAIL ' + nome + (extra !== undefined ? '  -> ' + extra : '')); }
}

console.log('\n== i 1000 livelli ==');

var errori = [];
var tipi = { punti: 0, gelatina: 0, raccogli: 0 };
var mosseMin = 99, mosseMax = 0;

for (var n = 1; n <= L.TOTALE; n++) {
  var l = L.genera(n);

  if (l.numero !== n) { errori.push(n + ': numero sbagliato'); }
  if (l.capitolo !== Math.floor((n - 1) / 10)) { errori.push(n + ': capitolo'); }
  if (l.mosse < 16 || l.mosse > 30) { errori.push(n + ': mosse ' + l.mosse); }
  if (l.facce !== 5 && l.facce !== 6) { errori.push(n + ': facce ' + l.facce); }
  if (!(l.stelle[0] < l.stelle[1] && l.stelle[1] < l.stelle[2])) { errori.push(n + ': stelle'); }
  if (l.obiettivo.quantita <= 0) { errori.push(n + ': obiettivo vuoto'); }
  if (!(l.obiettivo.tipo in tipi)) { errori.push(n + ': tipo sconosciuto'); } else { tipi[l.obiettivo.tipo]++; }

  mosseMin = Math.min(mosseMin, l.mosse);
  mosseMax = Math.max(mosseMax, l.mosse);

  if (l.obiettivo.tipo === 'gelatina') {
    if (!l.gelatina || !l.gelatina.length) { errori.push(n + ': gelatina mancante'); continue; }
    var viste = {};
    l.gelatina.forEach(function (c) {
      if (c[0] < 0 || c[0] > 8 || c[1] < 0 || c[1] > 8) { errori.push(n + ': gelatina fuori'); }
      var k = c[0] + ',' + c[1];
      if (viste[k]) { errori.push(n + ': gelatina doppia'); }
      viste[k] = true;
    });
    if (l.gelatina.length !== l.obiettivo.quantita) { errori.push(n + ': quantita gelatina'); }
  }

  if (l.obiettivo.tipo === 'raccogli') {
    if (l.obiettivo.faccia < 0 || l.obiettivo.faccia >= l.facce) {
      errori.push(n + ': faccia da raccogliere fuori range');
    }
  }
}

check('1000 livelli senza errori', errori.length === 0, errori.slice(0, 5).join(' | '));
check('mosse fra 16 e 30', mosseMin >= 16 && mosseMax <= 30, mosseMin + '–' + mosseMax);
check('tutti e tre gli obiettivi sono usati',
  tipi.punti > 100 && tipi.gelatina > 100 && tipi.raccogli > 100, JSON.stringify(tipi));

console.log('\n== determinismo ==');
var a = JSON.stringify(L.genera(137));
var b = JSON.stringify(L.genera(137));
check('lo stesso numero dà sempre lo stesso livello', a === b);
check('numeri diversi danno livelli diversi',
  JSON.stringify(L.genera(137)) !== JSON.stringify(L.genera(138)));
check('i primi livelli sono a punti',
  [1, 2, 3, 4, 5, 6, 7, 8].every(function (n) { return L.genera(n).obiettivo.tipo === 'punti'; }));

console.log('\n== crescendo di difficoltà ==');
var primo = L.genera(1);
var ultimo = L.genera(1000);
check('il primo livello è abbordabile', primo.stelle[0] < 3500, primo.stelle[0]);
check('la prima stella chiede quanto il livello',
  primo.stelle[0] >= primo.obiettivo.quantita, primo.stelle[0] + ' vs ' + primo.obiettivo.quantita);
check('le stelle salgono una per volta',
  primo.stelle[0] < primo.stelle[1] && primo.stelle[1] < primo.stelle[2]);
check('i primi livelli chiedono meno del decimo',
  L.genera(1).obiettivo.quantita < L.genera(10).obiettivo.quantita);
check('ogni dieci livelli c e un boss', L.genera(10).boss === true && L.genera(11).boss === false);
check('il boss chiede piu del livello prima',
  L.genera(20).obiettivo.quantita > L.genera(19).obiettivo.quantita ||
  L.genera(20).obiettivo.tipo === 'gelatina');
check('il boss resta entro le trenta mosse',
  L.genera(20).mosse <= 30 && L.genera(10).mosse <= 30);

check('la taratura è esposta per poterla misurare',
  !!L.TARATURA && typeof L.TARATURA.obiettivoPunti === 'number');
check('l\'ultimo chiede più punti del primo', ultimo.stelle[2] > primo.stelle[2],
  primo.stelle[2] + ' -> ' + ultimo.stelle[2]);

console.log('\n== ordinamento dei limiti ==');
check('genera(0) restituisce il livello 1', L.genera(0).numero === 1);
check('genera(99999) si ferma al 1000', L.genera(99999).numero === 1000);
check('genera(12.7) arrotonda', L.genera(12.7).numero === 13);

console.log('\n== pagine della mappa ==');
var pag = L.livelliDellaPagina(0);
check('la prima pagina ha 10 livelli', pag.length === 10, pag.length);
check('la prima pagina parte da 1', pag[0] === 1);
check('l\'ultima pagina ha 10 livelli', L.livelliDellaPagina(99).length === 10);
check('pagina(1) è la prima', L.pagina(1) === 0);
check('pagina(10) è la prima', L.pagina(10) === 0);
check('pagina(11) è la seconda', L.pagina(11) === 1);
check('pagina(1000) è la centesima', L.pagina(1000) === 99);

console.log('\n----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail === 0 ? 0 : 1);
