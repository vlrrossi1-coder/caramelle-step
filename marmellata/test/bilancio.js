/* test/bilancio.js — gioca qualche centinaio di partite con un bot distratto e
 * misura quanto rende una sessione, così le soglie dei barattoli si scelgono
 * sui numeri e non a naso.
 *
 *   node test/bilancio.js            → 200 partite
 *   node test/bilancio.js 1000       → 1000 partite
 */
'use strict';

const E = require('../motore.js');
const M = require('../meta.js');

const PARTITE = Number(process.argv[2] || 200);
const COLORI = ['#ff6f8d', '#a8d96b', '#7b86ef', '#ffd75e', '#8ef0d0'];

/* un bot che non guarda: sceglie una colonna a caso e lascia cadere.
 * Non è bravo, ma è esattamente il pavimento: se una soglia regge con lui,
 * regge con chiunque. */
function partita(seme) {
  const rnd = E.creaPrng(seme);
  const stato = E.creaStato({ larghezza: 400, altezza: 620, spessore: 11 });
  const maxSecondi = 120;
  let cadute = 0;
  let attesa = 0;

  while (!stato.persa && stato.tempo < maxSecondi && cadute < 400) {
    if (attesa <= 0) {
      const x = stato.barattolo.x0 + 20 + rnd() * (stato.barattolo.x1 - stato.barattolo.x0 - 40);
      const colore = Math.floor(rnd() * COLORI.length);
      E.aggiungiGelatina(stato, x, 44, colore, 0);
      cadute++;
      attesa = 0.55 + rnd() * 0.5;
    }
    E.passo(stato, 1 / 60);
    attesa -= 1 / 60;
  }

  const monete = Math.floor(stato.punteggio / 8) + stato.fusioni;
  return {
    punti: stato.punteggio,
    fusioni: stato.fusioni,
    catena: stato.catenaMassima,
    cadute: cadute,
    secondi: stato.tempo,
    monete: monete,
    persa: stato.persa
  };
}

const esiti = [];
for (let i = 0; i < PARTITE; i++) {
  esiti.push(partita(9001 + i * 17));
}

function media(lista, campo) {
  return lista.reduce((n, x) => n + x[campo], 0) / lista.length;
}

function percentile(lista, campo, p) {
  const v = lista.map((x) => x[campo]).sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.floor(v.length * p))];
}

const punti = esiti.map((e) => e.punti).sort((a, b) => a - b);
const monete = esiti.map((e) => e.monete).sort((a, b) => a - b);
const mediana = (lista) => lista[Math.floor(lista.length / 2)];

console.log('\n== com\'è andata su ' + PARTITE + ' partite di un bot distratto ==');
console.log('  punti      mediana ' + mediana(punti) +
  '  | 10% ' + percentile(esiti, 'punti', 0.1) +
  '  | 90% ' + percentile(esiti, 'punti', 0.9));
console.log('  monete     mediana ' + mediana(monete) +
  '  | media ' + Math.round(media(esiti, 'monete')));
console.log('  fusioni    media ' + media(esiti, 'fusioni').toFixed(1));
console.log('  catena     massima ' + Math.max(...esiti.map((e) => e.catena)));
console.log('  durata     media ' + media(esiti, 'secondi').toFixed(0) + ' s');
console.log('  partite perse ' + esiti.filter((e) => e.persa).length + '/' + PARTITE);

/* Quante sessioni servono per arrivare a un barattolo: le soglie sono in punti
 * totali, e ogni sessione ne porta circa la mediana. */
const perSessione = Math.max(1, mediana(punti));

console.log('\n== ritmo dei barattoli (soglie attuali) ==');
M.BARATTOLI.forEach((b) => {
  console.log('  ' + String(b.soglia).padStart(5) + '  ' + b.nome.padEnd(16) +
    ' ~' + (b.soglia / perSessione).toFixed(1) + ' sessioni');
});

/* Ritmo consigliato: il primo barattolo quasi subito, poi uno ogni due o tre
 * sessioni, l'ultimo dopo una quindicina d'ore di gioco. */
const RITMO = [0, 1, 2.5, 4.5, 7, 10, 14, 19, 25, 32, 42, 55];
console.log('\n== soglie che verrebbero da questo ritmo ==');
const proposte = RITMO.map((s) => Math.round(s * perSessione / 50) * 50);
console.log('  ' + proposte.join(', '));
console.log('  (una sessione vale ~' + perSessione + ' punti)\n');

module.exports = { partita };
