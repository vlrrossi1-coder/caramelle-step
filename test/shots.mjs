/* test/shots.mjs — scatta le schermate del gioco in Chrome headless.
 * Serve a guardare com'è davvero il gioco, non come crediamo che sia.
 *
 *   node test/shots.mjs            -> telefono (430x900)
 *   node test/shots.mjs desktop    -> desktop (1280x900)
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9533 + (process.pid % 200);
const profilo = mkdtempSync(join(tmpdir(), 'shots-'));
const pagina = pathToFileURL(resolve('index.html')).href;
const DESKTOP = process.argv[2] === 'desktop';
const W = DESKTOP ? 1280 : 430;
const H = DESKTOP ? 900 : 900;
const tag = DESKTOP ? 'desk' : 'mob';

const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profilo}`,
  `--window-size=${W},${H}`,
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
  throw new Error('Chrome non ha esposto nessuna pagina');
}

function sessione(url) {
  return new Promise((ok, ko) => {
    const ws = new WebSocket(url);
    const pending = new Map();
    let id = 0;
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
          const i = ++id;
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
await s.send('Page.enable');
await attesa(1200);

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
  writeFileSync(`.shot-${tag}-${nome}.png`, Buffer.from(r.data, 'base64'));
  console.log('  salvato .shot-' + tag + '-' + nome + '.png');
}

/* 1. mappa */
await scatta('mappa');

/* 1b. il quaderno delle medaglie */
await evalIn("document.getElementById('btn-stat').click()");
await attesa(600);
await scatta('statistiche');
await evalIn("document.getElementById('btn-stat-chiudi').click()");
await attesa(400);

/* 2. partita */
await evalIn('window.__dolcetti.vai(12)');
await attesa(900);
await scatta('partita');

/* 2a. il tutorial del primo avvio */
if (await evalIn('window.__dolcetti.tutorial ? window.__dolcetti.tutorial() : false')) {
  await scatta('tutorial');
  await evalIn("document.getElementById('tutorial-ok').click()");
  await attesa(300);
}

/* 2b. un dolcetto a metà strada: si deve vedere staccato dal tabellone */
const stDrag = await evalIn('window.__dolcetti.stato()');
const dx0 = stDrag.x + 4.5 * stDrag.cella;
const dy0 = stDrag.y + 4.5 * stDrag.cella;
await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: dx0, y: dy0, button: 'none', clickCount: 0 });
await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: dx0, y: dy0, button: 'left', clickCount: 1 });
await attesa(80);
for (let i = 1; i <= 5; i++) {
  await s.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved', x: dx0 + i * 2.4, y: dy0, button: 'left', clickCount: 0
  });
  await attesa(30);
}
await scatta('trascina');
await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: dx0 + 12, y: dy0, button: 'left', clickCount: 1 });
await attesa(350);

/* 2c. lo scoppio di un tris, preso a metà */
const mossaShots = await evalIn(`(function () {
  var b = window.__dolcetti.board();
  function tris(g) {
    for (var i = 0; i < g.length; i++) {
      for (var j = 0; j < g[i].length; j++) {
        var f = g[i][j] ? g[i][j].face : null;
        if (f === null) { continue; }
        if (j + 2 < g[i].length && g[i][j + 1] && g[i][j + 1].face === f &&
            g[i][j + 2] && g[i][j + 2].face === f) { return true; }
        if (i + 2 < g.length && g[i + 1][j] && g[i + 1][j].face === f &&
            g[i + 2][j] && g[i + 2][j].face === f) { return true; }
      }
    }
    return false;
  }
  for (var r = 0; r < b.length; r++) {
    for (var c = 0; c < b[r].length; c++) {
      var dir = [[0, 1], [1, 0]];
      for (var k = 0; k < 2; k++) {
        var rr = r + dir[k][0], cc = c + dir[k][1];
        if (rr >= b.length || cc >= b[r].length) { continue; }
        var t = b[r][c]; b[r][c] = b[rr][cc]; b[rr][cc] = t;
        if (tris(b)) { b[rr][cc] = b[r][c]; b[r][c] = t; return [[r, c], [rr, cc]]; }
        b[rr][cc] = b[r][c]; b[r][c] = t;
      }
    }
  }
  return null;
})()`);

