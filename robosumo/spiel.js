/*
 * Robo-Sumo am Beamer: fünf Etappen und das Finale. Der Ablauf steckt in gemeinsam/werkstatt.js,
 * hier stehen nur die Texte und die Beispiele, die am Beamer laufen.
 */
(function () {
  'use strict';

  const rule = (when, arg, ...todo) => ({ when, ...(arg === null ? {} : { arg }), todo });
  const edge = rule('rand', null, ['rueck', 2, 0.5], ['rechts', 120]);

  const STAGES = [
    {
      title: 'Losfahren', text: 'Setzt Befehle hintereinander. Bei „sonst“ laufen sie immer wieder von vorn.',
      demo: { task: 'quadrat', program: [rule('sonst', null, ['vor', 2, 1.5], ['rechts', 90])], extra: 0 }
    },
    {
      title: 'Den Rand erkennen', text: 'Neu ist der Farbsensor: Er sieht die helle Linie, bevor es zu spät ist.',
      demo: { task: 'abgrund', program: [edge, rule('sonst', null, ['vor', 2, 1])], extra: 0 }
    },
    {
      title: 'Den Gegner sehen', text: 'Neu ist der Näherungssensor. Er schaut nur nach vorn, also müsst ihr suchen.',
      demo: { task: 'kisten', program: [edge, rule('gegner', 'weit', ['vor', 3, 0.5]), rule('sonst', null, ['rechts', 15])], extra: 0 }
    },
    {
      title: 'Fühlen und suchen', text: 'Neu sind Taster, Uhr und Zufall. Welche Regel ist am wichtigsten? Sie gehört nach oben.',
      demo: { task: 'umzingelt', program: [edge, rule('stoss', 'hinten', ['vor', 3, 0.5]), rule('sonst', null, ['bogenr', 3, 1])], extra: 0 }
    },
    {
      title: 'Stark oder schnell?', text: 'Neu ist das Getriebe. Mehr Kraft heißt weniger Tempo, wie bei einem echten Zahnradgetriebe.',
      demo: { task: 'brocken', program: [edge, rule('gegner', 'weit', ['vor', 3, 0.5]), rule('sonst', null, ['rechts', 15])], extra: -2 }
    }
  ];
  const FINALE = [
    { title: 'Königsrunde', text: 'Der Ring wird immer kleiner. Wer bleibt am längsten drin?' },
    { title: 'Alle gegen den Koloss', text: 'Jeder Rempler von vorn zählt. Schafft ihr ihn gemeinsam?' }
  ];

  Werkstatt.create({
    id: 'robosumo', page: 'robosumo/team.html', stages: STAGES, finale: FINALE, acts: 3,
    kit: Sumo.kit, isExtra: Arena.isGear, award: SumoPreise.award,
    createRun: Sumo.createRun, createStage: Sumo.createStage, createShow: Sumo.createShow,
    actData: Sumo.actData, results: Sumo.results, ticker: Sumo.ticker, sounds: Sumo.sounds
  });
})();
