/* Roboter-Disko am Beamer: Etappen und Beispiele. Der Ablauf steckt in gemeinsam/werkstatt.js. */
(function () {
  'use strict';

  const rule = (when, ...todo) => ({ when, todo });
  const s = (id, times = 1, pace = 1) => [id, pace, times];

  const STAGES = [
    { title: 'Schritt für Schritt', text: 'Jeder Baustein dauert einen Schlag. Zählt mit: Ein guter Tanz geht in Achten auf.', demo: { task: 'vier', program: [rule('sonst', s('links'), s('rechts'), s('sprung'), s('klatsch'))] } },
    { title: 'Noch einmal!', text: 'Neu sind Wiederholungen und Figur A, euer eigener Baustein aus mehreren Schritten.', demo: { task: 'wenig', program: [rule('figa', s('links', 2), s('rechts', 2), s('klatsch', 4)), rule('sonst', ['figa', 1], s('sprung', 4), s('arme', 4))] } },
    { title: 'Strophe und Refrain', text: 'Neu ist der Teil „im Refrain“. Er läuft nur, wenn die Musik aufdreht.', demo: { task: 'kracher', program: [rule('refrain', s('sprung', 2), s('arme', 2)), rule('sonst', s('links'), s('rechts'), s('klatsch', 2))] } },
    { title: 'Gas und Bremse', text: 'Neu ist das Tempo: schnell sind halbe Schläge, langsam sind doppelte. Und es gibt Figur B.', demo: { task: 'tempo', program: [rule('refrain', s('sprung', 4, 0.5), s('arme', 4, 0.5)), rule('sonst', s('dreh', 1, 2), s('hocke', 1, 2))] } },
    { title: 'Ab ins Rampenlicht', text: 'Neu ist der Teil „im Rampenlicht“. In der Show steht ihr damit ganz vorn und zeigt euer Solo.', demo: { task: 'solo', program: [rule('licht', s('sprung'), s('arme'), s('dreh'), s('klatsch'), s('hocke'), s('winken')), rule('sonst', s('links'), s('rechts'))] } }
  ].map(stage => ({ ...stage, demo: { ...stage.demo, extra: 0 } }));
  const FINALE = [
    { title: 'Die große Gala', text: 'Alle Roboter, alle Ideen, ein Lied.' },
    { title: 'Zugabe!', text: 'Jetzt steht jeder Roboter einmal ganz allein im Rampenlicht. Applaus!' }
  ];

  Werkstatt.create({
    id: 'robodisko', page: 'robodisko/team.html', stages: STAGES, finale: FINALE, acts: 1, kit: Disko.kit, isExtra: value => value === 0, award: DiskoPreise.award,
    createRun: Disko.createRun, createStage: Disko.createStage, createShow: Disko.createShow, actData: Disko.actData, results: Disko.results, ticker: Disko.ticker, sounds: Disko.sounds
  });
})();
