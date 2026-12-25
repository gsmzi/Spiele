/*
 * Zeichnen mit Finger, Stift oder Maus und das Bild wieder zeigen.
 *
 * Eine Zeichnung ist ein kurzer Text, damit sie schnell durch die Leitung passt: Striche durch
 * Leerzeichen getrennt, jeder mit Farbe (eine Ziffer), Dicke (eine Ziffer) und seinen Punkten, je
 * Punkt zwei Zeichen für x und zwei für y zur Basis 36. Das Blatt ist 1000 breit und 1200 hoch.
 */
window.Stift = (function () {
  'use strict';

  const { el, svg } = Basis;

  const W = 1000;
  const H = 1200;
  const COLORS = [
    ['#161616', 'Schwarz'], ['#7b8794', 'Grau'], ['#a5672d', 'Braun'], ['#e5383b', 'Rot'], ['#ff8a1f', 'Orange'],
    ['#ffcf24', 'Gelb'], ['#2fae5b', 'Grün'], ['#2f7de1', 'Blau'], ['#ffffff', 'Radierer']
  ];
  const ERASER = 8;
  const SIZES = [[9, 'dünn'], [22, 'mittel'], [58, 'dick']];
  const MAX_CODE = 24000;      // Zeichen; so viel passt auch über ein schwaches Netz in einer Nachricht
  const STEP = 4;              // Punkte, die dichter liegen, fallen weg
  const TOLERANCE = 2;         // so weit darf ein weggelassener Punkt neben der Linie liegen
  const DRAW_MS = 2600;        // so lange dauert es, bis ein Bild sich selbst gezeichnet hat
  const CODE = /^\d[0-2](?:[0-9a-z]{4})+(?: \d[0-2](?:[0-9a-z]{4})+)*$/;

  // ==================== TEXT ====================
  const pair = n => Math.round(n).toString(36).padStart(2, '0');
  const encodeStroke = ({ color, size, points }) => `${color}${size}${points.map(([x, y]) => pair(x) + pair(y)).join('')}`;

  function decode(code) {
    return !code ? [] : code.split(' ').map(text => ({
      color: Number(text[0]), size: Number(text[1]),
      points: (text.slice(2).match(/.{4}/g) || []).map(p => [parseInt(p.slice(0, 2), 36), parseInt(p.slice(2), 36)])
    }));
  }

  const isDrawing = code => typeof code === 'string' && (code === '' || (code.length <= MAX_CODE && CODE.test(code)));

  // Überflüssige Punkte weglassen (Verfahren von Douglas und Peucker)
  function simplify(points) {
    if (points.length < 3) return points;
    const [a, b] = [points[0], points[points.length - 1]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let far = 0;
    let at = 0;
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      const d = length ? Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / length : Math.hypot(x - a[0], y - a[1]);
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (far <= TOLERANCE) return [a, b];
    return [...simplify(points.slice(0, at + 1)).slice(0, -1), ...simplify(points.slice(at))];
  }

  // Weiche Linie: Sanfte Biegungen werden rund, Ecken bleiben Ecken.
  const CORNER = 0.55;         // Kosinus; schärfere Knicke als etwa 57 Grad gelten als Ecke
  const CORNER_CUT = 5;

  function pathOf(points) {
    const show = n => Math.round(n * 10) / 10;
    let d = `M${show(points[0][0])} ${show(points[0][1])}`;
    if (points.length < 2) return `${d}h.1`;
    for (let i = 1; i < points.length - 1; i++) {
      const [[ax, ay], [x, y], [bx, by]] = [points[i - 1], points[i], points[i + 1]];
      const [before, after] = [Math.hypot(ax - x, ay - y) || 1, Math.hypot(bx - x, by - y) || 1];
      const bend = ((x - ax) * (bx - x) + (y - ay) * (by - y)) / before / after;
      const cut = length => (bend > CORNER ? 0.5 : Math.min(0.5, CORNER_CUT / length));
      const [s, t] = [cut(before), cut(after)];
      d += `L${show(x + (ax - x) * s)} ${show(y + (ay - y) * s)}Q${show(x)} ${show(y)} ${show(x + (bx - x) * t)} ${show(y + (by - y) * t)}`;
    }
    const [ex, ey] = points[points.length - 1];
    return `${d}L${show(ex)} ${show(ey)}`;
  }

  const lengthOf = points => points.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0), 0);

  // ==================== BILD ====================
  // Fertige Zeichnung; mit animate zeichnet sie sich Strich für Strich selbst.
  function picture(code, { animate = false } = {}) {
    const strokes = decode(code);
    const lengths = strokes.map(s => lengthOf(s.points) + 40);
    const total = lengths.reduce((a, b) => a + b, 0) || 1;
    let before = 0;
    const paths = strokes.map(({ color, size, points }, i) => {
      const node = svg('path', { d: pathOf(points), stroke: COLORS[color][0], 'stroke-width': SIZES[size][0], pathLength: 1 });
      if (animate) {
        node.style.setProperty('--at', `${Math.round(before / total * DRAW_MS)}ms`);
        node.style.setProperty('--for', `${Math.max(30, Math.round(lengths[i] / total * DRAW_MS))}ms`);
      }
      before += lengths[i];
      return node;
    });
    return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: `picture${animate ? ' is-drawing' : ''}`, role: 'img', 'aria-label': 'Zeichnung' }, ...paths);
  }

  // ==================== ZEICHENFLÄCHE ====================
  /*
   * onChange(code)  nach jedem Strich, jedem Zurück und jedem Leeren
   * onFull()        Das Blatt ist voll, der letzte Strich zählt nicht.
   */
  function createPad({ onChange, onFull = () => {} }) {
    const canvas = el('canvas', { class: 'pad', 'aria-label': 'Zeichenfläche' });
    const ctx = canvas.getContext('2d');
    let strokes = [];             // fertige Striche: { color, size, points, code }
    let past = [];                // frühere Stände für „Zurück“
    let color = 0;
    let size = 1;
    let pointer = null;           // dieser Finger oder Stift zeichnet gerade
    let current = null;
    let penSeen = false;          // Mit Stift gezeichnet: Die aufgelegte Hand zählt dann nicht.

    const codeOf = list => list.map(s => s.code).join(' ');

    function line(stroke) {
      ctx.strokeStyle = COLORS[stroke.color][0];
      ctx.lineWidth = SIZES[stroke.size][0];
      ctx.stroke(new Path2D(pathOf(stroke.points)));
    }

    function redraw() {
      const scale = canvas.width / W;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.lineCap = ctx.lineJoin = 'round';
      strokes.forEach(line);
      if (current) line(current);
    }

    function fit() {
      const width = Math.round(canvas.clientWidth * Math.min(3, window.devicePixelRatio || 1));
      if (!width || width === canvas.width) return;
      canvas.width = width;
      canvas.height = Math.round(width * H / W);
      redraw();
    }
    new ResizeObserver(fit).observe(canvas);

    function commit(next) {
      past.push(strokes);
      strokes = next;
      redraw();
      onChange(codeOf(strokes));
    }

    // ---------- Zeichnen ----------
    function spot(e) {
      const box = canvas.getBoundingClientRect();
      const limit = (value, max) => Math.min(max, Math.max(0, value));
      return [limit((e.clientX - box.left) / box.width * W, W), limit((e.clientY - box.top) / box.height * H, H)];
    }

    function add(point) {
      const [x, y] = current.points[current.points.length - 1];
      if (Math.hypot(point[0] - x, point[1] - y) < STEP) return false;
      current.points.push(point);
      return true;
    }

    canvas.addEventListener('pointerdown', e => {
      if (pointer !== null || e.button !== 0) return;
      if (e.pointerType === 'pen') penSeen = true;
      else if (e.pointerType === 'touch' && penSeen) return;
      e.preventDefault();
      pointer = e.pointerId;
      try { canvas.setPointerCapture(pointer); } catch (err) { /* geht auch ohne */ }
      current = { color, size, points: [spot(e)] };
      line(current);
    });

    canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== pointer) return;
      e.preventDefault();
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      const from = current.points.length;
      (events.length ? events : [e]).forEach(point => add(spot(point)));
      // Nur das neue Stück nachziehen; am Ende des Strichs entsteht das Bild noch einmal ganz.
      if (current.points.length > from) line({ ...current, points: current.points.slice(Math.max(0, from - 2)) });
    });

    function finish(e) {
      if (e.pointerId !== pointer) return;
      pointer = null;
      const points = simplify(current.points);
      const stroke = { ...current, points };
      stroke.code = encodeStroke(stroke);
      current = null;
      const next = [...strokes, stroke];
      if (codeOf(next).length > MAX_CODE) {
        redraw();
        return onFull();
      }
      commit(next);
    }
    canvas.addEventListener('pointerup', finish);
    canvas.addEventListener('pointercancel', finish);
    // Sonst scrollt oder zoomt mancher Browser mit, statt zu zeichnen.
    ['touchstart', 'touchmove'].forEach(type => canvas.addEventListener(type, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }));
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    return {
      node: canvas,
      get code() { return codeOf(strokes); },
      get isEmpty() { return !strokes.length; },
      get canUndo() { return past.length > 0; },
      get color() { return color; },
      get size() { return size; },
      load(code) {
        strokes = decode(code).map(s => ({ ...s, code: encodeStroke(s) }));
        past = strokes.map((_, i) => strokes.slice(0, i));
        current = null;
        pointer = null;
        redraw();
      },
      setColor(i) { color = i; },
      setSize(i) { size = i; },
      undo() {
        if (!past.length) return;
        strokes = past.pop();
        redraw();
        onChange(codeOf(strokes));
      },
      clear() { if (strokes.length) commit([]); }
    };
  }

  return { COLORS, SIZES, ERASER, MAX_CODE, isDrawing, decode, encodeStroke, simplify, picture, createPad };
})();
