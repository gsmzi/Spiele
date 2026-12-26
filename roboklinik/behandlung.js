/*
 * Roboter-Klinik: Untersuchen, Eingriffe zählen, eigene Patienten prüfen, Konsil und Patiententausch.
 * Das Können kommt aus den anderen Roboter-Spielen: Jede Station benutzt deren Baukasten und deren Prüfung.
 */
window.Behandlung = (function () {
  'use strict';

  // sauber: Zum Heilen gehört hier auch der zweite Stern des Ursprungsspiels (nichts daneben, nie abgeschleppt).
  const WARDS = {
    kunst: { name: 'Zeichenstation', kit: Kunst.kit, valid: Zeichnung.isProgram, clean: true, run: (task, program) => Kunst.createRun(task, program, Zeichnung.NO_EXTRA) },
    disko: { name: 'Tanzstation', kit: Disko.kit, valid: Tanz.isProgram, run: (task, program) => Disko.createRun(task, program) },
    // Die Zeit ist hier egal, auf der Linie bleiben soll er.
    linie: { name: 'Linienstation', kit: Flitzer.kit, valid: Fahrt.isProgram, clean: true, run: (task, program) => Flitzer.createRun(task, program), parts: ({ bot }) => [['× die Linie verloren', bot.tows]] },
    sumo: { name: 'Sumostation', kit: Sumo.kit, valid: Arena.isProgram, run: (task, program) => Sumo.createRun(task === 'im_quadrat' ? 'quadrat' : task, program, 0) }
  };
  const LEVEL = 5;                // In der Klinik gibt es alle Bausteine.
  const MOST = 2;                 // so viele Fehler darf ein selbst gebauter Patient haben
  const isProgram = program => Array.isArray(program) && (!program.length || Object.values(WARDS).some(w => w.valid(program)));

  // ==================== EINGRIFFE ZÄHLEN ====================
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // Änderungen zwischen zwei Folgen von Befehlen: ersetzen, einfügen, löschen, Nachbarn tauschen kosten je eins
  function stepCuts(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (same(a[i - 1], b[j - 1]) ? 0 : 1));
        if (i > 1 && j > 1 && same(a[i - 1], b[j - 2]) && same(a[i - 2], b[j - 1])) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  function cuts(before, after) {
    const old = before.map((rule, i) => ({ ...rule, i, used: false }));
    let sum = 0;
    const order = [];
    const pick = (rule, test) => old.find(o => !o.used && o.when === rule.when && test(o));
    after.forEach(rule => {
      const match = pick(rule, o => o.arg === rule.arg) || pick(rule, () => true);
      if (!match) { sum += rule.todo.length ? 1 + rule.todo.length : 0; return; }
      match.used = true;
      order.push(match.i);
      sum += (match.arg === rule.arg ? 0 : 1) + stepCuts(match.todo, rule.todo);
    });
    old.filter(o => !o.used).forEach(o => { sum += 1 + o.todo.length; });
    // Verschobene Regeln: alle, die nicht zur längsten Folge in alter Reihenfolge gehören
    const best = order.map(() => 1);
    order.forEach((v, i) => { for (let j = 0; j < i; j++) if (order[j] < v) best[i] = Math.max(best[i], best[j] + 1); });
    return sum + order.length - Math.max(0, ...best);
  }

  // ==================== UNTERSUCHEN ====================
  const cured = ({ ward }, run) => Boolean(run.won && (!WARDS[ward].clean || run.won.quick));

  /*
   * Ein Versuch mit einem Patienten. inner ist der Versuch aus dem Ursprungsspiel, er wird auch gezeichnet.
   */
  function create(patient, program) {
    const inner = WARDS[patient.ward].run(patient.task, program);
    const changes = () => cuts(patient.lab ? patient.healthy : patient.sick, program);
    const run = { patient, inner, state: 'laeuft', won: null, time: 0, events: [], tick: inner.tick, task: patient, step, parts };
    if (inner.adopt) run.adopt = next => { program = next; inner.adopt(next); };
    function parts() {
      const n = changes();
      return patient.lab ? [['Fehler eingebaut', n]] : [...(WARDS[patient.ward].parts || (r => r.parts()))(inner), [n === 1 ? 'Eingriff' : 'Eingriffe', n]];
    }
    // Rückmeldung im Labor: Ein guter Patient ist krank, aber nicht hoffnungslos.
    function verdict(well) {
      const n = changes();
      if (!n) return { title: 'Kerngesund!', text: 'Ändere einen Baustein, dann wird daraus ein Patient.' };
      if (well) return { title: 'Immer noch gesund!', text: 'Diesen Fehler merkt man gar nicht. Versuch einen anderen.' };
      if (n > MOST) return { title: 'Zu viele Fehler', text: `Höchstens ${MOST}, sonst findet sie niemand.` };
      return { title: 'Ein echter Patient!', text: 'Er kommt nachher in die Klinik.' };
    }
    function step() {
      if (run.state !== 'laeuft') return;
      inner.step();
      run.events = inner.events;
      if (inner.state === 'laeuft') return;
      const well = cured(patient, inner);
      run.state = well && !patient.lab ? 'geschafft' : 'vorbei';
      if (patient.lab) run.ending = verdict(well);
      if (run.state !== 'geschafft') return;
      const count = changes();
      const least = cuts(patient.sick, patient.healthy);
      run.won = { solved: true, quick: count <= least + 1, small: count <= least, note: patient.finding ? `Befund: ${patient.finding}` : null };
    }
    return run;
  }

  // Bis zum Ende durchrechnen, ohne Anzeige
  function isCured(patient, program) {
    const run = create({ ...patient, lab: false, sick: patient.sick || patient.healthy }, program);
    for (let i = 0; run.state === 'laeuft' && i < 20000; i++) run.step();
    return run.state === 'geschafft';
  }

  // ==================== EIGENE PATIENTEN ====================
  const baseOf = id => Patienten.BASES.find(b => b.id === id) || Patienten.BASES[0];
  const isExtra = extra => Boolean(extra) && Patienten.BASES.some(b => b.id === extra.base);

  // Wirklich krank, aber nicht hoffnungslos?
  function isPatient(program, extra) {
    if (!isExtra(extra)) return false;
    const base = baseOf(extra.base);
    if (!WARDS[base.ward].valid(program)) return false;
    const n = cuts(base.healthy, program);
    return n >= 1 && n <= MOST && !isCured(base, program);
  }

  // Patient aus dem Labor eines anderen Kindes
  const fromLab = ({ name, look, program, extra }) => {
    const base = baseOf(extra.base);
    return { ...base, id: 'tausch', title: name, name: name.split('-').pop(), look, sick: program, says: `Hilf mir, ich bin krank!`, goal: `Soll: ${base.goal}.`, finding: null };
  };

  return { WARDS, LEVEL, MOST, isProgram, isExtra, isPatient, isCured, baseOf, fromLab, cuts, create };
})();
