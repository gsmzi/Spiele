/*
 * Blechschaden: die Regeln, ohne Anzeige und ohne Verbindung.
 *
 * Spielfeld (board): { w, h, starts, flags, holes, belts, spins, walls }
 *   starts, flags   [[x, y], …], Fahnen in der Reihenfolge, in der sie dran sind
 *   holes           [[x, y], …]
 *   belts           [[x, y, Richtung], …], Förderbänder
 *   spins           [[x, y, 1 oder -1], …], Drehscheiben nach rechts oder links
 *   walls           [[x, y, Seite], …], Seite 1: rechts vom Feld, 2: unter dem Feld
 * Richtungen: 0 oben, 1 rechts, 2 unten, 3 links.
 *
 * Roboter: { x, y, turn, flag, out, home }
 *   turn  Vierteldrehungen, läuft über 3 hinaus weiter, damit sich auf dem Bildschirm nichts zurückdreht
 *   flag  so viele Fahnen hat er schon
 *   out   im Loch, bis zum Ende der Runde nicht dabei
 *   home  dort startet er nach einem Sturz neu
 *
 * Eine Runde hat STEPS Schritte. In jedem Schritt führen alle ihren Befehl aus, einer nach dem anderen;
 * wer anfängt, wechselt jede Runde. Danach bewegen sich die Förderbänder und Drehscheiben.
 */
