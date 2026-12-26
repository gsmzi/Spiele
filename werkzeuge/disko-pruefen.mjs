/*
 * Prüft die Roboter-Disko ohne Internet: Lässt sich jede Tanzaufgabe mit den Bausteinen ihrer Etappe lösen,
 * scheitern einfache Programme daran, und steht in der Show jeder Roboter gleich lange im Rampenlicht?
 *
 * Aufruf:  node werkzeuge/disko-pruefen.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

const context = { window: {} };
vm.createContext(context);
for (const file of ['gemeinsam/programm.js', 'gemeinsam/preise.js', 'robodisko/tanz.js', 'robodisko/aufgaben.js', 'robodisko/preise.js']) {
  vm.runInContext(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), context);
  Object.assign(context, context.window);
}
const { Tanz, Tanzstunde, Programm, DiskoPreise } = context;
const own = value => JSON.parse(JSON.stringify(value));
let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };

const rule = (when, ...todo) => ({ when, todo });
const s = (id, times = 1, pace = 1) => [id, pace, times];

// ==================== LÖSUNGEN ====================
const SOLUTIONS = {
  acht: [rule('sonst', s('links'), s('rechts'), s('sprung'), s('dreh'), s('klatsch'), s('arme'), s('links'), s('rechts'))],
  heim: [rule('sonst', s('links'), s('sprung'), s('rechts'), s('klatsch'))],
  vier: [rule('sonst', s('links'), s('rechts'), s('sprung'), s('klatsch'))],
  wenig: [rule('sonst', s('links', 4), s('rechts', 4), s('sprung', 4), s('klatsch', 4))],
  viola: [rule('sonst', s('rechts', 2), s('klatsch', 2), s('links', 2), s('sprung', 2))],
  figur: [rule('figa', s('links'), s('rechts'), s('arme'), s('klatsch')), rule('sonst', ['figa', 3], s('sprung'), s('dreh'))],
  kracher: [rule('refrain', s('sprung', 4), s('arme')), rule('sonst', s('links'), s('rechts'), s('klatsch', 2))],
  leise: [rule('refrain', s('sprung'), s('arme'), s('dreh'), s('klatsch'), s('hocke'), s('winken'), s('wackeln')), rule('sonst', s('still'))],
  bruno: [rule('refrain', s('sprung'), s('arme')), rule('sonst', s('links'), s('rechts'), s('klatsch', 2))],
  tempo: [rule('refrain', s('sprung', 8, 0.5), s('arme', 8, 0.5)), rule('sonst', s('dreh', 1, 2), s('hocke', 1, 2))],
  wechsel: [rule('figa', s('links'), s('rechts')), rule('figb', s('klatsch'), s('sprung')), rule('sonst', ['figa', 1], ['figb', 1])],
  kim: [rule('sonst', s('links', 2, 0.5), s('rechts', 2, 0.5), s('dreh', 1, 2), s('klatsch', 4))],
  solo: [rule('licht', s('sprung'), s('arme'), s('dreh'), s('klatsch'), s('hocke'), s('winken')), rule('sonst', s('links'), s('rechts'))],
  kanon: [rule('figa', s('arme', 2), s('klatsch', 2), s('hocke', 2), s('sprung', 2)), rule('sonst', s('still', 2), ['figa', 2])],
  gala: [rule('sonst', s('links', 4), s('rechts', 4), s('arme', 4), s('klatsch', 4), s('sprung', 4), s('dreh', 4), s('hocke', 4), s('winken', 4))]
};
const attempt = (task, program) => {
  const run = Tanzstunde.create(task, own(program));
  while (run.state === 'laeuft') run.step();
  return run;
};
for (const task of Tanzstunde.TASKS) {
  const program = SOLUTIONS[task.id];
  if (!Tanz.isProgram(own(program))) report(task.id, 'Lösung ist kein gültiges Programm');
  const parts = program.flatMap(r => [Tanz.WHEN.find(w => w.id === r.when), ...r.todo.map(([id]) => Tanz.DO.find(d => d.id === id))]);
  if (parts.some(p => p.stage > task.stage)) report(task.id, 'Lösung braucht Bausteine aus einer späteren Etappe');
  if (task.stage < 2 && program.some(r => r.todo.some(x => x[2] > 1)) || task.stage < 4 && program.some(r => r.todo.some(x => x.length === 3 && x[1] !== 1))) report(task.id, 'Lösung benutzt Wiederholung oder Tempo zu früh');
  const run = attempt(task, program);
  console.log(`${run.state === 'geschafft' ? '✓' : '✗'} ${task.stage} ${task.title}: ${run.state}, ${Programm.sizeOf(own(program))} Bausteine${run.won ? `, Sterne ${1 + run.won.quick + run.won.small}` : ''} (${own(run.parts()).map(p => p.slice(0, 3).join(' ')).join(', ')})`);
  if (run.state !== 'geschafft') bad++;
  else if (!run.won.quick || !run.won.small) report(task.id, 'Die Lösung bringt nicht alle drei Sterne, ist das überhaupt möglich?');
  for (const [name, simple] of [['ohne Programm', [rule('sonst')]], ['nur Springen', [rule('sonst', s('sprung'))]], ['nur Klatschen', [rule('sonst', s('klatsch'))]]]) if (attempt(task, simple).state === 'geschafft') report(task.id, `gelingt auch ${name}`);
}

// ==================== SHOW ====================
for (const [count, solo] of [1, 2, 5, 6, 7, 13, 24, 30, 45].flatMap(n => [[n, false], [n, true]])) {
  const order = Array.from({ length: count }, (_, i) => (i * 7) % count).filter((x, i, a) => a.indexOf(x) === i);
  const full = order.length === count ? order : Array.from({ length: count }, (_, i) => i);
  const robots = full.map((_, i) => ({ program: own(Object.values(SOLUTIONS)[i % 15]) }));
  const sim = Tanz.create({ robots, order: full, solo });
  const name = `${solo ? 'Zugabe' : 'Show'} mit ${count}`;
  const light = Array(count).fill(0);
  sim.sections.forEach(x => { if (x.group >= 0) sim.groups[x.group].forEach(i => { light[i] += x.beats; }); });
  if (Math.min(...light) < (solo ? 4 : 16) || new Set(light).size > 1 || sim.groups.some(g => g.length > (solo ? 1 : 6))) report(name, `${Math.min(...light)} bis ${Math.max(...light)} Schläge im Licht`);
  // So wechselt auch die Musik zwischen leise und laut (gemeinsam/musik.js).
  sim.sections.forEach(x => { for (let b = x.from; b < x.from + x.beats; b++) if (x.loud !== (b >= sim.beats - 16 || (b >= 8 && Math.floor((b - 8) / 8) % 2 === 1))) report(name, `Musik passt bei Schlag ${b} nicht`); });
  sim.dancers.forEach((list, i) => {
    const total = list.reduce((sum, x) => sum + x.beats, 0);
    if (Math.abs(total - sim.beats) > 1e-6) report(name, `Tanz ${i} dauert ${total} statt ${sim.beats} Schläge`);
    if (list.some(x => Math.abs(x.x1) > 2 || !(x.beats > 0))) report(name, 'Schritt außerhalb');
  });
  let events = 0;
  while (sim.t < sim.beats * Tanz.BEAT) { sim.step(); events += sim.events.length; }
  console.log(`${name}: ${(sim.beats * Tanz.BEAT).toFixed(0)} Sekunden, ${sim.groups.length} ${solo ? 'Auftritte' : 'Gruppen'}, ${events} Ansagen`);
}
// Figuren, die sich selbst aufrufen, dürfen nicht hängen bleiben.
const loop = [rule('figa', ['figa', 8], s('sprung')), rule('figb', ['figa', 8], ['figb', 8]), rule('sonst', ['figb', 8], ['figa', 8])];
const before = performance.now();
Tanz.timeline(own(loop), [{ from: 0, beats: 64 }]);
if (performance.now() - before > 200) report('Selbstaufruf', `${(performance.now() - before).toFixed(0)} ms`);

// ==================== TITEL ====================
{
  const programs = Object.values(SOLUTIONS);
  const titles = Array(30).fill(0);
  const had = Array.from({ length: 30 }, () => []);
  for (let stage = 1; stage <= 5; stage++) {
    const robots = Array.from({ length: 30 }, (_, i) => ({ program: own(programs[(i * stage + i) % 15]) }));
    const sim = Tanz.create({ robots, order: robots.map((_, i) => i) });
    const awards = own(DiskoPreise.award(sim.dancers.map((list, i) => ({ key: i, sum: DiskoPreise.total([Tanz.tally(list)]), last: null, size: Programm.sizeOf(robots[i].program), changes: i % 9, titles: titles[i], had: had[i] })), 6));
    if (awards.length !== 6 || new Set(awards.map(a => a.key)).size !== 6) report('Titel', `Etappe ${stage}: ${awards.length}`);
    awards.forEach(a => { titles[a.key]++; had[a.key].push(a.id); if (/undefined|NaN/.test(a.text)) report('Titel', a.text); });
  }
  console.log(`Titel nach fünf Etappen: ${titles.filter(Boolean).length} von 30 Robotern haben mindestens einen`);
  if (titles.filter(n => !n).length > 9) report('Titel', 'zu ungleich verteilt');
}
[null, [], [rule('sonst', ['sprung', 3, 1])], [rule('sonst', ['fliegen', 1, 1])], [rule('figa'), rule('figa'), rule('sonst')], [rule('sonst', ['figa', 9])], [rule('refrain', s('sprung'))]].forEach((p, i) => { if (Tanz.isProgram(p)) report('Eingabe', `${i} müsste ungültig sein`); });
console.log(`${Tanzstunde.TASKS.length} Aufgaben geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
