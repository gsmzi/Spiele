/* Roboter-Klinik am Beamer: Stationen und Beispiele. Der Ablauf steckt in gemeinsam/werkstatt.js. */
(function () {
  'use strict';

  const demo = (n, labels = ['So kam er in die Klinik:', 'Und so ist er geheilt:']) => {
    const { id, sick, healthy } = Patienten.DEMOS[n];
    return { task: id, programs: n === 4 ? [healthy, sick] : [sick, healthy], labels, extra: Klinik.extra.value };
  };
  const STAGES = [
    { title: 'Die Zeichenstation', text: 'In jedem Programm steckt ein Fehler. Erst zuschauen, dann nachdenken, dann heilen.', demo: demo(0) },
    { title: 'Die Tanzstation', text: 'Vergleicht mit dem Vorbild: Bei welchem Schlag läuft es auseinander?', demo: demo(1) },
    { title: 'Die Linienstation', text: 'Wo genau verliert er die Linie? Welche Regel gilt in diesem Augenblick?', demo: demo(2) },
    { title: 'Die Sumostation', text: 'Manchmal ist jeder Baustein richtig, nur die Reihenfolge nicht.', demo: demo(3) },
    { title: 'Notaufnahme und Labor', text: 'Zwei Fehler auf einmal. Und neu: Im Labor baut ihr selbst einen Patienten für die anderen.', demo: demo(4, ['Ein gesundes Programm:', 'Ein Fehler eingebaut, fertig ist der Patient:']) }
  ];
  const FINALE = [
    { title: 'Patiententausch', text: 'Jeder heilt den Roboter eines anderen.' },
    { title: 'Das Klinikfest', text: 'Alle sind gesund. Musik!' }
  ];

  Werkstatt.create({
    id: 'roboklinik', page: 'roboklinik/team.html', stages: STAGES, finale: FINALE, acts: 2, kit: Klinik.kit, isExtra: Behandlung.isExtra, award: KlinikPreise.award,
    createRun: Klinik.createRun, createStage: Klinik.createStage, createShow: Klinik.createShow, actData: Klinik.actData, results: Klinik.results, ticker: Klinik.ticker, sounds: Klinik.sounds
  });
})();
