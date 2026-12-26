/*
 * Prüft „Robo-Sumo“ ohne Internet: Lässt sich jede Trainingsaufgabe mit den Bausteinen ihrer Etappe
 * lösen, scheitern naive Programme daran, und läuft ein Kampf mit 30 Robotern sauber und immer gleich ab?
 *
 * Aufruf:  node werkzeuge/sumo-pruefen.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

const context = { window: {}, performance };
vm.createContext(context);
for (const file of ['gemeinsam/gleichlauf.js', 'robosumo/arena.js', 'robosumo/aufgaben.js', 'gemeinsam/gleichlauf.js', 'gemeinsam/preise.js', 'robosumo/preise.js']) {
  vm.runInContext(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), context);
  Object.assign(context, context.window);
}
const { Arena, Training, SumoPreise: Preise } = context;
const own = value => JSON.parse(JSON.stringify(value));     // Objekte aus dem anderen Kontext vergleichbar machen
let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };

const rule = (when, arg, ...todo) => ({ when, ...(arg === null ? {} : { arg }), todo });
const rand = rule('rand', null, ['rueck', 2, 0.5], ['rechts', 120]);
const jagd = rule('gegner', 'weit', ['vor', 3, 0.5]);
const suche = rule('sonst', null, ['rechts', 15]);

// ==================== LÖSUNGEN ====================
// [Programm, Getriebe], höchstens mit den Bausteinen der jeweiligen Etappe
const SOLUTIONS = {
  los: [[rule('sonst', null, ['vor', 3, 1])], 0],
  quadrat: [[rule('sonst', null, ['vor', 2, 1.5], ['rechts', 90])], 0],
  karussell: [[rule('sonst', null, ['bogenr', 2, 1])], 0],
  abgrund: [[rand, rule('sonst', null, ['vor', 2, 1])], 0],
  putzen: [[rule('rand', null, ['rueck', 2, 0.2], ['links', 60]), rule('sonst', null, ['vor', 3, 1])], 0],
  eng: [[rule('rand', null, ['rueck', 2, 0.2], ['rechts', 120]), rule('sonst', null, ['vor', 2, 0.2])], 0],
  kiste: [[rand, jagd, suche], 0],
  kisten: [[rand, jagd, suche], 0],
  berta: [[rand, jagd, suche], 0],
  kalle: [[rand, rule('gegner', 'nah', ['vor', 3, 0.2]), rule('sonst', null, ['bogenr', 2, 0.5])], 0],
  rosi: [[rand, jagd, rule('stoss', 'hinten', ['rechts', 180]), suche], 0],
  umzingelt: [[rand, rule('stoss', 'hinten', ['vor', 3, 0.5]), rule('sonst', null, ['bogenr', 3, 1])], 0],
  brocken: [[rand, jagd, suche], -2],
  sprint: [[rule('sonst', null, ['bogenr', 3, 1])], 2],
  mia: [[rand, rule('gegner', 'nah', ['vor', 3, 0.2]), rule('sonst', null, ['bogenr', 2, 0.5])], 2]
};

function attempt(task, program, gear) {
  const run = Training.create(task, own(program), gear);
  while (run.state === 'laeuft') run.step();
  return run;
}

for (const task of Training.TASKS) {
  const [program, gear] = SOLUTIONS[task.id] || [];
  if (!program) {
    report(task.id, 'keine Lösung hinterlegt');
    continue;
  }
  if (!Arena.isProgram(own(program))) report(task.id, 'Lösung ist kein gültiges Programm');
  const early = program.flatMap(r => [Arena.whenOf(r.when), ...r.todo.map(([id]) => Arena.doOf(id))]).filter(part => part.stage > task.stage);
  if (early.length) report(task.id, `Lösung braucht ${early.map(p => p.name)} zu früh`);
  if (gear && task.stage < 5) report(task.id, 'Lösung braucht das Getriebe zu früh');
  const run = attempt(task, program, gear);
  const { t } = run.sim;
  const parts = own(run.parts()).map(([name, have, goal]) => `${have}/${goal} ${name}`).join(', ');
  console.log(`${run.state === 'geschafft' ? '✓' : '✗'} ${task.stage} ${task.title}: ${run.state} nach ${t.toFixed(1)} s, ${Training.sizeOf(own(program))} Bausteine${run.won ? `, Sterne ${1 + run.won.quick + run.won.small}` : ''} (${parts})`);
  if (run.state !== 'geschafft') bad++;
  if (attempt(task, [rule('sonst', null)], 0).state === 'geschafft') report(task.id, 'gelingt auch ohne Programm');
  if (task.id !== 'los' && attempt(task, [rule('sonst', null, ['vor', 2, 1])], 0).state === 'geschafft') report(task.id, 'gelingt auch mit stur geradeaus');
}

// ==================== GROSSER KAMPF ====================
const BOTS = [
  [rule('sonst', null, ['vor', 2, 1])],
  [rule('sonst', null, ['bogenr', 2, 1])],
  [rand, rule('sonst', null, ['vor', 2, 1])],
  [rand, jagd, suche],
  [rand, jagd, rule('stoss', 'hinten', ['rechts', 180]), rule('sonst', null, ['bogenl', 1, 0.5])],
  [rand, rule('takt', 3, ['zufall', 90], ['ruf', 2]), rule('gegner', 'nah', ['vor', 3, 1]), rule('sonst', null, ['vor', 1, 0.5])],
  [rule('sonst', null)]
];
const field = (count, seed, options = {}) => Arena.create({ seed, robots: Array.from({ length: count }, (_, i) => ({ program: own(BOTS[i % BOTS.length]), gear: (i % 5) - 2 })), ...options });
const trace = sim => sim.bots.map(b => [b.x, b.y, b.a, b.out].join()).join(';');

let worst = 0;
const seconds = { rein: Array(BOTS.length).fill(0), raus: Array(BOTS.length).fill(0), fiel: Array(BOTS.length).fill(0) };
for (let seed = 1; seed <= 40; seed++) {
  const [a, b] = [field(30, seed), field(30, seed)];
  const before = performance.now();
  for (let i = 0; i < 40 * 30; i++) {
    a.step();
    if (a.bots.some(bot => !Number.isFinite(bot.x) || !Number.isFinite(bot.y) || !Number.isFinite(bot.a))) {
      report(`Kampf ${seed}`, 'Roboter ohne Ort');
      break;
    }
    if (a.events.some(e => e.type === 'raus' && e.by === e.who)) report(`Kampf ${seed}`, 'sich selbst hinausgeschoben');
  }
  worst = Math.max(worst, performance.now() - before);
  for (let i = 0; i < 40 * 30; i++) b.step();
  if (trace(a) !== trace(b)) report(`Kampf ${seed}`, 'läuft zweimal verschieden ab');
  a.bots.forEach((bot, i) => {
    seconds.rein[i % BOTS.length] += bot.stats.inside;
    seconds.raus[i % BOTS.length] += bot.stats.pushes;
    seconds.fiel[i % BOTS.length] += bot.stats.falls;
  });
}
const shares = [5, 5, 4, 4, 4, 4, 4];
console.log(`40 Kämpfe mit 30 Robotern, der langsamste in ${worst.toFixed(0)} ms gerechnet`);
['geradeaus', 'Kreis', 'Rand', 'Rand und Gegner', 'dazu Taster', 'dazu Zufall', 'steht still'].forEach((name, i) =>
  console.log(`   ${name.padEnd(16)} ${(seconds.rein[i] / 40 / shares[i]).toFixed(0).padStart(3)} s im Ring, ${(seconds.raus[i] / 40 / shares[i]).toFixed(1)} hinausgeschoben, ${(seconds.fiel[i] / 40 / shares[i]).toFixed(1)} gefallen`));

// Wer mehr kann, soll es im Ring auch merken.
if (seconds.fiel[2] / shares[2] > seconds.fiel[0] / shares[0] * 0.7) report('Lernkurve', 'Der Randsensor lohnt sich nicht');
if (seconds.raus[3] / shares[3] < seconds.raus[2] / shares[2] * 1.5) report('Lernkurve', 'Der Näherungssensor lohnt sich nicht');

// ==================== KOLOSS UND AUSZEICHNUNGEN ====================
for (const count of [2, 6, 15, 30]) {
  const crew = Array.from({ length: count }, (_, i) => ({ program: own(BOTS[i % BOTS.length]), gear: 0 }));
  const options = { seed: 5, robots: [...crew, own(Arena.BOSS)], radius: Arena.radiusFor(count + 8), boss: count };
  const { hits } = Arena.play(options, 55);
  const sim = Arena.create({ ...options, hp: Math.max(1, hits) });
  while (sim.hits < sim.hp && sim.t < 70) sim.step();
  console.log(`Koloss gegen ${count}: ${hits} Treffer in 55 Sekunden, fällt nach ${sim.t.toFixed(0)} s`);
  if (hits < count || sim.t > 56) report('Koloss', `gegen ${count} Roboter: ${hits} Treffer, ${sim.t.toFixed(0)} s`);
}
{
  // Fünf Etappen mit 30 Robotern: Wer bekommt wie viele Titel?
  const titles = Array(30).fill(0);
  let last = null;
  const kinds = new Set();
  for (let stage = 1; stage <= 5; stage++) {
    const rounds = [1, 2, 3].map(n => Arena.play({ seed: stage * 10 + n, robots: Array.from({ length: 30 }, (_, i) => ({ program: own(BOTS[(i + stage) % BOTS.length]), gear: (i % 5) - 2 })) }, 40).bots.map(b => own(b.stats)));
    const sums = titles.map((_, i) => Preise.total(rounds.map(r => r[i])));
    const awards = own(Preise.award(sums.map((sum, i) => ({ key: i, sum, last: last && last[i], size: 4, changes: i % 7, titles: titles[i] })), 6));
    if (new Set(awards.map(a => a.key)).size !== awards.length || awards.length !== 6) report('Titel', `Etappe ${stage}: ${awards.length} Titel`);
    awards.forEach(a => { titles[a.key]++; kinds.add(a.id); });
    last = sums;
  }
  const none = titles.filter(n => !n).length;
  console.log(`Titel nach fünf Etappen: ${30 - none} von 30 Robotern haben mindestens einen, höchstens ${Math.max(...titles)}, ${kinds.size} verschiedene Titel`);
  if (none > 9 || Math.max(...titles) > 3) report('Titel', 'zu ungleich verteilt');
}

// ==================== EINGABEN ====================
const junk = [null, [], {}, 'x', [{ when: 'rand', todo: [] }], [rule('sonst', null, ['vor', 9, 1])], [rule('sonst', null, ['fliegen', 1])], [rule('sonst', null), rand], [rule('gegner', 'fern', ['vor', 2, 1]), rule('sonst', null)],
  [...Array(9).fill(rand), rule('sonst', null)], [rule('sonst', null, ...Array(7).fill(['vor', 2, 1]))], [rule('sonst', null, ['vor', 2])]];
junk.forEach((program, i) => { if (Arena.isProgram(program)) report('Eingabe', `${i} müsste ungültig sein`); });
if (!Arena.isProgram(own(Arena.emptyProgram()))) report('Eingabe', 'leeres Programm müsste gelten');
for (let a = -720; a < 720; a += 0.37) if (Math.abs(Arena.sin(a) - Math.sin(a * Math.PI / 180)) > 4e-6) { report('Sinus', `${a}`); break; }

console.log(`${Training.TASKS.length} Aufgaben geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
