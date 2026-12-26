/*
 * Rechnen, das überall aufs letzte Bit gleich ausgeht: für alles, was Beamer, Fernseher und iPads
 * jeweils selbst berechnen. Math.sin und Math.random dürfen je nach Browser anders ausfallen.
 * Plus, Minus, Mal, Geteilt und Math.sqrt sind dagegen überall gleich genau.
 */
window.Gleichlauf = (function () {
  'use strict';

  function sin(degrees) {
    let x = degrees % 360;
    if (x < 0) x += 360;
    let sign = 1;
    if (x >= 180) {
      x -= 180;
      sign = -1;
    }
    if (x > 90) x = 180 - x;
    const r = x * 0.017453292519943295;
    const s = r * r;
    return sign * r * (1 - s / 6 * (1 - s / 20 * (1 - s / 42 * (1 - s / 72))));
  }
  const cos = degrees => sin(degrees + 90);

  // Zufall mit Startzahl: gleiche Startzahl, gleiche Folge
  function dice(seed) {
    let z = seed % 2147483647 || 1;
    return () => (z = z * 48271 % 2147483647) / 2147483647;
  }

  function shuffled(list, roll) {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  return { sin, cos, dice, shuffled };
})();
