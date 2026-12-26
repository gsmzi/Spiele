/*
 * Fahrschule für den Linienflitzer: drei Übungsstrecken je Etappe, dazu die Rennstrecke zum Üben.
 *
 *   track   Strecke aus strecken.js, eine Runde ist zu schaffen
 *   par     bis zu dieser Zeit in Sekunden gibt es den dritten Stern; pro: Zeit für Profis, ohne Stern
 *   small   in Etappe 1 gibt es noch keine Regler, da zählt für den dritten Stern die Zahl der Bausteine
 *   goal    [[Name, Feld des Roboters, Ziel]]: zusätzliche Bedingung
 *
 * Den zweiten Stern gibt es, wenn der Abschleppwagen nicht kommen musste.
 * Nach Änderungen ausführen: node werkzeuge/linien-pruefen.mjs. Dort steht zu jeder Aufgabe eine Lösung.
 */
window.Fahrschule = (function () {
  'use strict';

  const LIMIT_S = 60;
  const TOWS = 3;                 // Beim dritten Abschleppen ist der Versuch vorbei,
  const IDLE_S = 3;               // ebenso, wenn er so lange ratlos herumsteht.
  const FREE_S = 120;
  const time = n => n.toFixed(1).replace('.', ',').replace(',0', '');

  const TASKS = [
    // ---------- Etappe 1: immer der Linie nach ----------
    {
      id: 'ei', stage: 1, title: 'Das Ei', text: 'Fahr eine Runde. Es geht immer rechts herum.', small: 3,
      tips: ['Ohne Regel fährt er geradeaus. In der Kurve liegt die Linie dann rechts.', 'Neue Regel „wenn Linie rechts“, dazu der Befehl „nach rechts“. Bei „sonst“ geht es geradeaus.']
    },
    {
      id: 'herz', stage: 1, title: 'Das Herz', text: 'Hier geht es auch einmal links herum.', small: 5,
      tips: ['Du brauchst für jede Seite eine Regel.', 'Linie links: nach links. Linie rechts: nach rechts. Sonst: geradeaus.']
    },
    {
      id: 'schlange', stage: 1, title: 'Die Schlange', text: 'Viele Kurven hintereinander, mal links, mal rechts.', small: 5,
      tips: ['Mit dem Programm vom Herz bist du schon fast fertig.', 'Bei „sonst“ muss „geradeaus“ stehen, sonst bleibt er stehen.']
    },
    // ---------- Etappe 2: Tempo und Lenkung ----------
    {
      id: 'stadion', stage: 2, title: 'Das Stadion', text: 'Zwei lange Geraden, zwei Kurven.', par: 8, pro: 6.8,
      tips: ['Auf der Geraden gilt fast immer „sonst“. Da darf das Tempo hoch.', 'Fliegt er aus der Kurve, braucht er beim Lenken mehr Lenkung oder weniger Tempo.']
    },
    {
      id: 'dreieck', stage: 2, title: 'Das Dreieck', text: 'Drei enge Ecken, dazwischen freie Fahrt.', par: 7.6, pro: 6.3,
      tips: ['Dreh immer nur an einem Regler und schau, was sich ändert.', 'Du kannst die Regler auch verstellen, während er fährt.']
    },
    {
      id: 'slalom', stage: 2, title: 'Der Slalom', text: 'Links, rechts, links: Hier zeigt sich, wer gut lenkt.', par: 9.8, pro: 8,
      tips: ['Viel Lenkung hilft in engen Kurven, macht ihn aber zappelig.', 'Probiere Lenkung 60 bis 80 und für „sonst“ etwas mehr Tempo als beim Lenken.']
    },
    // ---------- Etappe 3: Linie weg ----------
    {
      id: 'luecken', stage: 3, title: 'Lücken im Strich', text: 'Ein paar Stücke der Linie fehlen.', par: 10, pro: 8.2,
      tips: ['In einer Lücke sieht kein Auge die Linie. Wohin sollte er dann fahren?', 'Kommt er schief an der Lücke an, verfehlt er die Linie dahinter. Weniger Tempo hilft.']
    },
    {
      id: 'ecken', stage: 3, title: 'Scharfe Ecken', text: 'Diese Bahn hat keine Kurven, nur Ecken.', par: 11, pro: 8.6,
      tips: ['An der Ecke fährt er über das Ende hinaus: Die Linie ist weg.', 'Füge „wenn Linie weg“ hinzu, mit „zur Linie zurück“. Er merkt sich, auf welcher Seite sie zuletzt war.']
    },
    {
      id: 'blitz', stage: 3, title: 'Der Blitz', text: 'Spitze Ecken und eine Lücke auf einer Bahn.', par: 13, pro: 10,
      tips: ['„zur Linie zurück“ kann beides, Ecke und Lücke.', 'Bei spitzen Ecken braucht „zur Linie zurück“ viel Lenkung und nicht zu viel Tempo.']
    },
    // ---------- Etappe 4: vier Augen ----------
    {
      id: 'haarnadel', stage: 4, title: 'Haarnadelkurven', text: 'Sehr enge Kehren, dazwischen lange Geraden.', par: 11.5, pro: 9,
      tips: ['Die Augen außen merken früher, dass es um die Kurve geht.', 'Weit links: stark nach links. Links: nur ein wenig nach links. Das spart Zeit.']
    },
    {
      id: 'acht', stage: 4, title: 'Die Acht', text: 'In der Mitte kreuzt sich die Linie.', par: 7.8, pro: 6,
      tips: ['An der Kreuzung sehen alle vier Augen die Linie.', 'Steht „wenn Linie in der Mitte“ ganz oben, fährt er über die Kreuzung einfach geradeaus.']
    },
    {
      id: 'zacken', stage: 4, title: 'Die Burgmauer', text: 'Ecke auf Ecke, in beide Richtungen.', par: 14, pro: 10,
      tips: ['Weit links oder weit rechts heißt hier: Gleich kommt eine Ecke.', 'Für die Ecken braucht er viel Lenkung, bei „weit links“, „weit rechts“ und „Linie weg“.']
    },
    // ---------- Etappe 5: Farbmarken ----------
    {
      id: 'ampel', stage: 5, title: 'Gas geben', text: 'Stell an jeder Farbmarke das Gas um.', par: 7.2, pro: 5.6, goal: [['Marken benutzt', 'used', 4]],
      tips: ['Zwei neue Regeln: „wenn blaue Marke“ und „wenn rote Marke“, beide mit „Gas auf“.', 'Blau heißt: Gleich kommt die Gerade. Rot heißt: Gleich kommt die Kurve.', 'Gas auf 140 % macht alle Tempo-Werte größer, Gas auf 80 % alle kleiner.']
    },
    {
      id: 'halte', stage: 5, title: 'Die Buslinie', text: 'Halt an jeder roten Marke an und lass die Leute einsteigen.', par: 10.5, pro: 8.5, goal: [['Haltestellen bedient', 'halts', 2]],
      tips: ['Die Regel „wenn rote Marke“ braucht den Befehl „anhalten“.', 'Nach dem Halt fährt er von selbst weiter.']
    },
    {
      id: 'meister', stage: 5, title: 'Meisterprüfung', text: 'Ecke, Lücke, enge Kehre und Farbmarken: alles auf einer Bahn.', par: 13.5, pro: 11,
      tips: ['Fahr erst einmal sicher herum, dann wird Stück für Stück geschraubt.', 'Die Spur zeigt dir, wo er schnell war und wo er gezappelt hat.']
    }
  ].map(task => ({ ...task, track: Strecken.TRAINING[task.id] }));
  const taskOf = id => TASKS.find(task => task.id === id) || null;

  // Die Rennstrecken der Etappen, zum Üben vor dem Rennen
  const FREE = [1, 2, 3, 4, 5].map(stage => {
    const track = Strecken.RACES[stage * 2 - 2];
    return { id: `rennen-${stage}`, stage, title: track.name, text: 'Die Rennstrecke dieser Etappe. Wie schnell schaffst du eine Runde?', track, free: true };
  });

  function create(task, program) {
    const sim = Fahrt.create({ track: task.track, racers: [{ program }] });
    const [bot] = sim.bots;
    const run = {
      task, sim, bot, state: 'laeuft', won: null, time: 0, events: [], tick: Fahrt.DT, step, parts,
      adopt(next) { bot.program = next; }
    };
    const goals = task.goal || [];
    function parts() {
      return [[task.par ? `Sekunden, Ziel ${time(task.par)}` : 'Sekunden', time(sim.t)], ...goals.map(([name, field, goal]) => [name, bot[field], goal]), ...(bot.tows ? [['× abgeschleppt', bot.tows]] : [])];
    }
    function step() {
      if (run.state !== 'laeuft') return;
      sim.step();
      run.events = sim.events;
      if (task.free) {
        if (!bot.laps && sim.t < FREE_S && bot.idle < IDLE_S) return;
        run.time = bot.fastest;
        run.state = 'vorbei';
        return;
      }
      if (!bot.laps && sim.t < LIMIT_S && bot.tows < TOWS && bot.idle < IDLE_S) return;
      run.state = 'vorbei';
      if (!bot.laps || goals.some(([, field, goal]) => bot[field] < goal)) return;
      run.state = 'geschafft';
      run.time = bot.fastest;
      const best = task.par ? run.time <= task.par : Programm.sizeOf(bot.program) <= task.small;
      run.won = { quick: bot.tows === 0, small: best, more: task.pro ? `Alle drei Sterne! Profis brauchen nur ${time(task.pro)} Sekunden.` : null };
    }
    return run;
  }

  return { TASKS, FREE, taskOf, create };
})();
