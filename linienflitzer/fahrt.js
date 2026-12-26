/*
 * Linienflitzer: Roboter mit zwei Rädern und Sensoren folgen einer Linie, ohne Anzeige und ohne Verbindung.
 *
 * Programm: Regeln [{ when, todo: [[Befehl, Wert, …], …] }], die wichtigste zuerst. In jedem Augenblick gilt
 * die oberste Regel, deren Sensor gerade anschlägt. Farbmarken sind Ereignisse: Ihre Befehle laufen einmal
 * bis zum Ende durch. „Gas“ stellt nur einen Wert ein, der für alle Fahrbefehle gilt, bis er geändert wird.
 *
 * Alle Geräte rechnen dieselbe Fahrt: kein Math.random, kein Math.sin.
 */
window.Fahrt = (function () {
  'use strict';

  const DT = 1 / 60;
  const TOP = 14;                 // Längen je Sekunde bei Tempo 100, das sind 1,4 Meter
  const AXLE = 1.5;               // Abstand der Räder
  const LAG = 0.17;               // So träge folgen die Motoren: Wer zu schnell ist, fliegt aus der Kurve.
  const EYES = { ahead: 1, near: 0.3, far: 0.95 };
  const LOST = 1.8;               // weiter weg von der Linie: verloren
  const PATIENCE_S = 1.6;         // danach kommt der Abschleppwagen
  const STUCK_S = 4;
  const TOW_S = 1.4;

  // ==================== BAUSTEINE ====================
  const tempo = { slider: [10, 100, 5], name: 'Tempo', text: v => `Tempo ${v}` };
  const lenkung = { slider: [5, 100, 5], name: 'Lenkung', text: v => `Lenkung ${v}` };
  const gas = { slider: [40, 160, 10], name: 'Gas', unit: ' %', text: v => `${v} %` };
  const PAUSE = [[0.5, '½ s'], [1, '1 s'], [2, '2 s'], [3, '3 s']];

  const WHEN = [
    { id: 'rot', name: 'rote Marke', stage: 5, sensor: 'Farbsensor', event: true },
    { id: 'blau', name: 'blaue Marke', stage: 5, sensor: 'Farbsensor', event: true },
    { id: 'mitte', name: 'Linie in der Mitte', stage: 4, sensor: 'beide Augen innen', max: 1 },
    { id: 'weitlinks', name: 'Linie weit links', stage: 4, sensor: 'Auge außen links', max: 1 },
    { id: 'weitrechts', name: 'Linie weit rechts', stage: 4, sensor: 'Auge außen rechts', max: 1 },
    { id: 'links', name: 'Linie links', stage: 1, sensor: 'nur das linke Auge', max: 1 },
    { id: 'rechts', name: 'Linie rechts', stage: 1, sensor: 'nur das rechte Auge', max: 1 },
    { id: 'weg', name: 'Linie weg', stage: 3, sensor: 'kein Auge innen', max: 1 },
    { id: 'sonst', name: 'sonst', stage: 1, sensor: '', max: 1 }
  ].map(w => ({ ...w, once: true }));
  const STATES = WHEN.filter(w => !w.event).map(w => w.id);
  const DO = [
    { id: 'gerade', name: 'geradeaus', kind: 'fahren', stage: 1, args: [tempo], first: [40], since: [2], only: STATES },
    { id: 'nachlinks', name: 'nach links', kind: 'drehen', stage: 1, args: [lenkung, tempo], first: [50, 40], since: [2, 2], only: STATES },
    { id: 'nachrechts', name: 'nach rechts', kind: 'drehen', stage: 1, args: [lenkung, tempo], first: [50, 40], since: [2, 2], only: STATES },
    { id: 'suchen', name: 'zur Linie zurück', kind: 'tun', stage: 3, args: [lenkung, tempo], first: [60, 40], only: STATES },
    { id: 'gas', name: 'Gas auf', kind: 'tun', stage: 5, args: [gas], first: [100], only: ['rot', 'blau'] },
    { id: 'halt', name: 'anhalten', kind: 'tun', stage: 5, args: [PAUSE], first: [1], only: ['rot', 'blau'] }
  ];
  const KIT = { when: WHEN, todo: DO, maxRules: WHEN.length, maxSteps: 3 };
  const isProgram = program => Programm.isValid(program, KIT);
  const EVENTS = { rot: 2, blau: 3 };

  // ==================== FAHREN ====================
  /*
   * racers  [{ program, at: Startpunkt als Nummer eines Punkts }]
   * Liefert { t, track, bots, events, step() }; events: { type: 'runde', who, seconds }, { type: 'marke', who, color }
   */
  function create({ track, racers }) {
    const line = Strecken.build(track);
    const { points, count, length } = line;
    const pitch = length / count;              // Länge je Punkt
    const sim = { t: 0, line, events: [], step, bots: racers.map(({ program, at = 0 }) => place({ program, home: at % count }, at % count)) };

    function place(bot, i) {
      const [hx, hy] = line.along(i);
      return Object.assign(bot, {
        x: points[i][0], y: points[i][1], hx, hy, vl: 0, vr: 0, i, eyes: 0, rule: -1, job: null, gas: 100, side: 0, calm: 0, on: 0, lost: 0, stuck: 0, tow: 0, idle: 0,
        ...('way' in bot ? {} : { way: 0, best: 0, laps: 0, lapAt: 0, fastest: 0, tows: 0, meters: 0, away: 0, awayTime: 0, turns: 0, bend: 0, found: 0, foundAt: 0, top: 0, halts: 0, used: 0, missing: 0 })
      });
    }

    const holds = (bot, id) => {
      const { eyes } = bot;                    // Bits: 1 innen links, 2 innen rechts, 4 außen links, 8 außen rechts
      switch (id) {
        case 'mitte': return (eyes & 3) === 3;
        case 'weitlinks': return (eyes & 12) === 4;
        case 'weitrechts': return (eyes & 12) === 8;
        case 'links': return (eyes & 3) === 1;
        case 'rechts': return (eyes & 3) === 2;
        case 'weg': return (eyes & 3) === 0;
        case 'sonst': return true;
        default: return false;
      }
    };

    function see(bot) {
      const { x, y, hx, hy } = bot;
      const [fx, fy] = [x + hx * EYES.ahead, y + hy * EYES.ahead];
      // rechts von der Fahrtrichtung liegt (-hy, hx), weil y nach unten zeigt
      const dark = side => (line.look(fx - hy * side, fy + hx * side) ? 1 : 0);
      bot.eyes = dark(-EYES.near) + 2 * dark(EYES.near) + 4 * dark(-EYES.far) + 8 * dark(EYES.far);
      // Gedächtnis: Zuletzt sah nur ein äußeres Auge die Linie, dann liegt sie auf dieser Seite. War sie eine
      // Weile in der Mitte, ging es geradeaus weiter, und dahinter ist nur eine Lücke.
      const outer = bot.eyes & 12;
      if (outer === 4 || outer === 8) bot.side = outer === 4 ? -1 : 1;
      bot.calm = !outer && (bot.eyes & 3) === 3 ? bot.calm + DT : 0;
      if (bot.calm > 0.1) bot.side = 0;
      const color = line.look(x + hx * 0.6, y + hy * 0.6);
      const fresh = color > 1 && color !== bot.on ? color : 0;
      bot.on = color > 1 ? color : 0;
      return fresh;
    }

    // Werte für das linke und rechte Rad, -1 bis 1
    function drive(bot, [id, a, b]) {
      const speed = v => Math.min(1, v / 100 * bot.gas / 100);
      if (id === 'gerade') return [speed(a), speed(a)];
      const v = speed(b);
      const slow = v * (1 - 2 * a / 100);
      if (id === 'suchen' && !bot.side) return [v, v];
      const left = id === 'nachlinks' || (id === 'suchen' && bot.side < 0);
      return left ? [slow, v] : [v, slow];
    }

    function control(bot) {
      const color = see(bot);
      const { program } = bot;
      if (color) {
        const id = color === EVENTS.rot ? 'rot' : 'blau';
        const rule = program.findIndex(r => r.when === id && r.todo.length);
        sim.events.push({ type: 'marke', who: sim.bots.indexOf(bot), color: id });
        if (rule >= 0) {
          bot.job = { rule, step: 0, left: -1 };
          bot.used++;
        }
      }
      while (bot.job) {
        const { job } = bot;
        const step = program[job.rule] && program[job.rule].todo[job.step];
        if (!step) { bot.job = null; break; }
        bot.rule = job.rule;
        bot.at = job.step;
        if (step[0] === 'gas') bot.gas = step[1];
        else if (step[0] === 'halt') {
          if (job.left < 0) { job.left = step[1]; bot.halts++; }
          job.left -= DT;
          bot.stuck = 0;
          if (job.left > 0) return [0, 0];
        }
        job.step++;
        job.left = -1;
      }
      const rule = program.findIndex(r => r.todo.length && holds(bot, r.when));
      bot.rule = rule;
      bot.at = 0;
      bot.idle = rule < 0 ? bot.idle + DT : 0;        // Für diese Lage gibt es keine Regel: Er bleibt stehen.
      return rule < 0 ? [0, 0] : drive(bot, program[rule].todo[0]);
    }

    function move(bot) {
      if (bot.tow > 0) {
        bot.tow -= DT;
        bot.vl = bot.vr = 0;
        return;
      }
      const [left, right] = control(bot);
      const k = DT / LAG;
      bot.vl += (left * TOP - bot.vl) * k;
      bot.vr += (right * TOP - bot.vr) * k;
      const v = (bot.vl + bot.vr) / 2;
      const turn = (bot.vl - bot.vr) / AXLE * DT;        // im Uhrzeigersinn, weil y nach unten zeigt
      const t = turn / 2;
      const [c, s] = [(1 - t * t) / (1 + t * t), 2 * t / (1 + t * t)];
      [bot.hx, bot.hy] = [bot.hx * c - bot.hy * s, bot.hx * s + bot.hy * c];
      bot.x += bot.hx * v * DT;
      bot.y += bot.hy * v * DT;
      if (v > bot.top) bot.top = v;
    }

    // Wo auf der Strecke ist er? Gesucht wird nur in der Nähe des letzten Punkts, sonst springt er an Kreuzungen.
    function locate(bot) {
      let [best, at] = [Infinity, bot.i];
      for (let d = -12; d <= 12; d++) {
        const i = (bot.i + d + count) % count;
        const [dx, dy] = [points[i][0] - bot.x, points[i][1] - bot.y];
        const far = dx * dx + dy * dy;
        if (far < best) [best, at] = [far, i];
      }
      // Abkürzen gilt nicht: Wer die Linie verliert, muss sie dort wiederfinden, wo er sie verloren hat.
      if (best > LOST * LOST) return Math.sqrt(best);
      let step = at - bot.i;
      if (step > count / 2) step -= count;
      if (step < -count / 2) step += count;
      bot.i = at;
      bot.way += step * pitch;
      return Math.sqrt(best);
    }

    function judge(bot, who) {
      if (bot.tow > 0) return;
      const far = locate(bot);
      bot.away += Math.min(far, LOST) * DT;
      bot.awayTime += DT;
      // Lenkt er abwechselnd nach links und rechts?
      const bend = bot.vl - bot.vr > 1 ? 1 : bot.vr - bot.vl > 1 ? -1 : 0;
      if (bend && bend !== bot.bend) { bot.turns++; bot.bend = bend; }
      if (bot.eyes === 0) bot.missing += DT;
      else {
        if (bot.missing > 0.25 && bot.best > bot.foundAt + 1) {
          bot.found++;
          bot.foundAt = bot.best;
        }
        bot.missing = 0;
      }
      if (bot.way > bot.best + 0.01) {
        bot.meters += (bot.way - bot.best) / 10;
        bot.best = bot.way;
        bot.stuck = 0;
      } else if (!bot.idle) bot.stuck += DT;
      bot.lost = far > LOST ? bot.lost + DT : 0;
      if (bot.best >= (bot.laps + 1) * length) {
        const seconds = sim.t - bot.lapAt;
        bot.laps++;
        bot.lapAt = sim.t;
        if (!bot.fastest || seconds < bot.fastest) bot.fastest = seconds;
        sim.events.push({ type: 'runde', who, seconds, lap: bot.laps });
      }
      // Verloren oder stecken geblieben: zurück auf die Linie, dahin, wo er am weitesten war
      if (bot.lost > PATIENCE_S || bot.stuck > STUCK_S || bot.way < bot.best - 8) {
        const back = (bot.home + Math.floor(bot.best / pitch)) % count;
        bot.way = bot.best;
        place(bot, back);
        bot.tow = TOW_S;
        bot.tows++;
      }
    }

    function step() {
      sim.events = [];
      sim.t += DT;
      sim.bots.forEach(move);
      sim.bots.forEach(judge);
    }

    return sim;
  }

  return { DT, TOP, EYES, WHEN, DO, KIT, isProgram, create };
})();
