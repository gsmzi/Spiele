/*
 * Prüft „Blechschaden“ ohne Internet: Sind alle erfundenen Spielfelder fair und zu schaffen, und
 * stehen beim Schieben, Fallen und auf den Bändern nie zwei Roboter auf demselben Feld?
 *
 * Aufruf:  node werkzeuge/rennen-pruefen.mjs           prüfen
 *          node werkzeuge/rennen-pruefen.mjs zeigen    dazu ein paar Spielfelder als Text
 */
import { loadData } from './quellen.mjs';

const Rennen = loadData('../blechschaden/rennen.js', 'Rennen');
let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };
function randomFrom(seed) {
  let z = seed * 48271 % 2147483647;
  return () => (z = z * 48271 % 2147483647) / 2147483647;
}

function draw(board) {
  const cells = Array.from({ length: board.h }, () => Array(board.w).fill('·'));
  board.holes.forEach(([x, y]) => { cells[y][x] = 'O'; });
  board.belts.forEach(([x, y, d]) => { cells[y][x] = '^>v<'[d]; });
  board.spins.forEach(([x, y, s]) => { cells[y][x] = s > 0 ? ')' : '('; });
  board.flags.forEach(([x, y], i) => { cells[y][x] = String(i + 1); });
  board.starts.forEach(([x, y]) => { cells[y][x] = 'S'; });
  const wall = (x, y, side) => board.walls.some(w => w[0] === x && w[1] === y && w[2] === side);
  return cells.map((row, y) => row.map((c, x) => c + (wall(x, y, 1) ? '|' : ' ')).join('') + '\n' + row.map((_, x) => (wall(x, y, 2) ? '- ' : '  ')).join('')).join('\n');
}

// ==================== EINZELNE REGELN ====================
const empty = { w: 6, h: 3, starts: [], flags: [[5, 0]], holes: [], belts: [], spins: [], walls: [] };
const robot = (x, y, turn = 1) => ({ ...Rennen.createRobot([x, y]), turn });
function expect(name, board, robots, programs, wanted, options) {
  const end = Rennen.run({ ...empty, ...board }, robots, programs, options).map(r => (r.out ? 'Loch' : `${r.x},${r.y},${Rennen.dirOf(r)}`));
  if (end.join(' ') !== wanted) report(name, `${end.join(' ')} statt ${wanted}`);
}
expect('Fahren und drehen', {}, [robot(0, 1)], ['3RL2Z'], '4,1,1');
expect('Rand hält auf', {}, [robot(4, 1)], ['3'], '5,1,1');
expect('Mauer hält auf', { walls: [[1, 1, 1]] }, [robot(0, 1)], ['3'], '1,1,1');
expect('Mauer von der anderen Seite', { walls: [[1, 1, 1]] }, [robot(3, 1, 3)], ['3'], '2,1,3');
expect('Schieben', {}, [robot(0, 1), robot(2, 1, 0)], ['3'], '3,1,1 4,1,0');
expect('Schieben gegen die Mauer', { walls: [[2, 1, 1]] }, [robot(0, 1), robot(2, 1, 0)], ['3'], '1,1,1 2,1,0');
expect('Zwei auf einmal schieben', {}, [robot(0, 1), robot(1, 1, 0), robot(2, 1, 0)], ['2'], '2,1,1 3,1,0 4,1,0');
expect('Ins Loch schieben', { holes: [[3, 1]] }, [robot(1, 1), robot(2, 1, 0)], ['1'], '2,1,1 Loch');
expect('Selbst ins Loch', { holes: [[2, 1]] }, [robot(0, 1)], ['31'], 'Loch');
expect('Kehrt', {}, [robot(2, 1)], ['K1'], '1,1,3');
expect('Band', { belts: [[1, 1, 1], [2, 1, 2]] }, [robot(0, 1)], ['1W'], '2,2,1');
expect('Band ins Loch', { belts: [[1, 1, 1]], holes: [[2, 1]] }, [robot(0, 1)], ['1'], 'Loch');
expect('Band vor besetztem Feld', { belts: [[1, 1, 1]] }, [robot(1, 1), robot(2, 1)], ['W', 'W'], '1,1,1 2,1,1', { steps: 1 });
expect('Zwei Bänder auf dasselbe Feld', { belts: [[1, 1, 1], [3, 1, 3]] }, [robot(1, 1), robot(3, 1)], ['', ''], '1,1,1 3,1,1', { steps: 1 });
expect('Bänder gegeneinander', { belts: [[1, 1, 1], [2, 1, 3]] }, [robot(1, 1), robot(2, 1)], ['', ''], '1,1,1 2,1,1', { steps: 1 });
expect('Hintereinander auf dem Band', { belts: [[1, 1, 1], [2, 1, 1]] }, [robot(1, 1), robot(2, 1)], ['', ''], '2,1,1 3,1,1', { steps: 1 });
expect('Drehscheibe', { spins: [[1, 1, 1]] }, [robot(0, 1)], ['1'], '1,1,2', { steps: 1 });
expect('Solange frei', { walls: [[4, 1, 1]] }, [robot(0, 1)], ['S'], '4,1,1');
expect('Solange frei, ein anderer im Weg', {}, [robot(0, 1), robot(3, 1, 0)], ['S'], '2,1,1 3,1,0');
expect('Falls frei', {}, [robot(0, 1)], ['F'], '2,1,1');
expect('Falls nicht frei', { walls: [[0, 1, 1]] }, [robot(0, 1)], ['F'], '0,1,2');
{
  const board = { ...empty, flags: [[2, 1], [4, 1]] };
  const [r] = Rennen.run(board, [robot(0, 1)], ['3W1'], { round: 2 });
  if (r.flag !== 2 || r.done === null || Math.floor(r.done) !== 203) report('Fahnen im Vorbeifahren', JSON.stringify(r));
  const [back] = Rennen.run(board, [robot(5, 1, 3)], ['3']);
  if (back.flag !== 1) report('Nur die nächste Fahne zählt', JSON.stringify(back));
  const fallen = [{ ...robot(3, 2), out: true, home: [2, 1], flag: 1 }, robot(2, 1)];
  const [up] = Rennen.recover(board, fallen);
  if (up.out || (up.x === 2 && up.y === 1)) report('Neustart neben der besetzten Fahne', JSON.stringify(up));
}

