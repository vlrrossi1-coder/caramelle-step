/* sw.js — Marmellata senza rete.
 * Prima la rete, poi la copia salvata: un aggiornamento si vede subito, ma il
 * gioco resta giocabile anche in aereo.
 */

const CACHE = 'marmellata-v1';

const FILE = [
  './',
  'index.html',
  'stile.css',
  'motore.js',
  'meta.js',
  'barattoli.js',
  'dati.js',
  'gioco.js',
  'manifest.webmanifest',
  'icona.svg',
  '../caratteri-fredoka.css',
  '../caratteri-nunito.css'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting())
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
