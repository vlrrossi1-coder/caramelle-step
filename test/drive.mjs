/* test/drive.mjs — verifica end-to-end: apre il gioco in Chrome headless,
 * clicca davvero sui dolcetti tramite DevTools Protocol e controlla mappa,
 * livelli, obiettivi e sblocco.
 *
 *   node test/drive.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333 + (process.pid % 200);
const profilo = mkdtempSync(join(tmpdir(), 'dolcetti-'));
const pagina = process.argv[2] || pathToFileURL(resolve('index.html')).href;

let pass = 0, fail = 0;
function check(nome, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + nome); }
  else { fail++; console.log('  FAIL ' + nome + (extra !== undefined ? '  -> ' + extra : '')); }
}

const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profilo}`,
  '--window-size=900,1000',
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
    } catch (e) { /* non è ancora pronto */ }
    await attesa(250);
  }
  throw new Error('Chrome non ha esposto nessuna pagina');
}

function sessione(url) {
  return new Promise((ok, ko) => {
    const ws = new WebSocket(url);
    const pending = new Map();
    const eventi = [];
    let seq = 0;

    ws.onopen = () => ok({
      eventi,
      send: (method, params = {}) => new Promise((res, rej) => {
        const id = ++seq;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      }),
      close: () => ws.close()
    });
    ws.onerror = (e) => ko(new Error('websocket: ' + (e.message || 'errore')));
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) p.rej(new Error(JSON.stringify(msg.error)));
        else p.res(msg.result);
      } else if (msg.method) {
        eventi.push(msg);
      }
    };
  });
}

/* Mossa scelta guardando l'obiettivo: prova tutte le mosse valide e prende
 * quella che avvicina di più (gelatina o faccia da raccogliere). */
const MOSSA_SMART = `(() => {
  const st = window.__dolcetti.stato();
  const b = window.__dolcetti.board();
  const gel = window.__dolcetti.gel();
  const E = window.MatchEngine;
  const clone = () => b.map(r => r.map(t => t ? Object.assign({}, t) : null));
  let best = null, bestP = -1;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      for (const d of [[0,1],[1,0]]) {
        const r2 = r + d[0], c2 = c + d[1];
        if (r2 > 8 || c2 > 8) continue;
        if (!b[r][c] || !b[r2][c2] || b[r][c].face === b[r2][c2].face) continue;
        const copia = clone();
        const tmp = copia[r][c]; copia[r][c] = copia[r2][c2]; copia[r2][c2] = tmp;
        const res = E.resolve(copia, { origin: [[r2, c2]] });
        if (!res) continue;
        let p = res.cells.length;
        for (const cell of res.cells) {
          const t = copia[cell[0]][cell[1]];
          if (st.obiettivo === 'raccogli' && t && t.face === st.faccia) p += 40;
          if (gel && gel[cell[0]][cell[1]]) p += 40;
        }
        if (p > bestP) { bestP = p; best = [[r, c], [r2, c2]]; }
      }
    }
  }
  return best;
})()`;

function contaTris(board) {
  let n = 0;
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length - 2; c++) {
      const a = board[r][c], b = board[r][c + 1], d = board[r][c + 2];
      if (a && b && d && a.face === b.face && b.face === d.face) n++;
    }
  }
  for (let c = 0; c < board[0].length; c++) {
    for (let r = 0; r < board.length - 2; r++) {
      const a = board[r][c], b = board[r + 1][c], d = board[r + 2][c];
      if (a && b && d && a.face === b.face && b.face === d.face) n++;
    }
  }
  return n;
}

