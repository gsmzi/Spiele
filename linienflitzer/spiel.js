/* Linienflitzer am Beamer: Etappen und Beispiele. Der Ablauf steckt in gemeinsam/werkstatt.js. */
(function () {
  'use strict';

  const rule = (when, ...todo) => ({ when, todo });
  const follow = (steer, bend, straight) => [rule('links', ['nachlinks', steer, bend]), rule('rechts', ['nachrechts', steer, bend]), rule('sonst', ['gerade', straight])];

  const STAGES = [
    { title: 'Immer der Linie nach', text: 'Zwei Augen sehen auf den Boden. Liegt die Linie links, muss er nach links.', demo: { task: 'herz', program: follow(50, 40, 40) } },
    { title: 'Vollgas und Bremse', text: 'Neu sind die Regler für Tempo und Lenkung. Dreht immer nur an einem und schaut, was passiert.', demo: { task: 'stadion', program: follow(65, 45, 60) } },
    { title: 'Linie weg!', text: 'Neu ist die Regel „Linie weg“. Mit „zur Linie zurück“ dreht er dahin, wo er sie zuletzt gesehen hat.', demo: { task: 'ecken', program: [...follow(50, 40, 45).slice(0, 2), rule('weg', ['suchen', 60, 40]), rule('sonst', ['gerade', 45])] } },
    { title: 'Vier Augen sehen mehr', text: 'Neu sind zwei Augen außen. Sie merken früher, dass es um die Kurve geht.', demo: { task: 'haarnadel', program: [rule('weitlinks', ['nachlinks', 65, 45]), rule('weitrechts', ['nachrechts', 65, 45]), rule('links', ['nachlinks', 25, 50]), rule('rechts', ['nachrechts', 25, 50]), rule('weg', ['suchen', 80, 40]), rule('sonst', ['gerade', 65])] } },
    { title: 'Rot und Blau', text: 'Neu sind Farbmarken: Blau kommt vor einer Geraden, Rot vor einer Kurve. Stellt dort das Gas ein.', demo: { task: 'ampel', program: [rule('rot', ['gas', 90]), rule('blau', ['gas', 150]), ...follow(60, 45, 55)] } }
  ].map(stage => ({ ...stage, demo: { ...stage.demo, extra: 0 } }));
  const FINALE = [
    { title: 'Nachtrennen', text: 'Das Licht ist aus, nur die Scheinwerfer leuchten.' },
    { title: 'Der Große Preis', text: 'Ecken, Lücken, Kehren und Farbmarken auf einer Strecke.' }
  ];

  Werkstatt.create({
    id: 'linienflitzer', page: 'linienflitzer/team.html', stages: STAGES, finale: FINALE, acts: 2, kit: Flitzer.kit, isExtra: value => value === 0, award: FlitzerPreise.award,
    createRun: Flitzer.createRun, createStage: Flitzer.createStage, createShow: Flitzer.createShow, actData: Flitzer.actData, results: Flitzer.results, ticker: Flitzer.ticker, sounds: Flitzer.sounds
  });
})();
