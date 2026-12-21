/* test/dispositivo.mjs — Caramelle su un telefono emulato: touch vero, aree
 * sicure, bersagli da dito e frame rate. Non sostituisce un telefono in mano,
 * ma trova i problemi grossi senza doverne avere uno.
 *
 *   node test/dispositivo.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9911 + (process.pid % 100);
const profilo = mkdtempSync(join(tmpdir(), 'caramelle-device-'));
const pagina = process.argv[2] || pathToFileURL(resolve('index.html')).href;

let pass = 0, fail = 0;
function check(nome, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + nome); }
  else { fail++; console.log('  FAIL ' + nome + (extra !== undefined ? '  -> ' + extra : '')); }
}
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
const LARG = 390, ALT = 844;

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions', '--mute-audio',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profilo}`,
  `--window-size=${LARG},${ALT}`,
  pagina
], { stdio: ['ignore', 'ignore', 'pipe'] });
chrome.stderr.on('data', () => {});
process.on('exit', () => { try { chrome.kill(); } catch (e) {} });

async function bersaglio() {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const lista = await res.json();
      const t = lista.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
      if (t) return t.webSocketDebuggerUrl;
    } catch (e) {}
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
    ws.onerror = ko;
    ws.onopen = () => ok({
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

/* telefono: schermo da 390x844, densità 3, touch - e le aree sicure di un
 * telefono con il notch */
await s.send('Emulation.setDeviceMetricsOverride', {
  width: LARG, height: ALT, deviceScaleFactor: 3, mobile: true
});
await s.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
try {
  await s.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: 47, left: 0, bottom: 34, right: 0 }
  });
} catch (e) { /* Chrome vecchio: si prova lo stesso */ }
await attesa(900);

let pronto = false;
for (let i = 0; i < 60; i++) {
  pronto = await evalIn('typeof window.__dolcetti === "object"');
  if (pronto) break;
  await attesa(200);
}

console.log('\n== telefono emulato: ' + LARG + 'x' + ALT + ' ==');
check('il gioco si carica con touch', pronto);
check('la pagina non scorre in orizzontale',
  (await evalIn('document.documentElement.scrollWidth <= window.innerWidth + 1')),
  await evalIn('document.documentElement.scrollWidth + " vs " + window.innerWidth'));

/* bersagli: niente roba più piccola di 34 px, che il dito la sbaglia */
const piccoli = await evalIn(`(function () {
  var out = [];
  document.querySelectorAll('#schermata-mappa button').forEach(function (b) {
    var r = b.getBoundingClientRect();
    if (r.width && r.height && r.height < 34) {
      out.push((b.id || b.className) + ' ' + Math.round(r.height));
    }
  });
  return out;
})()`);
check('i pulsanti della mappa sono grandi abbastanza', piccoli.length === 0, piccoli.join(', '));

/* il tutorial si chiude col dito, come farebbe un bambino */
await evalIn("document.getElementById('btn-gioca').click()");
await attesa(1400);
const tutorialAperto = await evalIn('window.__dolcetti.tutorial()');
check('il tutorial si apre al primo avvio', tutorialAperto === true);
if (tutorialAperto) {
  const t = await evalIn(`(function () {
    var r = document.getElementById('tutorial-ok').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  await s.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: t.x, y: t.y }]
  });
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await attesa(300);
}
check('il tutorial si chiude col tocco', (await evalIn('window.__dolcetti.tutorial()')) === false);

/* un trascinamento vero, con il dito */
const st = await evalIn('window.__dolcetti.stato()');
const mossePrima = st.mosse;
const mossa = await evalIn(`(function () {
  var b = window.__dolcetti.board();
  function tris(g) {
    for (var i = 0; i < g.length; i++) {
      for (var j = 0; j < g[i].length; j++) {
        var f = g[i][j] ? g[i][j].face : null;
        if (f === null) continue;
        if (j + 2 < g[i].length && g[i][j + 1] && g[i][j + 1].face === f &&
            g[i][j + 2] && g[i][j + 2].face === f) return true;
        if (i + 2 < g.length && g[i + 1][j] && g[i + 1][j].face === f &&
            g[i + 2][j] && g[i + 2][j].face === f) return true;
      }
    }
    return false;
  }
  for (var r = 0; r < b.length; r++) {
    for (var c = 0; c < b[r].length; c++) {
      var dir = [[0, 1], [1, 0]];
      for (var k = 0; k < 2; k++) {
        var rr = r + dir[k][0], cc = c + dir[k][1];
        if (rr >= b.length || cc >= b[r].length) continue;
        var t = b[r][c]; b[r][c] = b[rr][cc]; b[rr][cc] = t;
        if (tris(b)) { b[rr][cc] = b[r][c]; b[r][c] = t; return [[r, c], [rr, cc]]; }
        b[rr][cc] = b[r][c]; b[r][c] = t;
      }
    }
  }
  return null;
})()`);

if (mossa) {
  const x0 = st.x + (mossa[0][1] + 0.5) * st.cella;
  const y0 = st.y + (mossa[0][0] + 0.5) * st.cella;
  const x1 = st.x + (mossa[1][1] + 0.5) * st.cella;
  const y1 = st.y + (mossa[1][0] + 0.5) * st.cella;
  await s.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: x0, y: y0 }]
  });
  for (let i = 1; i <= 6; i++) {
    await s.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x0 + (x1 - x0) * (i / 6), y: y0 + (y1 - y0) * (i / 6) }]
    });
    await attesa(24);
  }
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await attesa(1600);
}

const dopo = await evalIn('window.__dolcetti.stato()');
check('il trascinamento col dito fa la mossa', dopo.mosse === mossePrima - 1,
  dopo.mosse + ' vs ' + mossePrima);

/* frame rate: un secondo di respiro, contando i frame veri */
const fps = await evalIn(`new Promise(function (ok) {
  var n = 0;
  var inizio = performance.now();
  function giro() {
    n++;
    if (performance.now() - inizio < 1000) { requestAnimationFrame(giro); }
    else { ok(Math.round(n / ((performance.now() - inizio) / 1000))); }
  }
  requestAnimationFrame(giro);
})`);
check('regge almeno 50 frame al secondo', fps >= 50, fps + ' fps');

/* aree sicure: il CSS le dichiara, e la testata ha comunque un margine.
 * Il valore vero di env() si vede solo su un telefono con il notch. */
const css = readFileSync(resolve('styles.css'), 'utf8');
check('il CSS rispetta le aree sicure',
  css.indexOf('env(safe-area-inset-top)') >= 0 &&
  css.indexOf('env(safe-area-inset-bottom)') >= 0);
const pad = await evalIn("parseFloat(getComputedStyle(document.body).paddingTop)");
check('c e un margine di sicurezza in alto', pad >= 4, pad + ' px');

const dimensione = await evalIn('window.innerWidth + "x" + window.innerHeight');
check('lo schermo è quello del telefono', dimensione === LARG + 'x' + (ALT - 0) ||
  dimensione.indexOf(String(LARG)) === 0, dimensione);

console.log('\n----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
console.log('(fps: ' + fps + ', schermo: ' + dimensione + ')');
s.close();
try { chrome.kill(); } catch (e) {}
try { rmSync(profilo, { recursive: true, force: true }); } catch (e) {}
process.exit(fail ? 1 : 0);
