/* sw.js — il service worker che rende il gioco installabile e giocabile
 * senza rete. Prima prova la rete, così quando pubblichi una modifica la vedi
 * subito; se la rete non c'è, pesca dalla copia salvata.
 */

const CACHE = 'caramelle-v1';

const FILE = [
  './',
  'index.html',
  'styles.css',
  'caratteri-fredoka.css',
  'caratteri-nunito.css',
  'styles-banco.css',
  'config.js',
  'suono.js',
  'engine.js',
  'livelli.js',
  'prova.js',
  'game.js',
  'manifest.webmanifest',
  'icona.svg'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chiavi) => Promise.all(
        chiavi.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const richiesta = evento.request;
  if (richiesta.method !== 'GET') { return; }

  const url = new URL(richiesta.url);
  if (url.origin !== self.location.origin) { return; }

  evento.respondWith(
    fetch(richiesta)
      .then((risposta) => {
        const copia = risposta.clone();
        caches.open(CACHE).then((c) => c.put(richiesta, copia));
        return risposta;
      })
      .catch(() => caches.match(richiesta)
        .then((salvata) => salvata || caches.match('index.html')))
  );
});
