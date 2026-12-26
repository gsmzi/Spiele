/*
 * Roboter-Disko: aus Programmen werden Tänze, ohne Anzeige und ohne Verbindung.
 *
 * Alles rechnet in Schlägen. Ein Programm hat bis zu vier Teile: Tanz (sonst), im Refrain, im Rampenlicht
 * und die eigenen Figuren A und B, die als Baustein in den anderen Teilen vorkommen dürfen. timeline()
 * macht daraus eine Liste: [{ id, from, beats, x0, x1, rule, at }], x ist der Platz links oder rechts.
 */
window.Tanz = (function () {
  'use strict';

  const BEAT = 60 / 116;            // Sekunden je Schlag, wie in gemeinsam/musik.js
  const DT = 1 / 30;
  const REACH = 2;                  // so weit darf ein Roboter zur Seite
  const DEPTH = 3;                  // Figuren in Figuren, aber nicht endlos

  const PACE = [[0.5, 'schnell'], [1, 'normal'], [2, 'langsam']];
  const TIMES = [[1, '1 ×'], [2, '2 ×'], [3, '3 ×'], [4, '4 ×'], [8, '8 ×']];
  const move = (id, name, kind, stage) => ({ id, name, kind, stage, args: [PACE, TIMES], first: [1, 1], since: [4, 2], plain: [1, 1] });

  const WHEN = [
    { id: 'figa', name: 'Figur A', title: 'Figur A', stage: 2, sensor: 'dein eigener Baustein', once: true },
    { id: 'refrain', name: 'im Refrain', title: 'im Refrain', stage: 3, sensor: 'wenn die Musik aufdreht', once: true },
    { id: 'figb', name: 'Figur B', title: 'Figur B', stage: 4, sensor: 'noch ein eigener Baustein', once: true },
    { id: 'licht', name: 'im Rampenlicht', title: 'im Rampenlicht', stage: 5, sensor: 'wenn du vorne stehst', once: true },
    { id: 'sonst', name: 'Tanz', title: 'Tanz', stage: 1, sensor: 'immer wieder von vorn' }
  ];
  const DO = [
    move('links', 'Schritt links', 'fahren', 1), move('rechts', 'Schritt rechts', 'fahren', 1),
    move('sprung', 'springen', 'drehen', 1), move('dreh', 'drehen', 'drehen', 1),
    move('klatsch', 'klatschen', 'tun', 1), move('arme', 'Arme hoch', 'tun', 1), move('still', 'stillhalten', 'tun', 1),
    move('hocke', 'in die Knie', 'drehen', 2), move('winken', 'winken', 'tun', 2), move('wackeln', 'wackeln', 'drehen', 3),
    move('roboter', 'Roboterarm', 'tun', 3), move('welle', 'Armwelle', 'tun', 4),
    { id: 'figa', name: 'Figur A', kind: 'wenn', stage: 2, args: [TIMES], first: [1], plain: [1] },
    { id: 'figb', name: 'Figur B', kind: 'wenn', stage: 4, args: [TIMES], first: [1], plain: [1] }
  ];
  const KIT = { when: WHEN, todo: DO, maxRules: 5, maxSteps: 8 };
  const isProgram = program => Programm.isValid(program, KIT);

  // Schritte eines Teils ausrollen: Wiederholungen und Figuren auflösen
  function expand(program, steps, rule, depth = 0, call = null) {
    const out = [];
    steps.forEach(([id, ...values], i) => {
      const at = call === null ? i : call;
      if (id === 'figa' || id === 'figb') {
        const inner = program.find(r => r.when === id);
        if (!inner || depth >= DEPTH) return;
        const part = expand(program, inner.todo, rule, depth + 1, at);
        for (let n = 0; n < values[0]; n++) out.push(...part.map((item, k) => ({ ...item, ...(k === 0 ? { figure: id } : {}) })));
      } else for (let n = 0; n < values[1]; n++) out.push({ id, beats: values[0], rule, at });
    });
    return out;
  }

  const lengthOf = list => list.reduce((sum, item) => sum + item.beats, 0);

  // Welcher Teil gilt in diesem Abschnitt? Der oberste, der passt; leere Teile zählen nicht.
  function partFor(program, { loud, light }) {
    const index = program.findIndex(({ when, todo }) => todo.length && ((when === 'refrain' && loud) || (when === 'licht' && light) || when === 'sonst'));
    return index < 0 ? [] : expand(program, program[index].todo, index);
  }

  // sections: [{ from, beats, loud, light }]
  function timeline(program, sections) {
    const list = [];
    let x = 0;
    sections.forEach(section => {
      const part = partFor(program, section);
      const usable = lengthOf(part) > 0 ? part : [{ id: 'still', beats: 1, rule: -1, at: -1 }];
      let used = 0;
      for (let i = 0; used < section.beats && i < 4000; i++) {
        const item = usable[i % usable.length];
        const beats = Math.min(item.beats, section.beats - used);
        const x1 = Math.max(-REACH, Math.min(REACH, x + (item.id === 'links' ? -1 : item.id === 'rechts' ? 1 : 0)));
        list.push({ ...item, from: section.from + used, beats, x0: x, x1 });
        x = x1;
        used += beats;
      }
    });
    return list;
  }

  // Der Eintrag, der bei diesem Schlag läuft
  function itemAt(list, beat) {
    let [low, high] = [0, list.length - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (list[middle].from <= beat + 1e-9) low = middle;
      else high = middle - 1;
    }
    return list[low];
  }

  // ==================== SHOW ====================
  const GROUP = 6;
  /*
   * Ablauf einer Show: acht Schläge Vorspiel, dann steht jede Gruppe 16 Schläge im Rampenlicht (acht leise,
   * acht laut), zum Schluss 16 Schläge alle zusammen. Mit solo tritt jeder vier Schläge lang allein auf.
   * Liefert { beats, sections, groups: [[Nummer, …], …] }. Wann es laut wird, steht genauso in musik.js.
   */
  function plan(count, order, solo = false) {
    const groups = [];
    const size = solo ? 1 : Math.ceil(count / Math.ceil(count / GROUP));
    for (let i = 0; i < count; i += size) groups.push(order.slice(i, i + size));
    const length = solo ? 4 : 8;
    // Bei wenigen Robotern kommen alle mehrmals dran, aber immer gleich oft.
    const parts = solo ? groups.length * Math.ceil(8 / groups.length) : groups.length * Math.ceil(4 / groups.length) * 2;
    const sections = [{ from: 0, beats: 8, loud: false, group: -1 }];
    for (let p = 0; p < parts; p++) sections.push({ from: 8 + p * length, beats: length, loud: Math.floor(p * length / 8) % 2 === 1, group: (solo ? p : p >> 1) % groups.length });
    const beats = 8 + parts * length + 16;
    sections.push({ from: beats - 16, beats: 16, loud: true, group: -1 });
    return { beats, sections, groups };
  }

  function create({ robots, order, solo }) {
    const { beats, sections, groups } = plan(robots.length, order, solo);
    const groupOf = i => groups.findIndex(g => g.includes(i));
    const sim = { t: 0, beat: 0, beats, sections, groups, events: [], step, dancers: robots.map((r, i) => timeline(r.program, sections.map(s => ({ ...s, light: s.group === groupOf(i) })))) };
    let shown = -1;
    function step() {
      sim.events = [];
      sim.t += DT;
      sim.beat = sim.t / BEAT;
      const now = sections.findIndex(s => sim.beat >= s.from && sim.beat < s.from + s.beats);
      if (now >= 0 && sections[now].group !== shown) {
        shown = sections[now].group;
        if (shown >= 0) sim.events.push({ type: 'licht', who: groups[shown] });
      }
    }
    return sim;
  }
  // Was hat ein Roboter gezeigt? Für die Auszeichnungen
  function tally(list) {
    const count = id => list.filter(item => item.id === id).length;
    const moving = list.filter(item => item.id !== 'still');
    return {
      moves: moving.length, kinds: new Set(moving.map(item => item.id)).size, jumps: count('sprung'), claps: count('klatsch'), turns: count('dreh'),
      steps: count('links') + count('rechts'), arms: count('arme') + count('winken') + count('welle') + count('roboter'), low: count('hocke') + count('wackeln'),
      onBeat: list.filter(item => item.id === 'klatsch' && item.from % 4 === 3).length, fast: list.filter(item => item.beats < 1).length,
      figures: list.filter(item => item.figure).length
    };
  }

  return { BEAT, DT, PACE, TIMES, WHEN, DO, KIT, isProgram, expand, lengthOf, timeline, itemAt, plan, create, tally };
})();
