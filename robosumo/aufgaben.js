/*
 * Trainingsaufgaben für „Robo-Sumo“, drei zu jeder Etappe. Das iPad prüft sie selbst (Training.create):
 * Der eigene Roboter ist immer Nummer 0, alle anderen Figuren stehen in cast.
 *
 *   seconds   so lange läuft ein Versuch
 *   radius    Größe des Rings
 *   at        Startplatz [x, y, Winkel]
 *   cast      weitere Figuren wie in Arena.create, dazu name und look für die Anzeige
 *   stars     Sterne zum Einsammeln [[x, y], …]
 *   need      { stars, inside, way, push, all }: Sterne, Sekunden im Ring am Stück, gefahrene Strecke,
 *             rausgeschobene Figuren, ohne selbst zu fallen
 *   quick     in dieser Zeit gibt es den zweiten Stern
 *   small     mit höchstens so vielen Bausteinen (Befehle und Regeln mit Sensor) gibt es den dritten
 *   tips      erscheinen nacheinander, wenn es nicht klappt
 *
 * Nach Änderungen ausführen: node werkzeuge/sumo-pruefen.mjs. Dort steht zu jeder Aufgabe eine Lösung.
 */
window.Training = (function () {
  'use strict';

  const rule = (when, arg, ...todo) => ({ when, ...(arg === null ? {} : { arg }), todo });
  const box = (x, y) => ({ name: 'Kiste', look: 'kiste', still: true, r: 0.9, at: [x, y, 0] });

  // Trainingspartner, vom Schläfer bis zur Meisterin
  const PARTNERS = {
    berta: { name: 'Schlummer-Berta', look: 'berta', program: [rule('sonst', null, ['warten', 1])] },
    kalle: { name: 'Kreisel-Kalle', look: 'kalle', program: [rule('sonst', null, ['bogenr', 2, 1])] },
    rosi: {
      name: 'Rempel-Rosi', look: 'rosi',
      program: [rule('rand', null, ['rueck', 2, 0.5], ['rechts', 120]), rule('gegner', 'weit', ['vor', 2, 0.5]), rule('sonst', null, ['bogenl', 1, 0.5])]
    },
    meisterin: {
      name: 'Meisterin Mia', look: 'mia', gear: -1,
      program: [rule('rand', null, ['rueck', 3, 0.5], ['rechts', 120]), rule('gegner', 'weit', ['vor', 3, 0.5]), rule('stoss', 'hinten', ['rechts', 180]), rule('sonst', null, ['rechts', 30], ['vor', 2, 0.2])]
    }
  };
  const partner = (id, at, more = {}) => ({ ...PARTNERS[id], ...more, at });

  const TASKS = [
    // ---------- Etappe 1: losfahren ----------
    {
      id: 'los', stage: 1, title: 'Erste Fahrt', text: 'Fahr zum Stern.',
      seconds: 10, radius: 9, at: [-6, 0, 0], stars: [[5, 0]], need: { stars: 1 }, quick: 2.5, small: 1,
      tips: ['Tippe bei „sonst“ auf das Plus und wähle „vor“.', 'Mit „Vollgas“ geht es schneller. Tippe dafür auf den Baustein.']
    },
    {
      id: 'quadrat', stage: 1, title: 'Im Quadrat', text: 'Sammle alle vier Sterne ein.',
      seconds: 25, radius: 9, at: [-4.4, -4.4, 0], stars: [[2.2, -4.4], [2.2, 2.2], [-4.4, 2.2], [-4.4, -2.2]], need: { stars: 4 }, quick: 9, small: 2,
      tips: ['Fahren, dann eine Vierteldrehung: Das sind 90 Grad.', '„sonst“ läuft immer wieder von vorn. Zwei Bausteine reichen für alle vier Seiten.', 'Probiere „vor, normal, 1,5 s“ und danach „rechts drehen, 90 Grad“.']
    },
    {
      id: 'karussell', stage: 1, title: 'Karussell', text: 'Bleib 20 Sekunden im Ring und fahr dabei die ganze Zeit.',
      seconds: 25, radius: 8, at: [-5, 0, 270], need: { inside: 20, way: 40 }, quick: 20.5, small: 1,
      tips: ['Wer nur geradeaus fährt, landet draußen. Fahr eine Kurve!', 'Eine einzige Kurve genügt, wenn sie immer wieder von vorn beginnt.']
    },
    // ---------- Etappe 2: den Rand erkennen ----------
    {
      id: 'abgrund', stage: 2, title: 'Vorsicht, Abgrund!', text: 'Bleib 30 Sekunden im Ring und fahr mindestens 60 Längen weit.',
      seconds: 35, radius: 8, at: [0, 0, 20], need: { inside: 30, way: 60 }, quick: 30.5, small: 4,
      tips: ['Der Farbsensor sieht den hellen Rand. Füge die Regel „Rand vorn“ hinzu.', 'Am Rand hilft: ein Stück zurück und dann umdrehen.', 'Bei „sonst“ einfach geradeaus fahren. Um den Rest kümmert sich der Rand.']
    },
    {
      id: 'putzen', stage: 2, title: 'Putzroboter', text: 'Sammle alle sechs Staubflusen ein, ohne herauszufallen.',
      seconds: 60, radius: 8, at: [0, 0, 0], stars: [[5, 1], [2, 5], [-4, 4], [-5.4, -1], [-1, -5.4], [4, -4]], need: { stars: 6, all: true }, quick: 14, small: 4,
      tips: ['Dreht sich der Roboter immer genau um, fährt er ewig auf derselben Linie.', 'Probiere am Rand kleinere Winkel, zum Beispiel 60 Grad.', 'Auch eine Kurve bei „sonst“ bringt ihn an neue Stellen.']
    },
    {
      id: 'eng', stage: 2, title: 'Ganz schön eng', text: 'Bleib 25 Sekunden in diesem winzigen Ring, immer in Bewegung.',
      seconds: 30, radius: 4, at: [0, 0, 45], need: { inside: 25, way: 35 }, quick: 25.5, small: 4,
      tips: ['Bei Vollgas ist der Bremsweg lang.', 'Nicht zu weit zurück, sonst fällst du hinten hinaus.']
    },
    // ---------- Etappe 3: den Gegner sehen ----------
    {
      id: 'kiste', stage: 3, title: 'Weg mit der Kiste', text: 'Schieb die Kiste aus dem Ring und bleib selbst drin.',
      seconds: 30, radius: 8, at: [-4, 0, 270], cast: [box(2, 3)], need: { push: 1, all: true }, quick: 4, small: 6,
      tips: ['Der Näherungssensor sieht nur nach vorn. Dreh dich bei „sonst“, bis er etwas findet.', 'Sobald „Gegner vorn“ gilt, fahr los.', 'Die Regel für den Rand gehört ganz nach oben, sonst fährst du mit hinaus.']
    },
    {
      id: 'kisten', stage: 3, title: 'Aufräumen', text: 'Schieb alle drei Kisten hinaus und bleib selbst drin.',
      seconds: 60, radius: 8, at: [0, 0, 0], cast: [box(4, 3), box(-4, 2.5), box(0.5, -4.5)], need: { push: 3, all: true }, quick: 9, small: 6,
      tips: ['Dein Programm von eben kann das vielleicht schon.', 'Dreh dich in kleinen Schritten, sonst schaut der Sensor an der Kiste vorbei.']
    },
    {
      id: 'berta', stage: 3, title: 'Schlummer-Berta', text: 'Berta schläft tief und fest. Schieb sie aus dem Ring.',
      seconds: 30, radius: 8, at: [-5, -2, 90], cast: [partner('berta', [3, 1, 180])], need: { push: 1, all: true }, quick: 4, small: 6,
      tips: ['Berta ist schwerer als eine Kiste. Nimm Vollgas!', 'Verlierst du sie aus den Augen, such in kleinen Schritten weiter.']
    },
    // ---------- Etappe 4: fühlen und suchen ----------
    {
      id: 'kalle', stage: 4, title: 'Kreisel-Kalle', text: 'Kalle steht nie still. Schieb ihn trotzdem hinaus.',
      seconds: 45, radius: 8, at: [-5, 0, 0], cast: [partner('kalle', [2, 0, 90])], need: { push: 1, all: true }, quick: 5, small: 7,
      tips: ['Kurze Vorstöße treffen besser als lange, weil Kalle weiterfährt.', 'Warte in der Mitte: Von dort siehst du ihn öfter.']
    },
    {
      id: 'rosi', stage: 4, title: 'Rempel-Rosi', text: 'Rosi will dich hinausschieben. Sei schneller!',
      seconds: 60, radius: 8, at: [-5, 0, 0], cast: [partner('rosi', [5, 0, 180])], need: { push: 1 }, quick: 9, small: 8,
      tips: ['Frontal ist Rosi gleich stark. Von der Seite gibt sie nach.', 'Wenn du von hinten angerempelt wirst, dreh dich schnell um.', 'Mit „am Anfang“ kannst du ihr gleich zu Beginn ausweichen.']
    },
    {
      id: 'umzingelt', stage: 4, title: 'Umzingelt', text: 'Halte 20 Sekunden am Stück gegen drei Rempler durch.',
      seconds: 60, radius: 10, at: [0, 0, 0], cast: [partner('rosi', [6, 0, 180]), partner('rosi', [-3, 5.2, 300]), partner('rosi', [-3, -5.2, 60])], need: { inside: 20 }, quick: 30, small: 8,
      tips: ['Wer stehen bleibt, wird geschoben. Bleib in Bewegung!', 'Ein Rückstoß bringt dich weg: Wirst du angerempelt, fahr in die andere Richtung.']
    },
    // ---------- Etappe 5: das Getriebe ----------
    {
      id: 'brocken', stage: 5, title: 'Der dicke Brocken', text: 'Dieser Brocken ist riesig. Schieb ihn aus dem Ring.',
      seconds: 60, radius: 8, at: [-5, 3, 90], cast: [{ ...PARTNERS.berta, name: 'Dicker Brocken', look: 'brocken', r: 2.1, at: [1, 0, 180] }], need: { push: 1, all: true }, quick: 11, small: 6,
      tips: ['Stell das Getriebe auf „stark“.', 'Ein starkes Getriebe ist langsamer. Gib ihm Zeit.']
    },
    {
      id: 'sprint', stage: 5, title: 'Blitzputz', text: 'Sammle alle acht Sterne in 30 Sekunden ein.',
      seconds: 30, radius: 9, at: [0, -5.1, 0], stars: [[5.1, 0], [3.6, 3.6], [0, 5.1], [-3.6, 3.6], [-5.1, 0], [-3.6, -3.6], [0, -5.1], [3.6, -3.6]], need: { stars: 8 }, quick: 6, small: 4,
      tips: ['Jetzt zählt Tempo: Getriebe auf „schnell“.', 'Alle Sterne liegen auf einem Kreis.']
    },
    {
      id: 'mia', stage: 5, title: 'Meisterin Mia', text: 'Mia hat noch nie verloren. Schieb sie in einer Minute dreimal hinaus.',
      seconds: 60, radius: 8, at: [-5, 0, 0], cast: [partner('meisterin', [5, 0, 180], { again: true })], need: { push: 3 }, quick: 35, small: 10,
      tips: ['Schau dir im Training an, wo Mia Fehler macht.', 'Ein Ausweichschritt am Anfang bringt dich an ihre Seite.', 'Das Getriebe entscheidet mit: Probiere alle Stufen.']
    }
  ];
  const taskOf = id => TASKS.find(task => task.id === id) || null;

  const STAR_R = 0.9;

  // Bausteine zählen: jeder Befehl und jede Regel, die auf einen Sensor hört
  const sizeOf = program => program.reduce((sum, { when, todo }) => sum + todo.length + (when === 'sonst' || !todo.length ? 0 : 1), 0);

  /*
   * Ein Versuch: { sim, task, stars: [{ x, y, taken }], step(), state }
   *   state  laeuft | geschafft | vorbei
   *   won    { solved, quick, small } nach dem Erfolg
   */
  function create(task, program, gear) {
    const { cast = [], stars = [], need } = task;
    const sim = Arena.create({ seed: 7, radius: task.radius, back: true, robots: [{ program, gear, at: task.at }, ...cast] });
    const run = { sim, task, stars: stars.map(([x, y]) => ({ x, y, taken: false })), state: 'laeuft', won: null, events: [], tick: Arena.DT, step, parts };
    let pushed = 0;

    // Fortschritt je Bedingung, für die Anzeige: [[Name, Stand, Ziel], …]
    function parts() {
      const me = sim.bots[0].stats;
      return [
        need.stars && [need.stars > 1 ? 'Sternen' : 'Stern', run.stars.filter(s => s.taken).length, need.stars],
        need.push && ['hinausgeschoben', Math.min(pushed, need.push), need.push],
        need.inside && ['Sekunden im Ring', Math.min(Math.floor(me.streak), need.inside), need.inside],
        need.way && ['Längen gefahren', Math.min(Math.floor(me.way), need.way), need.way]
      ].filter(Boolean);
    }

    function step() {
      if (run.state !== 'laeuft') return;
      sim.step();
      run.events = sim.events;
      const me = sim.bots[0];
      if (!me.out) {
        run.stars.forEach(star => {
          const [dx, dy] = [star.x - me.x, star.y - me.y];
          if (!star.taken && dx * dx + dy * dy < (me.r + STAR_R) * (me.r + STAR_R)) {
            star.taken = true;
            run.events = [...run.events, { type: 'stern', x: star.x, y: star.y }];
          }
        });
      }
      // Im Training zählt jede Figur, die draußen landet, solange der eigene Roboter noch mitspielt.
      pushed += sim.events.filter(e => e.type === 'raus' && e.who > 0).length;
      const fell = me.stats.falls > 0;
      if (parts().every(([, have, goal]) => have >= goal) && !(need.all && fell)) {
        run.state = 'geschafft';
        run.won = { solved: true, quick: sim.t <= task.quick, small: sizeOf(program) <= task.small };
      } else if ((need.all && fell) || sim.t >= task.seconds) run.state = 'vorbei';
    }
    return run;
  }

  // Freies Training ohne Ziel: allein oder gegen eine Figur
  const FREE = [
    { id: 'frei', title: 'Allein im Ring', text: 'Probiere aus, was dein Roboter kann.', cast: [] },
    { id: 'frei-kisten', title: 'Kisten schieben', text: 'Fünf Kisten stehen im Weg.', cast: [box(3, 3), box(-3, 3), box(3, -3), box(-3, -3), box(4.5, 0)] },
    { id: 'frei-rosi', title: 'Gegen Rempel-Rosi', text: 'Rosi greift an, sobald sie dich sieht.', cast: [partner('rosi', [5, 0, 180])] },
    { id: 'frei-mia', title: 'Gegen Meisterin Mia', text: 'Mia macht kaum Fehler.', cast: [partner('meisterin', [5, 0, 180])] },
    { id: 'frei-alle', title: 'Gegen alle', text: 'Kalle, Rosi, Mia und Berta auf einmal.', cast: [partner('kalle', [4, 4, 0]), partner('rosi', [5, -3, 180]), partner('meisterin', [-2, 5, 270]), partner('berta', [2, 0, 0])] }
  ].map(task => ({ ...task, free: true, seconds: 60, radius: 8.5, at: [-5, 0, 0] }));

  function free(task, program, gear) {
    const sim = Arena.create({ seed: 7, radius: task.radius, back: true, robots: [{ program, gear, at: task.at }, ...task.cast] });
    const run = {
      sim, task, stars: [], state: 'laeuft', won: null, events: [], tick: Arena.DT,
      parts: () => [['Sekunden im Ring', Math.floor(sim.bots[0].stats.streak)], ['hinausgeschoben', sim.bots[0].stats.pushes]],
      step() {
        sim.step();
        run.events = sim.events;
        if (sim.t >= task.seconds) run.state = 'vorbei';
      }
    };
    return run;
  }

  return { TASKS, FREE, PARTNERS, taskOf, sizeOf, create, free };
})();
