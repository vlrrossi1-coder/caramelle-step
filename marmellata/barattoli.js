/* barattoli.js — le illustrazioni dei barattoli, disegnate in SVG.
 * Ognuna è diversa: colore, tappo, forma dell'onda, bollicine ed etichetta
 * vengono dal seme del nome, così non ci sono due vasetti uguali.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.MarmellataBarattoli = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function semeDa(testo) {
    var h = 0;
    for (var i = 0; i < testo.length; i++) {
      h = (h * 31 + testo.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function prng(seme) {
    var a = (seme >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function scuro(hex, quanto) {
    var n = parseInt(hex.replace('#', ''), 16);
    var r = Math.max(0, ((n >> 16) & 255) - quanto);
    var g = Math.max(0, ((n >> 8) & 255) - quanto);
    var b = Math.max(0, (n & 255) - quanto);
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }

  function chiaro(hex, quanto) {
    var n = parseInt(hex.replace('#', ''), 16);
    var r = Math.min(255, ((n >> 16) & 255) + quanto);
    var g = Math.min(255, ((n >> 8) & 255) + quanto);
    var b = Math.min(255, (n & 255) + quanto);
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }

  function miscela(a, b, quanto) {
    var na = parseInt(a.replace('#', ''), 16), nb = parseInt(b.replace('#', ''), 16);
    var r = Math.round(((na >> 16) & 255) * (1 - quanto) + ((nb >> 16) & 255) * quanto);
    var g = Math.round(((na >> 8) & 255) * (1 - quanto) + ((nb >> 8) & 255) * quanto);
    var bl = Math.round((na & 255) * (1 - quanto) + (nb & 255) * quanto);
    return '#' + ((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0');
  }

  /* un contatore per istanza: se lo stesso vasetto compare due volte nella
   * pagina (collezione e laboratorio), gli id dei gradienti devono restare
   * unici o il secondo vasetto resta senza colore. */
  var istanze = 0;

  /* un vasetto illustrato: 120 x 148 */
  function disegna(id, colore, nome, preso) {
    var rnd = prng(semeDa(id + '|' + nome));
    istanze += 1;
    var uid = 'b' + semeDa(id).toString(36) + 'i' + istanze.toString(36);

    var tappo = Math.floor(rnd() * 3);            // stoffa, ottone, corona
    var onda = 82 + Math.floor(rnd() * 10);       // altezza della superficie
    var bolle = 3 + Math.floor(rnd() * 4);
    var inclinazione = -6 + rnd() * 12;
    var etichetta = Math.floor(rnd() * 3);        // dritta, inclinata, doppia

    var vetro = preso ? colore : miscela(colore, '#2a1e26', 0.46);
    var dentro = preso ? scuro(colore, 34) : miscela(colore, '#1b1319', 0.64);
    var superficie = preso ? chiaro(colore, 26) : miscela(colore, '#2a1e26', 0.3);

    var tappi = [
      '<rect x="26" y="14" width="68" height="16" rx="6" fill="url(#' + uid + 's)" stroke="rgba(0,0,0,.35)" stroke-width="1"/>' +
      '<rect x="30" y="20" width="60" height="12" rx="4" fill="rgba(255,255,255,.14)"/>',
      '<rect x="22" y="10" width="76" height="20" rx="9" fill="url(#' + uid + 'o)" stroke="rgba(0,0,0,.4)" stroke-width="1"/>' +
      '<rect x="26" y="13" width="68" height="6" rx="3" fill="rgba(255,255,255,.45)"/>',
      '<path d="M24 30 q0 -18 36 -18 t36 18 z" fill="url(#' + uid + 'o)" stroke="rgba(0,0,0,.4)" stroke-width="1"/>' +
      '<circle cx="60" cy="13" r="4" fill="#ffe6b8" stroke="rgba(0,0,0,.3)"/>'
    ];

    var bollicine = '';
    for (var i = 0; i < bolle; i++) {
      var bx = 30 + rnd() * 60;
      var by = onda + 10 + rnd() * 34;
      var br = 1.2 + rnd() * 2.4;
      bollicine += '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) +
        '" r="' + br.toFixed(1) + '" fill="rgba(255,255,255,.35)"/>';
    }

    var etichette = [
      '<rect x="28" y="92" width="64" height="30" rx="5" fill="#fff6e2" stroke="rgba(0,0,0,.18)"/>' +
      '<rect x="34" y="99" width="52" height="3.6" rx="1.8" fill="' + (preso ? scuro(colore, 10) : miscela(colore, '#6d5b52', 0.55)) + '"/>' +
      '<rect x="34" y="107" width="34" height="3.2" rx="1.6" fill="#c9b49a"/>',
      '<g transform="rotate(-4 60 106)">' +
      '<rect x="26" y="91" width="68" height="31" rx="4" fill="#fdf1d8" stroke="rgba(0,0,0,.2)"/>' +
      '<circle cx="41" cy="106" r="6" fill="' + (preso ? chiaro(colore, 20) : miscela(colore, '#6d5b52', 0.5)) + '"/>' +
      '<rect x="53" y="100" width="34" height="3.4" rx="1.7" fill="#8b6b52"/>' +
      '<rect x="53" y="108" width="24" height="3" rx="1.5" fill="#c9b49a"/></g>',
      '<rect x="24" y="90" width="72" height="16" rx="3" fill="#fff6e2" stroke="rgba(0,0,0,.16)"/>' +
      '<rect x="24" y="108" width="72" height="14" rx="3" fill="#ffe9c6" stroke="rgba(0,0,0,.12)"/>' +
      '<rect x="32" y="96" width="56" height="3.4" rx="1.7" fill="' + (preso ? scuro(colore, 6) : miscela(colore, '#6d5b52', 0.55)) + '"/>'
    ];

    return '' +
    '<svg class="vaso" viewBox="0 0 120 148" width="120" height="148" aria-hidden="true" ' +
      'style="transform: rotate(' + inclinazione.toFixed(1) + 'deg)">' +
      '<defs>' +
        '<linearGradient id="' + uid + 'v" x1="0" y1="0" x2="0.35" y2="1">' +
          '<stop offset="0" stop-color="' + chiaro(vetro, 46) + '" stop-opacity="0.95"/>' +
          '<stop offset="0.55" stop-color="' + vetro + '" stop-opacity="0.92"/>' +
          '<stop offset="1" stop-color="' + scuro(vetro, 42) + '" stop-opacity="0.95"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + 'm" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="' + superficie + '"/>' +
          '<stop offset="0.5" stop-color="' + dentro + '"/>' +
          '<stop offset="1" stop-color="' + scuro(dentro, 26) + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + 'o" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#ffe0a8"/><stop offset="1" stop-color="#b9812f"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + 's" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#f2ded0"/><stop offset="1" stop-color="#b79a86"/>' +
        '</linearGradient>' +
        '<radialGradient id="' + uid + 'l" cx="32%" cy="22%" r="52%">' +
          '<stop offset="0" stop-color="#ffffff" stop-opacity="0.7"/>' +
          '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/>' +
        '</radialGradient>' +
        // il vetro: marmellata ed etichetta non devono sbordare
        '<clipPath id="' + uid + 'c">' +
          '<path d="M24 40 q0 -8 8 -8 h56 q8 0 8 8 v78 q0 12 -12 12 h-48 q-12 0 -12 -12 z"/>' +
        '</clipPath>' +
      '</defs>' +

      // ombra a terra
      '<ellipse cx="60" cy="138" rx="34" ry="6" fill="rgba(0,0,0,.34)"/>' +

      // corpo del vasetto
      '<path d="M24 40 q0 -8 8 -8 h56 q8 0 8 8 v78 q0 12 -12 12 h-48 q-12 0 -12 -12 z" ' +
        'fill="url(#' + uid + 'v)" stroke="rgba(255,255,255,.22)" stroke-width="1.4"/>' +

      // marmellata dentro
      '<g clip-path="url(#' + uid + 'c)">' +
      '<path d="M28 ' + onda + ' q10 -7 20 0 t20 0 t20 0 t16 -1 v46 q0 8 -9 8 h-46 q-9 0 -9 -8 z" ' +
        'fill="url(#' + uid + 'm)"/>' +
      bollicine +

      // luce sul vetro
      '<path d="M30 44 q-2 34 0 66" stroke="rgba(255,255,255,.4)" stroke-width="4" ' +
        'stroke-linecap="round" fill="none"/>' +
      '<rect x="24" y="32" width="72" height="98" rx="18" fill="url(#' + uid + 'l)" opacity="0.55"/>' +

      // etichetta
      etichette[etichetta] +
      '</g>' +

      // tappo
      tappi[tappo] +

      // collo del vasetto
      '<rect x="30" y="32" width="60" height="9" rx="3" fill="rgba(255,255,255,.16)"/>' +

      // lucchetto, solo sui vasetti che mancano
      (preso ? '' :
        '<g opacity="0.92">' +
          '<circle cx="60" cy="70" r="22" fill="rgba(12,7,10,.5)"/>' +
          '<path d="M52 68 v-5 a8 8 0 0 1 16 0 v5" fill="none" ' +
            'stroke="#f4e4cd" stroke-width="3.4" stroke-linecap="round"/>' +
          '<rect x="48" y="68" width="24" height="18" rx="4" fill="#f4e4cd"/>' +
          '<circle cx="60" cy="76" r="2.4" fill="#3a2a30"/>' +
        '</g>') +
    '</svg>';
  }

  return { disegna: disegna, semeDa: semeDa };
});
