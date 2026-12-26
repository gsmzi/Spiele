/*
 * Verbindet „Robo-Sumo“ mit der gemeinsamen Roboter-Werkstatt. Wird am Beamer (spiel.js) und auf den
 * Geräten (team.js) gebraucht: Baukasten, Versuch im Training, Kampf im großen Ring und das Zeichnen.
 */
window.Sumo = (function () {
  'use strict';

  const ROUND_S = 40;
  const KING_S = 60;
  const BOSS_S = 50;           // Bis dahin sollen die Treffer für den Koloss reichen.

  const kit = {
    when: Arena.WHEN, todo: Arena.DO, icons: Ring.ICONS, maxRules: 7, maxSteps: 5,
    isProgram: Arena.isProgram, sizeOf: Training.sizeOf, total: SumoPreise.total,
    tasks: Training.TASKS.map(t => t.id), titleOf: id => Training.taskOf(id).title, stageOf: id => Training.taskOf(id).stage,
    goLabel: 'Alle in den Ring!',
    actTitle: (n, of) => `Runde ${n} von ${of}`,
    actText: 'Wer hinausfällt, ist nach drei Sekunden wieder dabei.'
  };

  const createRun = (task, program, gear) => (task.free ? Training.free : Training.create)(typeof task === 'string' ? Training.taskOf(task) : task, program, gear);

  // ==================== KAMPF ====================
  function options({ seed, robots, kind, hp }) {
    const cast = robots.map(({ program, extra }) => ({ program, gear: extra }));
    if (kind === 'koloss') return { seed, robots: [...cast, Arena.BOSS], radius: Arena.radiusFor(robots.length + 8), boss: robots.length, hp };
    return { seed, robots: cast, radius: Arena.radiusFor(robots.length), ...(kind === 'koenig' ? { back: false, shrink: [10, KING_S - 8, 0.5] } : {}) };
  }

  function actData({ act, finale, seed, robots }) {
    if (!finale) return { kind: 'runde', seconds: ROUND_S, seed, robots };
    if (act === 0) return { kind: 'koenig', seconds: KING_S, seed, robots };
    // Der Kampf läuft immer gleich ab: So lässt sich vorher ausrechnen, wie viele Treffer der Koloss aushalten darf.
    const { hits } = Arena.play(options({ kind: 'koloss', seed, robots, hp: Infinity }), BOSS_S);
    return { kind: 'koloss', seconds: BOSS_S + 12, seed, robots, hp: Math.max(1, hits) };
  }

  const createShow = data => Arena.create(options(data));

  // ==================== ZEICHNEN ====================
  function createStage(root) {
    const ring = Ring.create(root);
    const running = bot => (bot && bot.rule >= 0 && !bot.out ? [bot.program[bot.rule].index, Math.min(bot.at, bot.program[bot.rule].todo.length - 1)] : [-1, -1]);
    return {
      draw(run, still = false, events = []) {
        // Auf dem Gerät fährt der eigene Roboter, am Beamer das Beispiel.
        const own = root.dataset.look;
        const me = own ? { name: 'Du', look: JSON.parse(own) } : { name: 'Beispiel', look: { c: 1, f: 0, h: 1 } };
        ring.draw(run.sim, { cast: [me, ...(run.task.cast || [])], me: own ? 0 : -1, stars: run.stars, events, still });
      },
      drawShow(show, rid, events = []) {
        const { robots, kind } = show.data;
        const cast = kind === 'koloss' ? [...robots, { name: `Koloss: noch ${Math.max(0, show.sim.hp - show.sim.hits)}`, look: 'koloss' }] : robots;
        ring.draw(show.sim, { cast, me: robots.findIndex(r => r.rid === rid), events });
      },
      watch: run => running(run.sim.bots[0]),
      watchShow: (show, rid) => running(show.sim.bots[show.data.robots.findIndex(r => r.rid === rid)]),
      reset() {}
    };
  }

  const results = (sim, data) => data.robots.map((_, i) => ({ ...sim.bots[i].stats }));

  // ==================== TEXTE UND TÖNE ====================
  // Genannt wird nur, wem etwas gelungen ist.
  function ticker(event, nameOf) {
    if (event.type === 'raus' && event.by !== null && nameOf(event.by) && [2, 3, 5, 8, 12].includes(event.count)) return `${nameOf(event.by)}: schon ${event.count} hinausgeschoben!`;
    if (event.type === 'sieg') return 'Der Koloss zerfällt. Ihr habt ihn zusammen besiegt!';
    return null;
  }

  let quiet = 0;
  function sounds(event) {
    if (event.type === 'sieg') return 'volltreffer';
    const now = performance.now();
    if (now < quiet) return null;
    const name = { raus: 'sturz', rums: 'tock', treffer: 'blip' }[event.type] || null;
    if (name) quiet = now + (name === 'sturz' ? 500 : 140);
    return name;
  }

  // Eigenes Ergebnis fürs Gerät: Verglichen wird nur mit sich selbst, und nur, wenn es besser lief.
  function story({ sum, before }) {
    const n = Math.round;
    const lines = [`${n(sum.inside)} Sekunden im Ring, am längsten ${n(sum.best)} am Stück.`];
    if (before && sum.inside - before.inside >= 3) lines.push(`Das sind ${n(sum.inside - before.inside)} Sekunden mehr als beim letzten Mal!`);
    if (sum.pushes) lines.push(sum.pushes === 1 ? 'Einmal jemanden hinausgeschoben.' : `${sum.pushes}-mal jemanden hinausgeschoben.`);
    if (sum.hits) lines.push(sum.hits === 1 ? 'Ein Treffer am Koloss.' : `${sum.hits} Treffer am Koloss.`);
    lines.push(`${n(sum.way)} Roboterlängen gefahren.`);
    return lines;
  }

  // ==================== GETRIEBE ====================
  const GEARS = [[-2, 'sehr stark'], [-1, 'stark'], [0, 'ausgewogen'], [1, 'schnell'], [2, 'sehr schnell']];
  const extra = {
    value: 0,
    render(box, value, stage, onChange) {
      box.hidden = stage < 5;
      if (box.hidden) return;
      box.replaceChildren(Basis.el('span', {}, 'Getriebe'), Basis.el('div', { class: 'kit-options', role: 'group', 'aria-label': 'Getriebe' },
        ...GEARS.map(([n, name]) => Basis.el('button', { type: 'button', class: 'kit-option', 'aria-pressed': String(n === value), onclick: () => onChange(n) }, name))));
    }
  };

  return { kit, extra, createRun, createShow, createStage, actData, results, ticker, sounds, story };
})();
