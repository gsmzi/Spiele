/* Zeichenroboter am Beamer: Etappen und Beispiele. Der Ablauf steckt in gemeinsam/werkstatt.js. */
(function () {
  'use strict';

  const rule = (when, ...todo) => ({ when, todo });
  const off = Zeichnung.NO_EXTRA;

  const STAGES = [
    { title: 'Stift an!', text: 'Der Roboter zeichnet, wo er fährt. Vorwärts, drehen, vorwärts, drehen.', demo: { task: 'treppe', program: [rule('sonst', ['vor', 60], ['rechts', 90], ['vor', 60], ['links', 90], ['vor', 60], ['rechts', 90], ['vor', 60])], extra: off } },
    { title: 'Noch einmal!', text: 'Neu ist Figur A, euer eigener Baustein. Er lässt sich so oft wiederholen, wie ihr wollt.', demo: { task: 'wabe', program: [rule('figa', ['vor', 80], ['rechts', 60]), rule('sonst', ['figa', 6, 0])], extra: off } },
    { title: 'Muster im Kreis', text: 'Neu sind Bögen und Figur B. Steckt Figur A in Figur B: So entstehen Schleifen in Schleifen.', demo: { task: 'blume', program: [rule('figa', ['bogenr', 90, 60], ['rechts', 120]), rule('figb', ['figa', 2, 0], ['rechts', 60]), rule('sonst', ['figb', 6, 0])], extra: off } },
    { title: 'Größer und kleiner', text: 'Neu sind der Regler „Wachsen“ und der Stift, der sich heben und senken lässt.', demo: { task: 'spirale', program: [rule('figa', ['vor', 20], ['rechts', 90]), rule('sonst', ['figa', 18, 12])], extra: off } },
    { title: 'Die Mandala-Maschine', text: 'Neu ist die Maschine mit vielen Armen: Alle zeichnen gleichzeitig, auf Wunsch auch gespiegelt.', demo: { task: 'meister', program: [rule('figa', ['bogenr', 30, 90], ['rechts', 90]), rule('figb', ['figa', 2, 0]), rule('sonst', ['figb', 5, 30])], extra: { arms: 6, mirror: false } } }
  ];
  const FINALE = [
    { title: 'Die Vernissage', text: 'Jedes Bild hängt einmal ganz allein vorn. Applaus!' },
    { title: 'Unser Gemeinschaftsbild', text: 'Alle eure Bilder zusammen, nach Farben im Kreis geordnet.' }
  ];

  Werkstatt.create({
    id: 'zeichenroboter', page: 'zeichenroboter/team.html', stages: STAGES, finale: FINALE, acts: 1, kit: Kunst.kit, isExtra: Zeichnung.isExtra, award: KunstPreise.award,
    createRun: Kunst.createRun, createStage: Kunst.createStage, createShow: Kunst.createShow, actData: Kunst.actData, results: Kunst.results, ticker: Kunst.ticker, sounds: Kunst.sounds,
    endActions: [{ label: 'Bilder drucken', onclick: robots => Druck.print(robots, { withPoster: false }) }, { label: 'Poster drucken', onclick: robots => Druck.print(robots, { withPictures: false }) }]
  });
})();
