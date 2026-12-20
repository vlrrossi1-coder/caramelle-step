/* test/shots.mjs — scatta le schermate di Marmellata per guardarla davvero.
 *
 *   node test/shots.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9611 + (process.pid % 200);
const profilo = mkdtempSync(join(tmpdir(), 'marmellata-shot-'));
const pagina = pathToFileURL(resolve('index.html')).href;

const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions', '--mute-audio',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profilo}`,
  '--window-size=430,900',
  pagina
], { stdio: ['ignore', 'ignore', 'pipe'] });
chrome.stderr.on('data', () => {});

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
    let seq = 0;
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id); pending.delete(m.id);
        if (m.error) p.ko(new Error(m.error.message)); else p.ok(m.result);
      }
    };
    ws.onerror = (e) => ko(e);
    ws.onopen = () => ok({
      send(method, params) {
        return new Promise((res, rej) => {
          const i = ++seq;
          pending.set(i, { ok: res, ko: rej });
          ws.send(JSON.stringify({ id: i, method, params: params || {} }));
        });
      },
      close() { try { ws.close(); } catch (e) {} },
    });
  });
}

const s = await sessione(await bersaglio());
await s.send('Runtime.enable');
await s.send('Page.enable');
await attesa(1500);

const evalIn = async (expr) => {
  const r = await s.send('Runtime.evaluate', {
    expression: expr, returnByValue: true, awaitPromise: true,
  });
  if (r.exceptionDetails) {
    throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  }
  return r.result.value;
};

async function scatta(nome) {
  const r = await s.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('.shot-' + nome + '.png', Buffer.from(r.data, 'base64'));
  console.log('  salvato .shot-' + nome + '.png');
}

await scatta('home');

await evalIn("document.getElementById('home-collezione').click()");
await attesa(500);
await scatta('collezione');

await evalIn("document.getElementById('coll-indietro').click()");
await attesa(300);
await evalIn("document.getElementById('home-laboratorio').click()");
await attesa(500);
await scatta('laboratorio');

await evalIn("document.getElementById('lab-indietro').click()");
await attesa(300);
await evalIn("document.getElementById('home-gioca').click()");
await attesa(600);

await evalIn(`(() => {
  for (let i = 0; i < 14; i++) {
    window.__marmellata.goccia(130 + (i % 5) * 30, i % 4, i % 3);
  }
  return true;
})()`);
await evalIn('window.__marmellata.avanza(2.5)');
await attesa(500);
await scatta('partita');

await evalIn(`(() => {
  for (let i = 0; i < 24; i++) {
    window.__marmellata.goccia(110 + (i % 6) * 24, i % 4, 4);
  }
  return true;
})()`);
await evalIn('window.__marmellata.avanza(8)');
await attesa(700);
await scatta('fine');

await s.send('Page.navigate', { url: pathToFileURL(resolve('playable.html')).href });
await attesa(1800);
await scatta('playable');

await s.send('Page.navigate', { url: pathToFileURL(resolve('prova.html')).href });
await attesa(1400);
await scatta('prova');

s.close();
try { chrome.kill(); } catch (e) {}
try { rmSync(profilo, { recursive: true, force: true }); } catch (e) {}
process.exit(0);
