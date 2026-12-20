/* =====================================================================
 *  suono.js — qualche bip generato al volo, nessun file audio da caricare
 * ===================================================================== */
window.Suono = (function () {
  'use strict';

  var ctx = null;

  var api = {
    acceso: true,

    /** Un bip breve. freq in Hz, durata in secondi. */
    beep: function (freq, durata, tipo, volume) {
      if (!api.acceso) { return; }
      try {
        if (!ctx) {
          var Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) { return; }
          ctx = new Ctx();
        }
        if (ctx.state === 'suspended') { ctx.resume(); }

        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        var t = ctx.currentTime;

        osc.type = tipo || 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(volume || 0.07, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (durata || 0.12));

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + (durata || 0.12) + 0.03);
      } catch (e) { /* audio non disponibile: pazienza */ }
    },

    /** Il clic di un tasto vero. */
    tasto: function () { api.beep(300, 0.045, 'square', 0.035); },

    /** Relè che scatta. */
    rele: function () {
      api.beep(140, 0.05, 'square', 0.05);
      setTimeout(function () { api.beep(95, 0.07, 'square', 0.04); }, 45);
    },

    /** Prova superata. */
    ok: function () {
      api.beep(740, 0.1, 'triangle', 0.06);
      setTimeout(function () { api.beep(1110, 0.16, 'triangle', 0.055); }, 95);
    },

    /** Circuito in corto. */
    errore: function () {
      api.beep(196, 0.16, 'sawtooth', 0.045);
      setTimeout(function () { api.beep(147, 0.22, 'sawtooth', 0.04); }, 140);
    }
  };

  return api;
})();
