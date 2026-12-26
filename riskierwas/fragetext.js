/*
 * Fragen als Text, zum Eintippen, Einfügen und Weitergeben:
 *
 *   Welche Tiere legen Eier?
 *   + Schnabeltier | obwohl es ein Säugetier ist
 *   - Fledermaus
 *
 * Erst die Frage, dann je Zeile eine Antwort, richtige mit +, falsche mit -. Nach dem senkrechten
 * Strich steht eine Anmerkung, sie erscheint erst nach dem Aufdecken. Leerzeilen zählen nicht.
 */
window.Fragetext = (function () {
  'use strict';

  const MIN = 4;
  const MAX = 16;
  // Textprogramme machen aus dem Minus gern einen längeren Strich
  const ANSWER = /^([+✓✔]|[-–—−✗✘])\s*(.*)$/u;

  const linesOf = source => source.split(/\r?\n/).map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);

  function parse(source) {
    const question = [];
    const answers = [];
    for (const line of linesOf(source)) {
      const [, sign, rest] = line.match(ANSWER) || [];
      if (!sign) {
        question.push(line);
        continue;
      }
      const [text, ...note] = rest.split('|').map(part => part.trim());
      if (text) answers.push({ text, right: /[+✓✔]/u.test(sign), note: note.join(' ') });
    }
    return { text: question.join(' '), answers: answers.slice(0, MAX), surplus: Math.max(0, answers.length - MAX) };
  }

  const isPlayable = ({ text, answers }) =>
    Boolean(text) && answers.length >= MIN && answers.some(a => a.right) && answers.some(a => !a.right);

  // Was an einer Frage noch fehlt oder auffällt, in ganzen Sätzen
  function problems({ text, answers, surplus }) {
    const seen = answers.map(a => a.text.toLowerCase());
    const twice = answers.filter((a, i) => seen.indexOf(a.text.toLowerCase()) < i).map(a => `„${a.text}“`);
    return [
      !text && 'Die Frage fehlt.',
      answers.length < MIN && `Es braucht mindestens ${MIN} Antworten.`,
      answers.length > 0 && !answers.some(a => a.right) && 'Eine richtige Antwort (+) fehlt.',
      answers.length > 0 && !answers.some(a => !a.right) && 'Eine falsche Antwort (-) fehlt.',
      twice.length > 0 && `Doppelt: ${twice.join(', ')}.`,
      surplus > 0 && `Es passen nur ${MAX} Antworten, ${surplus === 1 ? 'die letzte fällt' : `die letzten ${surplus} fallen`} weg.`
    ].filter(Boolean);
  }

  // Mehrere Fragen am Stück: Nach den Antworten beginnt mit jeder anderen Zeile eine neue Frage.
  function split(text) {
    const sources = [];
    let answered = true;
    for (const line of linesOf(text)) {
      const isAnswer = ANSWER.test(line);
      if (!sources.length || (answered && !isAnswer)) sources.push([]);
      sources[sources.length - 1].push(line);
      answered = isAnswer;
    }
    return sources.map(lines => lines.join('\n'));
  }

  function write({ text, answers }) {
    const plain = part => part.replace(/\|/g, '/');   // der Strich trennt schon die Anmerkung ab
    return [text, ...answers.map(a => `${a.right ? '+' : '-'} ${plain(a.text)}${a.note ? ` | ${plain(a.note)}` : ''}`)].join('\n');
  }

  return { MIN, MAX, parse, isPlayable, problems, split, write };
})();
