/*
 * Musik für die Roboter-Disko, im Browser erzeugt. „disko:Sekunde:Schläge“ spielt ab dieser Stelle,
 * „stille“ hält sie an. Liegt gemeinsam, weil bei Fernseher und Handy der Ton von der Startseite kommt.
 */
(function () {
  'use strict';

  const BEAT = 60 / 116;            // wie Tanz.BEAT
  const CHUNK = 8;                  // Schläge auf einmal vorausplanen
  const BASS = [110, 110, 130.810, 98];
  const LEAD = [[440, 523.250, 659.250], [440, 523.250, 659.250], [523.250, 659.250, 783.990], [392, 493.880, 587.330]];

  let current = null;               // { gain, stopped }
  function silence() {
    if (!current) return;
    current.stopped = true;
    current.gain.disconnect();
    current = null;
  }

  // Der Refrain kommt wie in Tanz.sections: nach acht Schlägen Vorspiel abwechselnd acht leise, acht laut, am Ende 16 laut
  const isLoud = (beat, total) => beat >= total - 16 || (beat >= 8 && Math.floor((beat - 8) / 8) % 2 === 1);

  Basis.addSound('disko', ({ ctx, tone, noise }, from = 0, total = 64) => {
    silence();
    const gain = ctx.createGain();
    gain.gain.value = 0.8;
    gain.connect(ctx.destination);
    const run = { gain, stopped: false };
    current = run;
    const zero = ctx.currentTime - from;
    let beat = Math.ceil(from / BEAT);
    (function plan() {
      if (run.stopped) return;
      for (let i = 0; i < CHUNK && beat < total; i++, beat++) {
        const at = Math.max(0, zero + beat * BEAT - ctx.currentTime);
        const loud = isLoud(beat, total);
        const bar = Math.floor(beat / 4) % 4;
        // Schlagzeug: Bass auf jedem Schlag, Klatschen auf zwei und vier, dazwischen das Becken
        tone(ctx, { freq: 150, to: 46, at, dur: 0.2, type: 'sine', vol: loud ? 0.5 : 0.36, out: gain });
        noise(ctx, { at: at + BEAT / 2, dur: 0.05, vol: loud ? 0.16 : 0.06, from: 9000, out: gain });
        if (beat % 2) noise(ctx, { at, dur: 0.13, vol: loud ? 0.28 : 0.12, from: 3200, out: gain });
        tone(ctx, { freq: BASS[bar], at: at + (beat % 2 ? BEAT / 2 : 0), dur: 0.24, type: 'sawtooth', vol: loud ? 0.12 : 0.08, out: gain });
        // Melodie: in der Strophe ein leiser Ton je Schlag, im Refrain doppelt so schnell und mit Akkorden
        if (!loud && beat >= 8) tone(ctx, { freq: LEAD[bar][beat % 3], at, dur: 0.22, type: 'sine', vol: 0.06, out: gain });
        if (loud) {
          [0, 0.5].forEach((half, k) => tone(ctx, { freq: LEAD[bar][(beat * 2 + k) % 3] * (k ? 2 : 1), at: at + half * BEAT, dur: 0.18, type: 'square', vol: 0.07, out: gain }));
          if (beat % 2 === 0) LEAD[bar].forEach(freq => tone(ctx, { freq: freq / 2, at, dur: 0.55, type: 'triangle', vol: 0.09, out: gain }));
        }
      }
      if (beat < total) setTimeout(plan, Math.max(50, (zero + (beat - 2) * BEAT - ctx.currentTime) * 1000));
    })();
  });
  Basis.addSound('stille', silence);
})();
