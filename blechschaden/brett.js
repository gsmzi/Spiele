/*
 * Zeichnet Spielfeld, Roboter und Befehle für „Blechschaden“, am Beamer und auf den Handys.
 * Jedes Feld ist 100 Einheiten breit. Bewegungen macht der Browser: render() setzt nur Ort und Richtung.
 */
window.Brett = (function () {
  'use strict';

  const { el, svg } = Basis;
  const CELL = 100;
  const FRAME = 9;             // halbe Bande am Rand
  const path = (d, cls) => svg('path', { d, class: cls });
  const circle = (cx, cy, r, cls) => svg('circle', { cx, cy, r, class: cls });
  const box = (x, y, width, height, rx, cls) => svg('rect', { x, y, width, height, rx, class: cls });
  const middle = n => n * CELL + CELL / 2;

  // ==================== ROBOTER ====================
  // Blick nach oben. Jedes Team hat ein eigenes Gesicht, damit nicht nur die Farbe zählt.
  const eye = (x, y, r) => [circle(x, y, r, 'bot-eye'), circle(x, y - r * 0.32, r * 0.42, 'bot-pupil')];
  const FACES = [
    () => [...eye(-14, -17, 11), ...eye(14, -17, 11), path('M-12 20H12', 'bot-mouth')],
    () => [...eye(0, -13, 18), path('M-9 24Q0 17 9 24', 'bot-mouth')],
    () => [...eye(-20, -12, 8.5), ...eye(0, -22, 8.5), ...eye(20, -12, 8.5), path('M-15 17L-7 24 0 17 7 24 15 17', 'bot-mouth')],
    () => [...eye(-17, -39, 11), ...eye(17, -39, 11), path('M-15 10Q0 27 15 10', 'bot-mouth')],
    () => [path('M0 -38V-51', 'bot-mouth'), circle(0, -52, 5, 'bot-pupil'), box(-25, -27, 50, 19, 9, 'bot-eye'), circle(-11, -18, 5, 'bot-pupil'), circle(11, -18, 5, 'bot-pupil'), path('M-14 14H14M-14 22H14', 'bot-mouth')],
    () => [box(-26, -27, 21, 19, 2, 'bot-eye'), box(5, -27, 21, 19, 2, 'bot-eye'), box(-20, -26, 9, 9, 1, 'bot-pupil'), box(11, -26, 9, 9, 1, 'bot-pupil'), circle(0, 19, 8, 'bot-pupil')]
  ];
  const PLASTERS = [[16, 3, 28], [-19, 27, -20], [-15, 0, -52]];

  function robotShape(index) {
    return svg('g', { class: 'bot-shape' },
      box(-44, -34, 18, 68, 6, 'bot-track'), box(26, -34, 18, 68, 6, 'bot-track'),
      box(-33, -38, 66, 76, 18, 'bot-body'),
      ...PLASTERS.map(([x, y, turn], i) => svg('g', { class: `plaster plaster-${i + 1}`, transform: `translate(${x} ${y}) rotate(${turn})` },
        box(-15, -6, 30, 12, 4, ''), path('M-4 -3V3M4 -3V3', ''))),
      ...FACES[index % FACES.length]());
  }

  // Einzelnes Bild eines Roboters, zum Beispiel neben dem Namen des Teams
  const portrait = (index, attrs = {}) => svg('svg', { viewBox: '-54 -60 108 108', class: 'bot', 'aria-hidden': 'true', ...attrs }, robotShape(index));

  function createRobot(index) {
    const turned = svg('g', { class: 'bot-turn' }, robotShape(index));
    const node = svg('g', { class: 'bot' }, turned);
    let wasOut = false;
    return {
      node,
      render({ x, y, turn, out, color, dents = 0, active, hit }) {
        // Nach einem Sturz erscheint er an der Fahne neu und fährt nicht quer über das Feld dorthin.
        if (wasOut && !out) {
          node.classList.add('is-fresh');
          setTimeout(() => node.classList.remove('is-fresh'), 600);
        }
        wasOut = out;
        node.style.setProperty('--team', color);
        node.style.setProperty('--x', x);
        node.style.setProperty('--y', y);
        node.style.setProperty('--turn', turn);
        node.dataset.dents = Math.min(PLASTERS.length, Math.ceil(dents / 2));
        node.classList.toggle('is-out', Boolean(out));
        node.classList.toggle('is-active', Boolean(active));
        node.classList.toggle('is-hit', Boolean(hit));
      }
    };
  }

  // ==================== SPIELFELD ====================
  const at = (x, y, turn = 0) => ({ transform: `translate(${middle(x)} ${middle(y)}) rotate(${turn})` });

  function flagNode([x, y], i) {
    const text = svg('text', { x: 14, y: -26, class: 'flag-number' });
    text.textContent = i + 1;
    return svg('g', { class: 'flag', ...at(x, y), 'data-flag': i + 1 },
      path('M-34 42V-52', 'flag-pole'), path('M-32 -52H40L28 -35 40 -18H-32Z', 'flag-cloth'), text);
  }

  const beltShape = () => [box(-50, -50, CELL, CELL, 0, 'belt-tile'), path('M-26 26L0 2 26 26M-26 -4L0 -28 26 -4', 'belt-arrow')];
  const holeShape = () => [box(-43, -43, 86, 86, 18, 'hole-edge'), box(-43, -29, 86, 72, 18, 'hole')];
  const spinShape = side => [circle(0, 0, 45, 'spin-plate'),
    svg('g', { transform: `scale(${side} 1)` }, path('M-26 6A27 27 0 1 1 -2 27', 'spin-arrow'), path('M-15 14L-28 -8 -40 13Z', 'spin-tip'))];

  function ground(board) {
    const tiles = [];
    for (let y = 0; y < board.h; y++) for (let x = 0; x < board.w; x++) tiles.push(box(x * CELL + 1.5, y * CELL + 1.5, CELL - 3, CELL - 3, 0, 'tile'));
    const walls = board.walls.map(([x, y, side]) => (side === 1
      ? `M${(x + 1) * CELL} ${y * CELL}v${CELL}` : `M${x * CELL} ${(y + 1) * CELL}h${CELL}`)).join('');
    return [
      box(0, 0, board.w * CELL, board.h * CELL, 0, 'floor'), ...tiles,
      ...board.starts.map(([x, y]) => svg('g', at(x, y), path('M-14 -20L20 0 -14 20Z', 'start-mark'))),
      ...board.belts.map(([x, y, d]) => svg('g', { class: 'belt', ...at(x, y, d * 90) }, ...beltShape())),
      ...board.spins.map(([x, y, s]) => svg('g', at(x, y), ...spinShape(s))),
      ...board.holes.map(([x, y]) => svg('g', at(x, y), ...holeShape())),
      path(walls, 'wall'),
      box(-FRAME / 2, -FRAME / 2, board.w * CELL + FRAME, board.h * CELL + FRAME, 4, 'fence')
    ];
  }

  // Was die Zeichen auf diesem Feld bedeuten
  function legend(board) {
    const flag = flagNode([0, 0], 0);
    flag.setAttribute('transform', 'translate(0 4)');
    const rows = [
      [[flag], 'Fahnen der Reihe nach holen, drüberfahren reicht'],
      [holeShape(), 'Loch: Neustart an eurer letzten Fahne'],
      board.belts.length && [beltShape(), 'Förderband: schiebt euch nach jedem Schritt ein Feld weiter'],
      board.spins.length && [spinShape(1), 'Drehscheibe: dreht euch nach jedem Schritt'],
      [[path('M0 -44V44', 'wall')], 'Mauer: Hier ist Schluss']
    ];
    return el('ul', { class: 'legend' }, ...rows.filter(Boolean).map(([shape, text]) =>
      el('li', {}, svg('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' }, ...shape), el('span', {}, text))));
  }

  const STAR = 'M0 -74L13 -42 40 -62 38 -30 72 -32 48 -8 76 10 44 18 56 46 24 36 14 66 -4 40 -28 62 -30 32 -62 38 -44 14 -76 2 -46 -14 -66 -40 -34 -34 -32 -64 -10 -42Z';

  /*
   * scene.board   Spielfeld, siehe rennen.js
   * scene.robots  [{ x, y, turn, out, color, dents, active, hit }]
   * scene.boom    { n, x, y, text }: Rums an dieser Stelle; ein neues n zeigt es noch einmal
   * scene.belting die Förderbänder laufen gerade
   * scene.beat    Dauer einer Bewegung in Millisekunden
   * scene.track   { path: [[x, y], …], falls, end: { x, y, turn }, face, color }: geplanter Weg des eigenen
   *               Roboters; am Ende steht er durchsichtig schon da
   * scene.next    diese Fahne hervorheben
   */
  function create(root) {
    const floor = svg('g', { class: 'ground' });
    const route = [path('', 'route route-edge'), path('', 'route')];
    const ghost = svg('g', { class: 'ghost' });
    const bots = svg('g', {});
    const flags = svg('g', { class: 'flags' });
    const boomText = svg('text', { class: 'boom-text' });
    const boom = svg('g', { class: 'boom' }, svg('g', { class: 'boom-shape' }, path(STAR, 'boom-star'), boomText));
    const node = svg('svg', { class: 'brett', role: 'img', 'aria-label': 'Spielfeld' }, floor, ...route, ghost, bots, flags, boom);
    root.append(node);
    let shown = '';
    let robots = [];
    let shownBoom = 0;
    let shade = null;

    return {
      node,
      render({ board, robots: list, boom: hit = null, belting = false, beat = 260, track = null, next = 0 }) {
        const key = JSON.stringify(board);
        if (key !== shown) {
          shown = key;
          node.setAttribute('viewBox', `${-FRAME} ${-FRAME} ${board.w * CELL + 2 * FRAME} ${board.h * CELL + 2 * FRAME}`);
          floor.replaceChildren(...ground(board));
          flags.replaceChildren(...board.flags.map(flagNode));
          robots = [];
        }
        if (robots.length !== list.length) {
          robots = list.map((r, i) => createRobot(r.face ?? i));
          bots.replaceChildren(...robots.map(r => r.node));
        }
        node.style.setProperty('--beat', `${beat}ms`);
        list.forEach((r, i) => robots[i].render(r));
        node.classList.toggle('is-belting', belting);
        [...flags.children].forEach((flag, i) => { flag.classList.toggle('is-next', i + 1 === next); });
        const way = track && track.path.length > 1 ? track.path.map(([x, y], i) => `${i ? 'L' : 'M'}${middle(x)} ${middle(y)}`).join('') : '';
        route.forEach(line => {
          line.setAttribute('d', way);
          line.classList.toggle('is-bad', Boolean(track && track.falls));
        });
        if (!track) {
          shade = null;
          ghost.replaceChildren();
        } else {
          if (!shade) ghost.replaceChildren((shade = createRobot(track.face)).node);
          shade.render({ ...track.end, color: track.color, out: track.falls });
        }
        if (hit && hit.n !== shownBoom) {
          shownBoom = hit.n;
          boomText.textContent = hit.text;
          boom.setAttribute('transform', `translate(${middle(hit.x)} ${middle(hit.y)})`);
          boom.classList.remove('is-on');
          void node.getBoundingClientRect();
          boom.classList.add('is-on');
        }
      }
    };
  }

  // ==================== BEFEHLE ====================
  const UP = 'M0 17V-15M-11 -5L0 -16 11 -5';
  const ICONS = {
    1: [UP, '1'], 2: [UP, '2'], 3: [UP, '3'],
    Z: ['M0 -16V16M-11 6L0 17 11 6'],
    L: ['M12 17V3Q12 -8 1 -8H-14M-5 -18L-15 -8 -5 2'],
    R: ['M-12 17V3Q-12 -8 -1 -8H14M5 -18L15 -8 5 2'],
    K: ['M12 17V-4Q12 -15 0 -15T-12 -4V13M-21 5L-12 14 -3 5'],
    W: ['M-7 -13V13M7 -13V13'],
    S: ['M0 17V-6M-11 4L0 -7 11 4M-15 -17H15'],
    F: ['M-9 18V-16M-18 -7L-9 -17 0 -7M-9 9Q-8 1 2 1H15M8 -7L16 1 8 9'],
    X: ['M-11 -11L11 11M11 -11L-11 11']
  };

  function icon(key) {
    const [d, digit] = ICONS[key];
    const shape = svg('g', { transform: digit ? 'translate(-9 0)' : 'translate(0 0)' }, path(d, ''));
    const node = svg('svg', { viewBox: '-23 -23 46 46', class: 'icon', 'aria-hidden': 'true' }, shape);
    if (digit) {
      const text = svg('text', { x: 15.5, y: 10 });
      text.textContent = digit;
      shape.append(text);
    }
    return node;
  }

  /*
   * Fünf Plätze für ein Programm. count statt program: So viele Befehle sind schon da, aber noch geheim.
   * step: dieser Befehl läuft gerade (ab 1), frühere sind vorbei
   */
  function slots(program, { count = 0, step = 0, selected = -1, onPick = null } = {}) {
    return Array.from({ length: Rennen.STEPS }, (_, i) => {
      const command = program ? Rennen.commandOf(program[i]) : null;
      const state = command ? (step && i + 1 < step ? 'vorbei' : i + 1 === step ? 'jetzt' : 'da') : i < count ? 'geheim' : 'leer';
      return el(onPick ? 'button' : 'span', {
        class: 'slot', 'data-state': state, type: onPick && 'button', 'aria-pressed': onPick && String(i === selected),
        'aria-label': `Befehl ${i + 1}: ${command ? command.name : state === 'geheim' ? 'geheim' : 'leer'}`,
        onclick: onPick && (() => onPick(i))
      }, command ? icon(command.key) : null);
    });
  }

  /*
   * Alle erlaubten Befehle: mit onPress zum Antippen, sonst als Liste zum Nachlesen (letters: mit dem
   * Buchstaben für den Zettel).
   */
  function palette(extra, { onPress = null, letters = false } = {}) {
    const keys = Rennen.COMMANDS.filter(c => extra || !c.extra).map(({ key, name }) => el(onPress ? 'button' : 'div', {
      class: 'key', type: onPress && 'button', title: name, 'aria-label': onPress && name, onclick: onPress && (() => onPress(key))
    }, letters ? el('kbd', {}, key) : null, icon(key), el('span', { class: 'key-name' }, name)));
    if (onPress) keys.push(el('button', { class: 'key key-delete', type: 'button', title: 'löschen', 'aria-label': 'löschen', onclick: () => onPress(null) }, icon('X'), el('span', { class: 'key-name' }, 'löschen')));
    return keys;
  }

  return { create, legend, portrait, icon, slots, palette };
})();
