/* test/live.mjs — controlla il gioco pubblicato su GitHub Pages, in Chrome vero.
 *
 *   node test/live.mjs https://vlrrossi1-coder.github.io/caramelle-step/marmellata/
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9811 + (process.pid % 100);
const profilo = mkdtempSync(join(tmpdir(), 'marmellata-live-'));
const pagina = process.argv[2] || 'https://vlrrossi1-coder.github.io/caramelle-step/marmellata/';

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
function chiudi() {
  if (!uscito) { uscito = true; try { chrome.kill(); } catch (e) {} }
  try { rmSync(profilo, { recursive: true, force: true }); } catch (e) {}
}
process.on('exit', chiudi);

async function bersaglio() {
  for (let i = 0; i < 90; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const lista = await res.json();
      const t = lista.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
      if (t) return t.webSocketDebuggerUrl;
    } catch (e) { /* non ancora pronto */ }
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
for (let i = 0; i < 120; i++) {
  try {
    pronto = await evalIn('typeof window.__marmellata === "object"');
  } catch (e) { pronto = false; }
  if (pronto) break;
  await attesa(250);
}

console.log('\n== live: ' + pagina + ' ==');
check('la home si carica', pronto);
check('si parte dalla home',
  pronto && (await evalIn('window.__marmellata.schermata()')) === 'home');
check('la vetrina del prossimo barattolo c\u2019\u00e8', (await evalIn(
  '!!document.getElementById("home-vetrina")')) === true);
check('la vetrina dice quale barattolo arriva', (await evalIn(
  '(function(){var n=document.getElementById("vetrina-nome");' +
  'return !!n && n.textContent.length > 2;})()')) === true);
check('le tre missioni sono in home', (await evalIn(
  'document.querySelectorAll("#missioni-lista .missione").length')) === 3);

await evalIn('document.getElementById("home-collezione").click()');
await attesa(500);
check('la collezione mostra dodici vasetti', (await evalIn(
  'document.querySelectorAll(".barattolo").length')) === 12);
check('i vasetti sono illustrazioni SVG', (await evalIn(
  'document.querySelectorAll(".barattolo svg").length')) === 12);
check('i vasetti bloccati hanno il lucchetto', (await evalIn(
  'document.querySelectorAll(".barattolo svg circle[r=\\"22\\"]").length')) === 11);
check('i nomi dei vasetti si leggono', (await evalIn(
  'document.querySelector(".barattolo__nome").textContent')) === 'Crema');

await evalIn('document.getElementById("home-collezione") && document.getElementById("coll-indietro").click()');
await attesa(300);
check('si torna alla home',
  (await evalIn('window.__marmellata.schermata()')) === 'home');

console.log('\n== dati del test ==');
await evalIn('document.getElementById("home-dati").click()');
await attesa(400);
check('la schermata dati si apre',
  (await evalIn('window.__marmellata.schermata()')) === 'dati');
check('la schermata dati ha nove numeri', (await evalIn(
  'document.querySelectorAll("#dati-righe .dati-riga").length')) === 9);
check('i dati si esportano in JSON', (await evalIn(
  '(function(){var t=document.getElementById("dati-testo").value;' +
  'return t.trim()[0]==="{" && t.indexOf("riassunto")>0;})()')) === true);

console.log('\n== le altre pagine ==');
for (const pagina2 of ['playable.html', 'prova.html']) {
  const url = pagina.replace(/\/$/, '') + '/' + pagina2;
  const res = await fetch(url);
  const testo = await res.text();
  check(pagina2 + ' risponde 200', res.status === 200, res.status);
  check(pagina2 + ' ha la sua call to action',
    pagina2 === 'playable.html' ? testo.indexOf('Gioca') > 0 : testo.indexOf('questionario') > 0 ||
      testo.indexOf('domande') > 0);
}

console.log('\n== errori ==');
const errori = s.eventi.filter((e) =>
  (e.method === 'Runtime.exceptionThrown') ||
  (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'));
check('nessun errore JavaScript', errori.length === 0,
  errori.map((e) => JSON.stringify(e.params)).join(' | ').slice(0, 300));

console.log('\n----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
s.close();
chiudi();
process.exit(fail ? 1 : 0);
