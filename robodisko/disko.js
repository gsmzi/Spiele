/*
 * Verbindet die Roboter-Disko mit der gemeinsamen Roboter-Werkstatt, für Beamer (spiel.js) und Geräte (team.js).
 */
window.Disko = (function () {
  'use strict';

  const kit = {
    ...Tanz.KIT, icons: Flaeche.ICONS, isProgram: Tanz.isProgram, sizeOf: Programm.sizeOf, total: DiskoPreise.total,
    tasks: Tanzstunde.TASKS.map(t => t.id), titleOf: id => Tanzstunde.taskOf(id).title,
    words: { sensors: 'Welchen Teil willst du dazunehmen?', rule: '+ Neuer Teil', always: 'Welche Schritte gehören in den Tanz?', when: name => `Welche Schritte gehören zu „${name}“?`, empty: 'unten einen Schritt antippen', full: 'Dieser Teil ist voll.', up: 'nach oben', remove: 'Teil löschen' },
    hints: { quick: 'Baust du noch mehr verschiedene Schritte ein?', small: 'Geht es auch mit weniger Bausteinen?' },
    own: { title: 'Mein Tanz', take: 'Als meinen Tanz nehmen' },
    goLabel: 'Auf die Tanzfläche!', showMinutes: 4,
    actTitle: () => 'Showtime!',
    actText: 'Jede Gruppe kommt einmal ins Rampenlicht.',
    music: (data, offset) => `disko:${offset.toFixed(2)}:${data.beats}`
  };

  Robbi.standUp();

  const createRun = (task, program) => Tanzstunde.create(typeof task === 'string' ? Tanzstunde.taskOf(task) : task, program);

  function shuffled(count, seed) {
    let z = seed % 2147483647 || 1;
    const list = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      z = z * 48271 % 2147483647;
      const j = z % (i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // Zugabe im Finale: Da tritt jeder Roboter einmal ganz allein auf.
  function actData({ seed, robots, finale, act }) {
    const order = shuffled(robots.length, seed);
    const solo = finale && act > 0;
    const { beats } = Tanz.plan(robots.length, order, solo);
    return { seed, robots, order, solo, beats, seconds: beats * Tanz.BEAT };
  }
  const createShow = data => Tanz.create(data);

  function createStage(root) {
    const stage = Flaeche.create(root);
    const at = item => (item && item.rule >= 0 ? [item.rule, item.at] : [-1, -1]);
    return {
      draw(run, still = false) {
        const own = root.dataset.look;
        stage.draw(run, own ? { name: 'Du', look: JSON.parse(own) } : { name: 'Beispiel', look: { c: 1, f: 0, h: 1 } }, still);
      },
      drawShow: (show, rid) => stage.drawShow(show, rid),
      watch: run => at(Tanz.itemAt(run.list, run.beat)),
      watchShow(show, rid) {
        const i = show.data.robots.findIndex(r => r.rid === rid);
        return i < 0 || show.sim.t <= 0 ? [-1, -1] : at(Tanz.itemAt(show.sim.dancers[i], show.sim.beat));
      },
      reset() {}
    };
  }

  const results = sim => sim.dancers.map(Tanz.tally);
  const ticker = (event, nameOf) => (event.type === 'licht' ? `Im Rampenlicht: ${Basis.listNames(event.who.map(nameOf))}` : null);
  const sounds = () => null;       // Die Musik läuft durch.

  function story({ sum, before }) {
    const lines = [`${sum.moves} Schritte getanzt, ${sum.kinds} verschiedene.`];
    if (before && sum.kinds > before.kinds) lines.push('Dein Tanz ist abwechslungsreicher als beim letzten Mal!');
    if (sum.jumps) lines.push(sum.jumps === 1 ? 'Einmal gesprungen.' : `${sum.jumps}-mal gesprungen.`);
    if (sum.onBeat) lines.push(sum.onBeat === 1 ? 'Einmal genau auf die Vier geklatscht.' : `${sum.onBeat}-mal genau auf die Vier geklatscht.`);
    if (sum.figures) lines.push(`${sum.figures}-mal eine eigene Figur getanzt.`);
    return lines;
  }

  return { kit, createRun, createShow, createStage, actData, results, ticker, sounds, story };
})();
