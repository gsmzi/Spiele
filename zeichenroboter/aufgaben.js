/*
 * Zeichenschule für den Zeichenroboter: drei Vorlagen je Etappe, die der eigene Roboter nachzeichnen soll.
 *
 *   figure  Programm, das die Vorlage zeichnet; es ist zugleich die Musterlösung
 *   extra   Einstellung der Mandala-Maschine, sonst ist sie aus
 *   start   [x, y, Blickrichtung in Grad], sonst Blattmitte mit Blick nach oben
 *   small   mit höchstens so vielen Bausteinen gibt es den dritten Stern
 *
 * Einen Stern gibt es für alle Linien, den zweiten ohne überflüssige Striche.
 * Nach Änderungen ausführen: node werkzeuge/zeichen-pruefen.mjs
 */
window.Zeichenschule = (function () {
  'use strict';

  const rule = (when, ...todo) => ({ when, todo });
  const FULL = 0.98;              // Anteil der Vorlage, der getroffen sein muss
  const SPILL = 0.015;            // so viel darf für den zweiten Stern daneben liegen
  const MAX_S = 24;               // Längere Zeichnungen laufen schneller.

  const TASKS = [
    // ---------- Etappe 1: Stift an ----------
    {
      id: 'treppe', stage: 1, title: 'Die Treppe', text: 'Zeichne die Treppe von unten nach oben.', start: [-90, 90, 0], small: 11,
      figure: [rule('sonst', ['vor', 60], ['rechts', 90], ['vor', 60], ['links', 90], ['vor', 60], ['rechts', 90], ['vor', 60], ['links', 90], ['vor', 60], ['rechts', 90], ['vor', 60])],
      tips: ['Er startet unten links und schaut nach oben.', 'Jede Stufe: vorwärts 60, rechts 90°, vorwärts 60, links 90°.']
    },
    {
      id: 'quadrat', stage: 1, title: 'Das Quadrat', text: 'Vier gleich lange Seiten, jede 140 lang.', start: [-70, 70, 0], small: 7,
      figure: [rule('sonst', ['vor', 140], ['rechts', 90], ['vor', 140], ['rechts', 90], ['vor', 140], ['rechts', 90], ['vor', 140])],
      tips: ['Nach jeder Seite dreht er sich um eine Viertelumdrehung, das sind 90°.']
    },
    {
      id: 'haus', stage: 1, title: 'Das Haus', text: 'Wände und Boden sind 100 lang, die Dachseiten auch.', start: [-50, 100, 0], small: 9,
      figure: [rule('sonst', ['vor', 100], ['rechts', 30], ['vor', 100], ['rechts', 120], ['vor', 100], ['rechts', 30], ['vor', 100], ['rechts', 90], ['vor', 100])],
      tips: ['Am Dach dreht er sich erst nur ein kleines Stück: 30°.', 'An der Dachspitze dreht er sich weit: 120°.']
    },
    // ---------- Etappe 2: noch einmal ----------
    {
      id: 'wabe', stage: 2, title: 'Die Bienenwabe', text: 'Sechs gleiche Seiten, jede 80 lang.', start: [-70, 40, 0], small: 4,
      figure: [rule('figa', ['vor', 80], ['rechts', 60]), rule('sonst', ['figa', 6, 0])],
      tips: ['Figur A: eine Seite und eine Drehung. Dann Figur A 6 ×.', 'Einmal ganz herum sind 360°. Teile das auf sechs Ecken auf.']
    },
    {
      id: 'stern', stage: 2, title: 'Der Fünfstern', text: 'Fünf Striche, jeder 180 lang, und an jeder Spitze eine weite Drehung.', start: [-58, 90, 18], small: 4,
      figure: [rule('figa', ['vor', 180], ['rechts', 144]), rule('sonst', ['figa', 5, 0])],
      tips: ['Beim Stern dreht er sich insgesamt zweimal ganz herum, das sind 720°.', '720° auf fünf Spitzen verteilt sind 144°.']
    },
    {
      id: 'saege', stage: 2, title: 'Die Säge', text: 'Vier gleiche Zacken, jede Seite 70 lang.', start: [-140, 35, 30], small: 7,
      figure: [rule('figa', ['vor', 70], ['rechts', 120], ['vor', 70], ['links', 120]), rule('sonst', ['figa', 4, 0])],
      tips: ['Eine Zacke: hinauf, weit nach rechts drehen, hinunter, zurückdrehen.', 'Oben und unten dreht er sich gleich weit, aber in verschiedene Richtungen.']
    },
    // ---------- Etappe 3: Muster im Kreis ----------
    {
      id: 'fenster', stage: 3, title: 'Das Fenster', text: 'Vier Quadrate mit Seite 70 stoßen in der Mitte zusammen.', small: 7,
      figure: [rule('figa', ['vor', 70], ['rechts', 90]), rule('figb', ['figa', 4, 0], ['rechts', 90]), rule('sonst', ['figb', 4, 0])],
      tips: ['Figur A: eine Seite. Figur B: ein ganzes Quadrat und danach eine Drehung.', 'Figur B 4 ×: So stecken Schleifen in Schleifen.']
    },
    {
      id: 'blume', stage: 3, title: 'Die Blume', text: 'Sechs Blätter aus Bögen mit Weite 90 und 60°.', small: 7,
      figure: [rule('figa', ['bogenr', 90, 60], ['rechts', 120]), rule('figb', ['figa', 2, 0], ['rechts', 60]), rule('sonst', ['figb', 6, 0])],
      tips: ['Ein Blatt sind zwei Bögen: Bogen, 120° drehen, Bogen, 120° drehen.', 'Nach jedem Blatt dreht er sich um 60° weiter.']
    },
    {
      id: 'sternblume', stage: 3, title: 'Zwölf Dreiecke', text: 'Lauter Dreiecke mit Seite 100, im Kreis gedreht.', small: 7,
      figure: [rule('figa', ['vor', 100], ['rechts', 120]), rule('figb', ['figa', 3, 0], ['rechts', 30]), rule('sonst', ['figb', 12, 0])],
      tips: ['Figur A drei Mal ergibt ein Dreieck.', '360° geteilt durch 12 sind 30°.']
    },
    // ---------- Etappe 4: größer, kleiner ----------
    {
      id: 'spirale', stage: 4, title: 'Die eckige Spirale', text: 'Es beginnt innen mit 20. Jede Seite ist 12 % länger als die davor.', small: 4,
      figure: [rule('figa', ['vor', 20], ['rechts', 90]), rule('sonst', ['figa', 18, 12])],
      tips: ['Tippe auf „Figur A“ im Bild: Dort gibt es jetzt den Regler „Wachsen“.', 'Zähl die Seiten: Es sind 18.']
    },
    {
      id: 'kasten', stage: 4, title: 'Kästen im Kasten', text: 'Sechs Quadrate, das kleinste hat Seite 40, jedes ist 30 % größer.', start: [-80, 80, 0], small: 6,
      figure: [rule('figa', ['vor', 40], ['rechts', 90]), rule('figb', ['figa', 4, 0]), rule('sonst', ['figb', 6, 30])],
      tips: ['Erst ein ganzes Quadrat als Figur B, dann Figur B wachsen lassen.', 'Alle Quadrate beginnen in derselben Ecke.']
    },
    {
      id: 'uhr', stage: 4, title: 'Die Uhr', text: 'Zwölf Striche ohne Mitte: 80 mit Stift oben, dann 40 zeichnen.', small: 10,
      figure: [rule('figa', ['stift', 0], ['vor', 80], ['stift', 1], ['vor', 40], ['stift', 0], ['rechts', 180], ['vor', 120], ['rechts', 150]), rule('sonst', ['figa', 12, 0])],
      tips: ['Stift hoch, vorwärts, Stift runter, vorwärts. Und dann mit Stift hoch zurück zur Mitte.', 'Zum Zurückfahren dreht er sich um 180°. Danach fehlen zur nächsten Stunde noch 150°.']
    },
    // ---------- Etappe 5: Mandala-Maschine ----------
    {
      id: 'flocke', stage: 5, title: 'Die Schneeflocke', text: 'Die Mandala-Maschine zeichnet mit sechs Armen. Du brauchst nur einen: 130 lang mit zwei Seitenästen.', extra: { arms: 6, mirror: false }, small: 11,
      figure: [rule('sonst', ['vor', 80], ['rechts', 60], ['vor', 40], ['rechts', 180], ['vor', 40], ['rechts', 60], ['vor', 40], ['rechts', 180], ['vor', 40], ['links', 120], ['vor', 50])],
      tips: ['Vorwärts 80, dann ein Seitenast: 60° drehen, 40 hinaus und wieder zurück.', 'Zurück heißt: 180° drehen und noch einmal 40.', 'Nach dem zweiten Ast dreht er sich um 120° nach links, dann schaut er wieder nach außen.']
    },
    {
      id: 'spiegel', stage: 5, title: 'Der Spiegelstern', text: 'Acht Arme und ein Spiegel: Du zeichnest nur eine halbe Zacke. Sie ist 80 lang.', extra: { arms: 8, mirror: true }, small: 6,
      figure: [rule('sonst', ['links', 22], ['stift', 0], ['vor', 60], ['stift', 1], ['rechts', 39], ['vor', 80])],
      tips: ['Alles, was du zeichnest, kommt 16-mal vor, die Hälfte davon spiegelverkehrt.', 'Links 22°, mit Stift hoch 60 vor, dann Stift runter, rechts 39° und die Kante.']
    },
    {
      id: 'meister', stage: 5, title: 'Das Meistermandala', text: 'Fünf Blätter ineinander, jedes 30 % größer, und das mit sechs Armen.', extra: { arms: 6, mirror: false }, small: 6,
      figure: [rule('figa', ['bogenr', 30, 90], ['rechts', 90]), rule('figb', ['figa', 2, 0]), rule('sonst', ['figb', 5, 30])],
      tips: ['Ein Blatt sind zwei Bögen mit Weite 30 und 90°, dazwischen 90° drehen.', 'Figur B ist ein ganzes Blatt. Im Bild wächst sie fünfmal um 30 %.']
    }
  ].map(task => ({ extra: Zeichnung.NO_EXTRA, start: [0, 0, 0], ...task }));
  const taskOf = id => TASKS.find(task => task.id === id) || null;

  // Das eigene Bild für die Galerie
  const FREE = [{ id: 'bild', title: 'Mein Bild', text: 'Das kommt gleich in die Galerie. Was soll dein Roboter zeichnen?', free: true, start: [0, 0, 0] }];

  const targets = new Map();
  const targetOf = task => {
    if (!targets.has(task.id)) targets.set(task.id, Zeichnung.create(task.figure, task.extra, task.start));
    return targets.get(task.id);
  };

  function create(task, program, extra) {
    const picture = Zeichnung.create(program, task.free ? extra : task.extra, task.start);
    const target = task.free ? null : targetOf(task);
    const match = target && Zeichnung.compare(Zeichnung.allStrokes(target));
    const copied = Zeichnung.copies(picture.extra);
    const speed = Math.max(1, picture.seconds / MAX_S);
    const run = { task, picture, target, state: 'laeuft', won: null, events: [], tick: 1 / 60, t: 0, item: 0, quiet: task.free, step, parts };

    // Neue Striche mit der Vorlage vergleichen; bei der Mandala-Maschine zählen alle Arme mit.
    function check({ stroke }) {
      if (!match || stroke < 0) return;
      Zeichnung.allStrokes({ strokes: [picture.strokes[stroke]], extra: copied.length > 1 ? picture.extra : Zeichnung.NO_EXTRA }).forEach(match.add);
    }
    const share = () => Math.min(100, Math.floor(match.hit / match.total / FULL * 100));
    function parts() {
      if (task.free) return [['Striche', picture.strokes.length * copied.length], ...(picture.full ? [['Meter Papier sind genug: Das Blatt ist voll', 3]] : [])];
      return [['% der Vorlage', share(), 100]];
    }
    function step() {
      if (run.state !== 'laeuft') return;
      run.t += run.tick * speed;
      while (run.item < picture.items.length && picture.items[run.item].to <= run.t) check(picture.items[run.item++]);
      if (run.item < picture.items.length) return;
      run.state = 'vorbei';
      if (task.free || share() < 100 || match.extra > match.long * 0.5) return;
      run.state = 'geschafft';
      run.won = { quick: match.extra <= match.long * SPILL, small: Programm.sizeOf(program) <= task.small };
    }
    return run;
  }

  return { TASKS, FREE, taskOf, targetOf, create };
})();
