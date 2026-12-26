/*
 * Malt Zeichnungen des Zeichenroboters: Strich für Strich auf ein Blatt, als fertiges Bild oder als SVG
 * zum Drucken. Was schon gemalt ist, liegt auf einer eigenen Fläche und wird nicht jedes Mal neu gezeichnet.
 */
window.Blatt = (function () {
  'use strict';

  const SMALLEST = 90;            // Kleine Zeichnungen werden nicht beliebig aufgeblasen.
  const BOLD = 1.4;               // Strichbreite je Stufe von „Dicke“

  // Ausschnitt { x, y, r }: Mitte und halbe Breite in Längen des Roboters
  const viewOf = (box, room = 1.12) => ({ x: box.x, y: box.y, r: Math.max(SMALLEST, box.r) * room });

  // Striche von … bis, nach Aussehen gebündelt: [[Farbe, Dicke, Path2D oder Pfadtext], …]
  function bundles(strokes, from, to, make) {
    const map = new Map();
    let [ex, ey, key] = [null, null, ''];
    for (let i = from; i < to; i++) {
      const [x0, y0, x1, y1, pen, width, n] = strokes[i];
      const color = Zeichnung.colorOf(pen, n);
      const next = `${color}|${width}`;
      if (!map.has(next)) map.set(next, { color, width, path: make() });
      const { path } = map.get(next);
      if (next !== key || x0 !== ex || y0 !== ey) path.moveTo(x0, y0);
      path.lineTo(x1, y1);
      [ex, ey, key] = [x1, y1, next];
    }
    return [...map.values()];
  }

  function stroke(ctx, picture, view, size, from, to, thin = 1) {
    if (from >= to) return;
    const scale = size / 2 / view.r;
    const list = bundles(picture.strokes, from, to, () => new Path2D());
    ctx.lineCap = ctx.lineJoin = 'round';
    Zeichnung.copies(picture.extra).forEach(([turn, flip]) => {
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.scale(scale, scale);
      ctx.translate(-view.x, -view.y);
      ctx.rotate(turn * Math.PI / 180);
      ctx.scale(flip, 1);
      list.forEach(({ color, width, path }) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(width * BOLD * thin, 0.9 / scale);
        ctx.stroke(path);
      });
      ctx.restore();
    });
  }

  /*
   * Blatt, das sich nach und nach füllt: show(picture, view, size, count) liefert die Fläche mit den
   * ersten count Strichen.
   */
  function create() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    let [key, done, of] = ['', 0, null];
    return {
      show(picture, view, size, count = picture.strokes.length) {
        const next = [view.x, view.y, view.r, size].join();
        if (of !== picture || key !== next || count < done) {
          Object.assign(canvas, { width: Math.max(1, Math.round(size)), height: Math.max(1, Math.round(size)) });
          [key, done, of] = [next, 0, picture];
        }
        stroke(ctx, picture, view, size, done, count);
        done = count;
        return canvas;
      }
    };
  }

  // Die Vorlage: breite helle Spur, auf die der Roboter zeichnen soll
  function guide(ctx, picture, view, size, color) {
    const scale = size / 2 / view.r;
    const path = new Path2D();
    Zeichnung.allStrokes(picture).forEach(([x0, y0, x1, y1]) => { path.moveTo(x0, y0); path.lineTo(x1, y1); });
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(scale, scale);
    ctx.translate(-view.x, -view.y);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.stroke(path);
    ctx.restore();
  }

  // Fertiges Bild als kleine Leinwand, zum Beispiel bei den Auszeichnungen
  function thumbnail({ program, extra }, size = 320) {
    const picture = Zeichnung.create(program, extra);
    const canvas = Basis.el('canvas', { class: 'robbi piece', width: size, height: size, 'aria-hidden': 'true' });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    stroke(ctx, picture, viewOf(picture.box, 1.16), size, 0, picture.strokes.length);
    return canvas;
  }

  // ==================== SVG ====================
  // Gruppe mit allen Strichen, verkleinert auf den Kreis mit Mitte cx, cy und Halbmesser r
  function group(picture, cx, cy, r, attrs = {}, thin = 1) {
    const view = viewOf(picture.box, 1);
    const scale = r / view.r;
    const text = () => { const parts = []; return { moveTo: (x, y) => parts.push(`M${x.toFixed(1)} ${y.toFixed(1)}`), lineTo: (x, y) => parts.push(`L${x.toFixed(1)} ${y.toFixed(1)}`), toString: () => parts.join('') }; };
    const list = bundles(picture.strokes, 0, picture.strokes.length, text);
    return Basis.svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...attrs, transform: `translate(${cx} ${cy}) scale(${scale.toFixed(4)}) translate(${-view.x} ${-view.y})` },
      ...Zeichnung.copies(picture.extra).map(([turn, flip]) => Basis.svg('g', { transform: `rotate(${turn}) scale(${flip} 1)` },
        ...list.map(({ color, width, path }) => Basis.svg('path', { d: String(path), stroke: color, 'stroke-width': (width * BOLD * thin).toFixed(2) })))));
  }

  // ==================== GEMEINSCHAFTSBILD ====================
  /*
   * Alle Bilder zusammen ergeben ein großes Mandala: Sie liegen in Ringen um die Mitte, so groß, wie es ihre
   * Zahl erlaubt. Halbmesser des Ganzen: 1. Liefert { part: Halbmesser eines Bildes, spots: [{ ring, far, turn }] }
   */
  function wreath(count) {
    if (count === 1) return { part: 0.8, spots: [{ ring: 0, far: 0, turn: 0 }] };
    const ringsFor = part => {
      const rings = [];
      for (let far = 1 - part; far >= part; far -= part * 2.04) rings.push({ far, room: Math.floor(Math.PI / Math.asin(part / far) + 1e-9) });
      if (rings.length && rings[rings.length - 1].far >= part * 2) rings.push({ far: 0, room: 1 });
      return rings;
    };
    let part = 0.48;
    while (ringsFor(part).reduce((sum, r) => sum + r.room, 0) < count) part -= 0.0025;
    const rings = ringsFor(part);
    // Freie Plätze gleichmäßig auf die Ringe verteilen, dann stehen die Bilder überall gleich dicht.
    let spare = rings.reduce((sum, r) => sum + r.room, 0) - count;
    while (spare > 0) {
      const fullest = rings.reduce((a, b) => ((b.room - (b.gone || 0)) / b.room > (a.room - (a.gone || 0)) / a.room || a.room === (a.gone || 0) ? b : a));
      fullest.gone = (fullest.gone || 0) + 1;
      spare--;
    }
    const spots = rings.flatMap(({ far, room, gone = 0 }, ring) => Array.from({ length: room - gone }, (_, i, all) => ({ ring, far, turn: (i + ring % 2 / 2) * 360 / (room - gone) })));
    return { part, spots };
  }

  // Mittlerer Farbton eines Bildes in Grad, für schwarze Bilder null
  function hueOf({ strokes }) {
    let [x, y] = [0, 0];
    strokes.forEach(([x0, y0, x1, y1, pen, , n]) => {
      if (!pen) return;
      const hue = Zeichnung.hueOf(pen, n) * Math.PI / 180;
      const long = Math.hypot(x1 - x0, y1 - y0);
      x += Math.cos(hue) * long;
      y += Math.sin(hue) * long;
    });
    return x || y ? (Math.atan2(y, x) * 180 / Math.PI + 360) % 360 : null;
  }

  // Wer liegt wo? Nach Farbe um den Kreis sortiert, so entsteht ein Farbrad. Liefert { part, spots: Platz je Bild }
  function arrange(pictures) {
    const { part, spots } = wreath(pictures.length);
    const places = [...spots].sort((a, b) => (a.far === 0) - (b.far === 0) || a.turn - b.turn || a.ring - b.ring);
    const order = pictures.map((p, i) => [hueOf(p), i]).sort(([a, i], [b, j]) => (a === null) - (b === null) || a - b || i - j);
    const result = [];
    order.forEach(([, i], k) => { result[i] = places[k]; });
    return { part, spots: result };
  }

  return { create, viewOf, stroke, guide, thumbnail, group, wreath, arrange };
})();
