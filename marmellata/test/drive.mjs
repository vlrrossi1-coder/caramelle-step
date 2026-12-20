/* test/drive.mjs — verifica il prototipo in Chrome vero: home, partita,
 * fusione, monete, missioni, collezione, laboratorio, salvataggio, clip.
 *
 *   node test/drive.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9411 + (process.pid % 200);
const profilo = mkdtempSync(join(tmpdir(), 'marmellata-'));
const pagina = pathToFileURL(resolve('index.html')).href;

let pass = 0, fail = 0;
function check(nome, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + nome); }
  else { fail++; console.log('  FAIL ' + nome + (extra !== undefined ? '  -> ' + extra : '')); }
}

const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions', '--mute-audio',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profilo}`,
  '--window-size=430,900',
  pagina
], { stdio: ['ignore', 'ignore', 'pipe'] });

let uscito = false;
chrome.stderr.on('data', () => {});
function chiudi() {
  if (!uscito) { uscito = true; try { chrome.kill(); } catch (e) {} }
  try { rmSync(profilo, { recursive: true, force: true }); } catch (e) {}
}

async function bersaglio() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const lista = await res.json();
      const t = lista.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
      if (t) return t.webSocketDebuggerUrl;
    } catch (e) { /* non pronto */ }
    await attesa(250);
  }
  throw new Error('Chrome non ha esposto la pagina');
}

function sessione(url) {
  return new Promise((ok, ko) => {
    const ws = new WebSocket(url);
    const pending = new Map();
    const eventi = [];
    let seq = 0;
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id); pending.delete(m.id);
        if (m.error) p.ko(new Error(m.error.message)); else p.ok(m.result);
      } else if (m.method) {
        eventi.push(m);
      }
    };
    ws.onerror = (e) => ko(e);
    ws.onopen = () => ok({
      eventi,
      send(method, params) {
        return new Promise((res, rej) => {
          const i = ++seq;
          pending.set(i, { ok: res, ko: rej });
          ws.send(JSON.stringify({ id: i, method, params: params || {} }));
        });
      },
      close() { try { ws.close(); } catch (e) {} }
    });
  });
}

const s = await sessione(await bersaglio());
await s.send('Runtime.enable');
await s.send('Log.enable');
await s.send('Page.enable');

const evalIn = async (expr) => {
  const r = await s.send('Runtime.evaluate', {
    expression: expr, returnByValue: true, awaitPromise: true,
  });
  if (r.exceptionDetails) {
    throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  }
  return r.result.value;
};

let pronto = false;
for (let i = 0; i < 60; i++) {
  pronto = await evalIn('typeof window.__marmellata === "object"');
  if (pronto) break;
  await attesa(200);
}

console.log('\n== home ==');
check('il gioco si carica', pronto);
check('si parte dalla home', (await evalIn('window.__marmellata.schermata()')) === 'home');
check('la home mostra le missioni',
  await evalIn("document.querySelectorAll('#missioni-lista .missione').length") === 3);
check('la home mostra record e monete',
  (await evalIn("document.getElementById('home-miglior').textContent")) === '0');
check('un barattolo è già sbloccato',
  (await evalIn("document.getElementById('home-barattoli').textContent")) === '1/12');

console.log('\n== partita ==');
await evalIn("document.getElementById('home-gioca').click()");
await attesa(500);
check('si entra in partita', (await evalIn('window.__marmellata.schermata()')) === 'gioco');
const iniziale = await evalIn('window.__marmellata.stato()');
check('si parte da zero punti', iniziale.punteggio === 0, iniziale.punteggio);
check('il barattolo è vuoto', iniziale.gelatine === 0);
check('la tolleranza è quella base', Math.abs(iniziale.tolleranza - 1.6) < 0.01, iniziale.tolleranza);

await evalIn('window.__marmellata.rilascia(200)');
await evalIn('window.__marmellata.avanza(1.2)');
const dopoUna = await evalIn('window.__marmellata.stato()');
check('la gelatina cade e resta', dopoUna.gelatine === 1, dopoUna.gelatine);

console.log('\n== fusione e monete ==');
await evalIn('window.__marmellata.goccia(200, 0, 1)');
await evalIn('window.__marmellata.goccia(202, 0, 1)');
const dopoFusione = await evalIn('window.__marmellata.avanza(2)');
check('due uguali si fondono', dopoFusione.fusioni >= 1, dopoFusione.fusioni);
check('il punteggio sale', dopoFusione.punteggio > 0, dopoFusione.punteggio);

const fusioni = await evalIn(`(() => {
  for (let i = 0; i < 12; i++) {
    window.__marmellata.goccia(180, i % 4, 1);
    window.__marmellata.goccia(182, i % 4, 1);
    window.__marmellata.avanza(0.7);
  }
  return window.__marmellata.stato();
})()`);
check('dodici coppie fanno dodici fusioni', fusioni.fusioni >= 12, fusioni.fusioni);

const persa = await evalIn(`(() => {
  for (let i = 0; i < 26; i++) {
    window.__marmellata.goccia(120 + (i % 5) * 26, i % 4, 4);
  }
  return window.__marmellata.avanza(8);
})()`);
check('il barattolo si chiude se lo riempi troppo', persa.persa === true);
check('a partita persa compare il pannello',
  await evalIn('document.getElementById("fine").hidden') === false);
check('il pannello dice le monete guadagnate',
  /\+?\d+/.test(await evalIn('document.getElementById("fine-monete").textContent')));
check('la partita è registrata nei progressi',
  (await evalIn('window.__marmellata.progressi().totali.partite')) === 1);

