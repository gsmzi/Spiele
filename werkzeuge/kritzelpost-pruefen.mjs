/*
 * Prüft „Kritzelpost“ ohne Internet: Passen alle Begriffe auf die Karte, wandert jedes Blatt richtig
 * herum, und übersteht eine Zeichnung den Weg als Text?
 *
 * Aufruf:  node werkzeuge/kritzelpost-pruefen.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { loadData } from './quellen.mjs';

const MAX_TERM = 36;      // Zeichen
const Post = loadData('../kritzelpost/post.js', 'Post');
const topics = loadData('../kritzelpost/begriffe.js', 'KRITZELPOST_BEGRIFFE');
let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };

// ==================== BEGRIFFE ====================
let count = 0;
for (const topic of topics) {
  const rows = topic.text.split('\n').filter(line => line.trim());
  const { terms, tooLong } = Post.parseTerms(topic.text);
  count += terms.length;
  if (tooLong) report(topic.name, `${tooLong} Begriffe sind zu lang`);
  if (terms.length + tooLong !== rows.length) report(topic.name, `${rows.length - terms.length} Begriffe stehen doppelt da`);
  if (terms.length < 40) report(topic.name, `nur ${terms.length} Begriffe`);
  terms.forEach(term => {
    if (term.length > MAX_TERM) report(topic.name, `„${term}“ hat ${term.length} Zeichen, höchstens ${MAX_TERM}`);
    if (/[„“"0-9]/.test(term)) report(topic.name, `„${term}“ enthält Anführungszeichen oder Ziffern`);
  });
}

// ==================== WEG DER BLÄTTER ====================
let rounds = 0;
for (let places = 2; places <= 32; places++) {
  for (const wish of [2, 4, 6]) {
    rounds++;
    const where = `${places} Plätze, ${wish} Stationen`;
    const steps = Post.stationsFor(wish, places);
    if (steps % 2 || steps > places || steps > wish) report(where, `${steps} Stationen gehen nicht`);
    const pool = Array.from({ length: places === 5 ? 4 : 90 }, (_, i) => `Begriff ${i}`);
    const sheets = Post.createSheets(places, pool);
    if (sheets.some(s => new Set(s.options).size !== s.options.length)) report(where, 'derselbe Begriff zweimal zur Wahl');
    for (let step = 0; step < steps; step++) {
      const tasks = sheets.map((_, p) => Post.taskOf(sheets, step, p));
      if (new Set(tasks.map(t => t.sheet)).size !== places) report(where, `Schritt ${step}: zwei Plätze am selben Blatt`);
      tasks.forEach((task, p) => {
        if (task.kind !== Post.kindOf(step)) report(where, 'falsche Art');
        if (step && sheets[task.sheet].cards.some(c => c.by === p)) report(where, `Platz ${p} sieht ein Blatt zweimal`);
        if (step && task.from !== sheets[task.sheet].cards[step - 1].by) report(where, 'falscher Absender');
        if (task.kind === 'bild' && step && !task.text) report(where, 'nichts zum Zeichnen');
      });
      // Jeder siebte Beitrag fehlt, als wäre dort der Akku leer.
      Post.closeStep(sheets, step, tasks.map((task, p) => ((p * 7 + step) % 7 === 3 ? null
        : { term: task.options && task.options[task.options.length - 1], data: task.kind === 'bild' ? `00${'0a0b'}` : `Rat ${p}` })));
    }
    if (sheets.some(s => s.cards.length !== steps || s.cards[steps - 1].kind !== 'text')) report(where, 'endet nicht mit einem Begriff');
  }
}

// ==================== EINZELNE REGELN ====================
const sheet = (term, ...cards) => ({ options: [term], term, votes: {}, ok: null, cards: cards.map(([by, kind, data]) => ({ by, kind, data })) });
const arrived = (term, last) => Post.hasArrived(sheet(term, [0, 'bild', '00aaaa'], [1, 'text', last]));
[['Elefant im Fahrstuhl', 'elefant im  Fahrstuhl!'], ['Der Froschkönig', 'Froschkönig'], ['U-Boot', 'u boot'], ['Größe', 'grösse']].forEach(([a, b]) => { if (!arrived(a, b)) report('Vergleich', `„${b}“ müsste „${a}“ sein`); });
[['Leuchtturm', ''], ['Leuchtturm', 'Turm'], ['Die', 'Das']].forEach(([a, b]) => { if (arrived(a, b)) report('Vergleich', `„${b}“ ist nicht „${a}“`); });
{
  const s = sheet('Igel', [0, 'bild', '00aaaa'], [1, 'text', 'Igel'], [2, 'bild', ''], [3, 'text', 'Kaktus']);
  if (Post.mayVote(s, 0, 0) || Post.mayVote(s, 0, 2) || !Post.mayVote(s, 0, 1) || Post.mayVote(s, 0, 9)) report('Herzen', 'falsch erlaubt oder verboten');
  s.votes = { 0: 1, 2: 1, 3: 0 };
  if (Post.scores([s], 4).join() !== '1,2,0,0') report('Punkte', Post.scores([s], 4).join());
  s.ok = true;
  if (Post.scores([s], 4).join() !== '2,3,1,1') report('Punkte mit angekommenem Begriff', Post.scores([s], 4).join());
}

// ==================== ZEICHNUNGEN ====================
const context = { window: {}, Basis: { el: () => ({}), svg: () => ({}) } };
vm.runInNewContext(fs.readFileSync(new URL('../kritzelpost/stift.js', import.meta.url), 'utf8'), context);
const { Stift } = context.window;
let drawn = 0;
for (let seed = 1; seed <= 300; seed++) {
  // Ein gekrümmter Strich mit vielen Punkten, wie ihn ein Finger macht
  const points = Array.from({ length: 5 + seed }, (_, i) => [500 + 400 * Math.sin(i / 9 + seed), 600 + 500 * Math.cos(i / 13)]);
  const slim = Stift.simplify(points);
  const code = Stift.encodeStroke({ color: seed % 9, size: seed % 3, points: slim });
  if (!Stift.isDrawing(code)) report('Zeichnung', `gilt nicht: ${code.slice(0, 30)}`);
  const [back] = Stift.decode(code);
  if (back.color !== seed % 9 || back.size !== seed % 3 || back.points.length !== slim.length) report('Zeichnung', 'kommt verändert zurück');
  if (back.points.some(([x, y], i) => Math.abs(x - slim[i][0]) > 0.51 || Math.abs(y - slim[i][1]) > 0.51)) report('Zeichnung', 'Punkte verschoben');
  // Kein weggelassener Punkt darf sichtbar neben der Linie liegen.
  const off = Math.max(...points.map(([x, y]) => Math.min(...slim.slice(1).map((b, i) => {
    const a = slim[i];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1)));
    return Math.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1]));
  }))));
  if (off > 2.5) report('Zeichnung', `Linie ${off.toFixed(1)} daneben`);
  drawn++;
}
['x', '00', '00aaa', '30aaaa 9', '05aaaa', '00AAAA', null, 7, `00${'aaaa'.repeat(7000)}`].forEach(code => { if (Stift.isDrawing(code)) report('Zeichnung', `müsste ungültig sein: ${String(code).slice(0, 20)}`); });

console.log(`${count} Begriffe in ${topics.length} Themen, ${rounds} Runden und ${drawn} Striche geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
