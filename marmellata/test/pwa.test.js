/* test/pwa.test.js — Marmellata installabile: manifest, service worker, icone,
 * e nessuna emoji usata come icona.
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

const manifest = JSON.parse(leggi('manifest.webmanifest'));
check('il manifest ha un nome', manifest.name === 'Marmellata');
check('si apre a schermo pieno', manifest.display === 'standalone');
check('è verticale', manifest.orientation === 'portrait');
check('ha una lingua', manifest.lang === 'it');
check('parte dalla cartella giusta', manifest.start_url === './');
check('le icone esistono', manifest.icons.every((i) => existsSync(resolve(i.src))));
check('c\'è una variante maskable',
  manifest.icons.some((i) => (i.purpose || '').indexOf('maskable') >= 0));

const sw = leggi('sw.js');
check('la cache è versionata', /const CACHE = 'marmellata-v\d+'/.test(sw));
check('prova prima la rete', sw.indexOf('fetch(richiesta)') >= 0);
check('ricade sulla cache', sw.indexOf('caches.match') >= 0);

const elencati = [...sw.matchAll(/'([\w./-]+\.(?:js|css|html|webmanifest|svg))'/g)]
  .map((m) => m[1]);
check('elenca i file del gioco', elencati.length >= 8, elencati.length);
check('tutti i file elencati esistono',
  elencati.every((f) => existsSync(resolve(f))),
  elencati.filter((f) => !existsSync(resolve(f))).join(','));

const index = leggi('index.html');
check('la pagina collega il manifest', index.indexOf('manifest.webmanifest') >= 0);
check('la pagina chiede lo schermo pieno su iOS',
  index.indexOf('apple-mobile-web-app-capable') >= 0);

const gioco = leggi('gioco.js');
check('il gioco registra il service worker',
  gioco.indexOf("navigator.serviceWorker.register('sw.js')") >= 0);
check('non lo registra fuori da http/https',
  gioco.indexOf("location.protocol !== 'https:'") >= 0);

const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const senzaSvg = index.replace(/<svg[\s\S]*?<\/svg>/g, '');
check('nessuna emoji come icona nella pagina', !emoji.test(senzaSvg),
  (senzaSvg.match(emoji) || [])[0]);

const bottoni = senzaSvg.match(/<button[\s\S]*?<\/button>/g) || [];
check('nessun pulsante decorato con emoji',
  bottoni.filter((b) => emoji.test(b.replace(/<[^>]+>/g, ''))).length === 0);

for (const f of ['../caratteri-fredoka.css', '../caratteri-nunito.css']) {
  const css = leggi(f);
  check(f + ' incorpora il carattere', css.indexOf('data:font/woff2;base64,') > 0);
  check(f + ' resta sotto i 40 KB', css.length < 40000, css.length);
}

console.log('');
check('esiste la pagina per i tester', existsSync(resolve('prova.html')));
check('esiste il playable', existsSync(resolve('playable.html')));
check('il playable usa il motore', leggi('playable.html').indexOf('motore.js') >= 0);
check('la pagina dei tester legge i dati', leggi('prova.html').indexOf('marmellata-dati') >= 0);
check('i barattoli sono illustrati', existsSync(resolve('barattoli.js')));
check('barattoli.js disegna un vasetto', leggi('barattoli.js').indexOf('<svg') >= 0);

console.log('----------------------------------------');
console.log(pass + ' passati, ' + fail + ' falliti');
process.exit(fail ? 1 : 0);
