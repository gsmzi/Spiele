/*
 * Die Regeln von „Riskier was!“, ohne Anzeige (nach Änderungen: node werkzeuge/riskier-pruefen.mjs).
 * Alle Funktionen ändern den Spielstand s:
 *   teams    [{ score, … }]
 *   answers  [{ text, right, note, open, late }], richtige und falsche gemischt; late: erst am Ende aufgedeckt
 *   active   Team, das gerade aufdeckt
 *   base     so viel ist die nächste richtige Antwort wert, jede richtige erhöht sie um 50
 *   value    base abzüglich Punkteverfall
 *   pot      Punkte aus diesem Zug, die noch auf dem Spiel stehen
 *   last     was zuletzt geschah: { kind: 'richtig' | 'falsch' | 'sicher', text, points }
 *   gain     am Ende der Frage: { team, points } oder null
 *   done     alles ist aufgedeckt
 */
window.Riskier = (function () {
  'use strict';

  const STEP = 50;
  const DECAY = 0.9;

  function start(s, answers) {
    Object.assign(s, {
      answers: answers.map(({ text, right, note }) => ({ text, right, note, open: false })),
      base: STEP, value: STEP, pot: 0, last: null, gain: null, done: false
    });
  }

  function left(s) {
    const hidden = s.answers.filter(a => !a.open);
    const right = hidden.filter(a => a.right).length;
    return { right, wrong: hidden.length - right };
  }

  function bank(s) {
    const gain = s.pot ? { team: s.active, points: s.pot } : null;
    if (gain) s.teams[gain.team].score += gain.points;
    s.pot = 0;
    return gain;
  }

  function nextTeam(s) {
    s.active = (s.active + 1) % s.teams.length;
    s.value = s.base;
  }

  // Den Rest aufdecken; was noch auf dem Spiel steht, ist gewonnen
  function finish(s) {
    s.gain = bank(s);
    s.answers.forEach(a => {
      a.late = !a.open;
      a.open = true;
    });
    s.done = true;
  }

  function open(s, index) {
    const answer = s.answers[index];
    if (s.done || !answer || answer.open) return false;
    answer.open = true;
    if (answer.right) {
      s.last = { kind: 'richtig', text: answer.text, points: s.value };
      s.pot += s.value;
      s.base += STEP;
      s.value = s.base;
    } else {
      s.last = { kind: 'falsch', text: answer.text, points: s.pot };
      s.pot = 0;
      nextTeam(s);
    }
    // Sind nur noch richtige oder nur noch falsche übrig, gibt es nichts mehr zu riskieren.
    const { right, wrong } = left(s);
    if (!right || !wrong) finish(s);
    return true;
  }

  // Punkte sichern und den Zug abgeben
  function pass(s) {
    if (s.done) return;
    const gain = bank(s);
    s.last = gain && { kind: 'sicher', text: '', points: gain.points };
    nextTeam(s);
  }

  // Punkteverfall: Wer zögert, bekommt für die nächste Antwort weniger.
  function decay(s) {
    s.value = Math.max(1, Math.ceil(s.value * DECAY));
  }

  return { STEP, start, left, open, pass, finish, decay };
})();
