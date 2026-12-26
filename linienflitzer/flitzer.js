/*
 * Verbindet den Linienflitzer mit der gemeinsamen Roboter-Werkstatt, für Beamer (spiel.js) und Geräte (team.js).
 */
window.Flitzer = (function () {
  'use strict';

  const RACE_S = 60;
  const FINAL_S = 75;
  const comma = n => n.toFixed(1).replace('.', ',');

  const kit = {
    ...Fahrt.KIT, icons: Bahn.ICONS, isProgram: Fahrt.isProgram, sizeOf: Programm.sizeOf, total: FlitzerPreise.total,
    tasks: Fahrschule.TASKS.map(t => t.id), titleOf: id => Fahrschule.taskOf(id).title, stageOf: id => Fahrschule.taskOf(id).stage,
    words: { always: 'Was tut er sonst?', when: name => `Was tut er bei „${name}“?` },
    hints: { quick: 'Schaffst du es ganz ohne Abschleppwagen?', small: 'Dreh an den Reglern: Da geht noch was!' },
    goLabel: 'Ab auf die Rennstrecke!',
    actTitle: n => (n === 1 ? 'Das Rennen' : 'Überraschungsstrecke'),
    actText: 'Alle fahren zusammen, jeder gegen die eigene Zeit.',
    gauge: ({ sim }) => `Zusammen gefahren: ${Math.floor(sim.bots.reduce((sum, bot) => sum + bot.meters, 0))} Meter`
  };

  const createRun = (task, program) => Fahrschule.create(typeof task === 'string' ? Fahrschule.taskOf(task) : task, program);

  // Erst die Strecke, die alle geübt haben, dann eine unbekannte. Im Finale: bei Nacht, dann der Große Preis.
  function actData({ stage, act, finale, seed, robots }) {
    const track = finale ? [1, 9][act] : (stage - 1) * 2 + act;
    const flip = act > 0 && seed % 2 === 1;
    return { track, flip, night: finale && act === 0, seconds: finale ? FINAL_S : RACE_S, seed, robots };
  }

  // Alle starten gleichmäßig über die Runde verteilt, die Plätze werden gelost.
  function createShow({ track, flip, seed, robots }) {
    const course = flip ? Strecken.mirrored(Strecken.RACES[track]) : Strecken.RACES[track];
    const { count } = Strecken.build(course);
    const places = Gleichlauf.shuffled(robots.map((_, i) => i), Gleichlauf.dice(seed));
    return Fahrt.create({ track: course, racers: robots.map(({ program }, i) => ({ program, at: Math.round(places[i] * count / robots.length) })) });
  }

  function createStage(root) {
    const stage = Bahn.create(root);
    return {
      draw(run, still = false) {
        const own = root.dataset.look;
        stage.draw(run, own ? { look: JSON.parse(own) } : { look: { c: 1, f: 0, h: 1 } }, still);
      },
      drawShow: (show, rid, events) => stage.drawShow(show, rid, events),
      watch: run => stage.active(run.bot),
      watchShow: (show, rid) => stage.active(show.sim.bots[show.data.robots.findIndex(r => r.rid === rid)]),
      reset() {}
    };
  }

  // Längen in Zentimetern, Strecken in Metern
  const results = sim => sim.bots.map(bot => ({
    meters: bot.meters, laps: bot.laps, pace: bot.fastest ? sim.line.length * 10 / bot.fastest : 0, top: bot.top * 10, away: bot.away * 10, time: bot.awayTime,
    turns: bot.turns, found: bot.found, tows: bot.tows
  }));

  const ticker = (event, nameOf) => (event.type === 'runde' && event.lap === 1 ? `${nameOf(event.who)}: eine Runde in ${comma(event.seconds)} Sekunden` : null);
  const sounds = event => (event.type === 'runde' ? 'blip' : null);

  function story({ sum, before }) {
    const lines = [`${Math.round(sum.meters)} Meter gefahren${sum.laps ? `, ${sum.laps === 1 ? 'eine Runde' : `${sum.laps} Runden`}` : ''}.`];
    if (sum.pace) lines.push(`Schnellste Runde: ${Math.round(sum.pace)} Zentimeter in der Sekunde.`);
    if (before && before.pace && sum.pace > before.pace * 1.02) lines.push(`Das sind ${Math.round((sum.pace / before.pace - 1) * 100)} Prozent mehr als beim letzten Rennen!`);
    if (sum.found) lines.push(sum.found === 1 ? 'Einmal die Linie wiedergefunden.' : `${sum.found}-mal die Linie wiedergefunden.`);
    if (!sum.tows && sum.laps) lines.push('Und das ganz ohne Abschleppwagen.');
    return lines;
  }

  return { kit, createRun, createShow, createStage, actData, results, ticker, sounds, story };
})();
