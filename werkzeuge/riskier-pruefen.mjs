/*
 * Prüft „Riskier was!“ (ohne Internet): Ist jede Frage vollständig, eindeutig und kurz genug, liest das Spiel
 * die Schreibweise richtig, und stimmen die Regeln? Dafür spielt es Tausende Fragen mit zufälligen Zügen durch.
 * Ob eine Antwort sachlich stimmt, kann das Werkzeug nicht wissen.
 *
 * Aufruf:  node werkzeuge/riskier-pruefen.mjs
 */
import { loadData } from './quellen.mjs';

const MAX = { question: 110, answer: 62, note: 100 };   // Zeichen; so passt alles auf 1024 × 768
const GAMES = 400;
const topics = new Map(loadData('../riskierwas/fragen.js', 'RISKIERWAS_FAECHER'));
const questions = loadData('../riskierwas/fragen.js', 'RISKIERWAS_FRAGEN');
const { parse, problems, split, write, isPlayable } = loadData('../riskierwas/fragetext.js', 'Fragetext');
const Riskier = loadData('../riskierwas/regeln.js', 'Riskier');

let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };
const expect = (what, ok) => { if (!ok) report('Regeln', what); };

// ==================== FRAGEN ====================
const ids = new Set();
const texts = new Set();
for (const { id, age, topic, source } of questions) {
  const q = parse(source);
  if (!/^q\d{3}$/.test(id) || ids.has(id)) report(id, 'Kennung fehlt, ist doppelt oder sieht anders aus als „q001“');
  if (texts.has(q.text)) report(id, `Frage steht doppelt da: ${q.text}`);
  if (![10, 13, 16].includes(age)) report(id, `Schwierigkeit ${age} gibt es nicht`);
  if (!topics.has(topic)) report(id, `Fach „${topic}“ gibt es nicht`);
  if (q.answers.length !== 16) report(id, `${q.answers.length} statt 16 Antworten`);
  if (write(q) !== source) report(id, 'die Schreibweise weicht ab, zum Beispiel durch doppelte Leerzeichen');
  problems(q).forEach(text => report(id, text));
  if (q.text.length > MAX.question) report(id, `Frage hat ${q.text.length} Zeichen, höchstens ${MAX.question}`);
  for (const { text, note } of q.answers) {
    if (text.length > MAX.answer) report(id, `„${text}“ hat ${text.length} Zeichen, höchstens ${MAX.answer}`);
    if (note.length > MAX.note) report(id, `Anmerkung „${note}“ hat ${note.length} Zeichen, höchstens ${MAX.note}`);
  }
  ids.add(id);
  texts.add(q.text);
}

// ==================== SCHREIBWEISE ====================
const pasted = split('Frage eins?\r\n+ a | x\r\n– b\r\n\r\nFrage\r\nzwei?\r\n✓ c\r\n- d');
expect('mehrere Fragen trennen', pasted.length === 2 && parse(pasted[1]).text === 'Frage zwei?');
expect('langer Strich zählt als Minus', parse(pasted[0]).answers[1].right === false && parse(pasted[0]).answers[0].note === 'x');
expect('unvollständige Frage erkennen', !isPlayable(parse('Nur eine?\n+ a\n- b')) && problems(parse('')).length > 0);
expect('höchstens 16 Antworten', parse(`F?\n${'+ a\n'.repeat(18)}`).answers.length === 16);

// ==================== REGELN ====================
const table = (...right) => {
  const state = { teams: [{ score: 0 }, { score: 0 }, { score: 0 }], active: 0 };
  Riskier.start(state, right.map((r, i) => ({ text: `${i}`, right: r, note: '' })));
  return state;
};
let s = table(true, true, true, false, false);
Riskier.open(s, 0);
Riskier.open(s, 1);
expect('50 und 100 Punkte stehen auf dem Spiel', s.pot === 150 && s.value === 150 && s.teams[0].score === 0);
Riskier.pass(s);
expect('gesichert, das nächste Team spielt um den höheren Wert', s.teams[0].score === 150 && s.active === 1 && s.pot === 0 && s.value === 150);
Riskier.decay(s);
expect('Punkteverfall senkt nur den Wert der nächsten Antwort', s.value === 135 && s.base === 150);
Riskier.open(s, 3);
expect('falsche Antwort: Zug weiter, Wert wieder voll', s.active === 2 && s.value === 150 && s.last.kind === 'falsch' && !s.done);
Riskier.open(s, 2);
expect('letzte richtige beendet die Frage und zählt', s.done && s.teams[2].score === 150 && s.gain.points === 150 && s.answers[4].open && s.answers[4].late);
s = table(true, true, false);
Riskier.open(s, 0);
Riskier.open(s, 2);
expect('letzte falsche beendet die Frage, die Punkte sind weg', s.done && s.teams.every(t => t.score === 0) && !s.gain && s.active === 1);
expect('nach dem Ende ändert sich nichts mehr', !Riskier.open(s, 1) && s.active === 1);

// Zufällige Spiele: Niemand bekommt mehr, als eine Frage hergibt, und jede Frage endet.
for (let game = 0; game < GAMES; game++) {
  const state = { teams: [{ score: 0 }, { score: 0 }, { score: 0 }, { score: 0 }], active: game % 4 };
  const { answers } = parse(questions[game % questions.length].source);
  const right = answers.filter(a => a.right).length;
  const most = Riskier.STEP * right * (right + 1) / 2;
  Riskier.start(state, answers);
  let moves = 0;
  while (!state.done && moves++ < 500) {
    const hidden = state.answers.map((a, i) => (a.open ? -1 : i)).filter(i => i >= 0);
    if (Math.random() < 0.2) Riskier.pass(state);
    else Riskier.open(state, hidden[Math.floor(Math.random() * hidden.length)]);
  }
  const sum = state.teams.reduce((total, t) => total + t.score, 0);
  if (!state.done || sum > most || sum % Riskier.STEP) report('Regeln', `Spiel ${game}: ${sum} Punkte nach ${moves} Zügen, möglich sind ${most}`);
}

console.log(`${questions.length} Fragen in ${topics.size} Fächern und ${GAMES} Spiele geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
