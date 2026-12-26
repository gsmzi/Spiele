/*
 * Zeichnet die Klinik am Beamer: im Konsil den schweren Fall, beim Patiententausch alle Betten, und auf den
 * Geräten den Patienten, der gerade behandelt wird. Gemalt wird mit den Zeichenflächen der anderen Spiele.
 */
window.Station = (function () {
  'use strict';

  const PAINTERS = { kunst: root => Galerie.create(root), disko: root => Flaeche.create(root), linie: root => Bahn.create(root), sumo: root => Ring.create(root), betten: root => createBeds(root) };

  function create(root) {
    const parts = {};
    // Je Station eine eigene Fläche, zu sehen ist immer nur eine.
    function part(ward) {
      if (!parts[ward]) {
        const box = Basis.el('div', { class: 'ward' });
        root.append(box);
        parts[ward] = { box, painter: PAINTERS[ward](box) };
      }
      Object.entries(parts).forEach(([key, p]) => { p.box.hidden = key !== ward; });
      return parts[ward].painter;
    }

    function draw({ inner, patient }, still, events) {
      const me = { name: patient.name, look: patient.look };
      const painter = part(patient.ward);
      if (patient.ward === 'sumo') return painter.draw(inner.sim, { cast: [me, ...(inner.task.cast || [])], stars: inner.stars, events, still });
      return painter.draw(inner, me, still);
    }

    // Welcher Baustein läuft gerade?
    function active({ inner, patient }) {
      if (patient.ward === 'linie') return part('linie').active(inner.bot);
      if (patient.ward === 'kunst') { const item = inner.state === 'laeuft' ? inner.picture.items[inner.item] : null; return item ? [item.rule, item.at] : [-1, -1]; }
      if (patient.ward === 'disko') { const item = Tanz.itemAt(inner.list, inner.beat); return item && item.rule >= 0 ? [item.rule, item.at] : [-1, -1]; }
      const [bot] = inner.sim.bots;
      return bot && bot.rule >= 0 && !bot.out ? [bot.program[bot.rule].index, Math.min(bot.at, bot.program[bot.rule].todo.length - 1)] : [-1, -1];
    }

    return { draw, active, beds: show => part('betten').draw(show), party: (show, rid) => part('disko').drawShow({ data: show.data, sim: show.sim.dance }, rid) };
  }

  // ==================== BETTEN ====================
  function createBeds(root) {
    const canvas = Basis.el('canvas', { class: 'ring', role: 'img', 'aria-label': 'Alle Patienten in ihren Betten' });
    const ctx = canvas.getContext('2d');
    root.append(canvas);
    let ratio = 1;
    let colors = null;
    let last = null;
    const since = new Map();         // seit wann jemand gesund ist, für den Freudensprung

    function fit() {
      ratio = Math.min(2, window.devicePixelRatio || 1);
      const [width, height] = [Math.round(root.clientWidth * ratio), Math.round(root.clientHeight * ratio)];
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      const style = getComputedStyle(root);
      const get = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
      colors = { wall: get('--ward', '#5a1532'), bed: get('--ward-bed', '#fdfdfb'), sheet: get('--ward-sheet', '#bfe6d6'), well: get('--ward-well', '#8ff0c6'), label: get('--ward-label', '#fff'), font: get('--font', 'sans-serif') };
      if (last) last();
    }
    new ResizeObserver(fit).observe(root);

    function text(value, x, y, size, color, room) {
      ctx.font = `700 ${Math.round(size)}px ${colors.font}`;
      const wide = ctx.measureText(value).width;
      if (wide > room) ctx.font = `700 ${Math.floor(size * room / wide)}px ${colors.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(value, x, y);
    }
    // Abgerundetes Rechteck, r: Halbmesser oben und unten. Ältere iPads kennen roundRect() nicht.
    function box(x, y, w, h, top, bottom = top) {
      ctx.beginPath();
      ctx.moveTo(x + top, y);
      ctx.arcTo(x + w, y, x + w, y + h, top);
      ctx.arcTo(x + w, y + h, x, y + h, bottom);
      ctx.arcTo(x, y + h, x, y, bottom);
      ctx.arcTo(x, y, x + w, y, top);
      ctx.closePath();
    }

    // Pflaster schräg auf der Decke
    function plaster(x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#f0b98a';
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = Math.max(1, size * 0.05);
      box(-size / 2, -size * 0.17, size, size * 0.34, size * 0.17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbe3cd';
      ctx.fillRect(-size * 0.16, -size * 0.17, size * 0.32, size * 0.34);
      ctx.restore();
    }

    function draw(show) {
      last = () => draw(show);
      if (!canvas.width || !colors) return;
      const { sim, data } = show;
      const [w, h] = [canvas.width, canvas.height];
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = colors.wall;
      ctx.fillRect(0, 0, w, h);
      if (since.show !== show.key) { since.clear(); since.show = show.key; }
      const healed = Klinik.healedBy(show);
      Galerie.places(data.robots.length, 0, 0, w, h, 0.3).forEach(({ x, y, size }, i) => {
        const { look, name } = data.robots[i];
        const well = healed.has(i);
        if (well && !since.has(i)) since.set(i, sim.t);
        const jump = well ? sim.t - since.get(i) : 0;
        if (!well) {
          // liegt im Bett, nur der Kopf schaut heraus
          ctx.fillStyle = colors.bed;
          ctx.strokeStyle = '#161616';
          ctx.lineWidth = Math.max(1.5, size * 0.02);
          box(x + size * 0.06, y + size * 0.1, size * 0.88, size * 0.86, size * 0.1);
          ctx.fill();
          ctx.stroke();
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, size, size * 0.62);
          ctx.clip();
          Robbi.figure(ctx, look, x + size / 2, y + size * 1.02, size * 0.62, { left: 4, right: 4, lean: 3 * Math.sin(sim.t * 1.4 + i) }, 0);
          ctx.restore();
          ctx.fillStyle = colors.sheet;
          box(x + size * 0.06, y + size * 0.56, size * 0.88, size * 0.4, 0, size * 0.1);
          ctx.fill();
          ctx.stroke();
          plaster(x + size * 0.68, y + size * 0.76, size * 0.3);
        } else {
          ctx.fillStyle = colors.well;
          box(x + size * 0.06, y + size * 0.1, size * 0.88, size * 0.86, size * 0.1);
          ctx.fill();
          const hop = jump < 2.4 ? Math.abs(Math.sin(jump * 5.2)) : 0;
          Robbi.figure(ctx, look, x + size / 2, y + size * 0.93, size * 0.46, { lift: hop * 0.45, left: jump < 2.4 ? 150 : 20, right: jump < 2.4 ? 150 : 20, nod: 0.5 + 0.5 * Math.sin(sim.t * 5 + i) }, sim.t * 0.5);
        }
        const doctor = healed.get(i);
        text(size > 150 * ratio ? name : name.split('-').pop(), x + size / 2, y + size * 1.06, Math.max(11 * ratio, size * 0.125), colors.label, size * 1.04);
        if (well) text(doctor === undefined ? 'geheilt' : `Dr. ${data.robots[doctor].name.split('-').pop()}`, x + size / 2, y + size * 1.19, Math.max(10 * ratio, size * 0.1), colors.well, size * 1.04);
      });
    }

    return { draw };
  }

  return { create };
})();
