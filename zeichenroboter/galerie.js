/*
 * Zeichnet das Blatt auf den Geräten und die Ausstellung am Beamer: erst malen alle gleichzeitig, dann
 * hängen die Bilder nacheinander groß vorn. Im Finale entsteht aus allen das Gemeinschaftsbild.
 */
window.Galerie = (function () {
  'use strict';

  const ROBOT = 11;               // Halbmesser des Roboters auf dem Blatt
  const smooth = t => t * t * (3 - 2 * t);
  const clamp = t => Math.max(0, Math.min(1, t));

  // Was ist nach so vielen Sekunden gezeichnet, und wo steht der Roboter?
  function momentOf(picture, seconds) {
    const { items } = picture;
    if (!items.length) return { count: 0, item: null, x: 0, y: 0, a: 0 };
    let [low, high] = [0, items.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (items[middle].to <= seconds) low = middle + 1;
      else high = middle;
    }
    const item = items[Math.min(low, items.length - 1)];
    const part = low >= items.length ? 1 : clamp((seconds - item.from) / Math.max(1e-6, item.to - item.from));
    let count = 0;
    for (let i = low - 1; i >= 0; i--) if (items[i].stroke >= 0) { count = items[i].stroke + 1; break; }
    return { count, item, part, x: item.x0 + (item.x1 - item.x0) * part, y: item.y0 + (item.y1 - item.y0) * part, a: item.a0 + (item.a1 - item.a0) * part };
  }

  // Quadratische Plätze für count Bilder, so groß wie möglich, mit Raum für die Unterschrift: { x, y, size } je Bild
  function places(count, left, top, width, height, caption) {
    let best = null;
    for (let cols = 1; cols <= count; cols++) {
      const rows = Math.ceil(count / cols);
      const size = Math.min(width / cols * 0.92, height / rows / (1 + caption) * 0.95);
      if (!best || size > best.size) best = { cols, rows, size };
    }
    const { cols, rows, size } = best;
    return Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, count - row * cols);
      return { x: left + width / 2 + (i % cols - inRow / 2 + 0.5) * width / cols - size / 2, y: top + (row + 0.5) * height / rows - size * (1 + caption) / 2, size };
    });
  }

  function create(root) {
    const canvas = Basis.el('canvas', { class: 'ring', role: 'img', 'aria-label': 'Das Zeichenblatt' });
    const ctx = canvas.getContext('2d');
    root.append(canvas);
    let ratio = 1;
    let colors = null;
    let last = null;
    let waiting = null;
    const own = Blatt.create();
    let wall = null;              // Bilder der laufenden Ausstellung: { data, sheets: [klein, groß] }

    function fit() {
      ratio = Math.min(2, window.devicePixelRatio || 1);
      const [width, height] = [Math.round(root.clientWidth * ratio), Math.round(root.clientHeight * ratio)];
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      const style = getComputedStyle(root);
      const get = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
      colors = { desk: get('--desk', '#3b2a63'), paper: get('--paper', '#fff'), guide: get('--guide', '#d9dee8'), frame: get('--frame', '#1d1433'), label: get('--desk-label', '#fff'), me: get('--desk-me', '#ffd43d'), font: get('--font', 'sans-serif') };
      if (last) last();
    }
    new ResizeObserver(fit).observe(root);

    function clear() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.desk;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    function text(value, x, y, size, color = colors.label, room = Infinity) {
      ctx.font = `700 ${Math.round(size)}px ${colors.font}`;
      const wide = ctx.measureText(value).width;
      if (wide > room) ctx.font = `700 ${Math.floor(size * room / wide)}px ${colors.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(value, x, y);
    }

    function sheet(x, y, size, border = colors.frame) {
      const edge = Math.max(2, size * 0.018);
      ctx.fillStyle = border;
      ctx.fillRect(x - edge, y - edge, size + edge * 2, size + edge * 2);
      ctx.fillStyle = colors.paper;
      ctx.fillRect(x, y, size, size);
    }

    // Der angefangene Strich, bis er fertig ist und auf dem Blatt landet
    function openStroke(picture, moment, view, x, y, size) {
      if (!moment.item || moment.item.stroke < 0 || moment.part >= 1) return;
      const part = picture.strokes[moment.item.stroke];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, size, size);
      ctx.clip();
      ctx.translate(x, y);
      Blatt.stroke(ctx, { strokes: [[part[0], part[1], moment.x, moment.y, ...part.slice(4)]], extra: picture.extra }, view, size, 0, 1);
      ctx.restore();
    }

    function robot(look, moment, view, x, y, size, radius, alpha = 1) {
      const scale = size / 2 / view.r;
      ctx.globalAlpha = alpha;
      Robbi.draw(ctx, look, x + size / 2 + (moment.x - view.x) * scale, y + size / 2 + (moment.y - view.y) * scale, moment.a - 90, radius);
      ctx.globalAlpha = 1;
    }

    // Die anderen Arme der Mandala-Maschine als kleine Stifte
    function arms(picture, moment, view, x, y, size) {
      const scale = size / 2 / view.r;
      Zeichnung.copies(picture.extra).slice(1).forEach(([turn, flip]) => {
        const [c, s] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)];
        ctx.beginPath();
        ctx.arc(x + size / 2 + (moment.x * flip * c - moment.y * s - view.x) * scale, y + size / 2 + (moment.x * flip * s + moment.y * c - view.y) * scale, Math.max(3 * ratio, 3.5 * scale), 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#161616';
        ctx.lineWidth = Math.max(1.5, scale);
        ctx.fill();
        ctx.stroke();
      });
    }

    // ==================== EIN BLATT ====================
    function paint(run, me, still) {
      if (!canvas.width || !colors) return;
      const { picture, target, task } = run;
      const [w, h] = [canvas.width, canvas.height];
      const size = Math.min(w, h) * 0.965;
      const [x, y] = [(w - size) / 2, (h - size) / 2];
      const view = Blatt.viewOf(target ? target.box : picture.box, target ? 1.28 : 1.15);
      clear();
      sheet(x, y, size);
      if (target) {
        ctx.save();
        ctx.translate(x, y);
        Blatt.guide(ctx, target, view, size, colors.guide);
        ctx.restore();
      }
      const scale = size / 2 / view.r;
      const radius = Math.max(ROBOT * scale, 11 * ratio);
      if (still) {
        const start = { x: task.start[0], y: task.start[1], a: task.start[2] };
        // Das eigene Bild ist beim Bauen gleich ganz zu sehen, bei Übungen erst nach dem Start.
        if (task.free) ctx.drawImage(own.show(picture, view, size), x, y);
        return robot(me.look, start, view, x, y, size, radius, task.free ? 0.55 : 1);
      }
      const moment = run.state === 'laeuft' ? momentOf(picture, run.t) : momentOf(picture, Infinity);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, size, size);
      ctx.clip();
      ctx.drawImage(own.show(picture, view, size, moment.count), x, y);
      ctx.restore();
      openStroke(picture, moment, view, x, y, size);
      if (run.state !== 'laeuft') return;
      arms(picture, moment, view, x, y, size);
      robot(me.look, moment, view, x, y, size, radius);
    }

    function draw(run, me, still) {
      last = () => paint(run, me, still);
      if (!still) return paint(run, me, false);
      // Beim Ziehen an einem Regler kommen viele Bilder auf einmal: Gemalt wird höchstens eins je Augenblick.
      if (!waiting) requestAnimationFrame(() => { waiting = null; if (last) last(); });
      waiting = true;
    }

    // ==================== AUSSTELLUNG ====================
    function sheetsFor(show) {
      if (!wall || wall.data !== show.data) wall = { data: show.data, small: show.sim.pictures.map(() => Blatt.create()), large: show.sim.pictures.map(() => Blatt.create()) };
      return wall;
    }

    function hang(show, i, place, sheets, seconds, { name = true, border, withRobot = true } = {}) {
      const { pictures } = show.sim;
      const [picture, { look, name: label }] = [pictures[i], show.data.robots[i]];
      const { x, y, size } = place;
      const view = Blatt.viewOf(picture.box, 1.16);
      sheet(x, y, size, border);
      const moment = momentOf(picture, seconds);
      ctx.drawImage(sheets[i].show(picture, view, Math.round(size), moment.count), x, y, size, size);
      openStroke(picture, moment, view, x, y, size);
      if (withRobot && seconds < picture.seconds) robot(look, moment, view, x, y, size, Math.max(size * 0.065, 6 * ratio));
      if (name && seconds === Infinity && size > 120 * ratio) {
        ctx.fillStyle = colors.desk;
        ctx.fillRect(x, y + size * 1.03, size, size * 0.13);
      }
      if (name) text(size > 260 * ratio ? label : label.split('-').pop(), x + size / 2, y + size * 1.09, Math.max(11 * ratio, Math.min(size * 0.115, 44 * ratio)), colors.label, size * 1.06);
    }

    // Auf dem eigenen Gerät: das eigene Bild, groß
    function drawOwn(show, me) {
      const [w, h] = [canvas.width, canvas.height];
      const { sim } = show;
      const size = Math.min(w, h * 0.88) * 0.95;
      const lit = sim.lit.includes(me);
      const place = { x: (w - size) / 2, y: h * 0.11, size };
      const seconds = sim.kind === 'galerie' ? sim.pictures[me].seconds * clamp(sim.t / sim.drawing) : Infinity;
      hang(show, me, place, sheetsFor(show).large, seconds, { name: false, border: lit ? colors.me : colors.frame });
      text(lit ? 'Jetzt hängst du groß vorn!' : sim.kind === 'galerie' && sim.t < sim.drawing ? 'Dein Roboter malt mit.' : 'Dein Bild', w / 2, h * 0.055, Math.min(h * 0.05, w * 0.06), lit ? colors.me : colors.label, w * 0.95);
    }

    function drawGroup(show) {
      const [w, h] = [canvas.width, canvas.height];
      const { sim } = show;
      const radius = Math.min(w, h) * 0.483;
      const sheets = sheetsFor(show);
      const { part, spots } = sheets.places || (sheets.places = Blatt.arrange(sim.pictures));
      const small = Math.round(part * radius * 2);
      clear();
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.012, 0, Math.PI * 2);
      ctx.fillStyle = colors.paper;
      ctx.fill();
      // Ein Bild nach dem anderen kommt aus der Mitte an seinen Platz. Die Ringe drehen sich gegeneinander.
      sim.pictures.forEach((picture, i) => {
        const born = 1 + i / sim.pictures.length * (sim.drawing - 1);
        const m = smooth(clamp((sim.t - born) / 1.2));
        if (m <= 0) return;
        const { ring, far, turn } = spots[i];
        ctx.save();
        ctx.rotate((turn + sim.t * (ring % 2 ? -4 : 3)) * Math.PI / 180);
        ctx.translate(0, -far * radius * m);
        ctx.scale(0.2 + 0.8 * m, 0.2 + 0.8 * m);
        ctx.globalAlpha = m;
        ctx.drawImage(sheets.small[i].show(picture, Blatt.viewOf(picture.box, 1.04), small), -small / 2, -small / 2);
        ctx.restore();
      });
      ctx.restore();
    }

    function drawShow(show, rid) {
      last = () => drawShow(show, rid);
      if (!canvas.width || !colors) return;
      const { sim, data } = show;
      if (sim.kind === 'gemeinsam') return drawGroup(show);
      const me = rid ? data.robots.findIndex(r => r.rid === rid) : -1;
      clear();
      if (me >= 0) return drawOwn(show, me);
      const [w, h] = [canvas.width, canvas.height];
      const sheets = sheetsFor(show);
      const count = data.robots.length;
      const home = places(count, 0, 0, w, h, 0.18);
      const share = sim.kind === 'galerie' ? clamp(sim.t / sim.drawing) : 1;
      const { lit, mix } = sim;
      data.robots.forEach((_, i) => { if (!lit.includes(i) || mix <= 0) hang(show, i, home[i], sheets.small, sim.pictures[i].seconds * share + (share >= 1 ? 1 : 0)); });
      if (!lit.length) return;
      // Die übrigen treten zurück, die Gruppe kommt groß nach vorn.
      ctx.globalAlpha = 0.86 * mix;
      ctx.fillStyle = colors.desk;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      const front = places(lit.length, w * 0.02, h * 0.02, w * 0.96, h * 0.96, 0.18);
      lit.forEach((i, k) => {
        const m = smooth(mix);
        const place = { x: home[i].x + (front[k].x - home[i].x) * m, y: home[i].y + (front[k].y - home[i].y) * m, size: home[i].size + (front[k].size - home[i].size) * m };
        hang(show, i, place, mix < 1 ? sheets.small : sheets.large, Infinity);
      });
    }

    return { canvas, draw, drawShow, momentOf };
  }

  // Zeichen für die Bausteine
  const ICONS = {
    vor: ['M12 20V5M6 11L12 4L18 11'], rechts: ['M7 20V12Q7 8 12 8H19M15 4L19 8L15 12'], links: ['M17 20V12Q17 8 12 8H5M9 4L5 8L9 12'],
    farbe: ['M12 3Q18 10 18 15A6 6 0 0 1 6 15Q6 10 12 3Z'], dicke: ['M4 7H20', 'M4 12.500H20M4 13H20', 'M4 18.500H20M4 19.500H20M4 20H20'],
    bogenr: ['M6 20A14 14 0 0 1 20 6M14 4L20 6L18 12'], bogenl: ['M18 20A14 14 0 0 0 4 6M10 4L4 6L6 12'], stift: ['M4 20L6 14L16 4L20 8L10 18Z', 'M13 7L17 11'],
    figa: ['M5 20L12 4L19 20M8 14H16'], figb: ['M7 4V20H13Q18 20 18 16T13 12H7M7 4H12Q16 4 16 8T12 12'], figc: ['M19 7Q16 4 12 4Q5 4 5 12T12 20Q16 20 19 17'],
    sonst: ['M4 5H20V19H4Z', 'M7 15L11 10L14 14L16 12L18 15']
  };

  return { ICONS, create, places, momentOf };
})();
