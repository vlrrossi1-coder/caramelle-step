/* test/pwa.test.js — controlla che il gioco sia installabile davvero:
 * manifest valido, service worker che elenca file esistenti, nessuna emoji
 * usata come icona nei pulsanti.
 *
 *   node test/pwa.test.js
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

let pass = 0, fail = 0;
function check(nome, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + nome); }
  else { fail++; console.log('  FAIL ' + nome + (extra !== undefined ? '  -> ' + extra : '')); }
}

const leggi = (f) => readFileSync(resolve(f), 'utf8');

/* ------------------------------------------------------------- manifest */

const manifest = JSON.parse(leggi('manifest.webmanifest'));

check('il manifest ha un nome', typeof manifest.name === 'string' && manifest.name.length > 2);
check('si apre a schermo pieno', manifest.display === 'standalone');
check('è verticale', manifest.orientation === 'portrait');
check('ha una lingua', manifest.lang === 'it');
check('parte dalla cartella giusta', manifest.start_url === './');
check('dichiara almeno un\'icona', Array.isArray(manifest.icons) && manifest.icons.length >= 1);
check('le icone esistono davvero',
  manifest.icons.every((i) => existsSync(resolve(i.src))),
  manifest.icons.map((i) => i.src).join(','));
check('c\'è una variante maskable',
  manifest.icons.some((i) => (i.purpose || '').indexOf('maskable') >= 0));

/* -------------------------------------------------------- service worker */

check('il service worker c\'è', existsSync(resolve('sw.js')));
const sw = leggi('sw.js');

check('ha un nome di cache versionato', /const CACHE = 'caramelle-v\d+'/.test(sw));
check('prova prima la rete', sw.indexOf('fetch(richiesta)') >= 0);
check('ricade sulla cache', sw.indexOf('caches.match') >= 0);

const elencati = [...sw.matchAll(/'([\w.-]+\.(?:js|css|html|webmanifest|svg))'/g)]
  .map((m) => m[1]);
check('elenca i file del gioco', elencati.length >= 10, elencati.length);
check('tutti i file elencati esistono',
  elencati.every((f) => existsSync(resolve(f))),
  elencati.filter((f) => !existsSync(resolve(f))).join(','));

const index = leggi('index.html');
check('la pagina collega il manifest', /rel="manifest"|manifest\.webmanifest/.test(index));
check('la pagina chiede lo schermo pieno su iOS',
  index.indexOf('apple-mobile-web-app-capable') >= 0);

const game = leggi('game.js');
check('il gioco registra il service worker',
  game.indexOf("navigator.serviceWorker.register('sw.js')") >= 0);
check('non lo registra fuori da http/https',
  game.indexOf("location.hostname === 'localhost'") >= 0);

/* --------------------------------------------------------------- emoji */

const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const senzaEmoji = index.replace(/<svg[\s\S]*?<\/svg>/g, '');
check('nessuna emoji come icona nella pagina', !emoji.test(senzaEmoji),
  (senzaEmoji.match(emoji) || [])[0]);

const bottoni = senzaEmoji.match(/<button[\s\S]*?<\/button>/g) || [];
const bottoniConEmoji = bottoni.filter((b) => emoji.test(b.replace(/<[^>]+>/g, '')));
check('nessun pulsante decorato con emoji', bottoniConEmoji.length === 0,
  bottoniConEmoji.join(' | ').slice(0, 80));

/* ------------------------------------------------------ caratteri locali */

for (const f of ['caratteri-fredoka.css', 'caratteri-nunito.css']) {
  const css = leggi(f);
  check(f + ' incorpora il carattere', css.indexOf('data:font/woff2;base64,') > 0);
  check(f + ' resta sotto i 40 KB', css.length < 40000, css.length);
}

console.log('');
check('esiste il registro dei dati', existsSync(resolve('dati.js')));
check('la pagina carica i dati', leggi('index.html').indexOf('dati.js') >= 0);
check('il registro salva in locale', leggi('dati.js').indexOf('localStorage') >= 0);
check('i dati si possono esportare', leggi('dati.js').indexOf('esporta') >= 0);

check('i pulsanti hanno il focus visibile', leggi('styles.css').indexOf('focus-visible') >= 0);
check('obiettivo annunciato ai lettori di schermo',
  leggi('index.html').indexOf('aria-live') >= 0);
check('chi riduce il movimento ha regole sue',
  leggi('styles.css').indexOf('prefers-reduced-motion') >= 0);

console.log('----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail ? 1 : 0);
