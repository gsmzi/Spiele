/*
 * Strecken für den Linienflitzer. Eine Strecke ist ein geschlossener Weg aus Ecken [x, y, r], gefahren in
 * dieser Reihenfolge; r ist der Halbmesser, mit dem die Ecke abgerundet wird (0: scharfer Knick).
 * Eine Längeneinheit sind zehn Zentimeter, y zeigt nach unten.
 *
 *   gaps    [[Stelle, Länge], …]: hier fehlt die Linie; Stelle ist der Anteil der Runde von 0 bis 1
 *   marks   [[Stelle, 'rot' | 'blau'], …]
 *   start   Anteil der Runde, an dem es losgeht
 *
 * build() macht daraus Punkte in gleichem Abstand und ein feines Raster, in dem die Sensoren nachsehen.
 * Gerechnet wird nur mit Grundrechenarten und Wurzeln, damit alle Geräte dieselbe Bahn haben.
 */
window.Strecken = (function () {
  'use strict';

  const STEP = 0.2;               // Abstand der Punkte
  const CELL = 0.1;               // Rasterweite
  const WIDTH = 1;                // Breite der Linie
  const MARGIN = 2.6;             // Rand um die Bahn herum
  const CODE = { rot: 2, blau: 3 };

  // Rundung zwischen zwei Geraden als rationale Bézierkurve, das ist genau ein Kreisbogen
  function path(corners) {
    // Die Rundungen an beiden Enden einer Geraden müssen auf sie passen (prüft werkzeuge/linien-pruefen.mjs).
    const unit = ([ax, ay], [bx, by]) => { const d = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)); return [(bx - ax) / d, (by - ay) / d]; };
    const out = [];
    corners.forEach(([x, y, r], i) => {
      const u = unit(corners[(i + corners.length - 1) % corners.length], [x, y]);
      const v = unit([x, y], corners[(i + 1) % corners.length]);
      const cos = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]));
      if (!r || cos > 0.9999) return out.push([x, y]);
      const cut = r * Math.sqrt((1 - cos) / (1 + cos));
      const w = Math.sqrt((1 + cos) / 2);
      const [ax, ay, bx, by] = [x - u[0] * cut, y - u[1] * cut, x + v[0] * cut, y + v[1] * cut];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        const [a, b, c] = [(1 - t) * (1 - t), 2 * (1 - t) * t * w, t * t];
        const sum = a + b + c;
        out.push([(a * ax + b * x + c * bx) / sum, (a * ay + b * y + c * by) / sum]);
      }
    });
    return out;
  }

  // Punkte im gleichen Abstand auf dem geschlossenen Weg
  function spread(corners) {
    const raw = path(corners);
    const sides = raw.map(([x, y], i) => { const [nx, ny] = raw[(i + 1) % raw.length]; return Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)); });
    const length = sides.reduce((a, b) => a + b, 0);
    const count = Math.round(length / STEP);
    const points = [];
    let [side, gone] = [0, 0];
    for (let i = 0; i < count; i++) {
      const at = i * length / count;
      while (side < raw.length - 1 && gone + sides[side] < at) gone += sides[side++];
      const t = sides[side] ? (at - gone) / sides[side] : 0;
      const [a, b] = [raw[side], raw[(side + 1) % raw.length]];
      points.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return { points, length };
  }

  const cache = new Map();
  function build(track) {
    const key = JSON.stringify([track.corners, track.gaps, track.marks, track.start]);
    if (cache.has(key)) return cache.get(key);
    const { corners, gaps = [], marks = [], start = 0 } = track;
    let { points, length } = spread(corners);
    const first = Math.round(start * points.length) % points.length;
    points = [...points.slice(first), ...points.slice(0, first)];
    const count = points.length;
    const xs = points.map(p => p[0]);
    const ys = points.map(p => p[1]);
    const [left, top] = [Math.min(...xs) - MARGIN, Math.min(...ys) - MARGIN];
    const [width, height] = [Math.max(...xs) + MARGIN - left, Math.max(...ys) + MARGIN - top];
    points = points.map(([x, y]) => [x - left, y - top]);
    const cols = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    const cells = new Uint8Array(cols * rows);
    const inGap = i => gaps.some(([at, long]) => { const d = (i - Math.round(at * count) + count) % count; return d * length / count < long; });
    function stamp(i, r, code) {
      const [x, y] = points[i];
      const n = Math.ceil(r / CELL);
      const [cx, cy] = [Math.floor(x / CELL), Math.floor(y / CELL)];
      for (let a = -n; a <= n; a++) {
        for (let b = -n; b <= n; b++) {
          const [dx, dy] = [(cx + a + 0.5) * CELL - x, (cy + b + 0.5) * CELL - y];
          if (dx * dx + dy * dy <= r * r) cells[(cy + b) * cols + cx + a] = code;
        }
      }
    }
    for (let i = 0; i < count; i++) if (!inGap(i)) stamp(i, WIDTH / 2, 1);
    const spots = marks.map(([at, color]) => ({ at: Math.round(at * count) % count, color }));
    // Eine Marke ist so breit wie die Linie und etwas länger als breit.
    spots.forEach(({ at, color }) => { for (let d = -3; d <= 3; d++) stamp((at + d + count) % count, WIDTH / 2, CODE[color]); });
    const built = {
      points, count, length, width, height, gaps: Array.from({ length: count }, (_, i) => inGap(i)), spots,
      // 0: Boden, 1: Linie, 2: rot, 3: blau
      look(x, y) {
        const [c, r] = [Math.floor(x / CELL), Math.floor(y / CELL)];
        return c < 0 || r < 0 || c >= cols || r >= rows ? 0 : cells[r * cols + c];
      },
      // Fahrtrichtung an Punkt i
      along(i) {
        const [a, b] = [points[(i + count - 1) % count], points[(i + 1) % count]];
        const d = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
        return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      }
    };
    cache.set(key, built);
    return built;
  }

  // Dieselbe Bahn gespiegelt, dann geht es andersherum
  const mirrored = track => ({ ...track, corners: track.corners.map(([x, y, r]) => [-x, y, r]) });

  // ==================== ÜBUNGSSTRECKEN ====================
  const TRAINING = {
    ei: { corners: [[0, 0, 5], [15, 0, 5], [15, 13, 5], [0, 13, 5]], start: 0.08 },
    herz: { corners: [[0, 0, 3.6], [18, 0, 3.6], [18, 16, 3.4], [12.5, 16, 2.6], [9, 8, 3], [5.5, 16, 2.6], [0, 16, 3.4]], start: 0.05 },
    schlange: { corners: [[0, 0, 3], [17, 0, 3], [17, 6, 3], [6, 6, 3], [6, 12, 3], [17, 12, 3], [17, 18, 3], [0, 18, 3]], start: 0.05 },
    stadion: { corners: [[0, 0, 3.5], [19, 0, 3.5], [19, 7, 3.5], [0, 7, 3.5]], start: 0.1 },
    dreieck: { corners: [[9.5, 0, 2.4], [19, 16.5, 2.4], [0, 16.5, 2.4]], start: 0.45 },
    slalom: { corners: [[0, 2, 1.8], [4.5, 6.5, 1.7], [9, 0.5, 2], [13.5, 6.5, 1.7], [18, 2, 1.8], [18, 15, 3], [0, 15, 3]], start: 0.62 },
    luecken: { corners: [[0, 0, 4], [17, 0, 4], [17, 14, 4], [0, 14, 4]], gaps: [[0.1, 2.2], [0.36, 1.6], [0.62, 2.6], [0.86, 1.6]], start: 0.02 },
    ecken: { corners: [[0, 0, 0], [17, 0, 0], [17, 14, 0], [0, 14, 0]], start: 0.06 },
    blitz: { corners: [[0, 0, 3], [11, 0, 0], [9, 7, 0], [17, 7, 0], [14.5, 16, 0], [0, 16, 3]], gaps: [[0.88, 2.2]], start: 0.04 },
    haarnadel: { corners: [[0, 0, 1.6], [17, 0, 1.6], [17, 3.4, 1.6], [5, 3.4, 1.6], [5, 6.8, 1.6], [17, 6.8, 1.6], [17, 10.2, 1.6], [5, 10.2, 1.6], [5, 14, 1.8], [0, 14, 2.4]], start: 0.04 },
    acht: { corners: [[0, 0, 2.4], [16, 14, 2.4], [16, 0, 2.4], [0, 14, 2.4]], start: 0.06 },
    zacken: { corners: [[0, 0, 0], [5, 0, 0], [5, 5, 0], [10, 5, 0], [10, 0, 0], [16, 0, 2.6], [16, 14, 2.6], [10, 14, 0], [10, 10, 0], [5, 10, 0], [5, 14, 0], [0, 14, 2.6]], start: 0.02 },
    ampel: { corners: [[0, 0, 3.5], [19, 0, 3.5], [19, 7, 3.5], [0, 7, 3.5]], marks: [[0.09, 'blau'], [0.36, 'rot'], [0.59, 'blau'], [0.86, 'rot']], start: 0.05 },
    halte: { corners: [[0, 0, 4], [17, 0, 4], [17, 14, 4], [0, 14, 4]], marks: [[0.3, 'rot'], [0.75, 'rot']], start: 0.02 },
    meister: { corners: [[0, 0, 2.4], [18, 0, 1.6], [18, 3.6, 1.6], [8, 3.6, 2], [8, 9, 0], [18, 9, 2.4], [18, 16, 2.4], [0, 16, 2.4]], gaps: [[0.55, 1.6]], marks: [[0.03, 'blau'], [0.2, 'rot'], [0.8, 'blau'], [0.92, 'rot']], start: 0.98 }
  };

  // ==================== RENNSTRECKEN ====================
  // Groß genug für 30 Roboter, je eine zur Etappe und dazu eine Überraschungsstrecke
  const RACES = [
    { name: 'Seerundfahrt', corners: [[0, 0, 7], [26, 0, 7], [34, 9, 6], [44, 0, 7], [58, 0, 7], [58, 32, 7], [40, 32, 7], [32, 21, 6], [22, 32, 7], [0, 32, 7]] },
    { name: 'Inselrunde', corners: [[0, 6, 6], [16, 0, 7], [32, 8, 7], [46, 0, 7], [58, 6, 6], [58, 28, 7], [44, 33, 7], [34, 23, 6], [18, 33, 7], [0, 26, 6]] },
    { name: 'Vollgasgerade', corners: [[0, 0, 5], [58, 0, 5], [58, 11, 5], [22, 11, 4.5], [22, 21, 4.5], [58, 21, 5], [58, 32, 5], [0, 32, 5]] },
    { name: 'Gipfelkurs', corners: [[0, 0, 4], [40, 0, 4], [48, 12, 4], [58, 0, 3.4], [58, 32, 4], [36, 32, 4], [28, 14, 4], [16, 32, 4], [0, 32, 4]] },
    { name: 'Lückenkurs', corners: [[0, 0, 4], [24, 0, 0], [24, 9, 0], [38, 9, 3], [38, 0, 3], [58, 0, 4], [58, 32, 4], [44, 32, 3], [44, 21, 0], [16, 21, 3], [16, 32, 0], [0, 32, 4]], gaps: [[0.06, 2.2], [0.41, 2.6], [0.66, 2.4], [0.93, 2.2]] },
    { name: 'Zackenkurs', corners: [[0, 0, 4], [18, 0, 0], [29, 13, 0], [40, 0, 0], [58, 0, 4], [58, 32, 4], [40, 32, 0], [29, 20, 0], [18, 32, 0], [0, 32, 4]], gaps: [[0.03, 2.2], [0.3, 2.4], [0.44, 1.8], [0.8, 2.4]] },
    { name: 'Passstraße', corners: [[0, 0, 2.4], [30, 0, 1.8], [30, 4, 1.8], [8, 4, 1.8], [8, 8, 1.8], [30, 8, 1.8], [30, 12, 2.1], [38, 12, 2.4], [38, 0, 3], [58, 0, 3], [58, 32, 3], [46, 32, 2], [46, 20, 2], [41.6, 20, 2], [41.6, 32, 2], [0, 32, 3]] },
    { name: 'Kreuzung', corners: [[0, 0, 4], [36, 32, 4], [58, 32, 4], [58, 16, 2.4], [48, 16, 2.4], [48, 0, 3], [36, 0, 4], [0, 32, 4]] },
    { name: 'Ampelkurs', corners: [[0, 0, 4], [58, 0, 2.4], [58, 6, 2.4], [30, 6, 2.4], [30, 14, 0], [58, 14, 3], [58, 32, 4], [18, 32, 2], [18, 27, 2], [40, 27, 1.8], [40, 21, 1.8], [0, 21, 3]], marks: [[0.03, 'blau'], [0.19, 'rot'], [0.52, 'blau'], [0.65, 'rot']] },
    { name: 'Großer Preis', corners: [[0, 0, 4], [44, 0, 2.4], [44, 7, 2.4], [58, 7, 0], [58, 32, 4], [30, 32, 1.8], [30, 28, 1.8], [48, 28, 2], [48, 16, 3], [14, 16, 0], [14, 32, 0], [0, 32, 3]], gaps: [[0.69, 2]], marks: [[0.03, 'blau'], [0.16, 'rot'], [0.34, 'blau'], [0.42, 'rot']] }
  ];

  return { STEP, WIDTH, TRAINING, RACES, build, mirrored };
})();
