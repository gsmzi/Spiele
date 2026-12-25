/*
 * Der Weltraum auf dem großen Bildschirm: ein Schiff pro Team in eigener Bahn oder ein großes für alle.
 * render(data) gleicht das Bild an den Stand an, Bewegungen dazwischen macht der Browser. So reichen
 * auch am Fernseher wenige Nachrichten.
 *
 *   data.together, data.sectors, data.lobby
 *   data.ships: [{ name, color, wins, phase, sector, x (0 bis 1), hull, note: { n, kind, text }, quiet,
 *                  place, time, windows: [{ name, state, left, limit, n }] }]
 */
window.Buehne = (function () {
  'use strict';

  const { el } = Basis;
  const NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs = {}, ...children) {
    const node = document.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  }
  const path = (d, cls) => svg('path', { d, class: cls });

  const HULL_PATH = 'M62 60Q84 26 170 22H470Q640 34 724 128Q640 222 470 234H170Q84 230 62 196Z';
  let shipCount = 0;

  // ==================== SCHIFF ====================
  function windowNode(x, y, r) {
    return svg('g', { class: 'window', transform: `translate(${x} ${y})` },
      svg('circle', { r: r + 8, class: 'window-frame' }),
      svg('circle', { r, class: 'window-pane' }),
      svg('g', { class: 'person', transform: `scale(${r / 26})` },
        svg('circle', { cy: -6, r: 8 }), path('M-16 19Q0 -4 16 19Q0 27 -16 19Z')));
  }

  function windowNodes(count) {
    const perRow = count <= 6 ? count : Math.ceil(count / 2);
    const gap = Math.min(92, 440 / Math.max(1, perRow));
    const r = Math.min(27, gap * 0.36);
    return Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / perRow);
      const y = count <= 6 ? 110 : 82 + row * 76;
      return windowNode(158 + (i % perRow) * gap, y, count <= 6 ? r : Math.min(r, 25));
    });
  }

  function shipNode() {
    const clip = `rumpf-${++shipCount}`;
    const windows = svg('g', { class: 'windows' });
    const patches = [[250, 176, -14], [430, 190, 9], [330, 48, 7], [505, 66, -12]].map(([x, y, turn], i) =>
      svg('g', { class: `patch patch-${i + 1}`, transform: `translate(${x} ${y}) rotate(${turn})` },
        svg('rect', { x: -46, y: -16, width: 92, height: 32, rx: 5 }), path('M-14 -16V16M14 -16V16')));
    const node = svg('svg', { viewBox: '-130 -62 880 380', class: 'ship', 'aria-hidden': 'true' },
      svg('g', { class: 'smoke' }, svg('circle', { cx: 40, cy: 20, r: 26 }), svg('circle', { cx: -10, cy: -6, r: 34 }), svg('circle', { cx: -66, cy: -22, r: 22 })),
      svg('g', { class: 'flame' },
        path('M60 78L-70 40 -28 96 -120 118 -30 142 -84 206 60 176Z', 'flame-outer'), path('M60 98L-20 84 2 112 -48 126 2 138 -16 164 60 156Z', 'flame-inner')),
      path('M150 50L112 -52H196L262 38Z', 'fin'), path('M150 206L112 300H196L262 216Z', 'fin fin-low'),
      svg('clipPath', { id: clip }, path(HULL_PATH)),
      path(HULL_PATH, 'hull'),
      svg('g', { 'clip-path': `url(#${clip})` },
        svg('rect', { x: 40, y: 150, width: 720, height: 120, class: 'hull-shade' }),
        path('M556 0Q604 128 556 260H760V0Z', 'nose'), path('M582 150H760V260H556Q576 206 582 150Z', 'nose-shade')),
      windows, ...patches,
      svg('g', { class: 'cable' }, path('M330 234Q326 282 368 290T402 330'), path('M402 326l-17 27 15 -2 -8 29 27 -37 -15 2 10 -22Z', 'spark')),
      path('M476 26L460 -34M438 -34h44', 'antenna'), svg('circle', { cx: 460, cy: -40, r: 10, class: 'antenna-tip' }),
      svg('ellipse', { cx: 350, cy: 124, rx: 470, ry: 190, class: 'shield' }));
    return { node, windows };
  }

  // ==================== BAHN ====================
  function createLane() {
    const ship = shipNode();
    const name = el('strong', {});
    const info = el('span', { class: 'lane-info' });
    const hull = el('span', { class: 'lane-hull', role: 'img' });
    const note = el('p', { class: 'note', hidden: true });
    const mover = el('div', { class: 'mover' }, ship.node, note);
    const crew = el('div', { class: 'crew-list' });
    const node = el('section', { class: 'lane' },
      el('header', { class: 'lane-tag' }, name, info, hull),
      el('div', { class: 'track' }, mover), crew);
    let shownNote = 0;
    let noteTimer = null;
    let tiles = [];

    function showNote(next) {
      if (!next || next.n <= shownNote) return;
      shownNote = next.n;
      note.textContent = next.text;
      note.dataset.kind = next.kind;
      note.hidden = false;
      note.classList.remove('is-new');
      void note.offsetWidth;
      note.classList.add('is-new');
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => { note.hidden = true; }, ['panne', 'stille'].includes(next.kind) ? 5000 : 2800);
      if (['beule', 'panne', 'wrack'].includes(next.kind)) {
        mover.classList.remove('is-hit');
        void mover.offsetWidth;
        mover.classList.add('is-hit');
      }
    }

    // Fliegen alle in einem Schiff, steht unter ihm jede Station mit ihrer Zeit.
    function renderCrew(windows) {
      if (tiles.length !== windows.length || tiles.some((tile, i) => tile.name !== windows[i].name)) {
        tiles = windows.map(w => {
          const time = el('i', {});
          return { name: w.name, n: 0, time, run: null, node: el('div', { class: 'crew-tile' }, el('span', {}, w.name), time) };
        });
        crew.replaceChildren(...tiles.map(tile => tile.node));
      }
      windows.forEach((w, i) => {
        const tile = tiles[i];
        tile.node.dataset.state = w.state;
        if (tile.n === w.n && w.n) return;
        tile.n = w.n;
        if (tile.run) tile.run.cancel();
        tile.run = w.n ? tile.time.animate([{ transform: `scaleX(${Math.min(1, w.left / w.limit)})` }, { transform: 'scaleX(0)' }], { duration: Math.max(1, w.left), fill: 'forwards' }) : null;
      });
    }

    function render(data, all) {
      node.style.setProperty('--team', data.color);
      node.style.setProperty('--x', data.x.toFixed(4));
      node.dataset.phase = data.phase;
      node.dataset.hull = data.hull;
      node.classList.toggle('is-quiet', Boolean(data.quiet));
      name.textContent = data.name;
      name.style.setProperty('--len', Math.max(8, data.name.length));
      const devices = data.windows.length;
      info.textContent = data.phase === 'lobby' ? (devices === 1 ? '1 Gerät' : `${devices} Geräte`)
        : data.place && (data.time || all.over) ? (data.time ? `Platz ${data.place}, ${Basis.clockText(Math.round(data.time / 1000))}` : `Platz ${data.place}`)
        : data.phase === 'wrack' ? 'Bruchlandung' : `Sektor ${data.sector} von ${all.sectors}`;
      hull.hidden = data.phase === 'lobby';
      if (!hull.hidden) {
        hull.replaceChildren(...Array.from({ length: Flug.HULL }, (_, i) => el('i', { class: i < data.hull ? 'is-ok' : '' })));
        hull.setAttribute('aria-label', `Hülle: ${data.hull} von ${Flug.HULL}`);
      }
      const panes = [...ship.windows.children];
      if (panes.length !== devices) ship.windows.replaceChildren(...windowNodes(devices));
      [...ship.windows.children].forEach((pane, i) => { pane.dataset.state = data.windows[i].state; });
      showNote(data.note);
      if (all.together && !all.lobby) renderCrew(data.windows);
      else if (tiles.length) {
        tiles = [];
        crew.replaceChildren();
      }
    }

    return { node, render };
  }

  // ==================== WELTRAUM ====================
  const STAR_TILE = 640;
  function starLayer(count, size, cls) {
    const dots = Array.from({ length: count }, () => {
      const [x, y] = [Math.random() * STAR_TILE, Math.random() * STAR_TILE].map(n => n.toFixed(0));
      return `<circle cx="${x}" cy="${y}" r="${(size * (0.6 + Math.random() * 0.8)).toFixed(1)}"/>`;
    }).join('');
    const image = `<svg xmlns="${NS}" width="${STAR_TILE}" height="${STAR_TILE}" fill="white">${dots}</svg>`;
    return el('div', { class: `stars ${cls}`, vars: { '--image': `url("data:image/svg+xml,${encodeURIComponent(image)}")` } });
  }

  function planet() {
    return svg('svg', { viewBox: '0 0 500 500', class: 'planet', 'aria-hidden': 'true' },
      svg('circle', { cx: 250, cy: 250, r: 250, class: 'planet-body' }),
      path('M250 0A250 250 0 0 1 250 500A330 330 0 0 0 250 0Z', 'planet-shade'),
      path('M14 300Q130 334 300 296T486 296M44 372Q170 410 340 374', 'planet-band'),
      svg('circle', { cx: 140, cy: 160, r: 33, class: 'planet-crater' }), svg('circle', { cx: 236, cy: 96, r: 17, class: 'planet-crater' }), svg('circle', { cx: 90, cy: 236, r: 12, class: 'planet-crater' }));
  }

  function create(root) {
    const lanes = el('div', { class: 'lanes' });
    let list = [];
    root.classList.add('sky');
    root.replaceChildren(starLayer(46, 1.4, 'is-far'), starLayer(16, 2.8, 'is-near'), planet(), lanes);

    return {
      render(data) {
        if (list.length !== data.ships.length) {
          list = data.ships.map(createLane);
          lanes.replaceChildren(...list.map(lane => lane.node));
        }
        root.classList.toggle('is-together', Boolean(data.together));
        root.classList.toggle('is-lobby', Boolean(data.lobby));
        root.classList.toggle('is-paused', Boolean(data.paused));
        root.style.setProperty('--ships', data.ships.length);
        root.style.setProperty('--near', Math.max(...data.ships.map(ship => ship.x)).toFixed(3));
        list.forEach((lane, i) => lane.render(data.ships[i], data));
      }
    };
  }

  return { create };
})();
