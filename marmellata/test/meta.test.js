/* test/meta.test.js — barattoli, migliorie, missioni, monete.
 *
 *   node test/meta.test.js
 */
const M = require('../meta.js');

let pass = 0, fail = 0;
function check(nome, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + nome); }
  else { fail++; console.log('  FAIL ' + nome + (extra !== undefined ? '  -> ' + extra : '')); }
}

console.log('\n== catalogo ==');

check('ci sono dodici barattoli', M.BARATTOLI.length === 12, M.BARATTOLI.length);
check('le soglie crescono',
  M.BARATTOLI.every((b, i) => i === 0 || b.soglia > M.BARATTOLI[i - 1].soglia));
check('il primo barattolo è gratis', M.BARATTOLI[0].soglia === 0);
check('ci sono tre migliorie', M.MIGLIORIE.length === 3);
check('ogni miglioria ha tre livelli',
  M.MIGLIORIE.every((m) => m.livelli.length === 3 && m.costo.length === 3));
check('i costi crescono dentro una miglioria',
  M.MIGLIORIE.every((m) => m.costo[0] < m.costo[1] && m.costo[1] < m.costo[2]));
check('ci sono tre missioni', M.MISSIONI.length === 3);

console.log('\n== progressi ==');

const p = M.statoIniziale();
check('si parte con un barattolo', Object.keys(p.barattoli).length === 1, JSON.stringify(p.barattoli));
check('si parte senza monete', p.monete === 0);
check('normalizza un salvataggio rotto', (() => {
  const n = M.normalizza(null);
  return n.monete === 0 && n.totali.partite === 0 && n.barattoli.crema === true;
})());
check('normalizza un salvataggio parziale', (() => {
  const n = M.normalizza({ monete: 20, totali: { punti: 400 } });
  return n.monete === 20 && n.totali.punti === 400 && n.totali.partite === 0;
})());

console.log('\n== sblocchi ==');

const q = M.statoIniziale();
check('all\'inizio si vede un barattolo', M.barattoliSbloccati(q).length === 1);
q.totali.punti = 1150;
check('con 1150 punti se ne vedono quattro', M.barattoliSbloccati(q).length === 4,
  M.barattoliSbloccati(q).map((b) => b.id).join(','));
check('il prossimo barattolo è il successivo',
  M.barattoloDopo(q).prossimo.id === 'limone', M.barattoloDopo(q).prossimo.id);

q.totali.punti = 99999;
check('a 99999 punti la collezione è completa',
  M.barattoliSbloccati(q).length === 12);
check('senza prossimo, prossimo è null', M.barattoloDopo(q).prossimo === null);

console.log('\n== monete ==');

check('una partita scarsa dà almeno una moneta', M.guadagnoMonete(0, 0) >= 1);
check('più punti danno più monete', M.guadagnoMonete(400, 0) > M.guadagnoMonete(40, 0));
check('più fusioni danno più monete', M.guadagnoMonete(100, 20) > M.guadagnoMonete(100, 2));

console.log('\n== acquisti ==');

const r = M.statoIniziale();
r.monete = 1000;
const c1 = M.compra(r, 'mano');
check('si compra una miglioria', c1.fatto === true);
check('il costo viene scalato', r.monete === 1000 - M.MIGLIORIE[0].costo[0], r.monete);
check('il livello sale', M.livelloMiglioria(r, 'mano') === 1);

M.compra(r, 'mano');
M.compra(r, 'mano');
const c4 = M.compra(r, 'mano');
check('al terzo livello si ferma', c4.fatto === false, c4.motivo);
check('non si può superare il massimo', M.livelloMiglioria(r, 'mano') === 3);

const povero = M.statoIniziale();
const no = M.compra(povero, 'generosa');
check('senza monete non si compra', no.fatto === false && no.motivo === 'monete');

console.log('\n== modificatori ==');

