/*
 * Zeichnet den Ring von „Robo-Sumo“ mit allem darin, auf dem Beamer und auf den iPads.
 *
 *   draw(sim, { cast, me, stars, still })
 *   cast   [{ name, look }] in der Reihenfolge von sim.bots; look: Aussehen (robbi.js) oder Name einer Figur
 *   me     eigener Roboter, bekommt einen hellen Ring; -1: keiner
 *   stars  Sterne einer Trainingsaufgabe
 *   still  Standbild, zum Beispiel vor dem Start
 */
window.Ring = (function () {
  'use strict';

  const LINE = '#161616';
  const EFFECT_S = 0.55;
  const FALL_S = 0.6;
  const MARGIN = 1.9;

  // Trainingsfiguren mit festem Aussehen
  const FIGURES = {
    berta: { c: 4, f: 6, h: 9 },
    kalle: { c: 6, f: 2, h: 2 },
    rosi: { c: 7, f: 7, h: 6 },
    mia: { c: 8, f: 4, h: 4 },
    brocken: { c: 8, f: 6, h: 0 },
    koloss: { c: 7, f: 5, h: 6 }
  };
  const lookOf = look => (typeof look === 'string' ? FIGURES[look] : look);
  const shortName = name => name.split('-').pop();

  function create(root) {
    const canvas = Basis.el('canvas', { class: 'ring', role: 'img', 'aria-label': 'Der Ring von oben' });
    const ctx = canvas.getContext('2d');
    root.append(canvas);
    let ratio = 1;
    let colors = {};
    let effects = [];
    let seen = null;          // letzter gezeichneter Zustand, für neue Ereignisse
    let last = null;

    function readColors() {
      const style = getComputedStyle(root);
      const get = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
      colors = {
        floor: get('--ring', '#fff3dc'), line: get('--ring-line', '#ffffff'), edge: get('--ring-edge', '#7a2410'),
        grid: get('--ring-grid', 'rgba(0, 0, 0, 0.06)'), label: get('--ring-label', '#161616'), halo: get('--ring-halo', '#fff3dc'),
        star: get('--ring-star', '#ffcf24'), font: get('--font', 'sans-serif'), mark: get('--ring-mark', '#ffffff')
      };
    }

    function fit() {
      ratio = Math.min(2.5, window.devicePixelRatio || 1);
      const [width, height] = [Math.round(root.clientWidth * ratio), Math.round(root.clientHeight * ratio)];
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      readColors();
      if (last) draw(...last);
    }
    new ResizeObserver(fit).observe(root);

    const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); };

    function text(value, x, y, size, color, halo) {
      ctx.font = `700 ${Math.round(size)}px ${colors.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (halo) {
        ctx.strokeStyle = halo;
        ctx.lineWidth = size * 0.28;
        ctx.lineJoin = 'round';
        ctx.strokeText(value, x, y);
      }
      ctx.fillStyle = color;
      ctx.fillText(value, x, y);
    }

    function starShape(x, y, r, points, inner) {
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const [far, a] = [i % 2 ? r * inner : r, i * Math.PI / points - Math.PI / 2];
        ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * far, y + Math.sin(a) * far);
      }
      ctx.closePath();
    }

    function bubble(value, x, y, size) {
      ctx.font = `700 ${Math.round(size)}px ${colors.font}`;
      const w = ctx.measureText(value).width + size;
      const h = size * 1.6;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - h);
      ctx.lineTo(x + w / 2, y - h);
      ctx.lineTo(x + w / 2, y);
      ctx.lineTo(x + size * 0.35, y);
      ctx.lineTo(x, y + size * 0.45);
      ctx.lineTo(x - size * 0.35, y);
      ctx.lineTo(x - w / 2, y);
      ctx.closePath();
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = LINE;
      ctx.lineWidth = Math.max(1.5, size * 0.12);
      ctx.fill();
      ctx.stroke();
      text(value, x, y - h / 2 + size * 0.05, size, LINE);
    }

    function crate(x, y, r) {
      ctx.fillStyle = '#c98b4a';
      ctx.strokeStyle = LINE;
      ctx.lineWidth = Math.max(2, r * 0.12);
      ctx.beginPath();
      ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - r * 0.85, y - r * 0.3);
      ctx.lineTo(x + r * 0.85, y - r * 0.3);
      ctx.moveTo(x - r * 0.85, y + r * 0.3);
      ctx.lineTo(x + r * 0.85, y + r * 0.3);
      ctx.stroke();
    }

    function draw(sim, { cast, me = -1, stars = [], events = sim.events, still = false } = {}) {
      last = [sim, { cast, me, stars, events: [], still }];
      if (!canvas.width) return;
      if (!colors.floor) readColors();
      const [w, h] = [canvas.width, canvas.height];
      const full = sim.full || (sim.full = sim.radius);          // Der Ausschnitt bleibt, auch wenn der Ring schrumpft.
      const scale = Math.min(w, h) / 2 / (full + MARGIN);
      const [cx, cy] = [w / 2, h / 2];
      const px = x => cx + x * scale;
      const py = y => cy + y * scale;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (seen !== sim) {
        effects = [];
        seen = sim;
      }

      // Ring: Podest, Boden, Randlinie
      circle(cx, cy + scale * 0.5, (sim.radius + 0.25) * scale);
      ctx.fillStyle = colors.edge;
      ctx.fill();
      circle(cx, cy, (sim.radius + 0.1) * scale);
      ctx.fillStyle = colors.line;
      ctx.fill();
      ctx.strokeStyle = colors.edge;
      ctx.lineWidth = Math.max(1.5, scale * 0.12);
      ctx.stroke();
      circle(cx, cy, (sim.radius - Arena.LINE) * scale);
      ctx.fillStyle = colors.floor;
      ctx.fill();
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = Math.max(1, scale * 0.12);
      for (let r = 3; r < sim.radius - 1; r += 3) {
        circle(cx, cy, r * scale);
        ctx.stroke();
      }

      stars.filter(star => !star.taken).forEach(star => {
        starShape(px(star.x), py(star.y), scale * 0.85, 5, 0.45);
        ctx.fillStyle = colors.star;
        ctx.strokeStyle = LINE;
        ctx.lineWidth = Math.max(1.5, scale * 0.1);
        ctx.fill();
        ctx.stroke();
      });

      const many = sim.bots.length > 10;
      const label = Math.max(10 * ratio, Math.min(scale * (many ? 0.62 : 0.8), 26 * ratio));
      const time = still ? 0 : sim.t;
      sim.bots.forEach((bot, i) => {
        const { look, name } = cast[i];
        const since = bot.out ? sim.t - (bot.until - Arena.BACK_S) : 0;
        if (bot.out && (since > FALL_S || !Number.isFinite(since))) return;
        const size = bot.r * scale * (bot.out ? 1 - 0.75 * since / FALL_S : 1);
        ctx.globalAlpha = bot.out ? 1 - since / FALL_S : 1;
        if (look === 'kiste') crate(px(bot.x), py(bot.y), size);
        else {
          Robbi.draw(ctx, lookOf(look), px(bot.x), py(bot.y), bot.a + (bot.out ? since * 600 : 0), size, {
            time, wheels: bot.drive >= 0 ? -bot.stats.way : bot.stats.way, shovel: true, mark: i === me ? colors.mark : null
          });
        }
        ctx.globalAlpha = 1;
      });
      // Namen und Rufe über allen Robotern
      sim.bots.forEach((bot, i) => {
        if (bot.out || cast[i].look === 'kiste') return;
        const [x, y] = [px(bot.x), py(bot.y)];
        const name = typeof cast[i].look === 'string' ? cast[i].name : shortName(cast[i].name);
        if (!still || sim.bots.length > 1) text(i === me ? 'Du' : name, x, y + bot.r * scale * 1.12 + label * 0.62, label, colors.label, colors.halo);
        if (bot.say !== null && sim.t < bot.sayUntil) bubble(Arena.CALLS[bot.say][1], x, y - bot.r * scale * 1.15, label * 1.05);
      });

      events.forEach(e => {
        if (e.type === 'rums') effects.push({ ...e, at: sim.t });
        if (e.type === 'treffer') effects.push({ ...e, at: sim.t, big: true });
        if (e.type === 'stern') effects.push({ ...e, at: sim.t, gold: true });
      });
      effects = effects.filter(e => sim.t - e.at < EFFECT_S).slice(-24);
      effects.forEach(e => {
        const age = (sim.t - e.at) / EFFECT_S;
        starShape(px(e.x), py(e.y), scale * (e.big ? 1.5 : 1) * (0.5 + age * 0.9), 8, 0.55);
        ctx.globalAlpha = 1 - age;
        ctx.fillStyle = e.gold || e.big ? colors.star : '#fff';
        ctx.strokeStyle = LINE;
        ctx.lineWidth = Math.max(1.5, scale * 0.1);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
    }

    return { canvas, draw, refresh: fit };
  }

  // Zeichen für die Bausteine, passend zu Arena.WHEN und Arena.DO
  const ICONS = {
    rand: ['M3 20A17 17 0 0 1 21 5', 'M8 9L16 17M16 9V17H8'],
    gegner: ['M4 12H8M4 7L8 9M4 17L8 15', 'M12 6H20V18H12Z'],
    stoss: ['M12 3V8M4 6L8 10M20 6L16 10M3 14H8M21 14H16', 'M9 13H15V20H9Z'],
    takt: ['M12 4A8 8 0 1 1 11.900 4', 'M12 8V12L15 14'],
    start: ['M6 4V21M6 5H18L15 9L18 13H6'],
    sonst: ['M5 12A7 7 0 1 1 8 17.500M5 12L3 8.500M5 12L8.500 10.500'],
    vor: ['M12 20V5M6 11L12 4L18 11'],
    rueck: ['M12 4V19M6 13L12 20L18 13'],
    links: ['M17 20V12Q17 8 12 8H5M9 4L5 8L9 12'],
    rechts: ['M7 20V12Q7 8 12 8H19M15 4L19 8L15 12'],
    bogenl: ['M18 20Q18 7 7 6M11 2L6 6L11 10'],
    bogenr: ['M6 20Q6 7 17 6M13 2L18 6L13 10'],
    warten: ['M9 5V19M15 5V19'],
    ruf: ['M4 5H20V15H12L8 19V15H4Z'],
    zufall: ['M5 5H19V19H5Z', 'M9 9H9.100M15 15H15.100M15 9H15.100M9 15H9.100']
  };

  return { FIGURES, ICONS, create, lookOf, shortName };
})();
