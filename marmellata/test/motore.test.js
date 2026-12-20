/* test/motore.test.js — la fisica e le regole di Marmellata.
 *
 *   node test/motore.test.js
 */
const E = require('../motore.js');

let pass = 0, fail = 0;
function check(nome, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + nome); }
  else { fail++; console.log('  FAIL ' + nome + (extra !== undefined ? '  -> ' + extra : '')); }
}

const quasi = (a, b, tolleranza) => Math.abs(a - b) <= (tolleranza || 1);

console.log('\n== numeri di base ==');

check('i raggi crescono col livello',
  E.RAGGI.every((r, i) => i === 0 || r > E.RAGGI[i - 1]), E.RAGGI.join(','));
check('il livello massimo è l\'ultimo raggio',
  E.MAX_LIVELLO === E.RAGGI.length - 1);

console.log('\n== caso deterministico ==');

const r1 = E.creaPrng(12345);
const r2 = E.creaPrng(12345);
const a1 = [r1(), r1(), r1()];
const a2 = [r2(), r2(), r2()];
check('lo stesso seme dà la stessa sequenza',
  a1.every((v, i) => v === a2[i]), a1 + ' vs ' + a2);
check('i numeri stanno fra 0 e 1', a1.every((v) => v >= 0 && v < 1), a1);

const g1 = E.seedDelGiorno(new Date(2025, 11, 20));
const g2 = E.seedDelGiorno(new Date(2025, 11, 20, 23, 59));
const g3 = E.seedDelGiorno(new Date(2025, 11, 21));
check('il seme del giorno non cambia dentro lo stesso giorno', g1 === g2, g1 + ' vs ' + g2);
check('il seme del giorno cambia il giorno dopo', g1 !== g3, g1 + ' vs ' + g3);

console.log('\n== punteggio ==');

check('fondere gelatine grandi vale più che piccole',
  E.punteggioFusione(3, 1) > E.punteggioFusione(0, 1), E.punteggioFusione(3, 1));
check('le catene pagano di più',
  E.punteggioFusione(1, 3) > E.punteggioFusione(1, 1), E.punteggioFusione(1, 3));

console.log('\n== caduta ==');

const stato = E.creaStato({ larghezza: 240, altezza: 400 });
const b = stato.barattolo;
E.aggiungiGelatina(stato, 120, 40, 0, 0);
check('all\'inizio c\'è una gelatina', E.contaGelatine(stato) === 1);

for (let i = 0; i < 600; i++) { E.passo(stato, 1 / 60); }
const caduta = stato.gelatine[0];
check('la gelatina cade e si posa sul fondo',
  quasi(caduta.y, b.y1 - caduta.r, 4), caduta.y + ' vs ' + (b.y1 - caduta.r));
check('dentro il barattolo non esce dalle pareti',
  caduta.x - caduta.r >= b.x0 - 1 && caduta.x + caduta.r <= b.x1 + 1, caduta.x);
check('nessuna partita persa con una gelatina sola', stato.persa === false);

console.log('\n== fusione ==');

const s2 = E.creaStato({ larghezza: 240, altezza: 400 });
E.aggiungiGelatina(s2, 118, 40, 0, 0);
E.aggiungiGelatina(s2, 124, 60, 0, 0);
for (let i = 0; i < 600; i++) { E.passo(s2, 1 / 60); }
check('due gelatine uguali diventano una', E.contaGelatine(s2) === 1, E.contaGelatine(s2));
check('la gelatina fusa è di un livello più grande',
  s2.gelatine[0] && s2.gelatine[0].livello === 1, s2.gelatine[0] && s2.gelatine[0].livello);
check('la fusione dà punti', s2.punteggio > 0, s2.punteggio);
check('la fusione è contata', s2.fusioni === 1, s2.fusioni);

const s3 = E.creaStato({ larghezza: 240, altezza: 400 });
E.aggiungiGelatina(s3, 100, 40, 0, 0);
E.aggiungiGelatina(s3, 140, 60, 1, 0);
for (let i = 0; i < 600; i++) { E.passo(s3, 1 / 60); }
check('colori diversi non si fondono', E.contaGelatine(s3) === 2, E.contaGelatine(s3));
check('colori diversi non danno punti', s3.punteggio === 0, s3.punteggio);

const s4 = E.creaStato({ larghezza: 300, altezza: 500 });
E.aggiungiGelatina(s4, 150, 40, 2, 3);
E.aggiungiGelatina(s4, 156, 70, 2, 3);
for (let i = 0; i < 600; i++) { E.passo(s4, 1 / 60); }
check('anche le gelatine grandi si fondono', E.contaGelatine(s4) === 1, E.contaGelatine(s4));
check('e diventano ancora più grandi',
  s4.gelatine[0] && s4.gelatine[0].livello === 4, s4.gelatine[0] && s4.gelatine[0].livello);

const s5 = E.creaStato({ larghezza: 300, altezza: 500 });
E.aggiungiGelatina(s5, 150, 40, 2, E.MAX_LIVELLO);
E.aggiungiGelatina(s5, 156, 70, 2, E.MAX_LIVELLO);
for (let i = 0; i < 600; i++) { E.passo(s5, 1 / 60); }
check('al livello massimo non si fonde oltre',
  E.contaGelatine(s5) === 2, E.contaGelatine(s5));

console.log('\n== catene ==');

const s6 = E.creaStato({ larghezza: 300, altezza: 500 });
// quattro piccole in fila: la prima fusione ne crea una che ne incontra un'altra
E.aggiungiGelatina(s6, 140, 300, 1, 1);
E.aggiungiGelatina(s6, 146, 320, 1, 1);
E.aggiungiGelatina(s6, 152, 360, 1, 0);
E.aggiungiGelatina(s6, 158, 380, 1, 0);
const primaCatena = s6.catenaMassima;
for (let i = 0; i < 900; i++) { E.passo(s6, 1 / 60); }
check('una reazione a catena è possibile',
  s6.catenaMassima >= primaCatena && s6.fusioni >= 2, s6.fusioni + ' fusioni, catena ' + s6.catenaMassima);

console.log('\n== sconfitta ==');

const s7 = E.creaStato({ larghezza: 200, altezza: 120, spessore: 8 });
s7.linea = 100;
E.aggiungiGelatina(s7, 100, 60, 0, E.MAX_LIVELLO);
let persaDopo = null;
for (let i = 0; i < 60 * 6; i++) {
  E.passo(s7, 1 / 60);
  if (s7.persa && persaDopo === null) { persaDopo = i / 60; }
}
check('chi resta sopra la linea fa perdere', s7.persa === true);
check('perde dopo il tempo di tolleranza',
  persaDopo !== null && persaDopo >= E.TEMPO_SOPRA_LINEA - 0.1 && persaDopo < 3.5, persaDopo);

console.log('\n== riempimento ==');

const s8 = E.creaStato({ larghezza: 240, altezza: 400 });
check('un barattolo vuoto è vuoto', E.riempiemento(s8) === 0);
E.aggiungiGelatina(s8, 120, 200, 0, 4);
const r = E.riempiemento(s8);
check('il riempimento cresce con le gelatine', r > 0 && r < 1, r);

console.log('');
console.log('----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail ? 1 : 0);
