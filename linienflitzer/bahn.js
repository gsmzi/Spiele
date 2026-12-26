/*
 * Zeichnet die Bahn von oben: im Training den eigenen Roboter mit seiner Spur, im Rennen alle zusammen.
 * Ist die Strecke für den Bildschirm zu groß, folgt die Kamera dem eigenen Roboter.
 */
window.Bahn = (function () {
  'use strict';

  const OWN = 13;                 // so viele Bildpunkte soll der eigene Roboter mindestens als Halbmesser haben
  const HOLD_MS = 130;            // so lange bleibt eine Regel mindestens hervorgehoben

  function create(root) {
    const canvas = Basis.el('canvas', { class: 'ring', role: 'img', 'aria-label': 'Die Strecke von oben' });
    const ctx = canvas.getContext('2d');
    root.append(canvas);
    let ratio = 1;
    let colors = null;
    let last = null;
    let layer = null;             // vorgezeichnete Bahn: { key, canvas }
    let trail = null;             // Spur im Training: { run, canvas, x, y }
    let dark = null;
    let notes = [];               // Rundenzeiten, kurz neben dem Roboter: { who, text, until }

    function fit() {
      ratio = Math.min(2, window.devicePixelRatio || 1);
      const [width, height] = [Math.round(root.clientWidth * ratio), Math.round(root.clientHeight * ratio)];
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      const style = getComputedStyle(root);
      const get = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
      colors = {
        floor: get('--floor', '#eef0e6'), grid: get('--floor-grid', 'rgba(0, 60, 50, 0.08)'), line: get('--track', '#161616'), rot: get('--mark-red', '#e5342b'), blau: get('--mark-blue', '#1f6fe5'),
        label: get('--floor-label', '#161616'), halo: get('--floor-halo', '#eef0e6'), slow: get('--trail-slow', '#2a8fd8'), fast: get('--trail-fast', '#ff7a1a'), me: get('--floor-me', '#ffc400'), font: get('--font', 'sans-serif')
      };
      layer = null;
      if (last) last();
    }
    new ResizeObserver(fit).observe(root);

    const sheet = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.ceil(width), height: Math.ceil(height) });

    // Linie, Marken und Startlinie ändern sich während der Fahrt nicht.
    function layerFor(line, scale, withStart) {
      const key = [line.length, line.width, line.points[0][0], scale, withStart].join();
      if (layer && layer.key === key) return layer.canvas;
      const paper = sheet(line.width * scale, line.height * scale);
      const p = paper.getContext('2d');
      p.lineCap = p.lineJoin = 'round';
      p.lineWidth = Strecken.WIDTH * scale;
      p.strokeStyle = colors.line;
      const { points, count, gaps } = line;
      p.beginPath();
      let pen = false;
      for (let i = 0; i <= count; i++) {
        const k = i % count;
        if (gaps[k]) pen = false;
        else {
          p[pen ? 'lineTo' : 'moveTo'](points[k][0] * scale, points[k][1] * scale);
          pen = true;
        }
      }
      p.stroke();
      p.lineCap = 'butt';
      line.spots.forEach(({ at, color }) => {
        p.strokeStyle = colors[color];
        p.beginPath();
        for (let d = -5; d <= 5; d++) { const [x, y] = points[(at + d + count) % count]; p[d === -5 ? 'moveTo' : 'lineTo'](x * scale, y * scale); }
        p.stroke();
      });
      if (withStart) {
        const [x, y] = points[0];
        const [hx, hy] = line.along(0);
        p.save();
        p.translate(x * scale, y * scale);
        p.rotate(Math.atan2(hy, hx));
        const q = scale * 0.4;
        for (let a = 0; a < 2; a++) {
          for (let b = -4; b < 4; b++) {
            p.fillStyle = (a + b) % 2 ? '#161616' : '#fff';
            p.fillRect((a - 1) * q, b * q, q + 0.5, q + 0.5);
          }
        }
        p.restore();
      }
      layer = { key, canvas: paper };
      return paper;
    }

    // Maßstab und Ausschnitt; focus: Punkt, dem die Kamera folgt, wenn nicht alles aufs Bild passt
    function viewOf(line, focus) {
      const [w, h] = [canvas.width, canvas.height];
      const whole = Math.min(w / line.width, h / line.height);
      const scale = focus ? Math.max(whole, OWN * ratio) : whole;
      const offset = (size, room, at) => (size * scale <= room ? (room - size * scale) / 2 : Math.max(room - size * scale, Math.min(0, room / 2 - at * scale)));
      return { scale, left: offset(line.width, w, focus ? focus.x : 0), top: offset(line.height, h, focus ? focus.y : 0) };
    }

    function ground(line, { scale, left, top }, withStart) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.floor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = Math.max(1, ratio);
      ctx.beginPath();
      const size = 4 * scale;
      for (let x = ((left % size) + size) % size; x < canvas.width; x += size) { ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); }
      for (let y = ((top % size) + size) % size; y < canvas.height; y += size) { ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); }
      ctx.stroke();
      ctx.drawImage(layerFor(line, scale, withStart), left, top);
    }

    function text(value, x, y, size, color = colors.label, halo = colors.halo) {
      ctx.font = `700 ${Math.round(size)}px ${colors.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.3;
      ctx.strokeStyle = halo;
      ctx.strokeText(value, x, y);
      ctx.fillStyle = color;
      ctx.fillText(value, x, y);
    }

    // Zwischenton zweier Farben #rrggbb. Ältere iPads kennen color-mix() in Zeichenflächen nicht.
    function mix(a, b, t) {
      const part = (color, i) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
      return `rgb(${[0, 1, 2].map(i => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t)).join()})`;
    }

    // Die Spur zeigt mit ihrer Farbe das Tempo. Sie bleibt liegen, bis die nächste Fahrt beginnt.
    function trace(run, scale, still) {
      const { bot, sim } = run;
      const size = [sim.line.width, sim.line.height, scale].join();
      if (!trail || trail.size !== size || (trail.run !== run && !still)) {
        trail = { run, size, canvas: sheet(sim.line.width * scale, sim.line.height * scale), x: bot.x, y: bot.y };
      }
      if (still || trail.run !== run) return;
      const t = trail.canvas.getContext('2d');
      const far = Math.abs(bot.x - trail.x) + Math.abs(bot.y - trail.y);
      if (far > 0.12 && far < 2.5) {
        t.strokeStyle = mix(colors.slow, colors.fast, Math.min(1, Math.max(0, (bot.vl + bot.vr) / 2 / Fahrt.TOP)));
        t.lineWidth = Math.max(2, scale * 0.22);
        t.lineCap = 'round';
        t.beginPath();
        t.moveTo(trail.x * scale, trail.y * scale);
        t.lineTo(bot.x * scale, bot.y * scale);
        t.stroke();
      }
      if (far > 0.12) Object.assign(trail, { x: bot.x, y: bot.y });
    }

    // Vier Lämpchen vorn: gelb heißt, dieses Auge sieht die Linie
    function eyes(bot, x, y, scale) {
      [-Fahrt.EYES.far, -Fahrt.EYES.near, Fahrt.EYES.near, Fahrt.EYES.far].forEach((side, k) => {
        const on = bot.eyes & [4, 1, 2, 8][k];
        ctx.beginPath();
        ctx.arc(x + (bot.hx * 1.12 - bot.hy * side) * scale, y + (bot.hy * 1.12 + bot.hx * side) * scale, scale * 0.17, 0, Math.PI * 2);
        ctx.fillStyle = on ? '#ffd400' : '#fff';
        ctx.strokeStyle = '#161616';
        ctx.lineWidth = Math.max(1, scale * 0.07);
        ctx.fill();
        ctx.stroke();
      });
    }

    function robot(bot, look, view, big = 1, own = false) {
      const { scale, left, top } = view;
      const [x, y] = [left + bot.x * scale, top + bot.y * scale];
      ctx.globalAlpha = bot.tow > 0 ? 0.35 + 0.35 * Math.abs(Math.sin(bot.tow * 6)) : 1;
      Robbi.draw(ctx, look, x, y, Math.atan2(bot.hy, bot.hx) * 180 / Math.PI, scale * big, { wheels: bot.best * 0.5, mark: own ? colors.me : null });
      ctx.globalAlpha = 1;
      return [x, y];
    }

    function draw(run, me, still) {
      last = () => draw(run, me, still);
      if (!canvas.width || !colors) return;
      const { sim, bot } = run;
      const view = viewOf(sim.line, bot);
      trace(run, view.scale, still);
      ground(sim.line, view, true);
      ctx.drawImage(trail.canvas, view.left, view.top);
      const [x, y] = robot(bot, me.look, view);
      eyes(bot, x, y, view.scale);
      if (bot.gas !== 100) text(`Gas ${bot.gas} %`, x, y - view.scale * 2, Math.max(12 * ratio, view.scale * 0.95));
    }

    // Nachts sieht man nur, was die Scheinwerfer treffen.
    function night(sim, view) {
      const [w, h] = [canvas.width, canvas.height];
      if (!dark || dark.width !== w || dark.height !== h) dark = sheet(w, h);
      const d = dark.getContext('2d');
      d.globalCompositeOperation = 'source-over';
      d.clearRect(0, 0, w, h);
      d.fillStyle = 'rgba(6, 10, 24, 0.94)';
      d.fillRect(0, 0, w, h);
      d.globalCompositeOperation = 'destination-out';
      const { scale, left, top } = view;
      sim.bots.forEach(({ x, y, hx, hy }) => {
        const [cx, cy, r] = [left + x * scale, top + y * scale, scale * 7];
        const glow = d.createRadialGradient(cx, cy, scale * 0.6, cx, cy, r);
        glow.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        d.fillStyle = glow;
        const a = Math.atan2(hy, hx);
        d.beginPath();
        d.moveTo(cx - hx * scale, cy - hy * scale);
        d.arc(cx, cy, r, a - 0.5, a + 0.5);
        d.closePath();
        d.fill();
        d.beginPath();
        d.arc(cx, cy, scale * 1.5, 0, Math.PI * 2);
        d.fill();
      });
      ctx.drawImage(dark, 0, 0);
    }

    function drawShow(show, rid, events = []) {
      const { sim, data } = show;
      last = () => drawShow(show, rid);
      if (!canvas.width || !colors) return;
      const me = rid ? data.robots.findIndex(r => r.rid === rid) : -1;
      const now = performance.now();
      if (sim.t <= 0) notes = [];
      events.filter(e => e.type === 'runde').forEach(({ who, seconds }) => { notes = [...notes.filter(n => n.who !== who), { who, text: `${seconds.toFixed(1).replace('.', ',')} s`, until: now + 2600 }]; });
      notes = notes.filter(n => n.until > now);
      const view = viewOf(sim.line, me >= 0 ? sim.bots[me] : null);
      ground(sim.line, view, false);
      if (data.night) night(sim, view);
      const big = me >= 0 ? 1 : 1.6;         // Am Beamer größer, damit jeder seinen erkennt
      const [label, halo] = data.night ? ['#fff', '#0a1020'] : [colors.label, colors.halo];
      sim.bots.forEach((bot, i) => { if (i !== me) robot(bot, data.robots[i].look, view, big); });
      if (me >= 0) {
        const [x, y] = robot(sim.bots[me], data.robots[me].look, view, 1.1, true);
        eyes(sim.bots[me], x, y, view.scale);
      }
      const size = Math.max(12 * ratio, view.scale * 1.15);
      notes.forEach(({ who, text: note }) => {
        const [x, y] = [view.left + sim.bots[who].x * view.scale, view.top + sim.bots[who].y * view.scale];
        const above = y > size * 5;
        text(data.robots[who].name.split('-').pop(), x, y + (above ? -2.9 : 2) * view.scale * big, size, label, halo);
        text(note, x, y + (above ? -1.85 : 3.05) * view.scale * big, size, label, halo);
      });
    }

    // Beim Folgen der Linie wechseln die Regeln sehr schnell: Jede bleibt einen Moment sichtbar.
    let [shown, since] = [[-1, -1], 0];
    function active(bot) {
      const next = bot && bot.rule >= 0 && !(bot.tow > 0) ? [bot.rule, bot.at || 0] : [-1, -1];
      const now = performance.now();
      if (next.join() !== shown.join() && now - since > HOLD_MS) [shown, since] = [next, now];
      return shown;
    }

    return { canvas, draw, drawShow, active };
  }

  // Zeichen für die Bausteine: Augen mit Punkt sehen die Linie.
  const eye = (x, on, r = 3.6) => `M${x - r} 12A${r} ${r} 0 1 0 ${x + r} 12A${r} ${r} 0 1 0 ${x - r} 12${on ? `M${x} 12H${x + 0.1}` : ''}`;
  const small = on => [0, 1, 2, 3].map(k => eye(3 + k * 6, k === on, 1.900));
  const flag = ['M6 21V4H19L15 8.500L19 13H6'];
  const ICONS = {
    links: [eye(6.500, true), eye(17.500, false)], rechts: [eye(6.500, false), eye(17.500, true)], mitte: [eye(6.500, true), eye(17.500, true)], weg: [eye(6.500, false), eye(17.500, false)],
    weitlinks: small(0), weitrechts: small(3), rot: flag, blau: flag, sonst: ['M5 12A7 7 0 1 1 8 17.500M5 12L3 8.500M5 12L8.500 10.500'],
    gerade: ['M12 20V5M6 11L12 4L18 11'], nachlinks: ['M18 20Q18 7 7 6M11 2L6 6L11 10'], nachrechts: ['M6 20Q6 7 17 6M13 2L18 6L13 10'], suchen: ['M10.500 4A6.500 6.500 0 1 0 10.600 4M15.500 15.500L21 21'],
    gas: ['M4.500 18A8.500 8.500 0 1 1 19.500 18M12 14L16 8'], halt: ['M9 5V19M15 5V19']
  };

  return { ICONS, create };
})();
