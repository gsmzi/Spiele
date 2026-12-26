/*
 * Prüft den Zeichenroboter ohne Internet: Bringt die Musterlösung jeder Vorlage drei Sterne, fallen fast
 * richtige Programme auf, passen die Zahlen in den Aufgabentexten, bleiben auch wilde Programme endlich,
 * und kommt in der Ausstellung jedes Bild einmal nach vorn?
 *
 * Aufruf:  node werkzeuge/zeichen-pruefen.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

const context = { window: {}, performance, Basis: { listNames: names => names.join(', ') }, Robbi: {}, Path2D: class {}, document: {} };
vm.createContext(context);
for (const file of ['gemeinsam/programm.js', 'gemeinsam/gleichlauf.js', 'gemeinsam/preise.js', 'zeichenroboter/zeichnung.js', 'zeichenroboter/aufgaben.js', 'zeichenroboter/preise.js', 'zeichenroboter/blatt.js', 'zeichenroboter/galerie.js', 'zeichenroboter/kunst.js']) {
  vm.runInContext(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), context);
  Object.assign(context, context.window);
}
const { Zeichnung, Zeichenschule, Kunst, KunstPreise, Programm, Blatt } = context;
const own = value => JSON.parse(JSON.stringify(value));
const off = { arms: 1, mirror: false };
let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };
const rule = (when, ...todo) => ({ when, todo });

const attempt = (task, program) => {
  const run = Zeichenschule.create(task, own(program), off);
  while (run.state === 'laeuft') run.step();
  return run;
};
const starsOf = run => (run.won ? 1 + Number(run.won.quick) + Number(run.won.small) : 0);

// ==================== VORLAGEN ====================
for (const task of Zeichenschule.TASKS) {
  const program = own(task.figure);
  if (!Zeichnung.isProgram(program)) report(task.id, 'Musterlösung ist kein gültiges Programm');
  if (!Zeichnung.isExtra(own(task.extra))) report(task.id, 'Einstellung der Mandala-Maschine ist ungültig');
  const parts = program.flatMap(r => [Zeichnung.WHEN.find(w => w.id === r.when), ...r.todo.map(([id]) => Zeichnung.DO.find(d => d.id === id))]);
  if (parts.some(p => p.stage > task.stage)) report(task.id, 'Musterlösung braucht Bausteine aus einer späteren Etappe');
  if (task.stage < 4 && program.some(r => r.todo.some(s => s[0].startsWith('fig') && s[2]))) report(task.id, 'Musterlösung benutzt „Wachsen“ zu früh');
  if (task.stage < 5 && task.extra.arms > 1) report(task.id, 'Mandala-Maschine zu früh');
  const size = Programm.sizeOf(program);
  const run = attempt(task, program);
  const { box } = Zeichenschule.targetOf(task);
  console.log(`${starsOf(run) === 3 ? '✓' : '✗'} ${task.stage} ${task.title}: ${starsOf(run)} Sterne, ${size} von ${task.small} Bausteinen, ${run.picture.strokes.length} Striche, ${run.picture.seconds.toFixed(0)} s, Halbmesser ${box.r.toFixed(0)}`);
  if (starsOf(run) < 3) report(task.id, 'Musterlösung bringt keine drei Sterne');
  if (size > task.small) report(task.id, 'Musterlösung hat zu viele Bausteine');

  // Ein Winkel um 8° daneben, eine Länge um 15 daneben, einmal zu wenig wiederholt: Das darf nicht sauber heißen.
  // Zwölf Dreiecke sind eine Ausnahme, da zeichnet das letzte nur noch vorhandene Linien nach.
  let tried = 0;
  program.forEach((r, a) => r.todo.forEach((step, b) => {
    const change = (i, by) => {
      const next = own(program);
      next[a].todo[b][i] += by;
      if (!Zeichnung.isProgram(next)) return;
      tried++;
      const { won } = attempt(task, next);
      if (won && won.quick && !(task.id === 'sternblume' && step[0] === 'figb')) report(task.id, `gelingt auch mit ${step[0]} ${next[a].todo[b][i]} statt ${step[i]}`);
    };
    const lastTurn = ['rechts', 'links'].includes(step[0]) && b === r.todo.length - 1 && r.when === 'sonst';
    if (['rechts', 'links'].includes(step[0]) && !lastTurn) change(1, step[1] > 170 ? -8 : 8);
    if (step[0] === 'vor') change(1, 15);
    if (step[0].startsWith('fig')) change(1, -1);
  }));
  if (tried < 2) report(task.id, 'zu wenig Gegenproben');
  if (attempt(task, [rule('sonst')]).won) report(task.id, 'gelingt auch ohne Programm');
}

// ==================== WILDE PROGRAMME ====================
const roll = (seed => () => (seed = seed * 48271 % 2147483647) / 2147483647)(4711);
const pick = list => list[Math.floor(roll() * list.length)];
const valueFor = options => { if (!options.slider) return pick(options)[0]; const [min, max, step] = options.slider; return min + step * Math.floor(roll() * ((max - min) / step + 1)); };
const random = () => {
  const names = ['figa', 'figb', 'figc'].filter(() => roll() < 0.7);
  return [...names, 'sonst'].map(when => ({ when, todo: Array.from({ length: 1 + Math.floor(roll() * 8) }, () => { const d = pick(Zeichnung.DO.filter(x => x.id !== when)); return [d.id, ...d.args.map(valueFor)]; }) }));
};
let [slowest, longest, full] = [0, 0, 0];
const samples = [];
for (let i = 0; i < 400; i++) {
  const program = own(random());
  if (!Zeichnung.isProgram(program)) report('Zufall', JSON.stringify(program));
  const started = performance.now();
  const picture = Zeichnung.create(program, { arms: pick(Zeichnung.ARMS), mirror: roll() < 0.5 });
  slowest = Math.max(slowest, performance.now() - started);
  longest = Math.max(longest, picture.strokes.length);
  full += picture.full;
  if (picture.strokes.length > Zeichnung.LIMIT || picture.items.some(x => !Number.isFinite(x.x1 + x.y1 + x.a1 + x.to))) report('Zufall', 'Zeichnung ist zu lang oder verrechnet');
  if (samples.length < 45 && picture.strokes.length > 3) samples.push({ name: `Turbo-Test-${i}`, look: {}, program, extra: picture.extra });
}
console.log(`400 Zufallsbilder: höchstens ${longest} Striche, ${full} Blätter voll, längste Rechenzeit ${slowest.toFixed(0)} ms`);
if (slowest > 400) report('Zufall', 'rechnet zu lange');
// Figuren, die sich gegenseitig aufrufen, dürfen nicht hängen bleiben.
Zeichnung.create([rule('figa', ['figb', 36, 0], ['vor', 5]), rule('figb', ['figc', 36, 0], ['rechts', 1]), rule('figc', ['figa', 36, 0]), rule('sonst', ['figa', 36, 30])]);

// ==================== AUSSTELLUNG ====================
for (const count of [1, 2, 6, 7, 30, 45]) {
  const robots = samples.slice(0, count);
  for (const [finale, act] of [[false, 0], [true, 0], [true, 1]]) {
    const data = own(Kunst.actData({ act, finale, seed: 77 + count, robots }));
    const sim = Kunst.createShow(data);
    const front = Array(count).fill(0);
    while (sim.t < data.seconds) { sim.step(); sim.events.forEach(e => e.who.forEach(i => { front[i]++; })); }
    if (data.kind !== 'gemeinsam' && front.some(n => n !== 1)) report(`Ausstellung mit ${count}`, `${data.kind}: ${front.join()}`);
    if (sim.lit.length) report(`Ausstellung mit ${count}`, `${data.kind} endet, bevor alle Bilder dran waren`);
    if (!finale) console.log(`Ausstellung mit ${count}: ${data.seconds.toFixed(0)} Sekunden, Vernissage ${Kunst.actData({ act: 0, finale: true, seed: 1, robots }).seconds.toFixed(0)} Sekunden`);
  }
}
for (let count = 1; count <= 45; count++) {
  const { part, spots } = Blatt.wreath(count);
  const at = spots.map(({ far, turn }) => [Math.sin(turn * Math.PI / 180) * far, Math.cos(turn * Math.PI / 180) * far]);
  let gap = 9;
  at.forEach((a, i) => at.slice(i + 1).forEach(b => { gap = Math.min(gap, Math.hypot(a[0] - b[0], a[1] - b[1])); }));
  if (spots.length !== count || gap < part * 1.98 || spots.some(s => s.far + part > 1.0001)) report('Gemeinschaftsbild', `${count} Bilder: ${spots.length} Plätze, Abstand ${(gap / part).toFixed(2)}`);
  if ([2, 7, 30, 45].includes(count)) console.log(`Gemeinschaftsbild aus ${count}: jedes ${(part * 100).toFixed(0)} % so groß wie das Ganze, ${new Set(spots.map(s => s.ring)).size} Ringe`);
}

// ==================== TITEL ====================
const titles = Array(30).fill(0);
const had = Array.from({ length: 30 }, () => []);
let last = Array(30).fill(null);
for (let stage = 1; stage <= 6; stage++) {
  const robots = Array.from({ length: 30 }, (_, i) => (stage < 3 ? { ...samples[i], program: own(Zeichenschule.TASKS[(i + stage) % 6].figure), extra: off } : samples[(i * 7 + stage) % 45]));
  const sums = own(Kunst.results(Kunst.createShow(own(Kunst.actData({ act: 0, finale: false, seed: stage, robots }))))).map(r => own(KunstPreise.total([r])));
  const awards = own(KunstPreise.award(sums.map((sum, i) => ({ key: i, sum, last: last[i], size: Programm.sizeOf(robots[i].program), changes: i % 9, titles: titles[i], had: had[i] })), 6));
  if (awards.length !== 6 || new Set(awards.map(a => a.key)).size !== 6) report('Titel', `Etappe ${stage}: ${awards.length}`);
  awards.forEach(a => { titles[a.key]++; had[a.key].push(a.id); if (/undefined|NaN|Infinity/.test(a.text)) report('Titel', a.text); });
  if (stage === 3) awards.forEach(a => console.log(`   ${a.name}: ${a.text}`));
  last = sums;
}
console.log(`Titel nach fünf Etappen und Finale: ${titles.filter(Boolean).length} von 30 Robotern haben mindestens einen`);
if (titles.filter(n => !n).length > 4) report('Titel', 'zu ungleich verteilt');

[null, [], [rule('sonst', ['vor', 62])], [rule('sonst', ['rechts', 0])], [rule('sonst', ['farbe', 9])], [rule('figa'), rule('figa'), rule('sonst')], [rule('sonst', ['figa', 37, 0])]].forEach((p, i) => { if (Zeichnung.isProgram(p)) report('Eingabe', `${i} müsste ungültig sein`); });
[null, 0, { arms: 7, mirror: false }, { arms: 6 }, { arms: 6, mirror: 1 }].forEach((x, i) => { if (Zeichnung.isExtra(x)) report('Eingabe', `Einstellung ${i} müsste ungültig sein`); });
console.log(`${Zeichenschule.TASKS.length} Vorlagen geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
