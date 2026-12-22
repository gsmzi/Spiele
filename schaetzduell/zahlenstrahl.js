/*
 * Der Zahlenstrahl als Maßband: Jedes Team hat eine eigene Zeile, damit sich Tipps
 * nie verdecken. Der Bereich richtet sich zuerst nur nach den Tipps und verrät so
 * nichts über die Lösung; bei der Auflösung wird er bei Bedarf weiter.
 */
window.Zahlenstrahl = (function () {
  'use strict';

  const { el } = Basis;

  function create(container) {
    const ticks = el('div', { class: 'tape-ticks' });
    const lanes = el('div', { class: 'lanes' });
    const flagValue = el('span', { class: 'flag-value' });
    const flagNote = el('span', { class: 'flag-note' });
    const solution = el('div', { class: 'solution' }, el('div', { class: 'flag' }, flagValue, flagNote));
    container.replaceChildren(lanes, solution, el('div', { class: 'tape' }, ticks));

    let markers = [];
    let range = null;
    const percent = value => (value - range.from) / (range.to - range.from) * 100;

    function placeAll(question, tips) {
      ticks.replaceChildren(...range.ticks.map(t => el('div', { class: 'tick', vars: { '--x': percent(t) + '%' } },
        el('span', {}, Zahlen.plain(t, question)))));
      markers.forEach(({ node, tip }) => {
        const x = percent(tip);
        node.style.setProperty('--x', x + '%');
        node.classList.toggle('is-flipped', x > 50);
      });
    }

    return {
      /*
       * tips: { Teamnummer: Zahl }, teams: Teams des Spiels.
       * revealed: Lösung in den Bereich aufnehmen; result: Wertung anzeigen (oder null)
       */
      render({ question, teams, tips, revealed, result }) {
        const values = Object.values(tips);
        range = Zahlen.axis(revealed ? [...values, question.value] : values, question);
        const known = markers.length === values.length && markers.every(m => tips[m.team] === m.tip);
        if (!known) {
          markers = Object.entries(tips).map(([i, tip]) => {
            const label = el('span', { class: 'marker-label' });
            const node = el('div', { class: 'marker', vars: { '--team': teams[i].color } }, el('span', { class: 'marker-dot' }), label);
            return { team: Number(i), tip, node, label };
          });
          lanes.replaceChildren(...markers.map(m => el('div', { class: 'lane' }, m.node)));
          lanes.style.setProperty('--lanes', markers.length);
        }
        placeAll(question, tips);
        for (const m of markers) {
          m.label.replaceChildren(
            el('span', { class: 'marker-name' }, teams[m.team].name), ` ${Zahlen.plain(m.tip, question)}`,
            result ? el('span', { class: 'marker-diff' }, Zahlen.difference(m.tip, question)) : '');
          m.node.classList.toggle('is-best', Boolean(result && result.best.includes(m.team)));
          m.node.classList.toggle('is-dim', Boolean(result && !result.best.includes(m.team)));
        }
      },

      // state: 'aus', 'sucht' (Fähnchen wandert während des Trommelwirbels) oder 'steht'
      setSolution(state, question) {
        solution.className = `solution is-${state}`;
        if (state === 'aus') return;
        const x = percent(question.value);
        flagValue.textContent = state === 'steht' ? Zahlen.format(question.value, question) : '?';
        flagNote.textContent = state === 'steht' && question.note ? question.note : '';
        solution.style.setProperty('--x', state === 'steht' ? x + '%' : '50%');
        solution.classList.toggle('is-left', state === 'steht' && x < 18);
        solution.classList.toggle('is-right', state === 'steht' && x > 82);
      }
    };
  }

  return { create };
})();