window.Rennen = (function () {
  'use strict';

  const STEPS = 5;
  const DX = [0, 1, 0, -1];
  const DY = [-1, 0, 1, 0];

  // key: Buchstabe auf dem Zettel und Taste am Rechner
  const COMMANDS = [
    { key: '1', name: '1 vor', moves: 1 },
    { key: '2', name: '2 vor', moves: 2 },
    { key: '3', name: '3 vor', moves: 3 },
    { key: 'Z', name: 'zurück', moves: -1 },
    { key: 'L', name: 'links drehen', turn: -1 },
    { key: 'R', name: 'rechts drehen', turn: 1 },
    { key: 'K', name: 'kehrt', turn: 2 },
    { key: 'W', name: 'warten' },
    // Für Fortgeschrittene: Schleife und Bedingung
    { key: 'S', name: 'solange frei: vor', loop: true, extra: true },
    { key: 'F', name: 'falls frei: 2 vor, sonst rechts', branch: true, extra: true }
  ];
  const commandOf = key => COMMANDS.find(c => c.key === key) || null;

  const dirOf = robot => ((robot.turn % 4) + 4) % 4;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];

  // Schneller Zugriff auf das Feld
  function mapOf(board) {
    const id = (x, y) => y * board.w + x;
    const walls = new Set();
    for (const [x, y, side] of board.walls) {
      walls.add(`${id(x, y)}:${side}`);
      if (side === 1) walls.add(`${id(x + 1, y)}:3`);
      else walls.add(`${id(x, y + 1)}:0`);
    }
    const holes = new Set(board.holes.map(([x, y]) => id(x, y)));
    const belts = new Map(board.belts.map(([x, y, d]) => [id(x, y), d]));
    const spins = new Map(board.spins.map(([x, y, s]) => [id(x, y), s]));
    return {
      isHole: (x, y) => holes.has(id(x, y)),
      beltAt: (x, y) => belts.get(id(x, y)),
      spinAt: (x, y) => spins.get(id(x, y)),
      isBlocked(x, y, d) {
        const nx = x + DX[d];
        const ny = y + DY[d];
        return nx < 0 || ny < 0 || nx >= board.w || ny >= board.h || walls.has(`${id(x, y)}:${d}`);
      }
    };
  }

  const createRobot = ([x, y]) => ({ x, y, turn: 1, flag: 0, out: false, home: [x, y], done: null });

  /*
   * Eine Runde ausführen. programs[i] ist der Text mit den Befehlen von Roboter i („1R3L2“), Fehlendes heißt warten.
   * onFrame(kind, actor, robots, victims) meldet jede einzelne Bewegung:
   *   schritt, fahrt, drehen, rums (geschoben), stopp (kommt nicht weiter), loch, fahne, ziel, band
   */
  function run(board, start, programs, { first = 0, round = 1, map = mapOf(board), steps = STEPS, onFrame = () => {} } = {}) {
    const robots = start.map(r => ({ ...r }));
    const order = robots.map((_, i) => (first + i) % robots.length);
    const at = (x, y) => robots.findIndex(r => !r.out && r.x === x && r.y === y);
    let step = 0;
    let finished = robots.filter(r => r.done !== null).length;

    // Fällt ins Loch oder überfährt seine nächste Fahne?
    function land(i) {
      const r = robots[i];
      if (map.isHole(r.x, r.y)) {
        r.out = true;
        onFrame('loch', i, robots, []);
        return;
      }
      const next = board.flags[r.flag];
      if (next && same(next, [r.x, r.y])) {
        r.flag++;
        r.home = [r.x, r.y];
        if (r.flag === board.flags.length) {
          r.done = round * 100 + step + (finished++) / 100;
          onFrame('ziel', i, robots, []);
        } else onFrame('fahne', i, robots, []);
      }
    }

    // Ein Feld weit, wer im Weg steht, wird mitgeschoben. Liefert die bewegten Roboter oder null.
    function shove(i, d) {
      const r = robots[i];
      if (map.isBlocked(r.x, r.y, d)) return null;
      const next = at(r.x + DX[d], r.y + DY[d]);
      const pushed = next < 0 ? [] : shove(next, d);
      if (!pushed) return null;
      r.x += DX[d];
      r.y += DY[d];
      return [i, ...pushed];
    }

    function drive(i, d) {
      const moved = shove(i, d);
      if (!moved) return false;
      onFrame(moved.length > 1 ? 'rums' : 'fahrt', i, robots, moved.slice(1));
      moved.reverse().forEach(land);
      return true;
    }

    function execute(i, command) {
      const r = robots[i];
      if (r.out || !command) return;
      const spin = quarters => {
        r.turn += quarters;
        onFrame('drehen', i, robots, []);
      };
      if (command.turn) return spin(command.turn);
      const free = () => !r.out && !map.isBlocked(r.x, r.y, dirOf(r));
      let moves = command.moves || 0;
      if (command.loop) moves = 99;
      if (command.branch) {
        if (!free() || at(r.x + DX[dirOf(r)], r.y + DY[dirOf(r)]) >= 0) return spin(1);
        moves = 2;
      }
      const d = moves < 0 ? (dirOf(r) + 2) % 4 : dirOf(r);
      for (let n = Math.abs(moves); n > 0 && !r.out; n--) {
        if (command.loop && at(r.x + DX[d], r.y + DY[d]) >= 0) break;    // „solange frei“ hält vor anderen an
        if (!drive(i, d)) {
          if (!command.loop) onFrame('stopp', i, robots, []);
          break;
        }
      }
    }

    // Alle Bänder bewegen sich gleichzeitig. Wer kein freies Ziel hat, bleibt stehen.
    function runBelts() {
      let movers = robots.map((r, i) => ({ i, d: r.out ? undefined : map.beltAt(r.x, r.y) })).filter(m => m.d !== undefined)
        .filter(({ i, d }) => !map.isBlocked(robots[i].x, robots[i].y, d))
        .map(({ i, d }) => ({ i, x: robots[i].x + DX[d], y: robots[i].y + DY[d] }));
      for (let before = -1; before !== movers.length;) {
        before = movers.length;
        movers = movers.filter(m => {
          const there = at(m.x, m.y);
          const leaving = movers.find(o => o.i === there);
          const swapping = leaving && leaving.x === robots[m.i].x && leaving.y === robots[m.i].y;
          return (there < 0 || (leaving && !swapping)) && !movers.some(o => o !== m && o.x === m.x && o.y === m.y);
        });
      }
      const spinners = robots.map((r, i) => i).filter(i => !robots[i].out && map.spinAt(robots[i].x, robots[i].y));
      spinners.forEach(i => { robots[i].turn += map.spinAt(robots[i].x, robots[i].y); });
      movers.forEach(({ i, x, y }) => Object.assign(robots[i], { x, y }));
      if (!movers.length && !spinners.length) return;
      onFrame('band', null, robots, movers.map(m => m.i));
      movers.forEach(m => land(m.i));
    }

    for (step = 1; step <= steps; step++) {
      onFrame('schritt', step, robots, []);
      order.forEach(i => execute(i, commandOf((programs[i] || '')[step - 1])));
      runBelts();
    }
    return robots;
  }

  // Nach einer Runde: Wer im Loch liegt, startet an seiner letzten Fahne neu, mit Blick zur nächsten.
  function recover(board, robots, costs = costsOf(board)) {
    const next = robots.map(r => ({ ...r }));
    const map = mapOf(board);
    next.forEach(r => {
      if (!r.out) return;
      const taken = (x, y) => next.some(o => o !== r && !o.out && o.x === x && o.y === y);
      const seen = new Set([r.home.join()]);
      const queue = [r.home];
      while (queue.length) {
        const [x, y] = queue.shift();
        if (!taken(x, y) && !map.isHole(x, y)) {
          const target = Math.min(r.flag, board.flags.length - 1);
          const dirs = [1, 0, 2, 3].sort((a, b) => costs(target, x, y, a) - costs(target, x, y, b));
          Object.assign(r, { x, y, turn: dirs[0], out: false });
          return;
        }
        for (let d = 0; d < 4; d++) {
          const spot = [x + DX[d], y + DY[d]];
          if (map.isBlocked(x, y, d) || seen.has(spot.join())) continue;
          seen.add(spot.join());
          queue.push(spot);
        }
      }
    });
    return next;
  }

  /*
   * Weg eines einzelnen Roboters, wenn ihm niemand in die Quere kommt: für die Vorschau auf dem Handy.
   * path: Felder in der Reihenfolge der Fahrt, hits: überfahrene Fahnen, falls: endet im Loch
   */
  function preview(board, robot, program, map) {
    const path = [[robot.x, robot.y]];
    const [end] = run(board, [robot], [program], {
      map, steps: program.length,
      onFrame(kind, actor, [r]) { if (!same(path[path.length - 1], [r.x, r.y])) path.push([r.x, r.y]); }
    });
    return { path, end, flags: end.flag - robot.flag, falls: end.out };
  }

  // ==================== WEGE ====================
  // Wie viele Befehle braucht ein Roboter allein von jedem Feld und jeder Richtung bis zur Fahne f?
  const FAR = 999;
  function costsOf(board) {
    const map = mapOf(board);
    const id = (x, y, d) => (y * board.w + x) * 4 + d;
    const total = board.w * board.h * 4;
    const plain = COMMANDS.filter(c => !c.extra && c.key !== 'W');
    // Für jeden Zustand: wohin führt jeder Befehl, und welche Felder werden dabei berührt?
    const moves = [];
    for (let y = 0; y < board.h; y++) {
      for (let x = 0; x < board.w; x++) {
        for (let d = 0; d < 4; d++) {
          if (map.isHole(x, y)) continue;
          for (const { key } of plain) {
            const touched = [];
            const robot = { x, y, turn: d, flag: 0, out: false, home: [x, y], done: null };
            const [end] = run({ ...board, flags: [] }, [robot], [key], { map, steps: 1, onFrame(kind, actor, [r]) { if (!r.out) touched.push(r.y * board.w + r.x); } });
            moves.push({ from: id(x, y, d), to: end.out ? null : id(end.x, end.y, dirOf(end)), touched });
          }
        }
      }
    }
    const into = Array.from({ length: total }, () => []);
    moves.forEach(m => { if (m.to !== null && m.to !== m.from) into[m.to].push(m); });
    const tables = board.flags.map(([fx, fy]) => {
      const goal = fy * board.w + fx;
      const cost = new Array(total).fill(FAR);
      const queue = [];
      const reach = (state, value) => {
        if (cost[state] <= value) return;
        cost[state] = value;
        queue.push(state);
      };
      moves.forEach(m => { if (m.touched.includes(goal) && Math.floor(m.from / 4) !== goal) reach(m.from, 1); });
      for (let i = 0; i < queue.length; i++) into[queue[i]].forEach(m => reach(m.from, cost[queue[i]] + 1));
      return cost;
    });
    return (flag, x, y, d) => (tables[flag] ? tables[flag][id(x, y, d)] : 0);
  }

  // ==================== SPIELFELD ERFINDEN ====================
  const LEVELS = {
    leicht: { holes: [4, 5], walls: [7, 9], belts: 0, spins: 0 },
    mittel: { holes: [6, 7], walls: [9, 11], belts: 2, spins: 0 },
    schwer: { holes: [8, 9], walls: [10, 13], belts: 3, spins: 4 }
  };
  const START_ROWS = { 1: [3], 2: [2, 4], 3: [1, 3, 5], 4: [0, 2, 4, 6], 5: [1, 2, 3, 4, 5], 6: [0, 1, 2, 4, 5, 6] };
  // Spalten der Fahnen: hin, ganz nach rechts, zurück in die Mitte, noch einmal nach vorne
  const FLAG_COLUMNS = [[4, 6], [10, 13], [6, 9], [2, 4]];
  const WIDTH = 14;
  const HEIGHT = 7;

  function sketch(teams, level, flagCount, random) {
    const between = ([a, b]) => a + Math.floor(random() * (b - a + 1));
    const rule = LEVELS[level];
    const starts = START_ROWS[teams].map(y => [0, y]);
    const flags = [];
    while (flags.length < flagCount) {
      const spot = [between(FLAG_COLUMNS[flags.length]), between([0, HEIGHT - 1])];
      const last = flags[flags.length - 1];
      if (flags.some(f => same(f, spot)) || (last && Math.abs(last[0] - spot[0]) + Math.abs(last[1] - spot[1]) < 5)) {
        if (random() < 0.05) return null;
        continue;
      }
      flags.push(spot);
    }
    const used = new Set([...starts, ...flags].map(String));
    for (let y = 0; y < HEIGHT; y++) used.add(String([1, y]));       // gleich vor dem Start ist nichts
    const free = spot => spot[0] >= 0 && spot[1] >= 0 && spot[0] < WIDTH && spot[1] < HEIGHT && !used.has(String(spot));
    const place = () => {
      for (let i = 0; i < 80; i++) {
        const spot = [between([2, WIDTH - 1]), between([0, HEIGHT - 1])];
        if (free(spot)) return spot;
      }
      return null;
    };

    const belts = [];
    for (let i = 0; i < rule.belts; i++) {
      const spot = place();
      if (!spot) return null;
      let [x, y] = spot;
      let d = between([0, 3]);
      const length = between([4, 7]);
      const bend = between([2, length]);
      const belt = [];
      for (let k = 0; k < length && free([x, y]); k++) {
        if (k === bend) d = (d + (random() < 0.5 ? 1 : 3)) % 4;
        belt.push([x, y, d]);
        used.add(String([x, y]));
        x += DX[d];
        y += DY[d];
      }
      // Am Ende muss Platz sein, sonst bliebe man für immer stehen.
      if (belt.length < 3 || x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return null;
      used.add(String([x, y]));
      belts.push(...belt);
    }
    const holes = [];
    for (let i = between(rule.holes); i > 0; i--) {
      const spot = place();
      if (!spot) return null;
      holes.push(spot);
      used.add(String(spot));
    }
    const spins = [];
    for (let i = rule.spins; i > 0; i--) {
      const spot = place();
      if (!spot) return null;
      spins.push([...spot, random() < 0.5 ? 1 : -1]);
      used.add(String(spot));
    }
    const walls = [];
    const key = w => w.join();
    for (let i = between(rule.walls); i > 0; i--) {
      // Mauern sind ein oder zwei Felder lang.
      const side = random() < 0.5 ? 1 : 2;
      const x = between([1, WIDTH - (side === 1 ? 2 : 1)]);
      const y = between([0, HEIGHT - (side === 2 ? 2 : 1)]);
      const parts = [[x, y, side], side === 1 ? [x, y + 1, side] : [x + 1, y, side]].slice(0, random() < 0.6 ? 2 : 1);
      parts.filter(w => w[0] < WIDTH - (side === 1 ? 1 : 0) && w[1] < HEIGHT - (side === 2 ? 1 : 0) && !walls.some(o => key(o) === key(w))).forEach(w => walls.push(w));
    }
    // Kein Band darf gegen eine Mauer laufen.
    const blocked = mapOf({ w: WIDTH, h: HEIGHT, walls, holes: [], belts: [], spins: [] });
    if (belts.some(([x, y, d]) => blocked.isBlocked(x, y, d))) return null;
    return { w: WIDTH, h: HEIGHT, starts, flags, holes, belts, spins, walls };
  }

  /*
   * Wie gut ist ein Feld? 0 ist ideal. Gewertet wird, wie viele Befehle ein Roboter allein braucht:
   * zur ersten Fahne für alle Teams etwa gleich viele, dazwischen weder zu wenige noch zu viele.
   */
  function rate(board) {
    const costs = costsOf(board);
    const first = board.starts.map(([x, y]) => costs(0, x, y, 1));
    const legs = board.flags.slice(1).map((_, i) => {
      const [x, y] = board.flags[i];
      const all = [0, 1, 2, 3].map(d => costs(i + 1, x, y, d)).filter(c => c < FAR);
      return all.length === 4 ? all.reduce((a, b) => a + b, 0) / 4 : FAR;
    });
    if ([...first, ...legs].some(c => c >= FAR)) return { score: FAR, first, legs };
    const outside = (value, low, high) => Math.max(0, low - value, value - high);
    const spread = Math.max(...first) - Math.min(...first);
    const score = Math.max(0, spread - 1) * 3 + outside(Math.min(...first), 4, 7) + legs.reduce((sum, c) => sum + outside(c, 4, 8), 0);
    return { score, first, legs };
  }

  // Würfelt Felder, bis eines gut ist. Das dauert selten länger als eine Zehntelsekunde, danach zählt das beste.
  const GOOD = 0.5;
  function createBoard({ teams, level = 'mittel', flags = 3, random = Math.random, tries = 4000 }) {
    let best = null;
    for (let i = 0; i < tries && !(best && best.score <= GOOD); i++) {
      const board = sketch(teams, level, flags, random);
      if (!board) continue;
      const { score } = rate(board);
      if (!best || score < best.score) best = { board, score };
    }
    return best.board;
  }

  // Reihenfolge: Wer im Ziel ist, nach Zeitpunkt, sonst nach Fahnen und Weg zur nächsten
  function ranking(board, robots) {
    const costs = costsOf(board);
    const rest = r => (r.done !== null ? 0 : r.out ? FAR : Math.min(...[0, 1, 2, 3].map(d => costs(r.flag, r.x, r.y, d))));
    const list = robots.map((r, team) => ({ team, done: r.done, flag: r.flag, rest: rest(r) }));
    const worse = (a, b) => (a.done !== null || b.done !== null) ? (a.done ?? Infinity) - (b.done ?? Infinity) : b.flag - a.flag || a.rest - b.rest;
    list.sort(worse);
    return list.map((row, i) => ({ ...row, place: list.findIndex(o => worse(o, row) === 0) + 1 }));
  }

  return { STEPS, COMMANDS, LEVELS, commandOf, dirOf, mapOf, createRobot, createBoard, costsOf, rate, run, recover, preview, ranking };
})();
