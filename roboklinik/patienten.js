/*
 * Patienten der Roboter-Klinik. Sie kommen aus den anderen Roboter-Spielen: Jeder hat dort eine Aufgabe,
 * aber in seinem Programm steckt ein Fehler.
 *
 *   ward     Station: kunst, disko, linie oder sumo (Spiel, aus dem der Patient kommt)
 *   task     Aufgabe dieses Spiels; geheilt ist, wer sie sauber schafft
 *   healthy  gesundes Programm (aus HEALTHY, Kennung wie task oder in cure), sick: so kommt der Patient in die Klinik
 *   says     Klage des Patienten, goal: was er eigentlich können soll
 *   finding  Befund nach der Heilung
 *   spot     nur im Konsil: [Regel, Befehl] des kranken Bausteins; Regel allein heißt [Regel, -1]
 *
 * Nach Änderungen ausführen: node werkzeuge/klinik-pruefen.mjs
 */
window.Patienten = (function () {
  'use strict';

  const rule = (when, ...todo) => ({ when, todo });
  const sees = (when, arg, ...todo) => ({ when, arg, todo });
  const look = (c, f, h) => ({ c, f, h });

  // ==================== GESUNDE PROGRAMME ====================
  const pair = (steer, speed) => [rule('links', ['nachlinks', steer, speed]), rule('rechts', ['nachrechts', steer, speed])];
  const back = rule('rand', ['rueck', 2, 0.5], ['rechts', 120]);
  const chase = sees('gegner', 'weit', ['vor', 3, 0.5]);
  const search = rule('sonst', ['rechts', 15]);
  const HEALTHY = {
    quadrat: [rule('sonst', ['vor', 140], ['rechts', 90], ['vor', 140], ['rechts', 90], ['vor', 140], ['rechts', 90], ['vor', 140])],
    treppe: [rule('sonst', ['vor', 60], ['rechts', 90], ['vor', 60], ['links', 90], ['vor', 60], ['rechts', 90], ['vor', 60], ['links', 90], ['vor', 60], ['rechts', 90], ['vor', 60])],
    haus: [rule('sonst', ['vor', 100], ['rechts', 30], ['vor', 100], ['rechts', 120], ['vor', 100], ['rechts', 30], ['vor', 100], ['rechts', 90], ['vor', 100])],
    wabe: [rule('figa', ['vor', 80], ['rechts', 60]), rule('sonst', ['figa', 6, 0])],
    stern: [rule('figa', ['vor', 180], ['rechts', 144]), rule('sonst', ['figa', 5, 0])],
    saege: [rule('figa', ['vor', 70], ['rechts', 120], ['vor', 70], ['links', 120]), rule('sonst', ['figa', 4, 0])],
    fenster: [rule('figa', ['vor', 70], ['rechts', 90]), rule('figb', ['figa', 4, 0], ['rechts', 90]), rule('sonst', ['figb', 4, 0])],
    blume: [rule('figa', ['bogenr', 90, 60], ['rechts', 120]), rule('figb', ['figa', 2, 0], ['rechts', 60]), rule('sonst', ['figb', 6, 0])],
    viola: [rule('sonst', ['rechts', 1, 2], ['klatsch', 1, 2], ['links', 1, 2], ['sprung', 1, 2])],
    bruno: [rule('refrain', ['sprung', 1, 1], ['arme', 1, 1]), rule('sonst', ['links', 1, 1], ['rechts', 1, 1], ['klatsch', 1, 2])],
    kim: [rule('sonst', ['links', 0.5, 2], ['rechts', 0.5, 2], ['dreh', 2, 1], ['klatsch', 1, 4])],
    kanon: [rule('figa', ['arme', 1, 2], ['klatsch', 1, 2], ['hocke', 1, 2], ['sprung', 1, 2]), rule('sonst', ['still', 1, 2], ['figa', 2])],
    herz: [...pair(50, 40), rule('sonst', ['gerade', 40])],
    schlange: [...pair(50, 40), rule('sonst', ['gerade', 40])],
    dreieck: [...pair(50, 40), rule('sonst', ['gerade', 40])],
    slalom: [...pair(60, 40), rule('sonst', ['gerade', 40])],
    ecken: [...pair(50, 35), rule('weg', ['suchen', 60, 35]), rule('sonst', ['gerade', 35])],
    blitz: [...pair(50, 35), rule('weg', ['suchen', 60, 35]), rule('sonst', ['gerade', 35])],
    im_quadrat: [rule('sonst', ['vor', 2, 1.5], ['rechts', 90])],
    abgrund: [back, rule('sonst', ['vor', 2, 1])],
    eng: [rule('rand', ['rueck', 2, 0.2], ['rechts', 120]), rule('sonst', ['vor', 2, 0.2])],
    kiste: [back, chase, search],
    kisten: [back, chase, search],
    anlauf: [back, sees('gegner', 'weit', ['vor', 3, 3]), search]
  };
  const copy = program => JSON.parse(JSON.stringify(program));
  // Kranke Fassung: Baustein austauschen, null löscht ihn
  const with_ = (id, ...changes) => {
    const program = copy(HEALTHY[id]);
    changes.forEach(([r, s, next]) => { if (next === null) program[r].todo.splice(s, 1); else program[r].todo[s] = next; });
    return program;
  };
  const swapped = (id, r, a, b) => { const program = copy(HEALTHY[id]); const { todo } = program[r]; [todo[a], todo[b]] = [todo[b], todo[a]]; return program; };
  const without = (id, r) => copy(HEALTHY[id]).filter((_, i) => i !== r);
  const reordered = (id, a, b) => { const program = copy(HEALTHY[id]); [program[a], program[b]] = [program[b], program[a]]; return program; };

  // ==================== SPRECHSTUNDE ====================
  const PATIENTS = [
    // ---------- Etappe 1: Zeichenstation ----------
    {
      id: 'fiete', stage: 1, ward: 'kunst', task: 'quadrat', name: 'Fiete', look: look(1, 0, 2), says: 'Mein Quadrat geht nicht zu!', goal: 'Er soll die graue Vorlage nachzeichnen.',
      sick: with_('quadrat', [0, 3, ['rechts', 70]]), finding: 'Eine Ecke hatte 70° statt 90°.',
      tips: ['Lass ihn zeichnen und schau genau hin: Bis zu welcher Ecke ist alles richtig?', 'Beim Zeichnen leuchtet rechts der Baustein, der gerade läuft.']
    },
    {
      id: 'wanda', stage: 1, ward: 'kunst', task: 'treppe', name: 'Wanda', look: look(5, 2, 7), says: 'Meine Treppe macht einen Knick!', goal: 'Sie soll die graue Vorlage nachzeichnen.',
      sick: with_('treppe', [0, 7, ['rechts', 90]]), finding: 'Einmal stand „rechts drehen“ statt „links drehen“ da.',
      tips: ['Bei der Treppe wechseln sich rechts und links ab.', 'Tippe auf den falschen Baustein, lösche ihn und setz den richtigen ein.']
    },
    {
      id: 'igor', stage: 1, ward: 'kunst', task: 'wabe', name: 'Igor', look: look(3, 4, 3), says: 'Meine Bienenwabe hat ein Loch!', goal: 'Er soll die graue Vorlage nachzeichnen.',
      sick: with_('wabe', [1, 0, ['figa', 5, 0]]), finding: 'Figur A lief nur fünfmal. Eine Wabe hat sechs Seiten.',
      tips: ['Zähl die Seiten der Vorlage.', 'Wie oft die Figur A läuft, steht unten bei „Bild“.']
    },
    {
      id: 'sina', stage: 1, ward: 'kunst', task: 'stern', name: 'Sina', look: look(2, 3, 8), says: 'Mein Stern trifft sich nicht!', goal: 'Sie soll die graue Vorlage nachzeichnen.',
      sick: with_('stern', [0, 1, ['rechts', 140]]), finding: 'Der Winkel war 140°. Beim Fünfstern sind es 720° geteilt durch 5, also 144°.',
      tips: ['Der Fehler ist winzig, wird aber mit jeder Spitze größer.', 'Am Winkel fehlt nur ein kleines Stück. Probiere mit Plus und Minus.']
    },
    // ---------- Etappe 2: Tanzstation ----------
    {
      id: 'otto', stage: 2, ward: 'disko', task: 'viola', name: 'Otto', look: look(7, 5, 6), says: 'Viola tanzt vor, und ich bin ganz woanders!', goal: 'Er soll genau dasselbe tanzen wie Viola.',
      sick: swapped('viola', 0, 0, 1), finding: 'Zwei Schritte waren vertauscht.',
      tips: ['Achte auf die ersten vier Schläge: Was macht Viola, was macht Otto?', 'Mit den Pfeilen ◀ ▶ wandert ein Baustein an eine andere Stelle.']
    },
    {
      id: 'mimi', stage: 2, ward: 'disko', task: 'bruno', name: 'Mimi', look: look(4, 1, 9), says: 'In der Strophe klappt alles, aber im Refrain …', goal: 'Sie soll genau dasselbe tanzen wie Bruno.',
      sick: with_('bruno', [0, 1, null]), finding: 'Im Refrain fehlte „Arme hoch“.',
      tips: ['Schau nur auf den Refrain: Was macht Bruno zwischen den Sprüngen?', 'Manchmal ist kein Baustein falsch, sondern einer fehlt.']
    },
    {
      id: 'karl', stage: 2, ward: 'disko', task: 'kim', name: 'Karl', look: look(8, 6, 1), says: 'Ich bin immer zu früh fertig!', goal: 'Er soll genau dasselbe tanzen wie Kim.',
      sick: with_('kim', [0, 2, ['dreh', 1, 1]]), finding: 'Die Drehung war doppelt so schnell wie bei Kim.',
      tips: ['Bis wohin stimmen beide überein?', 'Nicht der Schritt ist falsch, sondern sein Tempo.']
    },
    {
      id: 'lotte', stage: 2, ward: 'disko', task: 'kanon', name: 'Lotte', look: look(6, 0, 4), says: 'Im Kanon platze ich immer zu früh hinein!', goal: 'Sie soll dasselbe tanzen wie Lou, genau zwei Schläge später.',
      sick: with_('kanon', [1, 0, ['still', 1, 1]]), finding: 'Lotte wartete nur einen Schlag statt zwei.',
      tips: ['Zähl mit: Nach wie vielen Schlägen fängt Lotte an?', 'Der Fehler sitzt ganz am Anfang vom Tanz.']
    },
    // ---------- Etappe 3: Linienstation ----------
    {
      id: 'flora', stage: 3, ward: 'linie', task: 'herz', name: 'Flora', look: look(9, 1, 7), says: 'Sobald es links herum geht, haue ich ab!', goal: 'Sie soll eine Runde fahren, ohne die Linie zu verlieren.',
      sick: with_('herz', [0, 0, ['nachrechts', 50, 40]]), finding: 'Bei „Linie links“ lenkte Flora nach rechts.',
      tips: ['Wo fliegt sie hinaus? Was sehen ihre Augen in diesem Moment?', 'Lies die Regeln laut vor: Wenn die Linie links ist, dann …']
    },
    {
      id: 'gustav', stage: 3, ward: 'linie', task: 'ecken', name: 'Gustav', look: look(0, 3, 5), says: 'An jeder Ecke fahre ich ins Leere!', goal: 'Er soll eine Runde fahren, ohne die Linie zu verlieren.',
      sick: without('ecken', 2), finding: 'Gustav hatte keine Regel für „Linie weg“.',
      tips: ['An der Ecke sieht kein Auge mehr die Linie. Welche Regel gilt dann?', 'Es fehlt eine ganze Regel: „wenn Linie weg“.']
    },
    {
      id: 'nele', stage: 3, ward: 'linie', task: 'slalom', name: 'Nele', look: look(5, 7, 2), says: 'Rechtskurven schaffe ich einfach nicht!', goal: 'Sie soll eine Runde fahren, ohne die Linie zu verlieren.',
      sick: with_('slalom', [1, 0, ['nachrechts', 10, 40]]), finding: 'Nach rechts lenkte Nele viel zu schwach: 10 statt 60.',
      tips: ['Vergleiche die beiden Lenkregeln.', 'Zieh am Regler, während sie fährt.']
    },
    {
      id: 'paul', stage: 3, ward: 'linie', task: 'dreieck', name: 'Paul', look: look(2, 2, 3), says: 'Ich fliege aus jeder Kurve!', goal: 'Er soll eine Runde fahren, ohne die Linie zu verlieren.',
      sick: with_('dreieck', [2, 0, ['gerade', 100]]), finding: 'Auf der Geraden gab Paul Vollgas und kam viel zu schnell in die Ecken.',
      tips: ['In der Ecke selbst ist er langsam. Aber wie schnell kommt er dort an?', 'Weniger Tempo bei „sonst“.']
    },
    // ---------- Etappe 4: Sumostation ----------
    {
      id: 'hugo', stage: 4, ward: 'sumo', task: 'abgrund', name: 'Hugo', look: look(1, 6, 6), says: 'Ich sehe den Rand und falle trotzdem hinaus!', goal: 'Er soll 30 Sekunden im Ring bleiben.',
      sick: with_('abgrund', [0, 0, ['vor', 2, 0.5]]), finding: 'Am Rand fuhr Hugo noch ein Stück vor statt zurück.',
      tips: ['Die Regel für den Rand gibt es. Tut sie auch das Richtige?', 'Am Rand hilft nur der Rückwärtsgang.']
    },
    {
      id: 'erna', stage: 4, ward: 'sumo', task: 'im_quadrat', name: 'Erna', look: look(4, 4, 0), says: 'Ich finde immer nur einen Stern!', goal: 'Sie soll alle vier Sterne einsammeln.',
      sick: with_('im_quadrat', [0, 1, ['links', 90]]), finding: 'Erna drehte sich links herum, die Sterne liegen rechts herum.',
      tips: ['Wohin müsste sie nach dem ersten Stern schauen?', 'Es ist nur die Drehrichtung.']
    },
    {
      id: 'knut', stage: 4, ward: 'sumo', task: 'kisten', cure: 'anlauf', name: 'Knut', look: look(8, 2, 5), says: 'Ich schiebe die Kiste hinaus und fliege hinterher!', goal: 'Er soll alle drei Kisten hinausschieben und selbst im Ring bleiben.',
      sick: reordered('anlauf', 0, 1), finding: 'Die Reihenfolge war falsch: Der Rand ist wichtiger als der Gegner.',
      tips: ['Kein Baustein ist falsch. Aber welche Regel ist wichtiger?', 'Mit „wichtiger“ rückt eine Regel nach oben.']
    },
    {
      id: 'tilda', stage: 4, ward: 'sumo', task: 'kiste', name: 'Tilda', look: look(3, 0, 8), says: 'Ich gebe mir solche Mühe und sehe trotzdem keine Kiste!', goal: 'Sie soll die Kiste hinausschieben und selbst im Ring bleiben.',
      sick: with_('kiste', [2, 0, ['warten', 0.5]]), finding: 'Beim Suchen wartete Tilda, statt sich umzuschauen.',
      tips: ['Der Sensor sieht nur nach vorn. Wohin schaut sie beim Suchen?', 'Sie muss sich drehen, und zwar in kleinen Schritten.']
    },
    // ---------- Etappe 5: Notaufnahme, zwei Fehler auf einmal ----------
    {
      id: 'elsa', stage: 5, ward: 'kunst', task: 'fenster', name: 'Elsa', look: look(7, 1, 2), says: 'Notfall! Mein Fenster ist völlig verbogen!', goal: 'Zwei Fehler auf einmal. Am Ende soll die graue Vorlage stimmen.',
      sick: with_('fenster', [0, 1, ['rechts', 80]], [1, 0, ['figa', 3, 0]]), finding: 'Ein Quadrat braucht vier Seiten und Ecken mit 90°.',
      tips: ['Erst Figur A heilen: Wie sieht ein richtiges Quadrat aus?', 'Dann Figur B: Wie viele Seiten hat ein Quadrat?']
    },
    {
      id: 'theo', stage: 5, ward: 'disko', task: 'bruno', name: 'Theo', look: look(0, 7, 9), says: 'Notfall! Strophe und Refrain sind beide durcheinander!', goal: 'Zwei Fehler auf einmal. Er soll genau dasselbe tanzen wie Bruno.',
      sick: with_('bruno', [0, 0, ['hocke', 1, 1]], [1, 2, ['klatsch', 1, 1]]), finding: 'Im Refrain stand der falsche Schritt, und in der Strophe fehlte ein Klatscher.',
      tips: ['Behandle erst die Strophe, dann den Refrain.', 'In der Strophe klatscht Bruno zweimal.']
    },
    {
      id: 'hedi', stage: 5, ward: 'linie', task: 'blitz', name: 'Hedi', look: look(6, 5, 4), says: 'Notfall! Ich komme keine zwei Meter weit!', goal: 'Zwei Fehler auf einmal. Sie soll eine Runde fahren, ohne die Linie zu verlieren.',
      sick: with_('blitz', [1, 0, ['nachlinks', 50, 35]], [2, 0, ['suchen', 5, 35]]), finding: 'Bei „Linie rechts“ lenkte Hedi nach links, und beim Suchen fast gar nicht.',
      tips: ['Lies jede Regel einzeln: Passt der Befehl zu dem, was die Augen sehen?', '„zur Linie zurück“ braucht genug Lenkung.']
    },
    {
      id: 'arno', stage: 5, ward: 'sumo', task: 'kiste', name: 'Arno', look: look(9, 6, 1), says: 'Notfall! Ich tue einfach gar nichts Richtiges!', goal: 'Zwei Fehler auf einmal. Er soll die Kiste hinausschieben und selbst im Ring bleiben.',
      sick: with_('kiste', [1, 0, ['rueck', 3, 0.5]], [0, 0, ['vor', 2, 0.5]]), finding: 'Vor und zurück waren vertauscht, gleich an zwei Stellen.',
      tips: ['Was soll er tun, wenn er die Kiste sieht? Und was tut er?', 'Danach der Rand: Dort geht es zurück, nicht vor.']
    }
  ];

  // ==================== KONSIL ====================
  // Zwei Fälle je Etappe, die alle gemeinsam anschauen: Welcher Baustein ist krank?
  const CASES = [
    { id: 'k-haus', stage: 1, ward: 'kunst', task: 'haus', name: 'Professor Zacke', look: look(7, 4, 4), says: 'Bei mir regnet es durchs Dach!', goal: 'die graue Vorlage nachzeichnen', sick: with_('haus', [0, 3, ['rechts', 100]]), spot: [0, 3], finding: 'An der Dachspitze braucht er 120°.' },
    { id: 'k-saege', stage: 1, ward: 'kunst', task: 'saege', name: 'Tante Säge', look: look(4, 2, 9), says: 'Meine Zacken kippen um!', goal: 'die graue Vorlage nachzeichnen', sick: with_('saege', [0, 3, ['links', 100]]), spot: [0, 3], finding: 'Hin 120°, zurück nur 100°: Beide Drehungen müssen gleich groß sein.' },
    { id: 'k-kim', stage: 2, ward: 'disko', task: 'kim', name: 'Onkel Takt', look: look(2, 6, 3), says: 'Ich klatsche immer ins Leere!', goal: 'genau dasselbe tanzen wie Kim', sick: with_('kim', [0, 1, ['rechts', 1, 2]]), spot: [0, 1], finding: 'Die Schritte nach rechts waren zu langsam, dadurch verschob sich alles danach.' },
    { id: 'k-bruno', stage: 2, ward: 'disko', task: 'bruno', name: 'Fräulein Pause', look: look(5, 3, 7), says: 'Ich bin wie ausgewechselt!', goal: 'genau dasselbe tanzen wie Bruno', sick: with_('bruno', [1, 1, ['links', 1, 1]]), spot: [1, 1], finding: 'Zwei Schritte nach links, aber keiner zurück.' },
    { id: 'k-schlange', stage: 3, ward: 'linie', task: 'schlange', name: 'Kapitän Kurve', look: look(1, 5, 5), says: 'Links herum kann ich nicht!', goal: 'eine Runde auf der Linie fahren', sick: with_('schlange', [0, 0, ['nachlinks', 5, 40]]), spot: [0, 0], finding: 'Nach links lenkte er fast gar nicht.' },
    { id: 'k-ecken', stage: 3, ward: 'linie', task: 'ecken', name: 'Graf Rechteck', look: look(8, 0, 4), says: 'Ecken machen mich fertig!', goal: 'eine Runde auf der Linie fahren', sick: with_('ecken', [2, 0, ['gerade', 35]]), spot: [2, 0], finding: 'Bei „Linie weg“ fuhr er stur geradeaus.' },
    { id: 'k-eng', stage: 4, ward: 'sumo', task: 'eng', name: 'Baron Ringel', look: look(6, 7, 6), says: 'Mir ist es hier zu eng!', goal: '25 Sekunden in diesem kleinen Ring bleiben', sick: with_('eng', [0, 0, ['rueck', 3, 1.5]]), spot: [0, 0], finding: 'Er fuhr so weit zurück, dass er hinten hinausfiel.' },
    { id: 'k-kiste', stage: 4, ward: 'sumo', task: 'kiste', name: 'Oma Schubs', look: look(3, 1, 2), says: 'Die Kiste läuft vor mir weg!', goal: 'die Kiste hinausschieben und selbst drinbleiben', sick: with_('kiste', [1, 0, ['rueck', 3, 0.5]]), spot: [1, 0], finding: 'Sie sah die Kiste und fuhr rückwärts.' },
    { id: 'k-blume', stage: 5, ward: 'kunst', task: 'blume', name: 'Gärtnerin Gerda', look: look(9, 2, 7), says: 'Meine Blume welkt!', goal: 'die graue Vorlage nachzeichnen', sick: with_('blume', [1, 1, ['rechts', 50]]), spot: [1, 1], finding: 'Sechs Blätter, 360° geteilt durch 6: Nach jedem Blatt sind es 60°.' },
    { id: 'k-kanon', stage: 5, ward: 'disko', task: 'kanon', name: 'Maestro Mond', look: look(0, 5, 8), says: 'Mein Kanon klingt nach zwei Kapellen!', goal: 'dasselbe tanzen wie Lou, zwei Schläge später', sick: with_('kanon', [0, 2, ['wackeln', 1, 2]]), spot: [0, 2], finding: 'Mitten in Figur A stand der falsche Schritt.' }
  ];

  // ==================== EIGENE PATIENTEN ====================
  // Aus diesen gesunden Programmen bauen die Kinder in Etappe 5 selbst Patienten.
  const BASES = [
    { id: 'wabe', ward: 'kunst', task: 'wabe', name: 'Bienenwabe', goal: 'die graue Vorlage nachzeichnen' },
    { id: 'saege', ward: 'kunst', task: 'saege', name: 'Säge', goal: 'die graue Vorlage nachzeichnen' },
    { id: 'viola', ward: 'disko', task: 'viola', name: 'Tanz mit Viola', goal: 'genau dasselbe tanzen wie Viola' },
    { id: 'kim', ward: 'disko', task: 'kim', name: 'Tanz mit Kim', goal: 'genau dasselbe tanzen wie Kim' },
    { id: 'herz', ward: 'linie', task: 'herz', name: 'Linie im Herz', goal: 'eine Runde fahren, ohne die Linie zu verlieren' },
    { id: 'kiste', ward: 'sumo', task: 'kiste', name: 'Kiste schieben', goal: 'die Kiste hinausschieben und selbst im Ring bleiben' }
  ];

  // ==================== BEISPIELE AM BEAMER ====================
  const DEMOS = [
    { id: 'd-1', ward: 'kunst', task: 'saege', name: 'Beispiel', look: look(1, 0, 1), sick: with_('saege', [1, 0, ['figa', 3, 0]]) },
    { id: 'd-2', ward: 'disko', task: 'viola', name: 'Beispiel', look: look(1, 0, 1), sick: with_('viola', [0, 3, ['still', 1, 2]]) },
    { id: 'd-3', ward: 'linie', task: 'herz', name: 'Beispiel', look: look(1, 0, 1), sick: with_('herz', [1, 0, ['gerade', 40]]) },
    { id: 'd-4', ward: 'sumo', task: 'im_quadrat', name: 'Beispiel', look: look(1, 0, 1), sick: with_('im_quadrat', [0, 0, ['vor', 2, 0.5]]) },
    { id: 'd-5', ward: 'kunst', task: 'wabe', name: 'Beispiel', look: look(1, 0, 1), sick: with_('wabe', [0, 1, ['rechts', 50]]) }
  ];

  const finish = patient => ({ ...patient, healthy: HEALTHY[patient.cure || patient.task] });
  return { PATIENTS: PATIENTS.map(finish), CASES: CASES.map(finish), BASES: BASES.map(finish), DEMOS: DEMOS.map(finish) };
})();