const base = M.modificatori(M.statoIniziale());
check('la tolleranza parte da 1,6', Math.abs(base.tolleranza - 1.6) < 0.001);
check('il bonus punti parte da 1', base.bonusPunti === 1);
check('la fortuna parte da 0', base.fortuna === 0);

const ricco = M.statoIniziale();
ricco.monete = 5000;
['mano', 'mano', 'mano', 'generosa', 'generosa', 'fortunata'].forEach((id) => M.compra(ricco, id));
const mod = M.modificatori(ricco);
check('la tolleranza cresce con le migliorie', mod.tolleranza > 1.6, mod.tolleranza);
check('il bonus punti cresce', mod.bonusPunti > 1, mod.bonusPunti);
check('la fortuna cresce', mod.fortuna > 0, mod.fortuna);

console.log('\n== missioni ==');

const m1 = M.statoIniziale();
const esito = M.chiudiPartita(m1, { punteggio: 240, fusioni: 14, catena: 3 });
check('una partita buona centra le tre missioni',
  esito.missioni.length === 3, esito.missioni.map((m) => m.id).join(','));
check('le missioni pagano monete', esito.monete > M.guadagnoMonete(240, 14), esito.monete);
check('le missioni restano segnate',
  Object.keys(m1.missioni).length === 3);

const esito2 = M.chiudiPartita(m1, { punteggio: 240, fusioni: 14, catena: 3 });
check('le missioni non si pagano due volte',
  esito2.missioni.length === 0, esito2.missioni.length);

console.log('\n== partita chiusa ==');

const z = M.statoIniziale();
const chiusa = M.chiudiPartita(z, { punteggio: 500, fusioni: 20, catena: 4 });
check('i totali si accumulano', z.totali.punti === 500 && z.totali.fusioni === 20);
check('il record si aggiorna', z.totali.migliorPunteggio === 500);
check('la catena massima si registra', z.totali.catene === 4);
check('i barattoli nuovi vengono segnati',
  chiusa.barattoli.length >= 1, chiusa.barattoli.map((b) => b.id).join(','));
check('la crema non è mai "nuova"',
  chiusa.barattoli.every((b) => b.id !== 'crema'));

const z2 = M.chiudiPartita(z, { punteggio: 10, fusioni: 0, catena: 0 });
check('una partita scarsa non sblocca barattoli', z2.barattoli.length === 0);
check('il record non scende', z.totali.migliorPunteggio === 500);

console.log('');
console.log('\n== stagioni ==');

const lun = new Date(2025, 11, 22, 12);
const mer = new Date(2025, 11, 24, 12);
const lunDopo = new Date(2025, 11, 29, 12);

check('la stagione non cambia dentro la stessa settimana',
  M.stagioneDi(lun).chiave === M.stagioneDi(mer).chiave);
check('la stagione cambia il lunedi',
  M.stagioneDi(lunDopo).chiave !== M.stagioneDi(lun).chiave);

const s1 = M.statoIniziale();
check('la stagione parte da zero', M.puntiStagione(s1, lun) === 0);
M.aggiungiPuntiStagione(s1, 250, lun);
check('i punti della stagione si sommano',
  M.puntiStagione(s1, lun) === 250, M.puntiStagione(s1, lun));
check('con 250 punti il barattolo è ancora chiuso',
  M.stagioneSbloccata(s1, lun) === false);
M.aggiungiPuntiStagione(s1, 200, lun);
check('a 450 punti il barattolo della settimana è preso',
  M.stagioneSbloccata(s1, lun) === true);
check('la settimana dopo si riparte da zero',
  M.puntiStagione(s1, lunDopo) === 0, M.puntiStagione(s1, lunDopo));
check('la stagione ha un nome e un colore',
  !!M.stagioneDi(lun).nome && /^#/.test(M.stagioneDi(lun).colore));
check('i giorni che restano stanno fra 1 e 7',
  M.stagioneDi(mer).giorniRimasti >= 1 && M.stagioneDi(mer).giorniRimasti <= 7,
  M.stagioneDi(mer).giorniRimasti);

console.log('----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail ? 1 : 0);