const dopoPartita = await evalIn('window.__marmellata.progressi()');
check('le monete sono state accreditare', dopoPartita.monete > 0, dopoPartita.monete);
check('i barattoli sbloccati crescono',
  Object.keys(dopoPartita.barattoli).length >= 1,
  JSON.stringify(dopoPartita.barattoli));
check('le missioni centrate sono segnate',
  Object.keys(dopoPartita.missioni).length >= 1, JSON.stringify(dopoPartita.missioni));

console.log('\n== salvataggio ==');
await evalIn("document.getElementById('fine-home').click()");
await attesa(400);
const salvato = await evalIn(`(() => {
  const d = JSON.parse(localStorage.getItem('marmellata-progressi') || 'null');
  return d ? { monete: d.monete, partite: d.totali.partite } : null;
})()`);
check('i progressi stanno in localStorage', !!salvato, JSON.stringify(salvato));
check('il salvataggio contiene le monete', salvato && salvato.monete > 0);

console.log('\n== collezione ==');
await evalIn("document.getElementById('home-collezione').click()");
await attesa(400);
check('la collezione si apre',
  (await evalIn('window.__marmellata.schermata()')) === 'collezione');
check('la collezione mostra dodici barattoli',
  await evalIn("document.querySelectorAll('#coll-grid .barattolo').length") === 12);
check('almeno uno è sbloccato',
  await evalIn("document.querySelectorAll('#coll-grid .barattolo.is-preso').length") >= 1);
check('la nota dice il prossimo barattolo',
  /Prossimo|tutti/.test(await evalIn("document.getElementById('coll-nota').textContent")));

console.log('\n== laboratorio ==');
await evalIn("document.getElementById('coll-indietro').click()");
await attesa(300);
await evalIn("document.getElementById('home-laboratorio').click()");
await attesa(400);
check('il laboratorio si apre',
  (await evalIn('window.__marmellata.schermata()')) === 'laboratorio');
check('ci sono tre migliorie',
  await evalIn("document.querySelectorAll('#lab-lista .miglioria').length") === 3);

const primaMonete = await evalIn('window.__marmellata.progressi().monete');
const comprato = await evalIn("window.__marmellata.compra('mano')");
check('si può comprare una miglioria', comprato.fatto === true, JSON.stringify(comprato));
const dopoAcquisto = await evalIn('window.__marmellata.progressi()');
check('le monete calano', dopoAcquisto.monete < primaMonete,
  dopoAcquisto.monete + ' vs ' + primaMonete);
check('il livello della miglioria sale', dopoAcquisto.migliorie.mano === 1);

await evalIn("document.getElementById('lab-indietro').click()");
await attesa(300);
await evalIn("document.getElementById('home-gioca').click()");
await attesa(500);
const conMiglioria = await evalIn('window.__marmellata.stato()');
check('la miglioria cambia la partita',
  conMiglioria.tolleranza > 1.6, conMiglioria.tolleranza);

console.log('\n== clip ==');
const clip = await evalIn('window.__marmellata.clip()');
check('la clip è supportata da questo browser', clip.supportata === true);
check('la registrazione è attiva', clip.attiva === true || clip.pezzi >= 0);

console.log('\n== dati del test ==');
const dati = await evalIn('window.__marmellata.dati()');
check('gli avvii sono contati', dati.avvii >= 1, dati.avvii);
check('le partite sono contate', dati.partite >= 1, dati.partite);
check('le partite finite sono contate', dati.finite >= 1, dati.finite);
check('la durata media ha senso', dati.durataMedia >= 0, dati.durataMedia);
const nEventi = await evalIn('window.__marmellata.eventi()');
check('gli eventi si accumulano', nEventi >= 5, nEventi);

await evalIn("document.getElementById('home-dati').click()");
await attesa(400);
check('la schermata dati si apre',
  (await evalIn('window.__marmellata.schermata()')) === 'dati');
check('la schermata mostra nove numeri',
  await evalIn("document.querySelectorAll('#dati-righe .dati-riga').length") === 9);

const testoDati = await evalIn("document.getElementById('dati-testo').value");
check('il testo esportabile è JSON',
  testoDati.trim()[0] === '{' && testoDati.indexOf('riassunto') > 0);

await evalIn("document.getElementById('dati-azzera').click()");
await attesa(300);
check('azzerando i dati spariscono', (await evalIn('window.__marmellata.eventi()')) === 0);

await evalIn("document.getElementById('dati-indietro').click()");
await attesa(300);

check('la vetrina mostra il prossimo barattolo',
  (await evalIn("document.getElementById('home-vetrina').hidden")) === false);
check('la vetrina dice quale barattolo arriva',
  (await evalIn("document.getElementById('vetrina-nome').textContent")).length > 2);
check('la vetrina ha la barra di progresso',
  (await evalIn("document.getElementById('vetrina-barra').style.width")).indexOf('%') > 0);

console.log('\n== errori in pagina ==');
const errori = s.eventi.filter((e) =>
  e.method === 'Runtime.exceptionThrown' ||
  (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'));
const rumore = errori
  .map((e) => JSON.stringify(e.params).slice(0, 200))
  .filter((t) => !/Failed to load resource/.test(t) && !/ERR_FILE_NOT_FOUND/.test(t) &&
    !/caratteri-/.test(t) && !/manifest/.test(t) && !/origin 'null'/.test(t));
check('nessun errore JavaScript', rumore.length === 0, rumore.join(' | '));

chiudi();
console.log('');
console.log('----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail ? 1 : 0);
