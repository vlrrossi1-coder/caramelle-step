/* test/drive.mjs — verifica il prototipo in Chrome vero: apre la pagina,
 * lascia cadere gelatine, controlla che si fondano, che il punteggio salga,
 * che "rigioca" azzeri tutto e che non ci siano errori in pagina.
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

console.log('\n== avvio ==');
check('il gioco si carica', pronto);
check('il barattolo si vede', await evalIn('!!document.getElementById("tela")'));
const iniziale = await evalIn('window.__marmellata.stato()');
check('si parte da zero punti', iniziale.punteggio === 0, iniziale.punteggio);
check('il barattolo è vuoto', iniziale.gelatine === 0, iniziale.gelatine);
check('la partita comincia in corso', iniziale.persa === false);

console.log('\n== una gelatina cade ==');
await evalIn('window.__marmellata.rilascia(180)');
await attesa(1400);
const dopoUna = await evalIn('window.__marmellata.stato()');
check('la gelatina è nel barattolo', dopoUna.gelatine === 1, dopoUna.gelatine);
check('non è caduta fuori', dopoUna.persa === false);

console.log('\n== fusione ==');
const primaFusione = await evalIn('window.__marmellata.stato()');
await evalIn('window.__marmellata.goccia(180, 0, 1)');
await evalIn('window.__marmellata.goccia(182, 0, 1)');
await attesa(1800);
const dopoFusione = await evalIn('window.__marmellata.stato()');
check('due gelatine uguali si fondono', dopoFusione.fusioni >= 1, dopoFusione.fusioni);
check('la fusione fa punti', dopoFusione.punteggio > primaFusione.punteggio,
  dopoFusione.punteggio + ' vs ' + primaFusione.punteggio);
check('il numero di gelatine scende',
  dopoFusione.gelatine < primaFusione.gelatine + 2,
  dopoFusione.gelatine + ' con ' + primaFusione.gelatine + ' di partenza');
check('il punteggio si vede a schermo',
  await evalIn('document.getElementById("punteggio").textContent') !== '0');

console.log('\n== rigioca ==');
await evalIn('document.getElementById("rigioca").click()');
await attesa(400);
const dopoSci = await evalIn('window.__marmellata.stato()');
check('rigioca azzera il punteggio', dopoSci.punteggio === 0, dopoSci.punteggio);
check('rigioca svuota il barattolo', dopoSci.gelatine === 0, dopoSci.gelatine);
check('rigioca rimette in gioco', dopoSci.persa === false);

console.log('\n== seme giornaliero ==');
await evalIn('window.__marmellata.giornaliera()');
const semeOggi = await evalIn('window.__marmellata.stato().seme');
const atteso = await evalIn(`(() => {
  const d = new Date();
  return (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) >>> 0;
})()`);
check('la partita libera ha il seme di oggi', semeOggi === atteso, semeOggi + ' vs ' + atteso);
await evalIn('window.__marmellata.nuova()');
const semelibero = await evalIn('window.__marmellata.stato().seme');
check('rigiocando libero il seme cambia', semelibero !== semeOggi, semelibero);

console.log('\n== sconfitta ==');
const persa = await evalIn(`(() => {
  for (let i = 0; i < 26; i++) {
    window.__marmellata.goccia(120 + (i % 5) * 26, i % 4, 4);
  }
  return true;
})()`);
const fine = await evalIn('window.__marmellata.avanza(8)');
console.log('     (diagnostica: gelatine ' + fine.gelatine + ', cima ' +
  (fine.cima === 9999 ? '-' : fine.cima.toFixed(0)) + ', linea ' + fine.linea + ')');
check('riempiendo troppo il barattolo si perde', fine.persa === true, fine.persa);
check('a partita persa compare il pannello',
  await evalIn('document.getElementById("fine").hidden') === false);
check('il pannello mostra i punti',
  (await evalIn('document.getElementById("fine-punti").textContent')).length > 0);

console.log('\n== errori in pagina ==');
const errori = s.eventi.filter((e) =>
  e.method === 'Runtime.exceptionThrown' ||
  (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'));
const rumore = errori
  .map((e) => JSON.stringify(e.params).slice(0, 200))
  .filter((t) => !/Failed to load resource/.test(t) && !/ERR_FILE_NOT_FOUND/.test(t) &&
    !/caratteri-/.test(t));
check('nessun errore JavaScript', rumore.length === 0, rumore.join(' | '));

chiudi();
console.log('');
console.log('----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail ? 1 : 0);
