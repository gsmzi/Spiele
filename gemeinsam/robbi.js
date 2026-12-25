/*
 * Aussehen der Roboter, von oben gesehen und auf eine Zeichenfläche (canvas) gemalt. Jedes Kind sucht
 * sich Farbe, Gesicht und Aufsatz aus und behält seinen Roboter über alle Roboter-Spiele hinweg.
 *
 * look: { c: Farbe, f: Gesicht, h: Aufsatz } mit den Nummern aus den Listen unten
 */
window.Robbi = (function () {
  'use strict';

  const COLORS = [
    ['#ff9068', 'Orange'], ['#6fcfff', 'Blau'], ['#ffd658', 'Gelb'], ['#93e283', 'Grün'], ['#d8a6ff', 'Lila'], ['#ffa8cf', 'Rosa'],
    ['#8fded3', 'Türkis'], ['#ff6b6b', 'Rot'], ['#c9d2da', 'Silber'], ['#c5e06a', 'Limette']
  ];
  const FACES = ['zwei Augen', 'ein Auge', 'drei Augen', 'Stielaugen', 'Visier', 'Bildschirm', 'müde', 'wütend'];
  const TOPS = ['nichts', 'Antenne', 'Propeller', 'Blaulicht', 'Krone', 'Ohren', 'Hörner', 'Blume', 'Stern', 'Schleife'];
  const LINE = '#161616';

  const isLook = look => Boolean(look) && [[look.c, COLORS], [look.f, FACES], [look.h, TOPS]].every(([n, list]) => Number.isInteger(n) && n >= 0 && n < list.length);
  const colorOf = look => COLORS[look.c][0];
  const roll = list => Math.floor(Math.random() * list.length);
  const random = () => ({ c: roll(COLORS), f: roll(FACES), h: 1 + roll(TOPS.slice(1)) });

  // ==================== MALEN ====================
  // Alle Formen in einem Feld von -50 bis 50, Blick nach oben
  function shape(ctx, fill, stroke, width, build) {
    ctx.beginPath();
    build(ctx);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  const round = (x, y, w, h, r) => ctx => {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const disc = (x, y, r) => ctx => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); };
  const lines = (...points) => ctx => points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));

  function eye(ctx, x, y, r, look = 0) {
    shape(ctx, '#fff', LINE, 3.5, disc(x, y, r));
    shape(ctx, LINE, null, 0, disc(x + look * r * 0.3, y - r * 0.3, r * 0.45));
  }
  const mouth = (ctx, ...points) => shape(ctx, null, LINE, 4, lines(...points));

  const PAINT_FACE = [
    ctx => { eye(ctx, -13, -14, 10); eye(ctx, 13, -14, 10); mouth(ctx, [-11, 17], [11, 17]); },
    ctx => { eye(ctx, 0, -11, 16); mouth(ctx, [-8, 20], [0, 16], [8, 20]); },
    ctx => { eye(ctx, -18, -9, 8); eye(ctx, 0, -18, 8); eye(ctx, 18, -9, 8); mouth(ctx, [-13, 14], [-6, 20], [0, 14], [6, 20], [13, 14]); },
    ctx => { eye(ctx, -16, -30, 10); eye(ctx, 16, -30, 10); mouth(ctx, [-13, 8], [-6, 15], [6, 15], [13, 8]); },
    ctx => {
      shape(ctx, '#fff', LINE, 3.5, round(-24, -23, 48, 18, 8));
      shape(ctx, LINE, null, 0, c => { disc(-10, -15, 4.5)(c); disc(10, -15, 4.5)(c); });
      mouth(ctx, [-13, 11], [13, 11]);
      mouth(ctx, [-13, 19], [13, 19]);
    },
    ctx => {
      shape(ctx, LINE, null, 0, round(-25, -25, 50, 40, 6));
      shape(ctx, null, '#7dffb0', 4, c => { lines([-14, -14], [-14, -6])(c); lines([14, -14], [14, -6])(c); lines([-12, 5], [-5, 9], [5, 9], [12, 5])(c); });
    },
    ctx => { eye(ctx, -13, -12, 10); eye(ctx, 13, -12, 10); shape(ctx, LINE, null, 0, c => { c.rect(-24, -24, 22, 11); c.rect(2, -24, 22, 11); }); mouth(ctx, [-5, 18], [5, 18]); },
    ctx => { eye(ctx, -13, -12, 10, 0.6); eye(ctx, 13, -12, 10, -0.6); shape(ctx, null, LINE, 5, c => { lines([-25, -27], [-4, -18])(c); lines([25, -27], [4, -18])(c); }); mouth(ctx, [-12, 20], [-6, 14], [6, 14], [12, 20]); }
  ];

  // time in Sekunden, damit sich Propeller und Blaulicht bewegen
  const PAINT_TOP = [
    () => {},
    ctx => { mouth(ctx, [0, 26], [0, 45]); shape(ctx, '#e5383b', LINE, 3, disc(0, 47, 6)); },
    (ctx, time) => {
      ctx.save();
      ctx.translate(0, 27);
      ctx.rotate(time * 9);
      shape(ctx, '#fff', LINE, 3, c => { c.ellipse(-13, 0, 13, 5, 0, 0, Math.PI * 2); c.moveTo(26, 0); c.ellipse(13, 0, 13, 5, 0, 0, Math.PI * 2); });
      ctx.restore();
      shape(ctx, LINE, null, 0, disc(0, 27, 4));
    },
    (ctx, time) => shape(ctx, Math.floor(time * 4) % 2 ? '#2f7de1' : '#9cd0ff', LINE, 3, round(-10, 22, 20, 12, 4)),
    ctx => shape(ctx, '#ffcf24', LINE, 3, c => { lines([-18, 38], [-18, 22], [-9, 30], [0, 20], [9, 30], [18, 22], [18, 38])(c); c.closePath(); }),
    ctx => shape(ctx, null, null, 0, () => { [-1, 1].forEach(s => shape(ctx, '#fff', LINE, 3, c => { lines([s * 14, -34], [s * 34, -48], [s * 32, -22])(c); c.closePath(); })); }),
    ctx => [-1, 1].forEach(s => shape(ctx, '#fff', LINE, 3, c => { c.moveTo(s * 22, -30); c.quadraticCurveTo(s * 42, -34, s * 36, -52); c.quadraticCurveTo(s * 28, -40, s * 12, -36); c.closePath(); })),
    ctx => {
      for (let i = 0; i < 5; i++) shape(ctx, '#fff', LINE, 2.5, disc(Math.cos(i * 1.257) * 8, 29 + Math.sin(i * 1.257) * 8, 6));
      shape(ctx, '#ffcf24', LINE, 2.5, disc(0, 29, 5));
    },
    ctx => shape(ctx, '#ffcf24', LINE, 3, c => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14; const a = i * Math.PI / 5 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, 29 + Math.sin(a) * r); } c.closePath(); }),
    ctx => {
      shape(ctx, '#e5383b', LINE, 3, c => { lines([0, 29], [-18, 20], [-18, 38])(c); c.closePath(); lines([0, 29], [18, 20], [18, 38])(c); c.closePath(); });
      shape(ctx, '#e5383b', LINE, 3, disc(0, 29, 5));
    }
  ];

  /*
   * Einen Roboter malen. angle in Grad, 0 heißt Blick nach rechts; radius in Bildpunkten.
   * options: { time, wheels: Weg für die Ketten, shovel: mit Schaufel vorn, mark: heller Ring darum }
   */
  function draw(ctx, look, x, y, angle, radius, { time = 0, wheels = 0, shovel = false, mark = null } = {}) {
    ctx.save();
    ctx.translate(x, y);
    if (mark) {
      shape(ctx, null, mark, Math.max(3, radius * 0.16), disc(0, 0, radius * 1.28));
    }
    ctx.rotate((angle + 90) * Math.PI / 180);
    ctx.scale(radius / 50, radius / 50);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (shovel) shape(ctx, '#e9e7df', LINE, 3.5, c => { lines([-34, -36], [-40, -50], [40, -50], [34, -36])(c); c.closePath(); });
    // Ketten, deren Glieder mit dem Weg wandern
    [-1, 1].forEach(side => {
      shape(ctx, LINE, null, 0, round(side < 0 ? -46 : 30, -34, 16, 68, 5));
      const shift = ((wheels * 22) % 13 + 13) % 13;
      shape(ctx, null, '#5c5c5c', 2.5, c => { for (let i = -30 + shift; i < 32; i += 13) lines([side * 44, i], [side * 34, i])(c); });
    });
    shape(ctx, colorOf(look), LINE, 4.5, round(-34, -38, 68, 78, 17));
    PAINT_FACE[look.f](ctx);
    PAINT_TOP[look.h](ctx, time);
    ctx.restore();
  }

  // ==================== EINZELBILD ====================
  // Steht still und schaut nach oben, zum Beispiel neben dem Namen
  const PORTRAIT = 160;
  function portrait(look, attrs = {}) {
    const canvas = Basis.el('canvas', { class: 'robbi', width: PORTRAIT, height: PORTRAIT, 'aria-hidden': 'true', ...attrs });
    draw(canvas.getContext('2d'), look, PORTRAIT / 2, PORTRAIT * 0.5, -90, PORTRAIT * 0.44, {});
    return canvas;
  }

  // ==================== AUSSUCHEN ====================
  /*
   * Auswahl von Farbe, Gesicht und Aufsatz, mit großem Bild. onChange(look) meldet jede Änderung.
   */
  function createChooser(root, { onChange }) {
    const { el } = Basis;
    let look = random();
    const stage = el('div', { class: 'robbi-stage' });
    const rows = [['c', 'Farbe', COLORS.map(c => c[1])], ['f', 'Gesicht', FACES], ['h', 'Aufsatz', TOPS]].map(([key, title, names]) => {
      const buttons = names.map((name, i) => el('button', { type: 'button', class: 'robbi-choice', title: name, 'aria-label': `${title}: ${name}`, onclick: () => set({ ...look, [key]: i }) }));
      return { key, buttons, node: el('div', { class: 'robbi-row', role: 'group', 'aria-label': title }, ...buttons) };
    });
    const dice = el('button', { type: 'button', class: 'btn', onclick: () => set(random()) }, 'Zufällig');
    root.replaceChildren(stage, ...rows.map(row => row.node), dice);

    function render() {
      stage.replaceChildren(portrait(look));
      rows.forEach(({ key, buttons }) => buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(look[key] === i));
        if (key === 'c') button.style.background = COLORS[i][0];
        else button.replaceChildren(portrait({ ...look, [key]: i }));
      }));
    }
    function set(next) {
      look = next;
      render();
      onChange(look);
    }
    render();
    return { load(next) { look = next; render(); }, get look() { return look; } };
  }

  return { COLORS, FACES, TOPS, isLook, colorOf, random, draw, portrait, createChooser };
})();
