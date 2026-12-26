/*
 * Zeichnet die Tanzfläche der Roboter-Disko: im Training den eigenen Roboter mit Vortänzerin, in der
 * Show alle zusammen, vorn die Gruppe im Rampenlicht. Alles hängt nur vom Schlag ab.
 */
window.Flaeche = (function () {
  'use strict';

  // Haltung während eines Schritts; p läuft von 0 bis 1
  function poseOf({ id, x0 }, p, beat) {
    const swing = Math.sin(p * Math.PI);
    const wave = Math.sin(p * Math.PI * 2);
    const nod = 0.5 + 0.5 * Math.cos(beat * Math.PI * 2);
    switch (id) {
      case 'links': return { lean: -7 * swing, step: -swing, left: 40 * swing + 8, right: 8, nod };
      case 'rechts': return { lean: 7 * swing, step: swing, left: 8, right: 40 * swing + 8, nod };
      case 'sprung': return { lift: swing, squat: p < 0.12 || p > 0.9 ? 0.5 : 0, left: 20 + 130 * swing, right: 20 + 130 * swing };
      case 'dreh': return { flip: Math.cos(p * Math.PI * 2), left: 70, right: 70, nod: 0 };
      case 'klatsch': { const open = Math.abs(Math.cos(p * Math.PI)); return { left: 192 - 60 * (1 - open), right: 192 - 60 * (1 - open), nod }; }
      case 'arme': return { left: 12 + 158 * Math.sqrt(swing), right: 12 + 158 * Math.sqrt(swing), nod };
      case 'hocke': return { squat: swing, left: 60 * swing + 8, right: 60 * swing + 8 };
      case 'winken': return { left: 8, right: 150 + 22 * Math.sin(p * Math.PI * 4), nod };
      case 'wackeln': return { lean: 11 * wave, squat: 0.25, left: 60 + 20 * wave, right: 60 - 20 * wave };
      case 'roboter': return p < 0.5 ? { left: 150, right: 60 } : { left: 60, right: 150 };
      case 'welle': return { left: 90 + 60 * wave, right: 90 - 60 * wave, lean: 5 * wave };
      default: return { nod: nod * 0.4 };
    }
  }

  // Ort und Haltung eines Tänzers bei diesem Schlag
  function stateAt(list, beat) {
    const item = Tanz.itemAt(list, beat);
    const p = Math.min(1, Math.max(0, (beat - item.from) / item.beats));
    const ease = p * p * (3 - 2 * p);
    return { item, x: item.x0 + (item.x1 - item.x0) * ease, pose: poseOf(item, p, beat) };
  }

  function create(root) {
    const canvas = Basis.el('canvas', { class: 'ring', role: 'img', 'aria-label': 'Die Tanzfläche' });
    const ctx = canvas.getContext('2d');
    root.append(canvas);
    let ratio = 1;
    let colors = null;
    let last = null;

    function fit() {
      ratio = Math.min(2.5, window.devicePixelRatio || 1);
      const [width, height] = [Math.round(root.clientWidth * ratio), Math.round(root.clientHeight * ratio)];
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      const style = getComputedStyle(root);
      const get = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
      colors = {
        wall: get('--wall-color', '#1c0f33'), tiles: [get('--tile-a', '#3a2466'), get('--tile-b', '#2b1a50')], glow: [get('--glow-1', '#ff4fa3'), get('--glow-2', '#35d0ff'), get('--glow-3', '#ffd43d'), get('--glow-4', '#8dff6a')],
        label: get('--label', '#fff'), halo: get('--halo', '#1c0f33'), font: get('--font', 'sans-serif'), dot: get('--dot', '#fff')
      };
      if (last) last();
    }
    new ResizeObserver(fit).observe(root);

    function text(value, x, y, size, color = colors.label) {
      ctx.font = `700 ${Math.round(size)}px ${colors.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.26;
      ctx.strokeStyle = colors.halo;
      ctx.strokeText(value, x, y);
      ctx.fillStyle = color;
      ctx.fillText(value, x, y);
    }

    // Kacheln in Fluchtperspektive; bei jedem Schlag leuchtet eine andere Reihe sanft auf
    function floor(beat, loud) {
      const [w, h] = [canvas.width, canvas.height];
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = colors.wall;
      ctx.fillRect(0, 0, w, h);
      const top = h * 0.4;
      const [rows, cols] = [6, 10];
      const yAt = r => top + (h - top) * Math.pow(r / rows, 1.45);
      const xAt = (c, y) => w / 2 + (c - cols / 2) * (w / cols) * (0.5 + 0.75 * (y - top) / (h - top)) * 1.5;
      const pulse = 1 - (beat % 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const [y0, y1] = [yAt(r), yAt(r + 1)];
          ctx.beginPath();
          ctx.moveTo(xAt(c, y0), y0);
          ctx.lineTo(xAt(c + 1, y0), y0);
          ctx.lineTo(xAt(c + 1, y1), y1);
          ctx.lineTo(xAt(c, y1), y1);
          ctx.closePath();
          ctx.globalAlpha = 1;
          ctx.fillStyle = colors.tiles[(r + c) % 2];
          ctx.fill();
          if ((r * 3 + c * 5 + Math.floor(beat)) % 7 === 0) {
            ctx.globalAlpha = (loud ? 0.5 : 0.22) * (0.55 + 0.45 * pulse);
            ctx.fillStyle = colors.glow[(r + c + Math.floor(beat)) % 4];
            ctx.fill();
          }
        }
      }
      // Lichtkegel von oben, im Refrain kräftiger
      colors.glow.forEach((color, i) => {
        const swing = Math.sin(beat * 0.4 + i * 1.7) * 0.22;
        const x = w * (0.14 + i * 0.24);
        ctx.globalAlpha = loud ? 0.2 : 0.09;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.01, 0);
        ctx.lineTo(x + w * 0.01, 0);
        ctx.lineTo(x + w * (swing + 0.1), h);
        ctx.lineTo(x + w * (swing - 0.1), h);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    // Acht Punkte zum Mitzählen
    function counter(beat, y, size) {
      for (let i = 0; i < 8; i++) {
        const on = Math.floor(beat) % 8 === i;
        const x = canvas.width / 2 + (i - 3.5) * size * 2.1;
        ctx.beginPath();
        ctx.arc(x, y, size * (on ? 0.82 : 0.6), 0, Math.PI * 2);
        ctx.globalAlpha = on ? 1 : 0.4;
        ctx.fillStyle = on ? colors.glow[i % 4 === 3 ? 0 : 2] : colors.dot;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (on) {
          ctx.font = `700 ${Math.round(size)}px ${colors.font}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#161616';
          ctx.fillText(String(i + 1), x, y + size * 0.05);
        }
      }
    }

    function draw(run, me, still) {
      last = () => draw(run, me, still);
      if (!canvas.width || !colors) return;
      const { task, lead } = run;
      const beat = still ? 0 : run.beat;
      const section = task.sections.find(s => beat >= s.from && beat < s.from + s.beats) || task.sections[task.sections.length - 1];
      floor(beat, section.loud);
      const [w, h] = [canvas.width, canvas.height];
      const size = Math.min(h * 0.27, w * 0.2);
      const y = h * 0.8;
      const dancers = lead ? [{ list: lead, ...task.guide, at: w * 0.28 }, { list: run.list, ...me, at: w * 0.72 }] : [{ list: run.list, ...me, at: w / 2 }];
      dancers.forEach(({ list, look, name, at }) => {
        const { x, pose } = stateAt(list, beat);
        Robbi.figure(ctx, look, at + x * size * (lead ? 0.42 : 0.75), y, size, still ? {} : pose, still ? 0 : beat * 0.5);
        text(name, at + x * size * (lead ? 0.42 : 0.75), y + size * 0.24, Math.max(12 * ratio, size * 0.19));
      });
      counter(beat, h * 0.07, Math.min(w * 0.026, h * 0.035));
      if (section.loud || section.light) text(section.light ? 'Rampenlicht!' : 'Refrain!', w / 2, h * 0.17, Math.min(w * 0.06, h * 0.075), colors.glow[2]);
    }

    function drawShow(show, rid) {
      const { sim, data } = show;
      last = () => drawShow(show, rid);
      if (!canvas.width || !colors) return;
      const [w, h] = [canvas.width, canvas.height];
      const beat = Math.min(sim.beats - 0.001, Math.max(0, sim.beat));
      const index = Math.max(0, sim.sections.findIndex(s => beat >= s.from && beat < s.from + s.beats));
      const section = sim.sections[index];
      const before = sim.sections[index - 1] || section;
      const mix = Math.min(1, (beat - section.from) / 1.5);
      floor(beat, section.loud);
      const n = data.robots.length;
      const perRow = Math.min(12, Math.max(4, Math.ceil(n / Math.ceil(n / 11))));
      const rows = Math.ceil(n / perRow);
      const home = i => {
        const r = Math.floor(i / perRow);
        const inRow = Math.min(perRow, n - r * perRow);
        const back = rows - 1 - r;
        return { x: w / 2 + (i % perRow - (inRow - 1) / 2) * w * 0.88 / perRow, y: h * (0.66 - back * 0.115), size: Math.min(h * 0.12, w * 0.6 / perRow) * (1 - back * 0.1) };
      };
      const front = (group, i) => {
        const list = sim.groups[group];
        const place = list.indexOf(i);
        const size = Math.min(h * (list.length === 1 ? 0.27 : 0.19), w * 0.56 / list.length);
        return { x: w / 2 + (place - (list.length - 1) / 2) * Math.min(w * 0.9 / list.length, size * 2.1), y: h * 0.92, size };
      };
      // Auf dem eigenen Gerät steht der eigene Roboter immer vorn, auch wenn am Beamer gerade andere dran sind.
      const me = rid ? data.robots.findIndex(robot => robot.rid === rid) : -1;
      const spot = (s, i) => {
        const group = s.group >= 0 ? sim.groups[s.group] : [];
        if (me >= 0 && !group.includes(me)) return i === me ? { x: w / 2, y: h * 0.93, size: h * 0.24 } : { ...home(i), glow: group.includes(i) };
        return group.includes(i) ? { ...front(s.group, i), lit: true } : home(i);
      };
      const cast = data.robots.map((robot, i) => {
        const [a, b] = [spot(before, i), spot(section, i)];
        const m = mix * mix * (3 - 2 * mix);
        const place = { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m, size: a.size + (b.size - a.size) * m, lit: b.lit, glow: b.glow };
        return { robot, i, place, ...stateAt(sim.dancers[i], beat) };
      }).sort((a, b) => a.place.y - b.place.y);
      cast.forEach(({ robot, place, x, pose }) => {
        const mine = robot.rid === rid;
        const at = place.x + x * place.size * 0.22;
        if (mine || place.glow) {
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = colors.glow[mine ? 2 : 1];
          ctx.beginPath();
          ctx.ellipse(at, place.y, place.size * 0.75, place.size * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        Robbi.figure(ctx, robot.look, at, place.y, place.size, sim.t <= 0 ? {} : pose, beat * 0.5);
        if (place.lit || mine) text(mine ? 'Du' : robot.name.split('-').pop(), at, place.y + place.size * 0.2, Math.max(11 * ratio, place.size * 0.21));
      });
      counter(beat, h * 0.06, Math.min(w * 0.018, h * 0.03));
    }

    return { canvas, draw, drawShow };
  }

  // Zeichen für die Bausteine
  const ICONS = {
    links: ['M20 12H5M11 6L5 12L11 18'], rechts: ['M4 12H19M13 6L19 12L13 18'], sprung: ['M12 19V7M6 12L12 6L18 12M4 22H20'], dreh: ['M19 12A7 7 0 1 1 15 5.700M15 2V6.500H19.500'],
    klatsch: ['M5 14L10 9M19 14L14 9M10 9V19M14 9V19M12 2V5M7 3L8.500 5.500M17 3L15.500 5.500'], arme: ['M12 20V12M12 12L5 4M12 12L19 4M9 20H15'], still: ['M9 5V19M15 5V19'],
    hocke: ['M12 4V9M12 9L6 14L10 21M12 9L18 14L14 21'], winken: ['M7 21V12M7 12L17 4M20 2L22 6M14 2L13 4'], wackeln: ['M12 3Q5 7 12 12T12 21M4 8L2 12L4 16M20 8L22 12L20 16'],
    roboter: ['M12 21V11M12 11H5V4M12 11H19V18'], welle: ['M2 13Q6 5 10 12T18 12Q20 9 22 8'], figa: ['M5 20L12 4L19 20M8 14H16'], figb: ['M7 4V20H13Q18 20 18 16T13 12H7M7 4H12Q16 4 16 8T12 12'],
    refrain: ['M4 9V15H8L14 20V4L8 9ZM17 8Q20 12 17 16'], licht: ['M9 3H15L20 20H4Z', 'M9 3L12 20L15 3'], sonst: ['M9 18V5L20 3V16', 'M9 18A3 3 0 1 1 6 15A3 3 0 0 1 9 18M20 16A3 3 0 1 1 17 13A3 3 0 0 1 20 16']
  };

  return { ICONS, create, stateAt };
})();
