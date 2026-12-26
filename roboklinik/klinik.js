/*
 * Verbindet die Roboter-Klinik mit der gemeinsamen Roboter-Werkstatt, für Beamer (spiel.js) und Geräte (team.js).
 */
window.Klinik = (function () {
  'use strict';

  const VOTE_S = 32;              // So lange läuft im Konsil die Abstimmung.
  const REVEAL_S = 14;
  const SWAP_S = 150;             // Patiententausch
  const HELP_S = 8;               // Am Ende hilft der Chefarzt allen, die noch krank sind.
  const { WARDS, baseOf } = Behandlung;

  // ==================== PATIENTEN ====================
  const PEOPLE = [...Patienten.PATIENTS, ...Patienten.CASES, ...Patienten.DEMOS];
  const personOf = id => PEOPLE.find(p => p.id === id);
  const TASKS = Patienten.PATIENTS.map(p => ({ id: p.id, stage: p.stage, title: p.name, text: `„${p.says}“ ${p.goal}`, tips: p.tips, program: p.sick }));
  const LAB = [{ id: 'labor', stage: 5, title: 'Mein Patient', text: 'Bau in ein gesundes Programm einen Fehler ein. Nachher muss ihn ein anderes Kind finden.', free: true }];

  const patientOf = (task, extra) => {
    if (typeof task === 'string') return personOf(task);
    if (task.patient) return task.patient;
    if (task.id === 'labor') return { ...baseOf(extra.base), name: 'Du', look: null, lab: true };
    return personOf(task.id);
  };
  const createRun = (task, program, extra) => Behandlung.create(patientOf(task, extra), program);

  const kit = {
    isProgram: Behandlung.isProgram, sizeOf: Programm.sizeOf, total: KlinikPreise.total, tasks: TASKS.map(t => t.id), titleOf: id => personOf(id).name, stageOf: id => personOf(id).stage,
    level: Behandlung.LEVEL, kitOf: (task, extra) => WARDS[patientOf(task, extra).ward].kit,
    place: 'Klinik',
    own: { title: 'Labor', stage: 5 },
    labels: { practice: 'Sprechstunde', next: 'Nächster Patient', more: 'Patienten', list: 'Sprechstunde' },
    solved: 'Geheilt!', hints: { quick: 'Das war ein großer Eingriff. Geht es auch mit weniger?', small: 'Ein Eingriff weniger, dann gibt es alle Sterne.' },
    dutyDone: { title: 'Geheilt!', text: 'Danke, Doktor! Schau auf den großen Bildschirm.' },
    dutyOver: { title: 'Feierabend!', text: 'Den Rest übernimmt der Chefarzt. Schau auf den großen Bildschirm.' },
    goLabel: 'Zum Konsil!', showMinutes: 5,
    actTitle: (n, of, data) => (data && data.id ? `Konsil: ${personOf(data.id).name}` : 'Konsil'),
    actText: 'Ein schwerer Fall für alle gemeinsam.',
    perGear: 20,
    scoreOf: ({ stars, bonus = 0 }) => Object.keys(stars).length + bonus,
    teamText: n => (n === 1 ? '1 Patient geheilt' : `${n} Patienten gemeinsam geheilt`),
    doneText: (name, title) => `${name} hat ${title} geheilt!`,
    endText: (robots, n) => `${robots} Ärzteroboter haben zusammen ${n} Patienten geheilt.`,
    music: (data, offset) => (data.kind === 'fest' ? `disko:${offset.toFixed(2)}:${data.beats}` : null),
    showNote: data => (data.kind === 'fest' ? 'Alle Patienten sind gesund, und dein Roboter tanzt mit!' : null),
    gauge, panel, ballot, duty, takes, voteText, isDone
  };

  // ==================== KONSIL, TAUSCH UND FEST ====================
  // Kranke Programme aus der Sprechstunde springen ein, wenn ein Kind keinen eigenen Patienten gebaut hat.
  const SPARE = ['igor', 'otto', 'flora', 'karl', 'arno'].map(id => ({ program: personOf(id).sick, extra: { base: personOf(id).task } }));
  const DANCES = ['viola', 'bruno', 'kim'].map(id => Tanzstunde.taskOf(id).demo);

  function actData({ stage, act, finale, seed, robots }) {
    const slim = robots.map(({ rid, name, look }) => ({ rid, name, look }));
    if (!finale) return { kind: 'konsil', id: Patienten.CASES.filter(c => c.stage === stage)[act].id, seconds: VOTE_S + REVEAL_S, seed, robots: slim };
    const roll = Gleichlauf.dice(seed);
    const order = Gleichlauf.shuffled(robots.map((_, i) => i), roll);
    if (act === 0) {
      const cases = robots.map(({ program, extra }, i) => (Behandlung.isPatient(program, extra) ? { program, extra } : SPARE[i % SPARE.length]));
      // Im Kreis weitergeben: Niemand bekommt den eigenen Patienten, solange zwei da sind.
      const care = [];
      order.forEach((d, k) => { care[d] = order[(k + 1) % order.length]; });
      return { kind: 'tausch', seconds: SWAP_S, seed, cases, care, robots: slim };
    }
    const { beats } = Tanz.plan(robots.length, order);
    return { kind: 'fest', seconds: beats * Tanz.BEAT, beats, order, seed, robots: slim.map((r, i) => ({ ...r, program: DANCES[i % DANCES.length] })) };
  }

  function createShow(data) {
    const sim = { t: 0, events: [], revealed: null, step };
    if (data.kind === 'fest') {
      const dance = Tanz.create(data);
      return Object.assign(sim, { dance, step() { dance.step(); sim.t = dance.t; sim.events = dance.events; } });
    }
    if (data.kind === 'tausch') return Object.assign(sim, { step() { sim.t += 1 / 30; sim.events = []; } });
    const patient = personOf(data.id);
    const begin = () => { sim.run = Behandlung.create(patient, sim.revealed ? patient.healthy : patient.sick); sim.rest = 1.6; };
    begin();
    // Der Versuch läuft in seinem eigenen Takt immer wieder von vorn, nach der Auflösung gesund.
    let owed = 0;
    function step() {
      sim.t += 1 / 30;
      sim.events = [];
      if (!sim.revealed && sim.t >= VOTE_S) {
        sim.revealed = { spot: patient.spot.join('.'), finding: patient.finding };
        sim.events.push({ type: 'befund', text: patient.finding });
        begin();
      }
      for (owed += 1 / 30; owed >= sim.run.tick; owed -= sim.run.tick) {
        if (sim.run.state === 'laeuft') sim.run.step();
        else if ((sim.rest -= sim.run.tick) <= 0) begin();
      }
    }
    return sim;
  }

  // Beim Tausch: Welche Patienten sind gesund, und wer hat sie geheilt? Map Patient → Arzt
  function healedBy({ data, votes = {}, sim, over }) {
    const map = new Map();
    data.robots.forEach((r, d) => { if (votes[r.rid] === 'ok') map.set(data.care[d], d); });
    if (over || sim.t > data.seconds - HELP_S) data.robots.forEach((_, i) => { if (!map.has(i)) map.set(i, undefined); });
    return map;
  }

  function duty(data, rid) {
    if (data.kind !== 'tausch') return null;
    const d = data.robots.findIndex(r => r.rid === rid);
    if (d < 0) return null;
    const i = data.care[d];
    const patient = Behandlung.fromLab({ ...data.robots[i], ...data.cases[i] });
    return { id: 'tausch', stage: 1, title: patient.title, text: `„${patient.says}“ ${patient.goal}`, program: patient.sick, patient, tips: ['Schau dir erst in Ruhe an, was nicht stimmt.', 'Mehr als zwei Fehler sind es nie.'] };
  }

  function ballot(data) {
    if (data.kind !== 'konsil') return null;
    const { sick, ward } = personOf(data.id);
    return { program: sick, kit: WARDS[ward].kit, title: 'Welcher Baustein ist krank? Tippe ihn an.' };
  }
  function takes({ data, sim }, rid, at) {
    if (data.kind === 'konsil') return !sim.revealed && /^\d{1,2}\.\d{1,2}$/.test(at);
    return data.kind === 'tausch' && at === 'ok' && data.robots.some(r => r.rid === rid);
  }
  function isDone({ data, votes }) {
    return data.kind === 'tausch' && data.robots.every(r => votes[r.rid] === 'ok');
  }
  function voteText({ data }, rid) {
    if (data.kind !== 'tausch') return null;
    const d = data.robots.findIndex(r => r.rid === rid);
    return `${data.robots[d].name} hat ${data.robots[data.care[d]].name} geheilt!`;
  }

  function gauge({ data, sim, votes = {} }) {
    const given = Object.values(votes);
    if (data.kind === 'fest') return 'Alle sind gesund. Musik!';
    if (data.kind === 'tausch') return `Jeder heilt den Roboter eines anderen. Schon gesund: ${given.length} von ${data.robots.length}`;
    const patient = personOf(data.id);
    if (!sim.revealed) return `„${patient.says}“ Welcher Baustein ist krank? ${given.length} von ${data.robots.length} haben getippt.`;
    const right = given.filter(at => at === sim.revealed.spot).length;
    return `${right ? `${right} von ${data.robots.length} haben ihn gefunden. ` : 'Das war ein schwerer Fall! '}${patient.finding}`;
  }

  // Neben dem Patienten steht sein Programm, nach der Auflösung mit allen Stimmen.
  function panel(box, { key, data, sim, votes = {} }) {
    const state = data.kind !== 'konsil' ? 'leer' : [key, sim.revealed ? Object.values(votes).join() : 'offen'].join('|');
    if (box.dataset.state === state) return;
    box.dataset.state = state;
    if (data.kind !== 'konsil') return box.replaceChildren();
    const { ward, sick } = personOf(data.id);
    const node = Baukasten.preview(sick, WARDS[ward].kit);
    if (sim.revealed) {
      const count = {};
      Object.values(votes).forEach(at => { count[at] = (count[at] || 0) + 1; });
      Object.entries(count).forEach(([at, n]) => { const chip = node.querySelector(`[data-at="${at}"]`); if (chip) chip.dataset.votes = n; });
      const chip = node.querySelector(`[data-at="${sim.revealed.spot}"]`);
      if (chip) chip.classList.add('is-sick');
    }
    box.replaceChildren(node);
  }

  // ==================== ANZEIGE ====================
  function createStage(root) {
    const station = Station.create(root);
    const own = () => (root.dataset.look ? JSON.parse(root.dataset.look) : { c: 1, f: 0, h: 1 });
    return {
      draw(run, still = false, events = []) {
        if (!run.patient.look) run.patient.look = own();
        station.draw(run, still, events);
      },
      drawShow(show, rid) {
        if (show.data.kind === 'fest') return station.party(show, rid);
        if (show.data.kind === 'tausch') return station.beds(show);
        return station.draw(show.sim.run, false, show.sim.run.events);
      },
      watch: run => station.active(run),
      watchShow: () => [-1, -1],
      reset() {}
    };
  }

  // votes: Stimmen aus dem Konsil oder „ok“ beim Tausch
  function results(sim, data, votes) {
    return data.robots.map(({ rid }) => ({
      asked: Number(data.kind === 'konsil'), voted: Number(data.kind === 'konsil' && Boolean(votes[rid])), right: Number(data.kind === 'konsil' && Boolean(sim.revealed) && votes[rid] === sim.revealed.spot),
      swapped: Number(votes[rid] === 'ok'), bonus: Number(votes[rid] === 'ok')
    }));
  }

  const ticker = (event, nameOf) => (event.type === 'licht' ? `Auf der Tanzfläche: ${Basis.listNames(event.who.map(nameOf))}` : null);
  const sounds = event => (event.type === 'befund' ? 'aufdecken' : null);

  function story({ sum }) {
    const lines = [];
    if (sum.asked) lines.push(sum.right === sum.asked ? 'Im Konsil hast du jeden kranken Baustein gefunden!' : sum.right ? 'Im Konsil hast du einen kranken Baustein gefunden.' : 'Im Konsil waren es zwei knifflige Fälle.');
    if (sum.swapped) lines.push('Du hast den Patienten eines anderen Kindes geheilt!');
    return lines;
  }

  // ==================== LABOR ====================
  const extra = {
    value: { base: Patienten.BASES[0].id },
    programFor: ({ base }) => baseOf(base).healthy,
    render(box, value, stage, onChange, isOwn) {
      box.hidden = !isOwn;
      if (box.hidden) return;
      box.replaceChildren(Basis.el('span', {}, 'Gesundes Programm'), Basis.el('div', { class: 'kit-options lab-bases', role: 'group', 'aria-label': 'Gesundes Programm' },
        ...Patienten.BASES.map(b => Basis.el('button', { type: 'button', class: 'kit-option', 'aria-pressed': String(b.id === value.base), onclick: () => onChange({ base: b.id }) }, b.name))));
    }
  };

  return { TASKS, LAB, kit, extra, createRun, createShow, createStage, actData, results, ticker, sounds, story, healedBy };
})();
