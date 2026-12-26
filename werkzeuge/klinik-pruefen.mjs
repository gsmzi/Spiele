/*
 * Prüft die Roboter-Klinik ohne Internet: Ist jeder Patient wirklich krank und mit dem gesunden Programm
 * wirklich gesund, stimmt die Zahl der Fehler, sitzt der Fehler im Konsil da, wo er stehen soll?
 *
 * Aufruf:  node werkzeuge/klinik-pruefen.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

const context = { window: {}, performance, document: {}, Path2D: class {}, Basis: { listNames: names => names.join(', '), el: () => ({}) }, Robbi: { standUp() {}, colorOf: () => '#fff' } };
vm.createContext(context);
const FILES = ['gemeinsam/programm.js', 'gemeinsam/gleichlauf.js', 'gemeinsam/preise.js',
  ...['arena', 'aufgaben', 'preise', 'ring', 'sumo'].map(f => `robosumo/${f}.js`), ...['tanz', 'aufgaben', 'preise', 'flaeche', 'disko'].map(f => `robodisko/${f}.js`),
  ...['strecken', 'fahrt', 'aufgaben', 'preise', 'bahn', 'flitzer'].map(f => `linienflitzer/${f}.js`), ...['zeichnung', 'aufgaben', 'preise', 'blatt', 'galerie', 'kunst'].map(f => `zeichenroboter/${f}.js`),
  'roboklinik/patienten.js', 'roboklinik/behandlung.js', 'roboklinik/preise.js', 'roboklinik/station.js', 'roboklinik/klinik.js'];
for (const file of FILES) {
  vm.runInContext(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), context);
  Object.assign(context, context.window);
}
const { Patienten, Behandlung, Klinik, KlinikPreise } = context;
const own = value => JSON.parse(JSON.stringify(value));
let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };

const finish = (patient, program) => {
  const run = Behandlung.create(patient, own(program));
  while (run.state === 'laeuft') run.step();
  return run;
};
const ids = new Set();
for (const p of [...Patienten.PATIENTS, ...Patienten.CASES]) {
  if (ids.has(p.id)) report(p.id, 'Kennung doppelt');
  ids.add(p.id);
  const { valid } = Behandlung.WARDS[p.ward];
  if (!valid(own(p.healthy)) || !valid(own(p.sick))) report(p.id, 'Programm ist ungültig');
  const [well, ill] = [finish(p, p.healthy), finish(p, p.sick)];
  const n = Behandlung.cuts(p.sick, p.healthy);
  const want = p.stage === 5 && !p.spot ? 2 : 1;
  console.log(`${well.won && !ill.won && n === want ? '✓' : '✗'} ${p.stage} ${p.name} (${Behandlung.WARDS[p.ward].name}): gesund ${well.state}, krank ${ill.state}, ${n} Eingriff${n === 1 ? '' : 'e'}`);
  if (!well.won || !well.won.quick || !well.won.small) report(p.id, 'mit dem gesunden Programm nicht geheilt');
  if (ill.won) report(p.id, 'ist gar nicht krank');
  if (n !== want && p.id !== 'gustav') report(p.id, `${n} Eingriffe nötig, gedacht waren ${want}`);
  if (p.spot) {
    const [r, s] = p.spot;
    if (JSON.stringify(p.sick[r].todo[s]) === JSON.stringify(p.healthy[r].todo[s])) report(p.id, 'der gezeigte Baustein ist gar nicht krank');
  }
  if (!p.finding || !p.says || !p.goal || (!p.spot && (p.tips || []).length < 2)) report(p.id, 'Text fehlt');
}
for (const base of Patienten.BASES) {
  if (!Behandlung.isCured(base, own(base.healthy))) report(base.id, 'gesundes Programm ist nicht gesund');
  if (Behandlung.isPatient(own(base.healthy), { base: base.id })) report(base.id, 'gesund, gilt aber als Patient');
}
for (const d of Patienten.DEMOS) if (!finish(d, d.healthy).won || finish(d, d.sick).won) report(d.id, 'Beispiel am Beamer stimmt nicht');

// ==================== KONSIL, TAUSCH UND FEST ====================
const crew = n => Array.from({ length: n }, (_, i) => {
  const base = Patienten.BASES[i % Patienten.BASES.length];
  const own_ = { wabe: ['igor', 'sick'], viola: ['otto', 'sick'], kim: ['karl', 'sick'], herz: ['flora', 'sick'] }[base.id];
  return { rid: `r${i}`, name: `Turbo-Test-${i}`, look: { c: i % 10, f: i % 8, h: i % 10 }, program: i % 3 && own_ ? own(Patienten.PATIENTS.find(p => p.id === own_[0]).sick) : i % 2 ? own(base.healthy) : [], extra: { base: base.id } };
});
const titles = Array(30).fill(0);
const had = Array.from({ length: 30 }, () => []);
for (let stage = 1; stage <= 6; stage++) {
  const rounds = [];
  for (let act = 0; act < 2; act++) {
    const robots = crew(30);
    const started = performance.now();
    const data = own(Klinik.actData({ stage, act, finale: stage > 5, seed: stage * 100 + act, robots }));
    const sim = Klinik.createShow(data);
    const votes = {};
    robots.forEach((r, i) => { if (data.kind === 'tausch' ? i % 5 : i % 4) votes[r.rid] = data.kind === 'tausch' ? 'ok' : data.kind === 'konsil' ? (i % 2 ? Patienten.CASES.find(c => c.id === data.id).spot.join('.') : '0.0') : undefined; });
    let reveals = 0;
    while (sim.t < data.seconds) { sim.step(); reveals += sim.events.filter(e => e.type === 'befund').length; }
    const show = { key: 'x', data, sim, votes, over: true };
    if (data.kind === 'konsil' && (reveals !== 1 || !sim.revealed)) report(data.id, 'keine Auflösung');
    if (data.kind === 'tausch') {
      if (new Set(data.care).size !== 30 || data.care.some((p, d) => p === d)) report('Tausch', 'Patienten sind falsch verteilt');
      data.cases.forEach((c, i) => { if (!Behandlung.isPatient(c.program, c.extra) && c.program.length) report('Tausch', `Patient ${i} ist gar nicht krank`); });
      if (Klinik.healedBy(show).size !== 30) report('Tausch', 'am Ende sind nicht alle gesund');
      robots.forEach(r => { const task = Klinik.kit.duty(data, r.rid); if (!task || !task.patient || Behandlung.isCured(task.patient, own(task.patient.sick))) report('Tausch', 'Aufgabe fehlt'); if (!Behandlung.isCured(task.patient, own(task.patient.healthy))) report('Tausch', 'nicht heilbar'); });
    }
    if (/undefined|NaN/.test(Klinik.kit.gauge(show))) report('Anzeige', Klinik.kit.gauge(show));
    console.log(`Etappe ${stage}, ${Klinik.kit.actTitle(act + 1, 2, data)}: ${data.seconds.toFixed(0)} s, ${(JSON.stringify(data).length / 1024).toFixed(1)} KB, ${(performance.now() - started).toFixed(0)} ms; ${Klinik.kit.gauge(show)}`);
    rounds.push(own(Klinik.results(sim, data, votes)));
  }
  const awards = own(KlinikPreise.award(titles.map((n, i) => ({ key: i, sum: KlinikPreise.total(rounds.map(r => r[i])), last: null, size: stage === 5 && i % 2 ? 4 : 0, changes: i % 7, titles: n, had: had[i], stars: Object.fromEntries(Patienten.PATIENTS.filter(p => p.stage <= stage && (p.id.charCodeAt(0) + i) % 3).map(p => [p.id, 1 + i % 3])) })), 6));
  if (awards.length !== 6 || new Set(awards.map(a => a.key)).size !== 6) report('Titel', `Etappe ${stage}: ${awards.length}`);
  awards.forEach(a => { titles[a.key]++; had[a.key].push(a.id); if (/undefined|NaN/.test(a.text)) report('Titel', a.text); });
  if (stage === 5) awards.forEach(a => console.log(`   ${a.name}: ${a.text}`));
}
console.log(`Titel nach fünf Etappen und Finale: ${titles.filter(Boolean).length} von 30 Robotern haben mindestens einen`);
if (titles.filter(n => !n).length > 4) report('Titel', 'zu ungleich verteilt');
console.log(`${Patienten.PATIENTS.length} Patienten, ${Patienten.CASES.length} Fälle fürs Konsil und ${Patienten.BASES.length} gesunde Programme geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
