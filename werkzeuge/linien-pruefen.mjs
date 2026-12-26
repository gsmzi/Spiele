/*
 * Prüft den Linienflitzer ohne Internet: Passen die Strecken zusammen, kommt ein gemütliches Programm überall
 * ohne Abschleppwagen herum, ist der dritte Stern zu schaffen, aber nicht geschenkt, und kommen im Rennen
 * auch 45 Roboter voran? Zu jeder Aufgabe steht hier eine Lösung.
 *
 * Aufruf:  node werkzeuge/linien-pruefen.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

const context = { window: {}, Basis: { el: () => ({}) } };
vm.createContext(context);
for (const file of ['gemeinsam/programm.js', 'gemeinsam/gleichlauf.js', 'gemeinsam/preise.js', 'linienflitzer/strecken.js', 'linienflitzer/fahrt.js', 'linienflitzer/aufgaben.js', 'linienflitzer/preise.js', 'linienflitzer/bahn.js', 'linienflitzer/flitzer.js']) {
  vm.runInContext(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), context);
  Object.assign(context, context.window);
}
const { Strecken, Fahrt, Fahrschule, Flitzer, FlitzerPreise, Programm } = context;
const own = value => JSON.parse(JSON.stringify(value));
let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };

const rule = (when, ...todo) => ({ when, todo });
const pair = (steer, bend) => [rule('links', ['nachlinks', steer, bend]), rule('rechts', ['nachrechts', steer, bend])];
const wide = (steer, bend) => [rule('weitlinks', ['nachlinks', steer, bend]), rule('weitrechts', ['nachrechts', steer, bend])];
const straight = speed => rule('sonst', ['gerade', speed]);
const seek = (steer, speed) => rule('weg', ['suchen', steer, speed]);
const middle = speed => rule('mitte', ['gerade', speed]);
const gas = (red, blue) => [rule('rot', ['gas', red]), rule('blau', ['gas', blue])];

// ==================== STRECKEN ====================
function checkTrack(name, track, crossing = false) {
  const { corners } = track;
  const n = corners.length;
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const long = ([x, y]) => Math.hypot(x, y);
  const cut = corners.map((c, i) => {
    const [u, v] = [minus(c, corners[(i + n - 1) % n]), minus(corners[(i + 1) % n], c)];
    const cos = (u[0] * v[0] + u[1] * v[1]) / long(u) / long(v);
    return c[2] * Math.sqrt((1 - cos) / (1 + cos));
  });
  corners.forEach((c, i) => {
    const side = long(minus(corners[(i + 1) % n], c));
    if (cut[i] + cut[(i + 1) % n] > side + 1e-6) report(name, `Rundungen passen nicht auf Seite ${i} (${(cut[i] + cut[(i + 1) % n]).toFixed(1)} von ${side.toFixed(1)})`);
  });
  const line = Strecken.build(track);
  // Zwei Teile der Bahn dürfen sich nicht zu nahe kommen, sonst sehen die Augen die falsche Linie.
  let near = 99;
  for (let i = 0; i < line.count; i += 2) {
    for (let j = i + 40; j < line.count; j += 2) {
      if (line.count - (j - i) < 40) continue;
      near = Math.min(near, long(minus(line.points[i], line.points[j])));
    }
  }
  if (!crossing && near < 2.6) report(name, `Zwei Teile liegen nur ${near.toFixed(1)} auseinander`);
  return line;
}
Object.entries(Strecken.TRAINING).forEach(([name, track]) => {
  const line = checkTrack(name, track, name === 'acht');
  if (line.width > 24.5 || line.height > 24.5) report(name, `zu groß: ${line.width.toFixed(1)} × ${line.height.toFixed(1)}`);
});
Strecken.RACES.forEach(track => checkTrack(track.name, track, track.name === 'Kreuzung'));

// ==================== AUFGABEN ====================
const SOLUTIONS = {
  ei: [rule('rechts', ['nachrechts', 50, 40]), straight(40)],
  herz: [...pair(50, 40), straight(40)],
  schlange: [...pair(50, 40), straight(40)],
  stadion: [...pair(100, 95), straight(70)],
  dreieck: [...pair(100, 80), straight(95)],
  slalom: [...pair(90, 55), straight(65)],
  luecken: [...pair(100, 40), seek(100, 60), straight(75)],
  ecken: [...pair(30, 85), seek(100, 45), straight(55)],
  blitz: [...pair(60, 80), seek(90, 100), straight(55)],
  haarnadel: [middle(90), ...wide(70, 95), ...pair(30, 70), seek(80, 40), straight(90)],
  acht: [middle(100), ...wide(100, 70), ...pair(10, 50), seek(80, 65), straight(100)],
  zacken: [middle(95), ...wide(40, 60), ...pair(10, 80), seek(100, 95), straight(95)],
  ampel: [...gas(110, 160), middle(90), ...wide(90, 75), ...pair(10, 70), seek(80, 95), straight(90)],
  halte: [rule('rot', ['halt', 1]), middle(75), ...wide(70, 65), ...pair(10, 85), seek(80, 70), straight(75)],
  meister: [...gas(90, 80), middle(90), ...wide(80, 45), ...pair(10, 80), seek(80, 100), straight(90)]
};
// Langsam und vorsichtig, mit den Bausteinen der jeweiligen Etappe
const EASY = {
  2: [...pair(50, 40), straight(40)], 3: [...pair(50, 35), seek(60, 35), straight(35)],
  4: [middle(35), ...wide(60, 35), ...pair(30, 35), seek(70, 35), straight(35)]
};
EASY[5] = [...gas(100, 110), ...EASY[4]];
const attempt = (task, program) => {
  const run = Fahrschule.create(task, own(program));
  while (run.state === 'laeuft') run.step();
  return run;
};
const starsOf = run => (run.won ? 1 + Number(run.won.quick) + Number(run.won.small) : 0);
for (const task of Fahrschule.TASKS) {
  const program = SOLUTIONS[task.id];
  if (!Fahrt.isProgram(own(program))) report(task.id, 'Lösung ist kein gültiges Programm');
  const late = program.flatMap(r => [Fahrt.WHEN.find(w => w.id === r.when), ...r.todo.map(([id]) => Fahrt.DO.find(d => d.id === id))]).filter(p => p.stage > task.stage);
  if (late.length) report(task.id, `Lösung braucht Bausteine aus einer späteren Etappe: ${late.map(p => p.name).join(', ')}`);
  const run = attempt(task, program);
  const easy = task.stage === 1 ? run : attempt(task, task.id === 'halte' ? [rule('rot', ['halt', 1]), ...EASY[4]] : EASY[task.stage]);
  console.log(`${starsOf(run) === 3 ? '✓' : '✗'} ${task.stage} ${task.title}: ${run.time.toFixed(1)} s, ${starsOf(run)} Sterne${task.par ? `, Ziel ${task.par}, Profis ${task.pro}` : ''}; gemütlich ${easy.time.toFixed(1)} s, ${easy.bot.tows} × abgeschleppt`);
  if (starsOf(run) < 3) report(task.id, 'Lösung schafft keine drei Sterne');
  if (!easy.won || easy.bot.tows) report(task.id, 'gemütlich geht es nicht ohne Abschleppwagen');
  if (task.stage > 1 && starsOf(easy) > 2) report(task.id, 'drei Sterne sind geschenkt');
  if (task.par && !(task.pro < task.par && task.pro >= 4)) report(task.id, 'Zeit für Profis passt nicht');
  for (const [name, simple] of [['ohne Programm', [rule('sonst')]], ['nur geradeaus', [straight(40)]]]) if (attempt(task, simple).won) report(task.id, `gelingt auch ${name}`);
}

// ==================== RENNEN ====================
const FIELD = [SOLUTIONS.herz, EASY[3], EASY[4], EASY[5], SOLUTIONS.slalom, SOLUTIONS.blitz, SOLUTIONS.haarnadel, SOLUTIONS.meister, [rule('sonst')], [straight(100)]];
const titles = Array(30).fill(0);
const had = Array.from({ length: 30 }, () => []);
const last = Array(30).fill(null);
for (let stage = 1; stage <= 6; stage++) {
  const rounds = [];
  for (let act = 0; act < 2; act++) {
    // Jedes Kind hat höchstens die Bausteine der Etappe; zwei haben noch gar kein richtiges Programm.
    const count = stage === 5 ? 45 : 30;
    const robots = Array.from({ length: count }, (_, i) => ({ program: own(i % 15 === 14 ? FIELD[8 + (i > 15)] : stage < 3 ? FIELD[(i % 2) * 4] : stage < 4 ? FIELD[[0, 1, 5][i % 3]] : FIELD[1 + i % 7]) }));
    const data = own(Flitzer.actData({ stage, act, finale: stage > 5, seed: 1000 * stage + act, robots }));
    const started = performance.now();
    const [sim, twin] = [Flitzer.createShow(data), Flitzer.createShow(own(data))];
    while (sim.t < data.seconds) { sim.step(); twin.step(); }
    if (JSON.stringify(sim.bots.map(b => [b.x, b.y, b.best])) !== JSON.stringify(twin.bots.map(b => [b.x, b.y, b.best]))) report('Rennen', 'Zwei Geräte rechnen verschieden');
    const real = sim.bots.filter((_, i) => i % 15 !== 14);
    const laps = real.filter(b => b.laps >= 1).length;
    const meters = sim.bots.reduce((sum, b) => sum + b.meters, 0);
    if (sim.bots.some(b => ![b.x, b.y, b.hx, b.meters, b.away].every(Number.isFinite))) report('Rennen', 'Rechenfehler');
    if (laps < real.length * 0.85) report(`Etappe ${stage}, Rennen ${act + 1}`, `nur ${laps} von ${real.length} schaffen eine Runde`);
    console.log(`Etappe ${stage}, ${Strecken.RACES[data.track].name}: ${laps} von ${real.length} schaffen eine Runde, zusammen ${Math.round(meters)} Meter, ${sim.bots.reduce((n, b) => n + b.tows, 0)} × abgeschleppt, ${((performance.now() - started) / 2).toFixed(0)} ms Rechenzeit`);
    rounds.push(own(Flitzer.results(sim)));
  }
  const awards = own(FlitzerPreise.award(titles.map((n, i) => ({ key: i, sum: FlitzerPreise.total(rounds.map(r => r[i])), last: last[i], size: Programm.sizeOf(SOLUTIONS.herz) + i % 6, changes: i % 9, titles: n, had: had[i] })), 6));
  if (awards.length !== 6 || new Set(awards.map(a => a.key)).size !== 6) report('Titel', `Etappe ${stage}: ${awards.length}`);
  awards.forEach(a => { titles[a.key]++; had[a.key].push(a.id); if (/undefined|NaN|Infinity/.test(a.text)) report('Titel', a.text); });
  titles.forEach((_, i) => { last[i] = own(FlitzerPreise.total(rounds.map(r => r[i]))); });
}
console.log(`Titel nach fünf Etappen und Finale: ${titles.filter(Boolean).length} von 30 Robotern haben mindestens einen`);
if (titles.filter(n => !n).length > 4) report('Titel', 'zu ungleich verteilt');

[null, [], [rule('sonst', ['gerade', 41])], [rule('sonst', ['gerade', 40], ['gerade', 50])], [rule('rot', ['gerade', 40]), rule('sonst')], [rule('links', ['gas', 100]), rule('sonst')], [rule('sonst', ['nachlinks', 0, 40])], [rule('links'), rule('links'), rule('sonst')], [rule('links', ['nachlinks', 50, 40])]].forEach((p, i) => { if (Fahrt.isProgram(p)) report('Eingabe', `${i} müsste ungültig sein`); });
console.log(`${Fahrschule.TASKS.length} Aufgaben und ${Strecken.RACES.length} Rennstrecken geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
