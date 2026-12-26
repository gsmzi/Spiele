/*
 * Zeichenroboter: Aus einem Programm wird ein Bild, ohne Anzeige und ohne Verbindung.
 *
 * Der Roboter startet in der Mitte des Blatts und schaut nach oben. Teile eines Programms sind die Figuren
 * A, B und C und das Bild selbst (sonst). Eine Figur als Befehl heißt: so oft wiederholen, auf Wunsch jedes
 * Mal größer oder kleiner. Figuren in Figuren sind Schleifen in Schleifen, so entstehen Mandalas.
 *
 * create() liefert { items, strokes, box, seconds, stats, full }.
 *   items    alles der Reihe nach: { kind, from, to: Zeit in Sekunden, x0, y0, x1, y1, a0, a1, rule, at, stroke }
 *   strokes  nur die Striche: [x0, y0, x1, y1, Farbe, Dicke, Nummer für „bunt“]
 */
window.Zeichnung = (function () {
  'use strict';

  const DEPTH = 4;                // Figuren in Figuren, aber nicht endlos
  const LIMIT = 2600;             // so viele Striche passen auf ein Blatt
  const EDGE = 1500;              // so weit darf er sich entfernen
  const CHORD = 8;                // Grad je Teilstück eines Bogens
  const PACE = { way: 130, turn: 260, short: 0.12 };      // Längen und Grad je Sekunde

  // ==================== BAUSTEINE ====================
  const PENS = [['#161616', 'schwarz'], ['#e5383b', 'rot'], ['#ff8a1f', 'orange'], ['#f2b600', 'gelb'], ['#2f9e44', 'grün'], ['#1c7ed6', 'blau'], ['#8d4bd6', 'lila'], ['#e64980', 'pink'], [null, 'bunt']];
  const MIXED = PENS.length - 1;
  const HUES = [0, 358, 30, 45, 131, 208, 269, 338];
  const hueOf = (pen, n) => (pen === MIXED ? n * 11 % 360 : HUES[pen]);
  const colorOf = (pen, n) => PENS[pen][0] || `hsl(${hueOf(pen, n)} 78% 47%)`;
  const FARBE = Object.assign(PENS.map(([, name], i) => [i, name]), { swatch: i => PENS[i][0] || 'conic-gradient(#e5383b, #f2b600, #2f9e44, #1c7ed6, #8d4bd6, #e5383b)' });
  const DICKE = [[1, 'fein'], [2, 'normal'], [4, 'dick'], [8, 'sehr dick']];
  const STIFT = [[0, 'hoch'], [1, 'runter']];
  const laenge = { slider: [5, 200, 5], name: 'Länge', text: v => String(v) };
  const winkel = { slider: [1, 180, 1], name: 'Winkel', unit: '°', text: v => `${v}°` };
  const weite = { slider: [5, 150, 5], name: 'Weite', text: v => `Weite ${v}` };
  const bogen = { slider: [10, 360, 5], name: 'Winkel', unit: '°', text: v => `${v}°` };
  const mal = { slider: [1, 36, 1], name: 'Wie oft', unit: ' ×', text: v => `${v} ×` };
  const wachsen = { slider: [-30, 30, 1], name: 'Wachsen', unit: ' %', text: v => (v > 0 ? `jedes Mal +${v} %` : `jedes Mal −${-v} %`) };

  const figure = (id, name, stage) => ({ id, name, title: name, stage, sensor: 'dein eigener Baustein', once: true });
  const WHEN = [figure('figa', 'Figur A', 2), figure('figb', 'Figur B', 3), figure('figc', 'Figur C', 5), { id: 'sonst', name: 'Bild', title: 'Bild', stage: 1, sensor: 'das zeichnet er' }];
  const call = (id, name, stage) => ({ id, name, kind: 'wenn', stage, args: [mal, wachsen], first: [4, 0], since: [1, 4], plain: [null, 0] });
  const DO = [
    { id: 'vor', name: 'vorwärts', kind: 'fahren', stage: 1, args: [laenge], first: [60] },
    { id: 'rechts', name: 'rechts drehen', kind: 'drehen', stage: 1, args: [winkel], first: [90] },
    { id: 'links', name: 'links drehen', kind: 'drehen', stage: 1, args: [winkel], first: [90] },
    { id: 'farbe', name: 'Farbe', kind: 'tun', stage: 1, args: [FARBE], first: [1] },
    { id: 'dicke', name: 'Dicke', kind: 'tun', stage: 2, args: [DICKE], first: [4] },
    { id: 'bogenr', name: 'Bogen rechts', kind: 'fahren', stage: 3, args: [weite, bogen], first: [50, 90] },
    { id: 'bogenl', name: 'Bogen links', kind: 'fahren', stage: 3, args: [weite, bogen], first: [50, 90] },
    { id: 'stift', name: 'Stift', kind: 'tun', stage: 4, args: [STIFT], first: [0] },
    call('figa', 'Figur A', 2), call('figb', 'Figur B', 3), call('figc', 'Figur C', 5)
  ];
  const KIT = { when: WHEN, todo: DO, maxRules: 4, maxSteps: 12 };
  const isProgram = program => Programm.isValid(program, KIT);

  // Mandala-Maschine: So viele Arme zeichnen gleichzeitig, auf Wunsch auch spiegelverkehrt.
  const ARMS = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  const isExtra = extra => Boolean(extra) && ARMS.includes(extra.arms) && typeof extra.mirror === 'boolean';
  const NO_EXTRA = { arms: 1, mirror: false };

  // ==================== ZEICHNEN ====================
  const RAD = Math.PI / 180;

  function create(program, extra = NO_EXTRA, start = [0, 0, 0]) {
    let [x, y, a] = start;                     // a in Grad, 0 heißt nach oben, im Uhrzeigersinn
    let [pen, width, down, time, full] = [0, 2, true, 0, false];
    const items = [];
    const strokes = [];
    const stats = { way: 0, turned: 0, arcs: 0, pens: new Set(), depth: 0, calls: 0, thick: 0, lifts: 0 };

    function push(kind, seconds, next, rule, at) {
      const item = { kind, from: time, to: time + seconds, x0: x, y0: y, a0: a, x1: next.x ?? x, y1: next.y ?? y, a1: next.a ?? a, rule, at, stroke: -1 };
      if (item.x1 !== x || item.y1 !== y) {
        const long = Math.hypot(item.x1 - x, item.y1 - y);
        if (down) {
          item.stroke = strokes.length;
          strokes.push([x, y, item.x1, item.y1, pen, width, strokes.length]);
          stats.way += long;
          stats.pens.add(pen);
          if (width >= 4) stats.thick += long;
        }
        if (strokes.length >= LIMIT || Math.abs(item.x1) > EDGE || Math.abs(item.y1) > EDGE) full = true;
      }
      items.push(item);
      time = item.to;
      [x, y, a] = [item.x1, item.y1, item.a1];
    }
    const ahead = (long, dir) => ({ x: x + Math.sin(dir * RAD) * long, y: y - Math.cos(dir * RAD) * long });

    function arc(side, radius, angle, rule, at) {
      const parts = Math.max(1, Math.round(angle / CHORD));
      const step = angle / parts;
      const chord = 2 * radius * Math.sin(step * RAD / 2);
      for (let i = 0; i < parts && !full; i++) push('bogen', radius * step * RAD / PACE.way, { ...ahead(chord, a + side * step / 2), a: a + side * step }, rule, at);
      stats.arcs++;
      stats.turned += angle;
    }

    // top: Regel und Befehl, die gerade hervorgehoben werden; scale: Größe durch „Wachsen“
    function run(rule, scale, depth) {
      const part = program[rule];
      stats.depth = Math.max(stats.depth, depth);
      for (let i = 0; i < part.todo.length && !full; i++) {
        const [id, v, w] = part.todo[i];
        switch (id) {
          case 'vor': push('strich', v * scale / PACE.way, ahead(v * scale, a), rule, i); break;
          case 'rechts': case 'links':
            push('drehen', v / PACE.turn, { a: a + (id === 'rechts' ? v : -v) }, rule, i);
            stats.turned += v;
            break;
          case 'bogenr': arc(1, v * scale, w, rule, i); break;
          case 'bogenl': arc(-1, v * scale, w, rule, i); break;
          case 'farbe': pen = v; push('stift', PACE.short, {}, rule, i); break;
          case 'dicke': width = v; push('stift', PACE.short, {}, rule, i); break;
          case 'stift':
            down = v === 1;
            stats.lifts++;
            push('stift', PACE.short, {}, rule, i);
            break;
          default: {
            const inner = program.findIndex(r => r.when === id);
            if (inner < 0 || depth >= DEPTH || !program[inner].todo.length) break;
            stats.calls++;
            let size = scale;
            for (let n = 0; n < v && !full; n++) {
              run(inner, size, depth + 1);
              size *= 1 + w / 100;
            }
          }
        }
        if (items.length > LIMIT * 3) full = true;
      }
    }
    run(program.length - 1, 1, 0);
    return { items, strokes, seconds: time, box: boxOf(strokes, extra), extra, stats: { ...stats, pens: stats.pens.size }, full, closed: Math.hypot(x - start[0], y - start[1]) < 3 };
  }

  /*
   * Kopien der Mandala-Maschine: Drehung in Grad und Spiegelung, die erste ist das Original.
   * Gedreht wird immer um die Blattmitte.
   */
  const copies = ({ arms, mirror }) => Array.from({ length: arms }, (_, i) => i * 360 / arms).flatMap(turn => (mirror ? [[turn, 1], [turn, -1]] : [[turn, 1]]));

  // Rahmen um alles Gezeichnete; bei der Mandala-Maschine zählt der Abstand von der Mitte
  function boxOf(strokes, extra) {
    if (!strokes.length) return { x: 0, y: 0, r: 0 };
    if (extra.arms > 1 || extra.mirror) return { x: 0, y: 0, r: Math.max(...strokes.map(([x0, y0, x1, y1]) => Math.max(Math.hypot(x0, y0), Math.hypot(x1, y1)))) };
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    strokes.forEach(([x0, y0, x1, y1]) => {
      left = Math.min(left, x0, x1); right = Math.max(right, x0, x1);
      top = Math.min(top, y0, y1); bottom = Math.max(bottom, y0, y1);
    });
    return { x: (left + right) / 2, y: (top + bottom) / 2, r: Math.max(right - left, bottom - top) / 2 };
  }

  // Alle Striche mit ihren Kopien, für Vergleich und Druck
  const allStrokes = ({ strokes, extra }) => copies(extra).flatMap(([turn, flip]) => {
    const [c, s] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
    const to = (x, y) => [x * flip * c - y * s, x * flip * s + y * c];
    return strokes.map(([x0, y0, x1, y1, ...rest]) => [...to(x0, y0), ...to(x1, y1), ...rest]);
  });

  // ==================== VERGLEICHEN ====================
  /*
   * Passt eine Zeichnung zur Vorlage? Reihenfolge und Richtung sind egal. Beide Bilder werden abgetastet:
   * hit zählt getroffene Punkte der Vorlage, extra die Länge der Striche, die daneben liegen.
   */
  const CLOSE = 4;                // so weit darf ein Strich daneben liegen
  const DOT = 2;                  // Abstand der Prüfpunkte
  const CELL = 8;
  function compare(target) {
    const cells = new Map();
    const dots = [];
    const walk = ([x0, y0, x1, y1], visit) => {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / DOT));
      for (let i = 0; i < n; i++) visit(x0 + (x1 - x0) * (i + 0.5) / n, y0 + (y1 - y0) * (i + 0.5) / n, Math.hypot(x1 - x0, y1 - y0) / n);
    };
    const keyOf = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
    let long = 0;
    target.forEach(stroke => walk(stroke, (x, y, part) => {
      const key = keyOf(x, y);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(dots.length);
      dots.push([x, y, false]);
      long += part;
    }));
    const state = { total: dots.length, hit: 0, extra: 0, long, add };
    function add(stroke) {
      walk(stroke, (x, y, part) => {
        let near = false;
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            (cells.get(keyOf(x + i * CELL, y + j * CELL)) || []).forEach(k => {
              const dot = dots[k];
              if ((dot[0] - x) * (dot[0] - x) + (dot[1] - y) * (dot[1] - y) > CLOSE * CLOSE) return;
              near = true;
              if (!dot[2]) { dot[2] = true; state.hit++; }
            });
          }
        }
        if (!near) state.extra += part;
      });
    }
    return state;
  }

  return { PENS, MIXED, ARMS, NO_EXTRA, WHEN, DO, KIT, LIMIT, isProgram, isExtra, colorOf, hueOf, create, copies, allStrokes, compare };
})();