async function main() {
  const wsUrl = await bersaglio();
  const s = await sessione(wsUrl);

  await s.send('Runtime.enable');
  await s.send('Log.enable');
  await s.send('Page.enable');

  const evalIn = async (expr) => {
    const r = await s.send('Runtime.evaluate', {
      expression: expr, returnByValue: true, awaitPromise: true
    });
    if (r.exceptionDetails) {
      throw new Error('errore JS: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    }
    return r.result.value;
  };

  let pronto = false;
  for (let i = 0; i < 60; i++) {
    pronto = await evalIn('typeof window.__dolcetti === "object" && document.querySelectorAll(".nodo").length > 0');
    if (pronto) break;
    await attesa(200);
  }

  console.log('\n== mappa ==');
  check('la mappa si carica con 10 nodi',
    pronto && await evalIn('document.querySelectorAll(".nodo").length') === 10);

  let m = await evalIn('window.__dolcetti.mappa()');
  check('il primo livello è quello da giocare',
    m.nodi[0].classe.includes('nodo--corrente') && !m.nodi[0].disabilitato);
  check('gli altri nove sono chiusi',
    m.nodi.slice(1).every((n) => n.classe.includes('nodo--chiuso') && n.disabilitato));
  check('la prima tappa ha il suo nome',
    await evalIn('document.getElementById("tappa-nome").textContent') === 'La fabbrica');
  check('la tappa dice quanti livelli ci sono',
    (await evalIn('document.getElementById("tappa-num").textContent')).includes('1000'));

  check('la fila mostra dieci capitoli',
    (await evalIn('document.querySelectorAll("#capitoli-fila .capitolo").length')) === 10);
  check('la tappa in corso segnata',
    (await evalIn('document.querySelectorAll("#capitoli-fila .capitolo.is-ora").length')) === 1);
  check('la tinta del capitolo arriva al titolo',
    (await evalIn('getComputedStyle(document.querySelector(".tappa__info strong")).color'))
      .indexOf('rgb') === 0);
  check('cliccando un altro capitolo si cambia tappa',
    await evalIn(`(function () {
      document.querySelectorAll('#capitoli-fila .capitolo')[2].click();
      return document.getElementById('tappa-nome').textContent;
    })()`) === 'La spiaggia di caramello');
  await evalIn("document.querySelectorAll('#capitoli-fila .capitolo')[0].click()");

  console.log('\n== si comincia a giocare ==');
  await evalIn("document.getElementById('btn-gioca').click()");
  await attesa(700);

  let st = await evalIn('window.__dolcetti.stato()');
  check('al primo avvio arriva il tutorial',
    (await evalIn('window.__dolcetti.tutorial()')) === true);
  await evalIn("document.getElementById('tutorial-ok').click()");
  await attesa(220);
  check('il tutorial si chiude e non torna',
    (await evalIn('window.__dolcetti.tutorial()')) === false);

  check('si passa alla schermata di gioco', st.schermata === 'gioco' && st.livello === 1);
  check('il livello 1 è a punti', st.obiettivo === 'punti', st.obiettivo);
  check('il tabellone è pieno (81 dolcetti)', st.occupate === 81, st.occupate);
  check('24 mosse di partenza', st.mosse === 24, st.mosse);
  check('la barra dell\'obiettivo è visibile',
    (await evalIn('document.getElementById("goal-label").textContent')).includes('Punti'));

  console.log('\n== una mossa vera con il mouse ==');
  async function cliccaCella(r, c, stt) {
    const x = stt.x + (c + 0.5) * stt.cella;
    const y = stt.y + (r + 0.5) * stt.cella;
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', clickCount: 0 });
    await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  async function trascinaCella(da, a, stt, passi = 6) {
    const x0 = stt.x + (da[1] + 0.5) * stt.cella;
    const y0 = stt.y + (da[0] + 0.5) * stt.cella;
    const x1 = stt.x + (a[1] + 0.5) * stt.cella;
    const y1 = stt.y + (a[0] + 0.5) * stt.cella;
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0, button: 'none', clickCount: 0 });
    await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 });
    for (let i = 1; i <= passi; i++) {
      await s.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: x0 + (x1 - x0) * (i / passi),
        y: y0 + (y1 - y0) * (i / passi),
        button: 'left',
        clickCount: 0
      });
      await attesa(16);
    }
    await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 });
  }

  async function attendiClasse(selettore, atteso, limite = 30) {
    for (let i = 0; i < limite; i++) {
      const n = await evalIn('document.querySelectorAll("' + selettore + '").length');
      if (n === atteso) return n;
      await attesa(20);
    }
    return await evalIn('document.querySelectorAll("' + selettore + '").length');
  }

  async function aspettaLibero(limite = 140) {
    for (let i = 0; i < limite; i++) {
      const x = await evalIn('window.__dolcetti.stato()');
      if (!x.occupato) return x;
      await attesa(100);
    }
    return await evalIn('window.__dolcetti.stato()');
  }

  async function giocaMossa() {
    const cur = await aspettaLibero();
    const mm = await evalIn(MOSSA_SMART);
    if (!mm || cur.overlay) return false;
    await cliccaCella(mm[0][0], mm[0][1], cur);
    await attesa(100);
    const mid = await evalIn('window.__dolcetti.stato()');
    await cliccaCella(mm[1][0], mm[1][1], mid);
    await aspettaLibero();
    return true;
  }

  let mossa = await evalIn(MOSSA_SMART);
  check('il motore trova una mossa', Array.isArray(mossa), JSON.stringify(mossa));

  const primaPunti = st.punteggio;
  await cliccaCella(mossa[0][0], mossa[0][1], st);
  await attesa(130);
  check('il primo clic evidenzia il dolcetto',
    await evalIn('document.querySelectorAll(".tile.is-selected").length') === 1);

  await cliccaCella(mossa[1][0], mossa[1][1], st);
  await aspettaLibero();

  st = await evalIn('window.__dolcetti.stato()');
  check('le mosse scendono di 1', st.mosse === 23, st.mosse);
  check('il punteggio sale', st.punteggio > primaPunti, st.punteggio);
  check('il tabellone resta pieno', st.occupate === 81, st.occupate);
  check('nessun tris resta appeso', contaTris(await evalIn('window.__dolcetti.board()')) === 0);

  console.log('\n== trascinare invece di toccare ==');
  await evalIn('window.__dolcetti.riavvia()');
  await attesa(700);
  let cur = await aspettaLibero();
  const mDrag = await evalIn(MOSSA_SMART);
  const puntiPrima = cur.punteggio;
  const mossePrima = cur.mosse;
  await trascinaCella(mDrag[0], mDrag[1], cur);
  const dopoTtrascina = await aspettaLibero();
  check('trascinare fa la mossa', dopoTtrascina.mosse === mossePrima - 1,
    dopoTtrascina.mosse + ' vs ' + mossePrima);
  check('trascinare dà punti', dopoTtrascina.punteggio > puntiPrima, dopoTtrascina.punteggio);
  check('a fine gesto nessun dolcetto resta staccato',
    (await attendiClasse('.tile.is-dragging, .tile.is-target', 0)) === 0);

  // trascinamento corto: il dolcetto si muove ma non scambia
  // di nuovo da capo: il livello non deve chiudersi sotto il gesto
  await evalIn('window.__dolcetti.riavvia()');
  await attesa(700);
  const mCorto = await evalIn(MOSSA_SMART);
  const statoCorto = await aspettaLibero();
  const xC = statoCorto.x + (mCorto[0][1] + 0.5) * statoCorto.cella;
  const yC = statoCorto.y + (mCorto[0][0] + 0.5) * statoCorto.cella;
  await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xC, y: yC, button: 'none', clickCount: 0 });
  await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xC, y: yC, button: 'left', clickCount: 1 });
  await attesa(60);
  const verso = mCorto[1][1] !== mCorto[0][1] ? 'x' : 'y';
  const segno = verso === 'x'
    ? (mCorto[1][1] > mCorto[0][1] ? 1 : -1)
    : (mCorto[1][0] > mCorto[0][0] ? 1 : -1);
  for (let i = 1; i <= 4; i++) {
    await s.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: xC + (verso === 'x' ? segno * i * 3 : 0),
      y: yC + (verso === 'y' ? segno * i * 3 : 0),
      button: 'left',
      clickCount: 0
    });
    await attesa(16);
  }
  check('mentre trascini il dolcetto si stacca',
    (await attendiClasse('.tile.is-dragging', 1)) === 1);
  check('il vicino si illumina',
    (await attendiClasse('.tile.is-target', 1)) === 1);

  check('il gesto è registrato nel gioco',
    (await evalIn('window.__dolcetti.trascina()')) !== null);
  await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xC + 12 * segno, y: yC, button: 'left', clickCount: 1 });
  await attesa(300);
  const doprCorto = await evalIn('window.__dolcetti.stato()');
  check('un gesto corto non consuma la mossa', doprCorto.mosse === statoCorto.mosse, doprCorto.mosse);
  check('dopo il gesto corto il dolcetto torna a posto',
    (await attendiClasse('.tile.is-dragging, .tile.is-target', 0)) === 0);

  console.log('\n== vittoria del livello ==');
  let giri = 0;
  while (giri < 40) {
    const cur = await evalIn('window.__dolcetti.stato()');
    if (cur.overlay) break;
    const fatto = await giocaMossa();
    if (!fatto) break;
    giri++;
  }

  const dopoVittoria = await evalIn('window.__dolcetti.stato()');
  check('il livello si chiude appena raggiunto l\'obiettivo', dopoVittoria.overlay === true);
  check('avanzando resta qualche mossa (bonus)',
    dopoVittoria.mosse >= 0 && dopoVittoria.punteggio >= dopoVittoria.quantita,
    dopoVittoria.punteggio + '/' + dopoVittoria.quantita);
  check('il livello 2 viene sbloccato', dopoVittoria.sbloccato === 2, dopoVittoria.sbloccato);
  check('il pannello mostra almeno una stella',
    await evalIn('document.querySelectorAll("#card-stars .star.is-on").length') >= 1);

  console.log('\n== di nuovo sulla mappa ==');
  await evalIn("document.getElementById('btn-secondary').click()");
  await attesa(500);

  m = await evalIn('window.__dolcetti.mappa()');
  check('si torna alla mappa', (await evalIn('window.__dolcetti.stato()')).schermata === 'mappa');
  check('il livello 1 ora è completato', m.nodi[0].classe.includes('nodo--fatto'), m.nodi[0].classe);
  check('il livello 2 è quello corrente', m.nodi[1].classe.includes('nodo--corrente'), m.nodi[1].classe);

  console.log('\n== livelli procedurali ==');
  const a1 = await evalIn('JSON.stringify(window.__dolcetti.livello(137))');
  const a2 = await evalIn('JSON.stringify(window.__dolcetti.livello(137))');
  check('lo stesso livello è sempre identico', a1 === a2);
  const tipi = await evalIn(`(() => {
    const t = { punti: 0, gelatina: 0, raccogli: 0 };
    for (let n = 1; n <= 1000; n++) { t[window.__dolcetti.livello(n).obiettivo.tipo]++; }
    return t;
  })()`);
  check('i 1000 livelli usano tutti e tre gli obiettivi',
    tipi.punti > 100 && tipi.gelatina > 100 && tipi.raccogli > 100, JSON.stringify(tipi));

  console.log('\n== livello gelatina ==');
  await evalIn('window.__dolcetti.vai(50)');
  await attesa(700);
  let g = await evalIn('window.__dolcetti.stato()');
  check('il livello 50 è a gelatina', g.obiettivo === 'gelatina', g.obiettivo);
  check('la gelatina è disegnata sul tabellone',
    await evalIn('document.querySelectorAll(".tile.is-gel").length') === g.gelTotale,
    g.gelTotale);
  check('l\'HUD mostra la gelatina',
    (await evalIn('document.getElementById("goal-label").textContent')) === 'Gelatina');

  const gelPrima = g.gelRimasti;
  for (let i = 0; i < 4; i++) { await giocaMossa(); }
  g = await evalIn('window.__dolcetti.stato()');
  check('giocando la gelatina si pulisce', g.gelRimasti < gelPrima,
    g.gelRimasti + ' vs ' + gelPrima);
  check('le celle pulite perdono l\'anello',
    await evalIn('document.querySelectorAll(".tile.is-gel").length') === g.gelRimasti);

  console.log('\n== livello raccogli ==');
  const numRaccogli = await evalIn(`(() => {
    for (let n = 10; n <= 1000; n++) {
      const l = window.__dolcetti.livello(n);
      if (l.obiettivo.tipo === 'raccogli') return n;
    }
    return 0;
  })()`);
  check('esiste un livello "raccogli"', numRaccogli > 0, numRaccogli);

  await evalIn('window.__dolcetti.vai(' + numRaccogli + ')');
  await attesa(700);
  let rc = await evalIn('window.__dolcetti.stato()');
  check('il livello è di raccolta', rc.obiettivo === 'raccogli');
  check('il contatore parte da zero', rc.raccolti === 0, rc.raccolti);
  const raccoltiPrima = rc.raccolti;
  for (let i = 0; i < 4; i++) { await giocaMossa(); }
  rc = await evalIn('window.__dolcetti.stato()');
  check('raccogliendo i dolcetti il contatore sale', rc.raccolti > raccoltiPrima,
    rc.raccolti + ' vs ' + raccoltiPrima);

  console.log('');
  console.log('== banco di prova ==');
  await evalIn('window.__dolcetti.vai(2)');
  await attesa(700);

  const stB = await evalIn('window.__dolcetti.stato()');
  const vitePrima = stB.vite;
  check('la prossima sfida è di una sola prova', stB.prossimaProva === 1, stB.prossimaProva);

  await evalIn("document.getElementById('vite-gioco').click()");
  await attesa(500);
  let pb = await evalIn('window.Prova.stato()');
  check('il cuore apre il banco di prova', pb.aperto === true);
  check('la domanda ha 4 opzioni',
    await evalIn("document.querySelectorAll('#bp-opzioni .opzione').length") === 4);

  await evalIn("document.querySelectorAll('#bp-opzioni .opzione')[" + pb.giusta + "].click()");
  await attesa(350);
  check('rispondendo bene compare "prova superata"',
    (await evalIn("document.getElementById('bp-verdetto').textContent")).indexOf('superata') >= 0);

  await evalIn("document.getElementById('bp-azione').click()");
  await attesa(500);
  const dopoVita = await evalIn('window.__dolcetti.stato()');
  check('vincere la sfida regala una vita', dopoVita.vite === vitePrima + 1,
    dopoVita.vite + ' vs ' + vitePrima);
  check('la sfida successiva sarà di 2 prove', dopoVita.prossimaProva === 2, dopoVita.prossimaProva);

  await evalIn("document.getElementById('bp-azione').click()");
  await attesa(450);
  check('il banco si chiude e si torna al gioco',
    await evalIn("document.querySelector('.banco').hidden") === true);
  check('il cuore mostra la vita nuova',
    (await evalIn("document.getElementById('vite-gioco').textContent")).indexOf(String(dopoVita.vite)) >= 0);

  console.log('');
  console.log('== vignetta ogni 3 livelli ==');
  await evalIn(`(() => {
    const orig = window.Livelli.genera;
    window.Livelli.genera = function (n) {
      const l = orig(n);
      l.obiettivo = { tipo: 'punti', quantita: 100, faccia: 0 };
      l.mosse = 20;
      l.gelatina = null;
      return l;
    };
    window.__forseOrig = orig;
    window.__dolcetti.vai(3);
    return true;
  })()`);
  await attesa(700);

  for (let i = 0; i < 6; i++) {
    const cur = await evalIn('window.__dolcetti.stato()');
    if (cur.overlay) break;
    if (!(await giocaMossa())) break;
  }

  const vinto3 = await evalIn('window.__dolcetti.stato()');
  check('il livello 3 si vince', vinto3.overlay === true && vinto3.punteggio >= 100,
    vinto3.punteggio);

  await evalIn("document.getElementById('btn-primary').click()");
  await attesa(600);
  const vg = await evalIn('window.__dolcetti.vignetta()');
  check('dopo un livello multiplo di 3 esce la vignetta', vg.visibile === true);
  check('la vignetta ha una battuta', vg.testo.length > 10, vg.testo);
  check('la vignetta è numerata', /Vignetta \d+/.test(vg.etichetta), vg.etichetta);

  await evalIn("document.getElementById('btn-vignetta').click()");
  await attesa(700);
  const dopoVg = await evalIn('window.__dolcetti.stato()');
  check('la vignetta porta al livello dopo', dopoVg.livello === 4 && dopoVg.schermata === 'gioco',
    dopoVg.livello);
  check('la vignetta si chiude', (await evalIn('window.__dolcetti.vignetta()')).visibile === false);

  console.log('');
  console.log('== statistiche e medaglie ==');
  const st1 = await evalIn('window.__dolcetti.statistiche()');
  check('le vittorie si contano', st1.stats.vinte >= 1, st1.stats.vinte);
  check('la prima medaglia è già arrivata', st1.medaglie.indexOf('prima') >= 0,
    st1.medaglie.join(','));
  check('la vignetta è contata', st1.stats.tavole >= 1, st1.stats.tavole);

  await evalIn("document.getElementById('btn-mappa').click()");
  await attesa(500);
  await evalIn("document.getElementById('btn-stat').click()");
  await attesa(400);
  check('il pannello si apre', (await evalIn('window.__dolcetti.statistiche()')).aperto === true);
  check('il pannello elenca sei righe',
    await evalIn("document.querySelectorAll('#stat-righe .stat-riga').length") === 6);
  check('ci sono dieci medaglie',
    await evalIn("document.querySelectorAll('#stat-medaglie .medaglia').length") === 10);
  check('la medaglia presa è segnata',
    await evalIn("document.querySelectorAll('#stat-medaglie .medaglia.is-presa').length") >= 1);

  await evalIn("document.getElementById('btn-stat-chiudi').click()");
  await attesa(350);
  check('il pannello si chiude', (await evalIn('window.__dolcetti.statistiche()')).aperto === false);

  console.log('');
  console.log('== livello che si perde ==');
  await evalIn(`(() => {
    const orig = window.Livelli.genera;
    window.Livelli.genera = function (n) {
      const l = orig(n);
      l.obiettivo = { tipo: 'punti', quantita: 9999999, faccia: 0 };
      l.mosse = 2;
      l.gelatina = null;
      return l;
    };
    window.__forseOrig = orig;
    window.__dolcetti.vai(3);
    return true;
  })()`);
  await attesa(700);

  for (let i = 0; i < 5; i++) {
    const cur = await evalIn('window.__dolcetti.stato()');
    if (cur.overlay) break;
    const fatto = await giocaMossa();
    if (!fatto) break;
  }

  const fineLv = await evalIn('window.__dolcetti.stato()');
  check('con obiettivo impossibile il livello fallisce',
    fineLv.overlay === true && fineLv.mosse === 0, fineLv.mosse + '/overlay ' + fineLv.overlay);
  const etichetta = await evalIn("document.getElementById('btn-primary').textContent");
  check('il pannello offre di spendere una vita', /vita/i.test(etichetta), etichetta);

  const vitePre = fineLv.vite;
  await evalIn("document.getElementById('btn-primary').click()");
  await attesa(550);
  const dop = await evalIn('window.__dolcetti.stato()');
  check('la vita ridà 5 mosse', dop.mosse === 5, dop.mosse);
  check('la vita viene scalata', dop.vite === vitePre - 1, dop.vite + ' vs ' + vitePre);
  check('il pannello si chiude e si torna a giocare',
    await evalIn("document.getElementById('overlay').hidden") === true);

  await evalIn("document.getElementById('btn-mappa').click()");
  await attesa(500);
  check('dal gioco si torna alla mappa',
    (await evalIn('window.__dolcetti.stato()')).schermata === 'mappa');

  await evalIn('window.Livelli.genera = window.__forseOrig; true');

  console.log('\n== boss ==');
  await evalIn('window.__dolcetti.vai(10)');
  await attesa(600);
  check('il livello dieci e un boss',
    (await evalIn('document.getElementById("level-name").textContent')).indexOf('Boss') >= 0,
    await evalIn('document.getElementById("level-name").textContent'));

  console.log('\n== suggerimento ==');
  await evalIn('window.__dolcetti.riavvia()');
  await attesa(400);
  const hintPrima = await evalIn('document.querySelectorAll(".tile.is-hint").length');
  check('appena entrato non ci sono suggerimenti', hintPrima === 0, hintPrima);
  await attesa(6800);
  check('dopo sei secondi fermi arriva il suggerimento',
    (await evalIn('document.querySelectorAll(".tile.is-hint").length')) >= 1,
    await evalIn('document.querySelectorAll(".tile.is-hint").length'));

  console.log('\n== sfida del giorno e numeri ==');
  await evalIn('window.__dolcetti.riavvia()');
  await attesa(400);
  await evalIn('window.__dolcetti.vai && 0');
  const sf = await evalIn('window.__dolcetti.sfida()');
  check('la sfida del giorno ha un livello', sf.livello >= 1 && sf.livello <= 1000, sf.livello);
  check('la sfida ha una serie', typeof sf.serie === 'number', sf.serie);
  check('si può cambiare lingua', (await evalIn('window.__dolcetti.lingua()')) === 'it');
  await evalIn('window.__dolcetti.cambiaLingua()');
  await attesa(300);
  check('in inglese la pagina lo dice',
    (await evalIn('document.documentElement.lang')) === 'en');
  check('in inglese le scritte cambiano',
    (await evalIn('document.querySelector("#btn-sfida .sfida__etichetta").textContent')) === "Today's challenge",
    await evalIn('document.querySelector("#btn-sfida .sfida__etichetta").textContent'));
  await evalIn('window.__dolcetti.cambiaLingua()');
  await attesa(300);
  check('tornando in italiano le scritte tornano',
    (await evalIn('document.querySelector("#btn-sfida .sfida__etichetta").textContent')) === 'Sfida di oggi');

  check('la riga della sfida è in mappa',
    (await evalIn('document.querySelectorAll("#btn-sfida").length')) === 1);
  await evalIn("document.getElementById('btn-sfida').click()");
  await attesa(700);
  const stSf = await evalIn('window.__dolcetti.stato()');
  check('toccando la sfida parte il livello giusto', stSf.livello === sf.livello,
    stSf.livello + ' vs ' + sf.livello);

  console.log('\n== numeri del gioco ==');
  const nn = await evalIn('window.__dolcetti.dati()');
  check('le partite avviate sono contate', nn.partite >= 1, nn.partite);
  check('gli eventi si accumulano', (await evalIn('window.__dolcetti.eventi()')) > 3);
  await evalIn('document.getElementById("btn-mappa").click()');
  await attesa(400);
  await evalIn('document.getElementById("btn-stat").click()');
  await attesa(400);
  check('il quaderno mostra i numeri del gioco',
    (await evalIn('document.querySelectorAll("#dati-righe .stat-riga").length')) === 6);
  check('c e il tasto per copiare i dati',
    (await evalIn('document.querySelectorAll("#btn-dati").length')) === 1);
  check('la durata media è un numero', nn.durataMedia >= 0, nn.durataMedia);
  await evalIn('document.getElementById("btn-stat-chiudi").click()');
  await attesa(300);

  console.log('\n== errori in pagina ==');
  const errori = s.eventi.filter((e) =>
    e.method === 'Runtime.exceptionThrown' ||
    (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') ||
    (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
  const rumore = errori
    .map((e) => JSON.stringify(e.params).slice(0, 160))
    .filter((t) => !/photos\//.test(t) && !/Failed to load resource/.test(t) &&
      !/ERR_FILE_NOT_FOUND/.test(t) && !/manifest/.test(t) && !/origin 'null'/.test(t));
  check('nessun errore JavaScript', rumore.length === 0, rumore.join(' | '));

  // scatto finale della mappa con le stelle
  await evalIn("document.getElementById('btn-mappa').click()");
  await attesa(700);
  const fineMappa = await evalIn('window.__dolcetti.stato()');
  const shot = await s.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('test/ultimo-livello.png', Buffer.from(shot.data, 'base64'));

  s.close();
  return { sbloccato: fineMappa.sbloccato };
}

try {
  const fine = await main();
  console.log('');
  console.log('----------------------------------------');
  console.log('livello sbloccato: ' + fine.sbloccato);
  console.log(pass + ' passati, ' + fail + ' falliti');
} catch (e) {
  console.log('');
  console.log('ERRORE: ' + (e && e.message ? e.message : e));
  fail++;
} finally {
  chiudi();
}
process.exit(fail === 0 ? 0 : 1);