// ==================== SPIELFELDER UND GANZE RENNEN ====================
// Kürzester Weg zur nächsten Fahne, ohne an die anderen zu denken; wild ist der Anteil zufälliger Befehle
function plan(board, costs, start, wild, random) {
  let r = { ...start };
  let program = '';
  while (program.length < Rennen.STEPS) {
    const options = Rennen.COMMANDS.filter(c => !c.extra).map(c => {
      const [end] = Rennen.run(board, [r], [c.key], { steps: 1 });
      return { key: c.key, end, cost: end.out ? 999 : end.done !== null ? -50 : (end.flag > r.flag ? -20 : 0) + costs(end.flag, end.x, end.y, Rennen.dirOf(end)) };
    });
    const best = Math.min(...options.map(o => o.cost));
    const good = options.filter(o => o.cost === best);
    const pick = random() < wild ? options[Math.floor(random() * options.length)] : good[Math.floor(random() * good.length)];
    program += pick.key;
    r = pick.end;
    if (r.out || r.done !== null) break;
  }
  return program;
}

const stats = {};
let races = 0;
for (const level of Object.keys(Rennen.LEVELS)) {
  const rounds = [], falls = [], pushes = [], scores = [], times = [];
  for (let seed = 1; seed <= 60; seed++) {
    const random = randomFrom(seed * 7 + level.length);
    const teams = 2 + seed % 5;
    const flags = 2 + seed % 3;
    const before = performance.now();
    const board = Rennen.createBoard({ teams, level, flags, random });
    times.push(performance.now() - before);
    const { score, first, legs } = Rennen.rate(board);
    const where = `${level} ${seed}`;
    if (score >= 999) report(where, 'nicht zu schaffen');
    if (Math.max(...first) - Math.min(...first) > 3) report(where, `unfair: ${first.join(', ')} Befehle bis zur ersten Fahne`);
    scores.push(score);
    const spots = [...board.starts, ...board.flags, ...board.holes, ...board.belts, ...board.spins].map(([x, y]) => `${x},${y}`);
    if (new Set(spots).size !== spots.length) report(where, 'zwei Dinge auf einem Feld');
    if (seed <= 2 && process.argv[2] === 'zeigen') console.log(`${where}: bis Fahne 1 ${first.join('/')}, danach ${legs.join(', ')}\n${draw(board)}`);

    const costs = Rennen.costsOf(board);
    let robots = board.starts.map(Rennen.createRobot);
    let round = 0, fell = 0, pushed = 0;
    while (round < 60 && !robots.some(r => r.done !== null)) {
      round++;
      const programs = robots.map(r => plan(board, costs, r, 0.06, random));
      let last = null;
      robots = Rennen.run(board, robots, programs, {
        first: round - 1, round,
        onFrame(kind, actor, now) {
          const places = now.filter(r => !r.out).map(r => `${r.x},${r.y}`);
          if (new Set(places).size !== places.length) report(where, `Runde ${round}: zwei Roboter auf einem Feld (${kind})`);
          if (now.some(r => r.x < 0 || r.y < 0 || r.x >= board.w || r.y >= board.h)) report(where, 'Roboter außerhalb');
          if (kind === 'loch') fell++;
          if (kind === 'rums') pushed++;
          last = kind;
        }
      });
      if (last === null) report(where, 'keine Bewegung gemeldet');
      robots = Rennen.recover(board, robots, costs);
      if (robots.some(r => r.out)) report(where, 'Roboter bleibt im Loch');
      const holes = new Set(board.holes.map(String));
      if (robots.some(r => holes.has(String([r.x, r.y])))) report(where, 'Neustart im Loch');
    }
    if (!robots.some(r => r.done !== null)) report(where, 'nach 60 Runden niemand im Ziel');
    const places = Rennen.ranking(board, robots);
    if (places[0].place !== 1 || places.length !== teams) report(where, 'Rangliste stimmt nicht');
    rounds.push(round);
    falls.push(fell);
    pushes.push(pushed);
    races++;
  }
  const mean = list => (list.reduce((a, b) => a + b, 0) / list.length).toFixed(1);
  stats[level] = `${level}: im Schnitt ${mean(rounds)} Runden (${Math.min(...rounds)} bis ${Math.max(...rounds)}), ${mean(falls)} Stürze, ${mean(pushes)} Rempler, Feld in ${mean(times)} ms (höchstens ${Math.max(...times).toFixed(0)}), Güte ${mean(scores)}`;
}
console.log(Object.values(stats).join('\n'));
console.log(`${races} Rennen gefahren, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
