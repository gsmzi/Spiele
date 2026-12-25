/* Schätz-Duell auf dem Handy eines Teams, Ablauf siehe gemeinsam/team-handy.js */
(function () {
  'use strict';

  const { el } = Basis;

  TeamHandy.start({
    page: 'schaetzduell/team.html',
    open: ['frage', 'tipps', 'raten'],
    input: { inputmode: 'decimal', maxlength: 24, 'aria-label': 'Eure Schätzung' },
    placeholder: ({ question }) => (question.year ? 'Jahr' : question.unit || 'Zahl'),

    read(text, { question }) {
      const n = Zahlen.parse(text, question);
      return { valid: n !== null, preview: n === null ? 'Keine Zahl' : Zahlen.format(n, question) };
    },

    describe: (tip, { mode, compare, question }) =>
      (mode === 'vergleich' ? compare[tip] : Zahlen.format(Zahlen.parse(tip, question), question)),

    // „Mehr oder weniger?“: zwei große Knöpfe statt des Eingabefelds
    renderExtra(box, { mode, left, compare }, { isNew, tip, send }) {
      if (mode !== 'vergleich') {
        box.replaceChildren();
        return false;
      }
      if (isNew || !box.firstChild) {
        box.replaceChildren(
          el('p', {}, `Zum Vergleich: ${left}`),
          el('div', { class: 'big-bets', role: 'group', 'aria-label': 'Euer Tipp' }, ...['less', 'more'].map(side =>
            el('button', { class: 'big-bet', 'data-side': side, onclick: () => send(side) }, compare[side]))));
      }
      box.querySelectorAll('.big-bet').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.side === tip)));
      return true;
    },

    result({ title, solution, note, tips, gains }, team) {
      return { title, headline: solution, note, text: tips[team] ? `Euer Tipp: ${tips[team]}` : 'Von euch kam kein Tipp.', gain: gains[team] };
    }
  });
})();
