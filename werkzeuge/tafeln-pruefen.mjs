/*
 * Prüft die Tafeln des Familienduells (Internet nötig): Stehen alle Zahlen in der genannten
 * Quelle, sind die Antworten absteigend sortiert und eindeutig zu erkennen?
 * PDF-Quellen kann das Werkzeug nicht lesen, sie werden zum Nachlesen aufgelistet.
 *
 * Aufruf:  node werkzeuge/tafeln-pruefen.mjs [--alle]     (--alle zeigt auch die Fundstellen)
 */
import { loadData, wikitexts, places, rounded, worldBank, pageText } from './quellen.mjs';

const showAll = process.argv.includes('--alle');
const boards = loadData('../familienduell/tafeln.js', 'FAMILIENDUELL_TAFELN').flatMap(g => g.boards);
const Answers = loadData('../familienduell/antworten.js', 'Antworten');

let count = 0;
let bad = 0;
const byHand = [];
const report = (board, text) => { bad++; console.log(`✗ ${board.question}\n    ${text}`); };

function checkText(board, answer, text, name) {
  const [answerText, value, , check] = answer;
  for (const n of [check ?? value].flat()) {
    const hits = text ? places(text, n) : [];
    if (!hits.length) report(board, `${answerText}: ${n} steht nicht in „${name}“`);
    else if (showAll) console.log(`✓ ${answerText}: ${n} (${hits.length}×)\n    … ${hits[0]}`);
  }
}

const wiki = await wikitexts([...new Set(boards.flatMap(b => b.wikiEach || (b.wiki ? [b.wiki] : [])))]);

for (const board of boards) {
  const values = board.answers.map(a => a[1]);
  if (values.some((v, i) => i && v > values[i - 1])) report(board, 'nicht absteigend sortiert');
  if (values.length < 4 || values.length > 8) report(board, `${values.length} Antworten statt 4 bis 8`);

  // Jede Schreibweise muss die eigene Antwort finden, nicht eine andere
  const forms = board.answers.map(a => [a[0], ...(board.bank ? (a[2] || []).slice(1) : a[2] || [])]);
  forms.forEach((list, i) => list.forEach(form => {
    const hit = Answers.find(form, forms);
    if (hit !== i) report(board, `„${form}“ führt zu „${hit < 0 ? 'nichts' : forms[hit][0]}“ statt zu „${list[0]}“`);
  }));

  count += values.length;
  if (board.bank) {
    const bank = await worldBank(board.bank, board.bankYear, board.answers.map(a => a[2][0]));
    for (const [text, value, [code]] of board.answers) {
      if (!bank.has(code) || !rounded(bank.get(code), value)) report(board, `${text}: hier ${value}, Weltbank ${bank.get(code)}`);
    }
  } else if (board.wiki || board.wikiEach) {
    board.answers.forEach((a, i) => {
      const title = board.wikiEach ? board.wikiEach[i] : board.wiki;
      checkText(board, a, wiki.get(title), title);
    });
  } else if (board.url.endsWith('.pdf')) {
    byHand.push(`${board.question}\n    ${board.source}: ${board.url}`);
  } else {
    const text = await pageText(board.url);
    board.answers.forEach(a => checkText(board, a, text, board.source));
  }
}
if (byHand.length) console.log(`Nur von Hand prüfbar (PDF):\n  ${byHand.join('\n  ')}`);
console.log(`${boards.length} Tafeln mit ${count} Zahlen geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
