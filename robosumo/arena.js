/*
 * Robo-Sumo: der Ring, die Roboter und ihre Programme, ohne Anzeige und ohne Verbindung.
 *
 * Ein Kampf hängt nur von den Programmen und der Startzahl (seed) ab. Er läuft deshalb auf dem Beamer
 * und auf jedem iPad genau gleich ab, ohne dass laufend Positionen verschickt werden müssen. Darum
 * hier kein Math.random und kein Math.sin: Beides dürfte je nach Browser anders ausfallen.
 *
 * Programm: Liste von Regeln, die wichtigste zuerst: { when, arg, todo: [[Befehl, Wert, …], …] }
 *   Die oberste Regel, die gerade zutrifft, fängt an und läuft bis zum Ende. Nur eine Regel, die
 *   weiter oben steht, darf sie unterbrechen. „sonst“ steht immer unten und läuft in Schleife.
 *
 * Längen in Roboter-Halbmessern, Winkel in Grad (0: nach rechts, im Uhrzeigersinn), Zeiten in Sekunden.
 */
window.Arena = (function () {
  'use strict';

  const DT = 1 / 30;
  // Breite der hellen Randlinie, die der Farbsensor sieht. So schmal, dass ein Roboter einen anderen
  // gerade noch hinausschiebt, bevor er selbst die Linie bemerkt und umkehrt.
  const LINE = 0.7;
  const SPEED = [0, 2.4, 4.4, 6.8];       // Tempo 1 bis 3
  const TURN = 240;                       // Grad je Sekunde
  const BEND = 95;                        // Grad je Sekunde in einer Kurve
  const SIGHT = { nah: 4.2, weit: 9 };    // Reichweite des Näherungssensors
  const TOUCH_S = 0.12;
  const BLAME_S = 1.6;                    // So lange zählt ein Schubser noch als Grund für den Sturz.
  const BACK_S = 3;                       // Danach geht es wieder in den Ring.
  const MAX_RULES = 8;
  const MAX_STEPS = 6;

  // ==================== BAUSTEINE ====================
  const TEMPO = [[1, 'langsam'], [2, 'normal'], [3, 'Vollgas']];
  const TIME = [[0.2, '0,2 s'], [0.5, '0,5 s'], [1, '1 s'], [1.5, '1,5 s'], [2, '2 s'], [3, '3 s']];
  const ANGLE = [[15, '15°'], [30, '30°'], [45, '45°'], [60, '60°'], [90, '90°'], [120, '120°'], [180, '180°']];
  const CALLS = ['Hopp!', 'Huch!', 'Olé!', 'Juhu!', 'Piep!', 'Platz da!'].map((text, i) => [i, text]);

  // stage: ab dieser Etappe gibt es den Baustein; sensor: so heißt das Bauteil am echten Roboter
  const WHEN = [
    { id: 'rand', name: 'Rand vorn', stage: 2, sensor: 'Farbsensor' },
    { id: 'gegner', name: 'Gegner vorn', stage: 3, sensor: 'Näherungssensor', arg: [['weit', 'weit weg'], ['nah', 'ganz nah']] },
    { id: 'stoss', name: 'angerempelt', stage: 4, sensor: 'Taster', arg: [['hinten', 'von hinten'], ['seite', 'von der Seite'], ['vorn', 'von vorn']] },
    { id: 'takt', name: 'immer wieder', stage: 4, sensor: 'Uhr', arg: [[2, 'alle 2 s'], [3, 'alle 3 s'], [5, 'alle 5 s'], [8, 'alle 8 s']] },
    { id: 'start', name: 'am Anfang', stage: 4, sensor: 'einmal' },
    { id: 'sonst', name: 'sonst', stage: 1, sensor: 'immer wieder' }
  ];
  const DO = [
    { id: 'vor', name: 'vor', kind: 'fahren', stage: 1, args: [TEMPO, TIME], first: [2, 1] },
    { id: 'rueck', name: 'zurück', kind: 'fahren', stage: 1, args: [TEMPO, TIME], first: [2, 0.5] },
    { id: 'links', name: 'links drehen', kind: 'drehen', stage: 1, args: [ANGLE], first: [90] },
    { id: 'rechts', name: 'rechts drehen', kind: 'drehen', stage: 1, args: [ANGLE], first: [90] },
    { id: 'bogenl', name: 'Linkskurve', kind: 'fahren', stage: 1, args: [TEMPO, TIME], first: [2, 1] },
    { id: 'bogenr', name: 'Rechtskurve', kind: 'fahren', stage: 1, args: [TEMPO, TIME], first: [2, 1] },
    { id: 'warten', name: 'warten', stage: 1, args: [TIME], first: [0.5] },
    { id: 'ruf', name: 'rufen', stage: 1, args: [CALLS], first: [0] },
    { id: 'zufall', name: 'irgendwohin drehen', kind: 'drehen', stage: 4, args: [ANGLE], first: [120] }
  ];
  const whenOf = id => WHEN.find(w => w.id === id);
  const doOf = id => DO.find(d => d.id === id);
  const allows = (options, value) => options.some(([v]) => v === value);

  // Kommt vom Handy: nur annehmen, was der Baukasten hergibt
  function isProgram(rules) {
    if (!Array.isArray(rules) || !rules.length || rules.length > MAX_RULES) return false;
    const fits = ({ when, arg, todo } = {}) => {
      const w = whenOf(when);
      if (!w || !Array.isArray(todo) || todo.length > MAX_STEPS || (w.arg && !allows(w.arg, arg))) return false;
      return todo.every(step => {
        const d = Array.isArray(step) && doOf(step[0]);
        return Boolean(d) && step.length === d.args.length + 1 && d.args.every((options, i) => allows(options, step[i + 1]));
      });
    };
    return rules.every(rule => rule && fits(rule)) && rules.filter(r => r.when === 'sonst').length === 1 && rules[rules.length - 1].when === 'sonst';
  }

  const emptyProgram = () => [{ when: 'sonst', todo: [] }];

  // Der Koloss aus dem Finale: riesig, langsam und kaum zu bewegen
  const BOSS = {
    r: 3.4, gear: -2, at: [0, 0, 0],
    program: [
      { when: 'rand', todo: [['rueck', 1, 1], ['rechts', 120]] },
      { when: 'takt', arg: 5, todo: [['zufall', 90]] },
      { when: 'sonst', todo: [['vor', 1, 1]] }
    ]
  };

  // Getriebe von -2 (stark) bis 2 (schnell)
  const isGear = gear => Number.isInteger(gear) && gear >= -2 && gear <= 2;
  const speedOf = gear => 1 + 0.12 * gear;
  const powerOf = gear => 1 - 0.17 * gear;

  // ==================== RECHNEN ====================
  function sin(degrees) {
    let x = degrees % 360;
    if (x < 0) x += 360;
    let sign = 1;
    if (x >= 180) {
      x -= 180;
      sign = -1;
    }
    if (x > 90) x = 180 - x;
    const r = x * 0.017453292519943295;
    const s = r * r;
    return sign * r * (1 - s / 6 * (1 - s / 20 * (1 - s / 42 * (1 - s / 72))));
  }
  const cos = degrees => sin(degrees + 90);
  const distance = (x, y) => Math.sqrt(x * x + y * y);

  function dice(seed) {
    let z = seed % 2147483647 || 1;
    return () => (z = z * 48271 % 2147483647) / 2147483647;
  }

  // Platz für alle: Je mehr Roboter, desto größer der Ring
  const radiusFor = count => Math.max(8, 2.7 * Math.sqrt(Math.max(1, count)));

  // ==================== KAMPF ====================
  /*
   *   seed      Startzahl
   *   robots    [{ program, gear, at: [x, y, Winkel], r, still }], still: fährt nicht, zum Beispiel eine Kiste
   *   radius    Halbmesser des Rings
   *   back      nach einem Sturz geht es nach kurzer Pause weiter
   *   shrink    [ab Sekunde, bis Sekunde, Anteil]: So viel kleiner wird der Ring nach und nach.
   *   boss      Nummer des Kolosses: Jeder Rempler von vorn zählt als Treffer, nach hp Treffern zerfällt er.
   *
   * Liefert { t, radius, bots, events, step() }. events sammelt, was seit dem letzten step() passiert ist:
   *   { type: 'raus', who, by, count: so viele hat by schon }, { type: 'zurueck', who }, { type: 'rums', a, b, x, y },
   *   { type: 'treffer', who, x, y }, { type: 'sieg' }
   */
  function create({ seed = 1, robots, radius = radiusFor(robots.length), back = true, shrink = null, boss = -1, hp = Infinity }) {
    const roll = dice(seed);
    const sim = { t: 0, radius, bots: [], events: [], hits: 0, hp, step };

    // Startplätze auf einem Kreis, Blick zur Mitte. Die Reihenfolge lost seed aus.
    const order = robots.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const rings = robots.length > 14 ? 2 : 1;
    sim.bots = robots.map((robot, i) => {
      const slot = order[i];
      const inner = rings === 2 && slot % 3 === 2;
      const angle = 360 * slot / robots.length;
      const far = radius * (inner ? 0.38 : 0.72);
      const [x, y, a] = robot.at || [cos(angle) * far, sin(angle) * far, angle + 180];
      return {
        x, y, a, r: robot.r || 1, still: Boolean(robot.still), gear: robot.gear || 0,
        // Leere Regeln zählen nicht. index: Platz im ganzen Programm, um die laufende Regel dort hervorzuheben
        program: (robot.program || emptyProgram()).map((rule, index) => ({ ...rule, index })).filter(rule => rule.todo.length || rule.when === 'sonst'),
        rule: -1, at: 0, left: 0, drive: 0, spin: 0, began: true, ticked: {}, touch: {}, sees: false, line: false,
        out: false, until: 0, by: null, hitAt: -9, say: null, sayUntil: 0,
        stats: { inside: 0, best: 0, streak: 0, pushes: 0, falls: 0, way: 0, spin: 0, bumps: 0, hits: 0 }
      };
    });

    // ---------- Sensoren ----------
    function look(bot, range) {
      const [hx, hy] = [cos(bot.a), sin(bot.a)];
      return sim.bots.some(other => {
        if (other === bot || other.out) return false;
        const [dx, dy] = [other.x - bot.x, other.y - bot.y];
        const ahead = dx * hx + dy * hy;
        const aside = dx * hy - dy * hx;
        return ahead > 0 && ahead - other.r < range + bot.r && aside < other.r + 0.25 && aside > -other.r - 0.25;
      });
    }

    function applies(bot, rule, index) {
      switch (rule.when) {
        case 'rand': return bot.line;
        case 'gegner': return look(bot, SIGHT[rule.arg]);
        case 'stoss': return sim.t - (bot.touch[rule.arg] ?? -9) < TOUCH_S;
        case 'takt': return sim.t - (bot.ticked[index] ?? bot.since) >= rule.arg;
        case 'start': return bot.began;
        default: return true;
      }
    }

    // ---------- Programm ----------
    const measure = ([id, a, b]) => (['links', 'rechts', 'zufall', 'warten'].includes(id) ? a : id === 'ruf' ? 0 : b);

    function begin(bot, index) {
      bot.rule = index;
      bot.at = 0;
      const rule = bot.program[index];
      if (rule.when === 'takt') bot.ticked[index] = sim.t;
      bot.began = false;
      load(bot);
    }

    function load(bot) {
      const step = bot.program[bot.rule].todo[bot.at];
      if (!step) return;
      bot.left = measure(step);
      if (step[0] === 'zufall') bot.side = roll() < 0.5 ? -1 : 1;
      if (step[0] === 'ruf') {
        bot.say = step[1];
        bot.sayUntil = sim.t + 1.2;
      }
    }

    function think(bot) {
      bot.line = distance(bot.x + cos(bot.a) * bot.r, bot.y + sin(bot.a) * bot.r) > sim.radius - LINE;
      bot.drive = 0;
      bot.spin = 0;
      const { program } = bot;
      const running = bot.rule >= 0 && bot.at < program[bot.rule].todo.length;
      const limit = running ? bot.rule : program.length;
      const next = program.findIndex((rule, i) => i < limit && applies(bot, rule, i));
      if (next >= 0) begin(bot, next);
      bot.sees = look(bot, SIGHT.weit);

      // Rufen dauert keine Zeit, deshalb gleich mit dem nächsten Befehl weiter.
      for (let guard = 0; guard < MAX_STEPS; guard++) {
        const step = program[bot.rule].todo[bot.at];
        if (!step) return;
        if (step[0] !== 'ruf') return act(bot, step);
        bot.at++;
        load(bot);
      }
    }

    function act(bot, [id, value]) {
      const fast = speedOf(bot.gear);
      if (id === 'links' || id === 'rechts' || id === 'zufall') {
        const turn = Math.min(bot.left, TURN * DT);
        bot.spin = (id === 'links' ? -1 : id === 'rechts' ? 1 : bot.side) * turn;
        bot.left -= turn;
      } else {
        if (id !== 'warten') bot.drive = (id === 'rueck' ? -1 : 1) * SPEED[value] * fast;
        if (id === 'bogenl') bot.spin = -BEND * DT;
        if (id === 'bogenr') bot.spin = BEND * DT;
        bot.left -= DT;
      }
      if (bot.left <= 1e-6) {
        bot.at++;
        load(bot);
      }
    }

    // ---------- Bewegen und schieben ----------
    // Wer selbst auf den anderen zu fährt, gibt weniger nach. Von der Seite oder von hinten ist jeder leicht zu schieben.
    function grip(bot, nx, ny) {
      if (bot.still) return 0.3 * bot.r;
      const push = Math.max(0, (cos(bot.a) * nx + sin(bot.a) * ny) * bot.drive) / SPEED[3] / speedOf(bot.gear);
      return (0.42 + 1.5 * push * powerOf(bot.gear)) * bot.r * bot.r;
    }

    /*
     * Vorn hat jeder Roboter eine Schaufel: Wer damit schiebt, nimmt den anderen in seiner Fahrtrichtung mit
     * und hält ihn in der Mitte. Zwei runde Körper würden sonst ständig aneinander abrutschen.
     * Liefert, um wie viel sich der andere bewegt, wenn er um way zurückweicht.
     */
    function shove(bot, other, nx, ny, way) {
      const [hx, hy] = [cos(bot.a), sin(bot.a)];
      if (bot.still || bot.drive <= 0 || hx * nx + hy * ny < 0.6) return [nx * way, ny * way];
      const side = (other.x - bot.x) * -hy + (other.y - bot.y) * hx;
      const pull = Math.max(-0.05, Math.min(0.05, side * -0.12));
      return [hx * way + -hy * pull, hy * way + hx * pull];
    }

    // An einem dicken Brocken legt sich die Schaufel an: Der Roboter dreht sich ein wenig zu ihm hin.
    function settle(bot, other, nx, ny) {
      const [hx, hy] = [cos(bot.a), sin(bot.a)];
      if (other.r > 1.5 && !bot.still && bot.drive > 0 && hx * nx + hy * ny > 0.5) bot.a = (bot.a + (hx * ny - hy * nx) * 5 + 360) % 360;
    }

    // Was sehr schwer ist und steht, rührt sich erst, wenn jemand stark genug schiebt.
    const sticks = (bot, own, force) => bot.r > 1.5 && !bot.drive && own > force * 0.9;

    function touch(bot, nx, ny) {
      const front = cos(bot.a) * nx + sin(bot.a) * ny;
      bot.touch[front > 0.72 ? 'vorn' : front < -0.5 ? 'hinten' : 'seite'] = sim.t;
    }

    const STRIKE_S = 0.7;     // so oft zählt derselbe Roboter höchstens
    function strike(bot, i, nx, ny) {
      if (sim.hits >= sim.hp || cos(bot.a) * nx + sin(bot.a) * ny < 0.6 || bot.drive <= 0 || sim.t - (bot.struck ?? -9) < STRIKE_S) return;
      bot.struck = sim.t;
      bot.stats.hits++;
      sim.hits++;
      sim.events.push({ type: 'treffer', who: i, x: bot.x + nx * bot.r, y: bot.y + ny * bot.r });
      if (sim.hits >= sim.hp) {
        sim.events.push({ type: 'sieg' });
        Object.assign(sim.bots[boss], { out: true, until: Infinity });
      }
    }

    function collide(first) {
      const { bots } = sim;
      for (let i = 0; i < bots.length; i++) {
        const a = bots[i];
        if (a.out) continue;
        for (let j = i + 1; j < bots.length; j++) {
          const b = bots[j];
          if (b.out) continue;
          const [dx, dy] = [b.x - a.x || 1e-3, b.y - a.y];
          const near = a.r + b.r;
          if (dx > near || dx < -near || dy > near || dy < -near) continue;
          const d = distance(dx, dy);
          if (d >= near) continue;
          const [nx, ny] = [dx / d, dy / d];
          const [ga, gb] = [grip(a, nx, ny), grip(b, -nx, -ny)];
          const over = near - d;
          const back = sticks(b, gb, ga) ? 1 : sticks(a, ga, gb) ? 0 : gb / (ga + gb);     // Anteil, um den a zurückweicht
          const [ax, ay] = back ? shove(b, a, -nx, -ny, over * back) : [0, 0];
          const [bx, by] = back < 1 ? shove(a, b, nx, ny, over * (1 - back)) : [0, 0];
          a.x += ax;
          a.y += ay;
          b.x += bx;
          b.y += by;
          if (!first) continue;
          if (sim.t - Math.max(a.touch.last ?? -9, b.touch.last ?? -9) > 0.4 && over > 0.08) {
            sim.events.push({ type: 'rums', a: i, b: j, x: a.x + nx * a.r, y: a.y + ny * a.r });
            a.stats.bumps++;
            b.stats.bumps++;
          }
          a.touch.last = b.touch.last = sim.t;
          touch(a, nx, ny);
          touch(b, -nx, -ny);
          settle(a, b, nx, ny);
          settle(b, a, -nx, -ny);
          if (i === boss) strike(b, j, -nx, -ny);
          if (j === boss) strike(a, i, nx, ny);
          if (gb > ga * 1.05 && !b.still) Object.assign(a, { by: j, hitAt: sim.t });
          if (ga > gb * 1.05 && !a.still) Object.assign(b, { by: i, hitAt: sim.t });
        }
      }
    }

    function restart(bot) {
      for (let tries = 0; tries < 24; tries++) {
        const angle = roll() * 360;
        const far = sim.radius * 0.7;
        const [x, y] = [cos(angle) * far, sin(angle) * far];
        if (tries < 23 && sim.bots.some(o => o !== bot && !o.out && distance(o.x - x, o.y - y) < o.r + bot.r + 0.6)) continue;
        Object.assign(bot, { x, y, a: angle + 180 + (roll() - 0.5) * 50, out: false, rule: -1, at: 0, began: true, ticked: {}, touch: {}, since: sim.t, by: null, hitAt: -9 });
        return;
      }
    }

    function step() {
      sim.events = [];
      sim.t += DT;
      if (shrink) {
        const [from, to, share] = shrink;
        sim.radius = radius * (1 - share * Math.min(1, Math.max(0, (sim.t - from) / (to - from))));
      }
      sim.bots.forEach(bot => { if (!bot.out && !bot.still) think(bot); });
      sim.bots.forEach(bot => {
        if (bot.out) return;
        bot.a = (bot.a + bot.spin + 360) % 360;
        bot.x += cos(bot.a) * bot.drive * DT;
        bot.y += sin(bot.a) * bot.drive * DT;
        bot.stats.way += Math.abs(bot.drive) * DT;
        bot.stats.spin += Math.abs(bot.spin);
      });
      for (let pass = 0; pass < 3; pass++) collide(pass === 0);

      sim.bots.forEach((bot, i) => {
        if (bot.out) {
          if (back && !bot.still && sim.t >= bot.until) {
            restart(bot);
            sim.events.push({ type: 'zurueck', who: i });
          }
          return;
        }
        if (distance(bot.x, bot.y) <= sim.radius) {
          bot.stats.inside += DT;
          bot.stats.streak += DT;
          bot.stats.best = Math.max(bot.stats.best, bot.stats.streak);
          return;
        }
        const by = sim.t - bot.hitAt < BLAME_S ? bot.by : null;
        Object.assign(bot, { out: true, until: sim.t + BACK_S, drive: 0, spin: 0 });
        bot.stats.falls++;
        bot.stats.streak = 0;
        if (by !== null) sim.bots[by].stats.pushes++;
        sim.events.push({ type: 'raus', who: i, by, count: by === null ? 0 : sim.bots[by].stats.pushes });
      });
    }

    sim.bots.forEach(bot => { bot.since = 0; });
    return sim;
  }

  // Einen Kampf ohne Anzeige durchrechnen; liefert die Werte aller Roboter.
  function play(options, seconds) {
    const sim = create(options);
    while (sim.t < seconds) sim.step();
    return sim;
  }

  return { DT, BACK_S, LINE, SIGHT, MAX_RULES, MAX_STEPS, WHEN, DO, CALLS, whenOf, doOf, isProgram, isGear, emptyProgram, BOSS, radiusFor, sin, cos, create, play };
})();
