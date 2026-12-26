/*
 * Deckt ein Bild Schritt für Schritt auf. Was wann zu sehen ist, hängt nur von Aufdeckart, Startzahl (seed)
 * und Schritt ab, deshalb zeigen Beamer, Fernseher und Handy dasselbe. Die Aufdeckarten:
 *   kacheln   Quadrate in zufälliger Reihenfolge
 *   spirale   dieselben Quadrate im Kreis herum, von außen nach innen oder umgekehrt
 *   torte     Tortenstücke in zufälliger Reihenfolge
 *   zoom      erst ein winziger Ausschnitt, dann immer mehr
 *   unscharf  gleich das ganze Bild, aber grob verpixelt
 * Mit jedem Schritt wird das Bild auch schärfer. Wie stark es am Anfang gestört ist, sagt noise (0 bis 1).
 */
window.Aufdecken = (function () {
  'use strict';

  const MODES = [['kacheln', 'Kacheln'], ['spirale', 'Spirale'], ['torte', 'Tortenstücke'], ['zoom', 'Herauszoomen'], ['unscharf', 'Unschärfe']];
  const MOST = 20;           // Punkte für ein Bild, das sofort erkannt wird
  const MOVE_MS = 420;       // so lange dauert ein Schritt
  const SIZE = 700;          // Bildhöhe, auf die sich Unschärfe und Körner beziehen

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const between = (a, b, share) => a + (b - a) * share;

  // Volle Punktzahl, solange höchstens ein Schritt aufgedeckt ist; für das ganze Bild gibt es noch einen Punkt
  function pointsFor(step, steps) {
    const share = clamp((step - 1) / Math.max(1, steps - 1), 0, 1);
    return Math.max(1, Math.round(between(MOST, 1, share)));
  }

  // ==================== REIHENFOLGE ====================
  // Zufallszahlen aus einer Startzahl (Mulberry32)
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
    };
  }

  function shuffled(count, seed) {
    const next = random(seed);
    const list = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // Die Startzahl entscheidet, in welcher Ecke die Spirale beginnt, wie herum sie läuft und ob sie innen anfängt.
  function spiral(n, seed) {
    const cells = [];
    for (let ring = 0; ring < n / 2; ring++) {
      const last = n - 1 - ring;
      for (let x = ring; x <= last; x++) cells.push([x, ring]);
      for (let y = ring + 1; y <= last; y++) cells.push([last, y]);
      for (let x = last - 1; x >= ring && last > ring; x--) cells.push([x, last]);
      for (let y = last - 1; y > ring; y--) cells.push([ring, y]);
    }
    const turn = value => (value ? i => n - 1 - i : i => i);
    const [across, down] = [turn(seed & 1), turn(seed & 2)];
    const order = cells.map(([x, y]) => (seed & 4 ? across(y) * n + down(x) : down(y) * n + across(x)));
    return seed & 8 ? order.reverse() : order;
  }

  /*
   * Die Teile in der Reihenfolge, in der sie frei werden. grain: Kacheln je Seite. Tortenstücke gibt es
   * mindestens so viele wie Schritte, sonst bliebe mancher Schritt ohne Wirkung.
   */
  function pieces({ mode, seed, steps, grain }) {
    if (mode === 'torte') return shuffled(Math.max(grain, steps), seed);
    if (mode === 'spirale') return spiral(grain, seed);
    return mode === 'kacheln' ? shuffled(grain * grain, seed) : [];
  }

  // ==================== ZEICHNEN ====================
  function create(canvas) {
    const ctx = canvas.getContext('2d');
    const buffer = document.createElement('canvas');   // verkleinertes Bild, daraus entsteht die Verpixelung
    let view = null;       // { image, mode, seed, step, steps, grain, noise }
    let order = [];
    let from = 0;          // Schritt vor der laufenden Bewegung
    let startedAt = -MOVE_MS;
    let frame = 0;

    function schedule() {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
    }

    function show(next) {
      const same = Boolean(view) && ['image', 'mode', 'seed', 'steps', 'grain'].every(key => next[key] === view[key]);
      if (!same) order = pieces(next);
      if (!same || next.step !== view.step) {
        const forward = same && next.step > view.step;
        from = forward ? view.step : next.step;
        startedAt = forward ? performance.now() : -MOVE_MS;
      }
      view = next;
      schedule();
    }

    function rounded(path, x, y, w, h, radius) {
      if (path.roundRect) path.roundRect(x, y, w, h, Math.max(0, radius));
      else path.rect(x, y, w, h);
    }

    // Alle freien Teile als eine Fläche; die neuen wachsen mit grow (0 bis 1) hinein
    function openArea(box, grow, hidden) {
      const { mode, seed, step, steps, grain } = view;
      const count = Math.floor(order.length * step / steps);
      const before = Math.floor(order.length * from / steps);
      const area = new Path2D();
      if (mode === 'torte') {
        const angle = Math.PI * 2 / order.length;
        const offset = random(seed)() * Math.PI * 2;
        const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
        const reach = Math.hypot(box.w, box.h) / 2 + 2;
        order.slice(0, count).forEach((piece, i) => {
          const start = offset + piece * angle;
          area.moveTo(cx, cy);
          area.arc(cx, cy, reach * (i < before ? 1 : grow), start, start + angle);
          area.closePath();
        });
        return area;
      }
      const [w, h] = [box.w / grain, box.h / grain];
      order.slice(0, count).forEach((piece, i) => {
        const size = i < before ? 1 : between(0.25, 1, grow);
        const x = box.x + (piece % grain + 0.5) * w;
        const y = box.y + (Math.floor(piece / grain) + 0.5) * h;
        // Ein halbes Pixel mehr, sonst scheinen zwischen den Kacheln Fugen durch.
        rounded(area, x - w * size / 2 - 0.25, y - h * size / 2 - 0.25, w * size + 0.5, h * size + 0.5, Math.min(w, h) * 0.24 * hidden);
      });
      return area;
    }

    // Fugen auf der verdeckten Fläche: Man sieht, wie viel noch fehlt.
    function drawCover(box, color, line) {
      const { mode, seed, grain } = view;
      ctx.fillStyle = color;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = line;
      ctx.lineWidth = Math.max(1, box.h / SIZE * 1.6);
      ctx.beginPath();
      if (mode === 'torte') {
        const offset = random(seed)() * Math.PI * 2;
        const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
        const reach = Math.hypot(box.w, box.h) / 2;
        order.forEach((_, i) => {
          const angle = offset + i * Math.PI * 2 / order.length;
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach);
        });
      } else {
        for (let i = 1; i < grain; i++) {
          ctx.moveTo(box.x + box.w * i / grain, box.y);
          ctx.lineTo(box.x + box.w * i / grain, box.y + box.h);
          ctx.moveTo(box.x, box.y + box.h * i / grain);
          ctx.lineTo(box.x + box.w, box.y + box.h * i / grain);
        }
      }
      ctx.stroke();
    }

    function drawBlurred(box, hidden) {
      const { image, mode, seed } = view;
      const [iw, ih] = [image.naturalWidth || image.width, image.naturalHeight || image.height];
      let { noise } = view;
      let sharp;             // Anteil der Bildpunkte, die übrig bleiben
      let blur;
      if (mode === 'unscharf') {
        noise = Math.max(noise, 0.35);
        sharp = between(0.2, 0.015, noise) ** hidden;
        blur = between(3, 14, noise) * hidden * hidden;
      } else {
        if (mode === 'zoom') noise *= 0.5;   // der Ausschnitt ist schwer genug
        sharp = between(1, between(1, 0.05, noise), hidden);
        blur = 14 * noise * hidden;
      }
      // Herauszoomen beginnt an einer zufälligen Stelle zehnfach vergrößert.
      const next = random(seed);
      const zoom = mode === 'zoom' ? 10 ** hidden : 1;
      const [sw, sh] = [iw / zoom, ih / zoom];
      const sx = clamp(between(0.3, 0.7, next()) * iw - sw / 2, 0, iw - sw);
      const sy = clamp(between(0.3, 0.7, next()) * ih - sh / 2, 0, ih - sh);

      buffer.width = Math.max(1, Math.round(box.w * sharp));
      buffer.height = Math.max(1, Math.round(box.h * sharp));
      buffer.getContext('2d').drawImage(image, sx, sy, sw, sh, 0, 0, buffer.width, buffer.height);

      const unit = box.h / SIZE;
      const edge = blur * unit * 1.5;        // etwas größer zeichnen, sonst wird der Rand durchsichtig
      ctx.imageSmoothingEnabled = false;
      if (blur > 0.05 && typeof ctx.filter === 'string') ctx.filter = `blur(${(blur * unit * ctx.getTransform().a).toFixed(2)}px)`;
      ctx.drawImage(buffer, box.x - edge, box.y - edge, box.w + 2 * edge, box.h + 2 * edge);
      ctx.filter = 'none';
      ctx.imageSmoothingEnabled = true;
      return noise;
    }

    // Bunte Körner, bei jedem Schritt andere
    function drawGrain(box, noise, hidden) {
      const next = random(view.seed + view.step * 911);
      const unit = box.h / SIZE;
      const count = noise ? Math.round(between(400, 2900, noise) * hidden) : 0;
      const alpha = between(0.08, 0.45, noise) * hidden;
      for (let i = 0; i < count; i++) {
        const size = between(2, 6, next()) * unit;
        const channel = () => Math.round(between(80, 255, next()));
        ctx.fillStyle = `rgba(${channel()}, ${channel()}, ${channel()}, ${alpha})`;
        ctx.fillRect(box.x + next() * (box.w - size), box.y + next() * (box.h - size), size, size);
      }
    }

    function draw() {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      // Fernseher haben wenig Rechenleistung, dort zählt jedes Pixel nur einmal.
      const density = Fernseher.isDisplay ? 1 : Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [Math.round(clientWidth * density), Math.round(clientHeight * density)];
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, clientWidth, clientHeight);
      if (!view || !view.image) return;

      const { image, mode, step, steps } = view;
      const ratio = (image.naturalWidth || image.width) / (image.naturalHeight || image.height);
      const box = { w: Math.min(clientWidth, clientHeight * ratio) };
      box.h = box.w / ratio;
      box.x = (clientWidth - box.w) / 2;
      box.y = (clientHeight - box.h) / 2;
      const time = clamp((performance.now() - startedAt) / MOVE_MS, 0, 1);
      const grow = 1 - (1 - time) ** 3;
      const hidden = 1 - between(from, step, grow) / steps;
      const style = getComputedStyle(canvas);
      const color = name => style.getPropertyValue(name).trim();

      ctx.save();
      ctx.beginPath();
      rounded(ctx, box.x, box.y, box.w, box.h, parseFloat(color('--photo-round')) || 0);
      ctx.clip();
      if (step >= steps && time === 1) ctx.drawImage(image, box.x, box.y, box.w, box.h);
      else {
        if (order.length) {
          drawCover(box, color('--veil'), color('--veil-line'));
          ctx.clip(openArea(box, grow, hidden));
        }
        drawGrain(box, drawBlurred(box, hidden), hidden);
      }
      ctx.restore();
      if (time < 1) schedule();
    }

    new ResizeObserver(schedule).observe(canvas);
    // Ein anderes Design hat andere Farben für die verdeckte Fläche.
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] });
    return { show, clear() { view = null; schedule(); } };
  }

  return { MODES, MOST, pointsFor, pieces, create };
})();