if (mossaShots) {
  const stM = await evalIn('window.__dolcetti.stato()');
  const mx0 = stM.x + (mossaShots[0][1] + 0.5) * stM.cella;
  const my0 = stM.y + (mossaShots[0][0] + 0.5) * stM.cella;
  const mx1 = stM.x + (mossaShots[1][1] + 0.5) * stM.cella;
  const my1 = stM.y + (mossaShots[1][0] + 0.5) * stM.cella;
  await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mx0, y: my0, button: 'none', clickCount: 0 });
  await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: mx0, y: my0, button: 'left', clickCount: 1 });
  await attesa(60);
  for (let i = 1; i <= 6; i++) {
    await s.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: mx0 + (mx1 - mx0) * (i / 6),
      y: my0 + (my1 - my0) * (i / 6),
      button: 'left', clickCount: 0
    });
    await attesa(24);
  }
  await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: mx1, y: my1, button: 'left', clickCount: 1 });
  await attesa(110);
  await scatta('scoppio');
  await attesa(1200);
}

/* 3. banco di prova */
await evalIn("document.getElementById('vite-gioco').click()");
await attesa(700);
await scatta('banco');
await evalIn('window.Prova.chiudi()');
await attesa(400);

/* 4. pannello di vittoria + vignetta sul livello 3 */
await evalIn(`(() => {
  const orig = window.Livelli.genera;
  window.Livelli.genera = function (n) {
    const l = orig(n);
    l.obiettivo = { tipo: 'punti', quantita: 100, faccia: 0 };
    l.mosse = 20; l.gelatina = null;
    return l;
  };
  window.__dolcetti.vai(3);
  return true;
})()`);
await attesa(800);

const MOSSA = `(() => {
  const b = window.__dolcetti.board();
  const E = window.MatchEngine;
  const copia = () => b.map(r => r.map(t => t ? { face: t.face, special: t.special } : null));
  const dirs = [[0, 1], [1, 0]];
  for (let r = 0; r < b.length; r++) {
    for (let c = 0; c < b[r].length; c++) {
      for (const d of dirs) {
        const r2 = r + d[0], c2 = c + d[1];
        if (r2 > b.length - 1 || c2 > b[r].length - 1) continue;
        if (!b[r][c] || !b[r2][c2] || b[r][c].face === b[r2][c2].face) continue;
        const cp = copia();
        const t = cp[r][c]; cp[r][c] = cp[r2][c2]; cp[r2][c2] = t;
        if (E.resolve(cp, { origin: [[r2, c2]] })) return JSON.stringify([[r, c], [r2, c2]]);
      }
    }
  }
  return '';
})()`;

async function clicca(r, c, st) {
  const x = st.x + (c + 0.5) * st.cella;
  const y = st.y + (r + 0.5) * st.cella;
  for (const type of ['mousePressed', 'mouseReleased']) {
    await s.send('Input.dispatchMouseEvent', {
      type, x, y, button: 'left', clickCount: 1,
    });
  }
}

for (let i = 0; i < 6; i++) {
  const st = await evalIn('window.__dolcetti.stato()');
  if (st.overlay) break;
  const trovata = await evalIn(MOSSA);
  if (!trovata) break;
  const m = JSON.parse(trovata);
  await clicca(m[0][0], m[0][1], st);
  await attesa(120);
  const st2 = await evalIn('window.__dolcetti.stato()');
  await clicca(m[1][0], m[1][1], st2);
  await attesa(900);
}

await attesa(600);
await scatta('vittoria');

await evalIn("document.getElementById('btn-primary').click()");
await attesa(900);
await scatta('vignetta');

s.close();
try { chrome.kill(); } catch (e) {}
try { rmSync(profilo, { recursive: true, force: true }); } catch (e) {}
process.exit(0);
