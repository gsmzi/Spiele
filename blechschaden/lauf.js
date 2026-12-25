/*
 * Der Ablauf einer Runde zum Zusehen: zerlegt Rennen.run in einzelne Bilder, spielt sie ab und
 * erzählt, was passiert ist. Läuft am Beamer und, wenn es keinen gibt, auf jedem Handy für sich.
 */
window.Lauf = (function () {
  'use strict';

  // Dauer je Bild in Millisekunden
  const MS = { schritt: 420, fahrt: 270, drehen: 270, stopp: 330, rums: 520, loch: 850, fahne: 800, ziel: 1300, band: 450 };
  const SOUND = { schritt: 'tick', fahrt: 'motor', drehen: 'servo', stopp: 'tock', rums: 'rums', loch: 'sturz', fahne: 'gut', ziel: 'volltreffer', band: 'blip' };

  /*
   * [{ kind, actor, victims, robots, step }], Bedeutung von kind siehe Rennen.run.
   * by: Bei einem Sturz der Grund, also das Team, das zuletzt geschoben hat, oder 'band'
   */
  function frames(board, robots, programs, options) {
    const list = [];
    const movedBy = robots.map(() => null);
    let step = 0;
    Rennen.run(board, robots, programs, {
      ...options,
      onFrame(kind, actor, now, victims) {
        if (kind === 'schritt') step = actor;
        if (kind === 'fahrt' || kind === 'rums') [actor, ...victims].forEach(i => { movedBy[i] = actor; });
        if (kind === 'band') victims.forEach(i => { movedBy[i] = 'band'; });
        list.push({
          kind, step, actor: kind === 'schritt' ? null : actor, victims: [...victims],
          robots: now.map(r => ({ ...r })), by: kind === 'loch' ? movedBy[actor] : null
        });
      }
    });
    return list;
  }

  // Spielt die Bilder ab Nummer from ab. speed() darf sich unterwegs ändern: 2 heißt doppelt so schnell.
  function play(list, { onFrame, onEnd, from = 0, speed = () => 1 }) {
    let timer = null;
    let i = from - 1;
    (function next() {
      i++;
      if (i >= list.length) return onEnd();
      onFrame(i);
      timer = setTimeout(next, MS[list[i].kind] / speed());
    })();
    return { stop: () => clearTimeout(timer) };
  }

  // Das Bild für Brett.render; at: Nummer des Bildes, dressed(i): Farbe und Beulen von Team i
  function scene(board, list, at, dressed, speed = 1) {
    const { kind, actor, victims, robots } = list[at];
    const [victim] = victims;
    return {
      board, belting: kind === 'band', beat: Math.min(MS[kind], 320) * 0.9 / speed,
      robots: robots.map((r, i) => ({ ...r, ...dressed(i), active: i === actor, hit: kind === 'rums' && victims.includes(i) })),
      boom: kind === 'rums' ? { n: `${at}`, x: (robots[actor].x + robots[victim].x) / 2, y: (robots[actor].y + robots[victim].y) / 2 - 0.45, text: 'Rums!' } : null
    };
  }

  // Was alle interessiert, bis zu Bild at, in ganzen Sätzen. Schiebt einer mehrmals, zählt es einmal.
  function log(list, names, at = list.length - 1) {
    const lines = [];
    const add = text => { if (lines[lines.length - 1] !== text) lines.push(text); };
    list.slice(0, at + 1).forEach(({ kind, actor, victims, robots }) => {
      if (kind === 'rums') add(`${names[actor]} schiebt ${Basis.listNames(victims.map(i => names[i]))}`);
      if (kind === 'loch') add(`${names[actor]} fällt ins Loch`);
      if (kind === 'fahne') add(`${names[actor]} hat Fahne ${robots[actor].flag}`);
      if (kind === 'ziel') add(`${names[actor]} ist im Ziel!`);
    });
    return lines;
  }

  /*
   * Was hat Team i in dieser Runde erlebt?
   *   fell: null oder { by } wie oben, flags: neue Fahnen, home: im Ziel,
   *   hits: so oft geschoben worden, by: von diesen Teams, pushed: diese Teams selbst geschoben
   */
  function report(list, i) {
    const by = new Set();
    const pushed = new Set();
    const result = { fell: null, flags: 0, home: false, hits: 0 };
    let last = '';
    list.forEach(({ kind, actor, victims, step, by: reason }) => {
      if (kind === 'rums' && victims.includes(i)) {
        by.add(actor);
        if (last !== `${step} ${actor}`) result.hits++;
        last = `${step} ${actor}`;
      }
      if (actor !== i) return;
      if (kind === 'rums') victims.forEach(v => pushed.add(v));
      if (kind === 'loch') result.fell = { by: reason };
      if (kind === 'fahne' || kind === 'ziel') result.flags++;
      if (kind === 'ziel') result.home = true;
    });
    return { ...result, by: [...by], pushed: [...pushed] };
  }

  // Ergebnis für das eigene Handy: [Überschrift, Text]; flag: so viele Fahnen hat das Team jetzt
  function story({ fell, flags, home, by, pushed }, i, names, flag) {
    const list = teams => Basis.listNames(teams.map(t => names[t]));
    if (home) return ['Im Ziel!', 'Ihr habt alle Fahnen.'];
    if (fell) {
      const why = fell.by === 'band' ? 'Das Förderband hat euch ins Loch gefahren.'
        : fell.by === i ? 'Ihr seid ins Loch gefahren.' : `${names[fell.by]} hat euch ins Loch geschoben.`;
      return [fell.by === i ? 'Plumps!' : 'Rums!', `${why} ${flag ? `Ihr startet neu an Fahne ${flag}.` : 'Ihr startet noch einmal von vorn.'}`];
    }
    if (flags) return [flags > 1 ? 'Zwei Fahnen auf einmal!' : `Fahne ${flag} ist eure!`, by.length ? `Und das, obwohl ${list(by)} euch geschoben ${by.length > 1 ? 'haben' : 'hat'}.` : 'Weiter zur nächsten.'];
    if (by.length) return ['Rums!', by.length > 1 ? `${list(by)} haben euch geschoben.` : `${list(by)} hat euch geschoben.`];
    if (pushed.length) return ['Freie Bahn!', `Ihr habt ${list(pushed)} aus dem Weg geschoben.`];
    return ['Heil geblieben', 'Kein Kratzer in dieser Runde.'];
  }

  return { SOUND, frames, play, scene, log, report, story };
})();
