/*
 * Tanzaufgaben für die Roboter-Disko, drei zu jeder Etappe. Geprüft wird die Schrittliste (Tanz.timeline).
 *
 *   sections   Abschnitte der Musik, demo: Programm einer Vortänzerin, delay: Schläge, um die sie versetzt tanzt
 *   parts(dance)  Bedingungen [[Name, Stand, Ziel], …] bis zum aktuellen Schlag
 *   many       so viele verschiedene Schritte bringen den zweiten Stern
 *   small      mit höchstens so vielen Bausteinen gibt es den dritten
 *
 * Nach Änderungen ausführen: node werkzeuge/disko-pruefen.mjs. Dort steht zu jeder Aufgabe eine Lösung.
 */
window.Tanzstunde = (function () {
  'use strict';

  const rule = (when, ...todo) => ({ when, todo });
  const part = (from, beats, loud = false, light = false) => ({ from, beats, loud, light });
  const CALM = [part(0, 16)];
  const SONG = [part(0, 8), part(8, 8, true), part(16, 8), part(24, 8, true)];

  // Bis zu diesem Schlag fertig getanzt
  const done = ({ list, beat }) => list.filter(item => item.from + item.beats <= beat + 1e-6);
  const partLength = ({ program }, id) => { const r = program.find(x => x.when === id); return r ? Tanz.lengthOf(Tanz.expand(program, r.todo, 0)) : 0; };
  const loudAt = (sections, item) => sections.find(s => item.from >= s.from && item.from < s.from + s.beats).loud;
  const kinds = items => new Set(items.filter(item => item.id !== 'still').map(item => item.id)).size;

  // Wie viele Schläge stimmen mit der Vortänzerin überein? Verglichen wird in halben Schlägen.
  function matches({ list, demo, beat }, from = 0) {
    let same = 0;
    for (let b = from; b + 0.5 <= beat + 1e-6; b += 0.5) {
      const [mine, hers] = [Tanz.itemAt(list, b), Tanz.itemAt(demo, b)];
      if (mine.id === hers.id && Math.abs(mine.from - hers.from) < 1e-6) same += 0.5;
    }
    return Math.floor(same);
  }

  const copy = (stage, id, name, look, demo, sections, small, tips) => {
    const beats = sections[sections.length - 1].from + sections[sections.length - 1].beats;
    return {
      id, stage, title: `Nachtanzen mit ${name}`, text: `Schau ${name} genau zu und tanz dasselbe.`, sections, demo, guide: { name, look }, small, many: 0, tips,
      parts: dance => [['Schläge gleich', matches(dance), beats]]
    };
  };

  const TASKS = [
    // ---------- Etappe 1: Schritt für Schritt ----------
    {
      id: 'acht', stage: 1, title: 'Genau acht', text: 'Bau einen Tanz, der genau acht Schläge lang ist.', sections: CALM, many: 5, small: 8,
      parts: dance => [['Schläge lang', partLength(dance, 'sonst'), 8, true]],
      tips: ['Jeder Baustein dauert einen Schlag. Unten siehst du, wie viele es schon sind.']
    },
    {
      id: 'heim', stage: 1, title: 'Wieder daheim', text: 'Geh vier Schritte zur Seite und steh nach acht Schlägen wieder am Anfang.', sections: [part(0, 8)], many: 4, small: 8,
      parts: dance => [['Schritten', done(dance).filter(i => i.id === 'links' || i.id === 'rechts').length, 4], ['Plätze vom Anfang entfernt', Math.abs((done(dance).pop() || { x1: 0 }).x1), 0, true]],
      tips: ['Für jeden Schritt nach links brauchst du einen nach rechts.', 'Zwischen den Schritten darf ruhig etwas anderes passieren.']
    },
    {
      id: 'vier', stage: 1, title: 'Auf die Vier', text: 'Klatsch genau auf Schlag 4 und Schlag 8, sonst nie.', sections: [part(0, 8)], many: 4, small: 8,
      parts: dance => [['Klatscher auf 4 und 8', done(dance).filter(i => i.id === 'klatsch' && i.from % 4 === 3).length, 2], ['falsche Klatscher', done(dance).filter(i => i.id === 'klatsch' && i.from % 4 !== 3).length, 0, true]],
      tips: ['Zähl mit: eins, zwei, drei, klatsch!', 'Ein Tanz mit vier Bausteinen läuft in acht Schlägen genau zweimal.']
    },
    // ---------- Etappe 2: wiederholen ----------
    {
      id: 'wenig', stage: 2, title: 'Viel mit wenig', text: 'Bau einen Tanz, der 16 Schläge lang ist, mit höchstens fünf Bausteinen.', sections: CALM, many: 4, small: 4,
      parts: dance => [['Schläge lang', partLength(dance, 'sonst'), 16, true], ['Bausteine', Programm.sizeOf(dance.program), 5, 'max']],
      tips: ['Tippe einen Baustein an und stell ihn auf 4 ×.', 'Viermal vier Schläge sind sechzehn.']
    },
    copy(2, 'viola', 'Viola', { c: 4, f: 0, h: 7 }, [rule('sonst', ['rechts', 1, 2], ['klatsch', 1, 2], ['links', 1, 2], ['sprung', 1, 2])], [part(0, 8), part(8, 8)], 4, ['Viola macht alles zweimal.', 'Es beginnt mit zwei Schritten nach rechts.']),
    {
      id: 'figur', stage: 2, title: 'Deine eigene Figur', text: 'Erfinde Figur A mit mindestens vier Schlägen und benutze sie in 16 Schlägen dreimal.', sections: CALM, many: 5, small: 8,
      parts: dance => [['Schläge in Figur A', partLength(dance, 'figa'), 4], ['Mal getanzt', done(dance).filter(i => i.figure === 'figa').length, 3]],
      tips: ['Tippe auf „+ Neuer Teil“ und wähle Figur A.', 'Figur A ist danach ein Baustein wie alle anderen. Setz ihn in deinen Tanz.']
    },
    // ---------- Etappe 3: Strophe und Refrain ----------
    {
      id: 'kracher', stage: 3, title: 'Wenn es kracht', text: 'Spring im Refrain mindestens viermal, in der Strophe gar nicht.', sections: SONG, many: 5, small: 6,
      parts: dance => [['Sprüngen im Refrain', done(dance).filter(i => i.id === 'sprung' && loudAt(SONG, i)).length, 4], ['Sprünge in der Strophe', done(dance).filter(i => i.id === 'sprung' && !loudAt(SONG, i)).length, 0, true]],
      tips: ['Füge den Teil „im Refrain“ hinzu.', 'Alles, was bei „Tanz“ steht, gilt für die Strophe.']
    },
    {
      id: 'leise', stage: 3, title: 'Leise und laut', text: 'Halte in der Strophe still. Im Refrain tanzt du dafür jeden Schlag, mit fünf verschiedenen Schritten.', sections: SONG, many: 7, small: 9,
      parts: dance => [['Schläge still', done(dance).filter(i => i.id === 'still' && !loudAt(SONG, i)).reduce((n, i) => n + i.beats, 0), 16], ['Schläge getanzt', done(dance).filter(i => i.id !== 'still' && loudAt(SONG, i)).reduce((n, i) => n + i.beats, 0), 16], ['verschiedenen Schritten', kinds(done(dance)), 5]],
      tips: ['„stillhalten“ ist auch ein Baustein.', 'Ein Teil fängt immer wieder von vorn an, bis der Abschnitt vorbei ist.']
    },
    copy(3, 'bruno', 'Bruno', { c: 1, f: 4, h: 3 }, [rule('refrain', ['sprung', 1, 1], ['arme', 1, 1]), rule('sonst', ['links', 1, 1], ['rechts', 1, 1], ['klatsch', 1, 2])], SONG, 6, ['Bruno tanzt im Refrain etwas anderes als in der Strophe.', 'In der Strophe wiederholt sich alles nach vier Schlägen, im Refrain schon nach zwei.']),
    // ---------- Etappe 4: Tempo und Wechsel ----------
    {
      id: 'tempo', stage: 4, title: 'Gas und Bremse', text: 'Tanz acht schnelle Schritte im Refrain und zwei langsame in der Strophe.', sections: SONG, many: 4, small: 5,
      parts: dance => [['schnellen im Refrain', done(dance).filter(i => i.beats === 0.5 && i.id !== 'still' && loudAt(SONG, i)).length, 8], ['langsamen in der Strophe', done(dance).filter(i => i.beats === 2 && i.id !== 'still' && !loudAt(SONG, i)).length, 2]],
      tips: ['Tippe einen Baustein an: Dort stellst du schnell, normal oder langsam ein.', 'Ein schneller Schritt dauert einen halben Schlag.']
    },
    {
      id: 'wechsel', stage: 4, title: 'A und B im Wechsel', text: 'Tanz abwechselnd Figur A und Figur B: A, B, A, B.', sections: CALM, many: 4, small: 8,
      parts(dance) {
        const calls = done(dance).filter(i => i.figure).map(i => i.figure);
        let right = 0;
        while (right < calls.length && calls[right] === (right % 2 ? 'figb' : 'figa')) right++;
        return [['Figuren im Wechsel', Math.min(right, 4), 4], ['Schläge in A', partLength(dance, 'figa'), 2], ['Schläge in B', partLength(dance, 'figb'), 2]];
      },
      tips: ['Du brauchst zwei neue Teile: Figur A und Figur B.', 'Im Tanz genügen zwei Bausteine: A und dann B. Danach geht es von vorn los.']
    },
    copy(4, 'kim', 'Kim', { c: 3, f: 2, h: 2 }, [rule('sonst', ['links', 0.5, 2], ['rechts', 0.5, 2], ['dreh', 2, 1], ['klatsch', 1, 4])], [part(0, 8), part(8, 8)], 4, ['Am Anfang ist Kim doppelt so schnell.', 'Die Drehung dauert zwei Schläge.']),
    // ---------- Etappe 5: Rampenlicht ----------
    {
      id: 'solo', stage: 5, title: 'Dein Solo', text: 'Zeig im Rampenlicht mindestens sechs verschiedene Schritte.', sections: [part(0, 8), part(8, 8, false, true), part(16, 8, true, true)], many: 8, small: 9,
      parts: dance => [['verschiedenen Schritten im Rampenlicht', kinds(done(dance).filter(i => i.rule >= 0 && dance.program[i.rule].when === 'licht')), 6]],
      tips: ['Füge den Teil „im Rampenlicht“ hinzu. Nur seine Schritte zählen.', 'Steht er weiter oben als der Refrain, gilt er auch dort.']
    },
    {
      id: 'kanon', stage: 5, title: 'Kanon', text: 'Tanz dasselbe wie Lou, aber genau zwei Schläge später. Bis dahin hältst du still.', sections: [part(0, 18)], delay: 2, many: 0, small: 7,
      demo: [rule('sonst', ['arme', 1, 2], ['klatsch', 1, 2], ['hocke', 1, 2], ['sprung', 1, 2])], guide: { name: 'Lou', look: { c: 7, f: 1, h: 4 } },
      parts: dance => [['Schläge im Kanon', Math.max(0, matches(dance, 2)), 14]],
      tips: ['Beginne mit zwei Schlägen stillhalten.', 'Danach kommt Lous Tanz zweimal. Eine Figur spart dir viel Arbeit.', 'Der Tanz darf nicht schon nach zehn Schlägen von vorn anfangen: Tanz die Figur 2 ×.']
    },
    {
      id: 'gala', stage: 5, title: 'Bereit für die Gala', text: 'Bau einen Tanz von 32 Schlägen mit mindestens sieben verschiedenen Schritten.', sections: [part(0, 32)], many: 8, small: 8,
      parts: dance => [['Schläge lang', Math.min(32, partLength(dance, 'sonst')), 32], ['verschiedenen Schritten', kinds(done(dance)), 7]],
      tips: ['Mit Figur A und Figur B wird ein langer Tanz übersichtlich.', 'Acht Bausteine, jeder 4 ×: Wie viele Schläge sind das?']
    }
  ];
  const taskOf = id => TASKS.find(task => task.id === id) || null;

  // Der eigene Tanz für die Show, ohne Ziel
  const FREE = [
    { id: 'frei', title: 'Mein Tanz', text: 'Das tanzt dein Roboter gleich in der Show. Denk dir etwas aus!', sections: SONG },
    { id: 'frei-licht', stage: 5, title: 'Probe im Rampenlicht', text: 'So läuft es, wenn deine Gruppe vorn steht.', sections: [part(0, 8), part(8, 8, false, true), part(16, 8, true, true), part(24, 8, true)] }
  ].map(task => ({ ...task, free: true, parts: dance => [['Schläge lang', partLength(dance, 'sonst')], ['verschiedene Schritte', kinds(dance.list)]] }));

  // Ist eine Bedingung erfüllt? exact: genau dieser Wert, 'max': höchstens
  const met = ([, have, goal, exact]) => (exact === 'max' ? have <= goal : exact ? have === goal : have >= goal);

  function create(task, program) {
    const last = task.sections[task.sections.length - 1];
    const beats = last.from + last.beats;
    const list = Tanz.timeline(program, task.sections);
    let demo = null;
    if (task.demo) {
      const shift = task.delay || 0;
      const lead = Tanz.timeline(task.demo, [part(0, beats)].map(s => (shift ? s : null)).filter(Boolean).concat(shift ? [] : task.sections));
      demo = shift ? [{ id: 'still', from: 0, beats: shift, x0: 0, x1: 0, rule: -1, at: -1 }, ...lead.map(item => ({ ...item, from: item.from + shift }))] : lead;
    }
    const lead = task.demo && task.delay ? Tanz.timeline(task.demo, [part(0, beats)]) : demo;     // so tanzt die Vortänzerin selbst
    const run = { task, t: 0, beat: 0, beats, list, demo, lead, state: 'laeuft', won: null, events: [], tick: Tanz.DT, step, parts };
    const dance = () => ({ program, list, demo, beat: run.state === 'laeuft' ? run.beat : beats });
    // goal nur nennen, wenn es eines gibt; „höchstens“ zählt nicht als Fortschritt
    function parts() { return task.parts(dance()).map(([name, have, goal, exact]) => (goal === undefined || exact === 'max' || goal === 0 ? [name, have] : [name, have, goal])); }
    function step() {
      if (run.state !== 'laeuft') return;
      run.t += Tanz.DT;
      run.beat = Math.min(beats, run.t / Tanz.BEAT);
      if (run.beat < beats) return;
      run.state = 'vorbei';
      if (task.free || !task.parts(dance()).every(met)) return;
      run.state = 'geschafft';
      run.won = { solved: true, quick: kinds(list) >= task.many, small: Programm.sizeOf(program) <= task.small };
    }
    return run;
  }

  return { TASKS, FREE, taskOf, create };
})();
