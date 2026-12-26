/*
 * Blechschaden – Ablauf (state.phase):
 *   verbinden   QR-Code für die Handys der Teams, nur bei state.handys
 *   planen      alle überlegen sich fünf Befehle
 *   eintippen   die Spielleitung gibt die Zettel ein (oder fehlende Programme von Teams ohne Handy)
 *   lauf        die Programme laufen, Bild für Bild (lauf.js)
 *   ergebnis    was in dieser Runde passiert ist
 *   ende        Siegerehrung
 *
 * Die Regeln stehen in rennen.js. Dieses Gerät rechnet, der Fernseher bekommt mit snapshot() fertige
 * Bilder und jedes Handy mit viewFor() nur, was sein Team sehen darf.
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = { settings: 'blechschaden.einstellungen', game: 'blechschaden.stand' };
  const READY_MS = 1400;       // so lange kann das letzte Team „fertig“ noch zurücknehmen
  const FAST = 3;
  const LAST_SECONDS = 5;
  const HANDHELD = matchMedia('(pointer: coarse)').matches;

  // ==================== EINSTELLUNGEN ====================
  const LENGTHS = [[2, 'Kurz'], [3, 'Normal'], [4, 'Lang']];
  const LENGTH_INFO = { 2: '2 Fahnen, etwa 5 bis 10 Minuten.', 3: '3 Fahnen, etwa 10 bis 15 Minuten.', 4: '4 Fahnen, etwa 15 bis 20 Minuten.' };
  const LEVELS = [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['schwer', 'Schwer']];
  const LEVEL_INFO = {
    leicht: 'Löcher und Mauern.',
    mittel: 'Dazu Förderbänder, die jeden Roboter ein Stück mitnehmen.',
    schwer: 'Dazu Drehscheiben und noch mehr Löcher.'
  };
  const COMMANDS = [[false, 'Grundbefehle'], [true, 'Mit Schleife und Bedingung']];
  const TIMES = [[0, 'Ohne Uhr'], [45, '45 Sekunden'], [60, '1 Minute'], [90, '1½ Minuten'], [120, '2 Minuten']];
  const PREVIEWS = [[true, 'Weg anzeigen'], [false, 'Keine']];
  const PREVIEW_INFO = new Map([
    [true, 'Das Handy zeichnet, wohin das Programm führt, solange niemand schiebt.'],
    [false, 'Das Team muss sich den Weg selbst vorstellen. Knifflig, vor allem beim Drehen!']
  ]);

  const settings = Object.assign({ flags: 3, level: 'mittel', extra: false, seconds: 60, preview: true, tips: 'zettel' }, store.get(KEY.settings, {}));
  const teamSetup = Basis.createTeamSetup($('team-setup'));
  const phoneSetting = TeamHandys.createSetting($('tips-choices'), $('tips-info'), settings, change,
    'Vor der ersten Runde erscheint ein QR-Code. Pro Team reicht ein Handy oder Tablet, weitere zeigen dasselbe Programm.');

  function change(update) {
    update();
    store.set(KEY.settings, settings);
    renderStart();
  }

  function renderStart() {
    const pick = (box, options, key) => Basis.renderChoices($(box), options, value => value === settings[key], value => change(() => { settings[key] = value; }));
    phoneSetting.render();
    pick('length-choices', LENGTHS, 'flags');
    $('length-info').textContent = LENGTH_INFO[settings.flags];
    pick('level-choices', LEVELS, 'level');
    $('level-info').textContent = LEVEL_INFO[settings.level];
    pick('command-choices', COMMANDS, 'extra');
    $('command-list').replaceChildren(...Brett.palette(settings.extra, { letters: true }));
    pick('time-choices', TIMES, 'seconds');
    $('time-info').textContent = settings.seconds ? 'In der ersten Runde läuft noch keine Uhr.' : '';
    pick('preview-choices', PREVIEWS, 'preview');
    $('preview-info').textContent = PREVIEW_INFO.get(settings.preview);

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved);
    $('btn-resume').hidden = !open;
    if (open) $('btn-resume').textContent = `Runde ${saved.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let run = null;            // laufende Runde: { list, at, fast, player }
  let joinOpen = false;      // QR-Code ist mitten im Spiel eingeblendet
  let readyTimer = null;
  const history = Basis.createHistory(20);
  const phones = TeamHandys.createHost({ page: 'blechschaden/team.html', view: viewFor, onTip: receive, onChange: phonesChanged, each: true });

  const isRunning = s => Boolean(s && Array.isArray(s.teams) && s.board && s.phase !== 'ende');
  const persist = () => store.set(KEY.game, state);
  const names = () => state.teams.map(team => team.name);
  const isOver = () => state.robots.some(r => r.done !== null);
  const firstTeam = () => (state.round - 1) % state.teams.length;
  const allowed = key => Rennen.COMMANDS.some(c => c.key === key && (state.extra || !c.extra));
  const isProgram = text => typeof text === 'string' && text.length <= Rennen.STEPS && [...text].every(allowed);

  // Diese Programme muss die Spielleitung eingeben.
  const missing = () => state.teams.map((_, i) => i).filter(i => !state.handys || (!phones.count(i) && !state.programs[i]));

  function setBoard() {
    state.board = Rennen.createBoard({ teams: state.teams.length, level: state.level, flags: state.flags });
    state.robots = state.board.starts.map(Rennen.createRobot);
  }

  function setupRound() {
    state.round++;
    state.phase = 'planen';
    state.programs = state.teams.map(() => '');
    state.ready = state.teams.map(() => false);
    state.reports = null;
    state.log = [];
    joinOpen = false;
    // Zum Kennenlernen bleibt die erste Runde ohne Uhr.
    timer.reset(state.round > 1 ? state.seconds : 0);
  }

  function newRace(teams = teamSetup.getTeams()) {
    stopRun();
    history.clear();
    state = {
      game: Date.now(), teams, round: 0, flags: settings.flags, level: settings.level, extra: settings.extra,
      seconds: settings.seconds, preview: settings.preview, handys: phoneSetting.active,
      dents: teams.map(() => 0), pushes: teams.map(() => 0)
    };
    setBoard();
    setupRound();
    if (state.handys) {
      phones.open();
      if (teams.some((_, i) => !phones.count(i))) state.phase = 'verbinden';
    }
    persist();
    play('weiter');
    show('game');
  }

  async function startClicked() {
    if (isRunning(state || store.get(KEY.game)) && !(await Basis.confirmNewGame())) return;
    newRace();
  }

  function resume() {
    if (!state) {
      state = store.get(KEY.game);
      history.clear();
      timer.reset(state.round > 1 ? state.seconds : 0);
    }
    // Kennt niemand mehr den alten QR-Code, erscheint gleich ein neuer.
    if (state.handys) joinOpen = !phones.open() && state.phase !== 'verbinden';
    show('game');
    if (state.phase === 'lauf') startRun();
  }

  function undo() {
    if (!history.size) return;
    stopRun();
    clearTimeout(readyTimer);
    const before = state.round;
    state = history.pop();
    state.ready = state.teams.map(() => false);      // sonst ginge es sofort wieder los
    joinOpen = false;
    if (state.round !== before) timer.reset(state.round > 1 ? state.seconds : 0);
    persist();
    show('game');
  }

  // ==================== ABLAUF ====================
  function goTo(phase) {
    history.push(state);
    clearTimeout(readyTimer);
    if (timer.running) timer.toggle();
    state.phase = phase;
    joinOpen = false;
    persist();
  }

  function startPlanning() {
    goTo('planen');
    play('weiter');
    show('game');
  }

  function otherBoard() {
    history.push(state);
    setBoard();
    state.programs = state.teams.map(() => '');
    state.ready = state.teams.map(() => false);
    state.game = Date.now();          // Die Handys fangen von vorn an.
    persist();
    play('weiter');
    sync();
  }

  function startTyping() {
    const list = missing();
    goTo('eintippen');
    Object.assign(state, { typists: list, typing: list[0] });
    persist();
    play('weiter');
    sync();
  }

  // Alles da: losfahren, sonst erst eintippen, was fehlt
  function depart() {
    if (missing().length) startTyping();
    else launch();
  }

  function launch() {
    goTo('lauf');
    startRun();
  }

  function startRun() {
    stopRun();
    run = { list: Lauf.frames(state.board, state.robots, state.programs, { first: firstTeam(), round: state.round }), at: 0, fast: false };
    phones.push();
    run.player = Lauf.play(run.list, {
      speed: () => (run.fast ? FAST : 1),
      onFrame(i) {
        run.at = i;
        play(Lauf.SOUND[run.list[i].kind]);
        render();
      },
      onEnd: finishRun
    });
  }

  function stopRun() {
    if (run) run.player.stop();
    run = null;
  }

  function finishRun() {
    const { list } = run;
    run = null;
    state.robots = Rennen.recover(state.board, list[list.length - 1].robots);
    state.reports = state.teams.map((_, i) => Lauf.report(list, i));
    state.log = Lauf.log(list, names());
    state.reports.forEach((r, i) => {
      state.dents[i] += r.hits + (r.fell ? 1 : 0);
      state.pushes[i] += r.pushed.length;
    });
    state.phase = 'ergebnis';
    persist();
    sync();
  }

  function nextRound() {
    history.push(state);
    if (isOver()) {
      state.teams[Rennen.ranking(state.board, state.robots)[0].team].score++;
      state.phase = 'ende';
      persist();
      play('ende');
      show('end');
      return;
    }
    setupRound();
    persist();
    play('weiter');
    if (timer.seconds) timer.toggle();
    sync();
  }

  // ==================== EINTIPPEN ====================
  const nextTypist = () => state.typists.find((t, n) => n > state.typists.indexOf(state.typing) && state.programs[t].length < Rennen.STEPS);

  function typeFor(team) {
    if (state.phase !== 'eintippen' || !state.typists.includes(team)) return;
    state.typing = team;
    persist();
    render();
  }

  // key null löscht den letzten Befehl; ist das Programm voll, kommt von selbst das nächste Team.
  function type(key) {
    let program = state.programs[state.typing];
    if (key === null) {
      if (!program) {
        const before = state.typists[state.typists.indexOf(state.typing) - 1];
        if (before === undefined) return;
        state.typing = before;
        program = state.programs[before];
      }
      program = program.slice(0, -1);
    } else if (program.length < Rennen.STEPS) program += key;
    else return;
    state.programs[state.typing] = program;
    play('weiter');
    const next = nextTypist();
    if (program.length === Rennen.STEPS && next !== undefined) state.typing = next;
    persist();
    render();
  }

  function moveTyping(by) {
    const list = state.typists;
    typeFor(list[(list.indexOf(state.typing) + by + list.length) % list.length]);
  }

  // ==================== HANDYS DER TEAMS ====================
  const allReady = () => state.handys && state.ready.every(Boolean);
  const roundKey = () => `${state.game}:${state.round}`;

  // tip: { p: Programm, ok: fertig? }; auch Entwürfe kommen an, damit bei Zeitende nichts verloren geht
  function receive(team, key, tip) {
    if (!state || !state.handys || !state.teams[team] || $('view-game').hidden) return false;
    if (state.phase !== 'planen' || key !== roundKey() || !tip || !isProgram(tip.p)) return false;
    const wasReady = state.ready[team];
    state.programs[team] = tip.p;
    state.ready[team] = Boolean(tip.ok);
    if (state.ready[team] && !wasReady) play('weiter');
    persist();
    clearTimeout(readyTimer);
    if (allReady()) readyTimer = setTimeout(() => { if (state.phase === 'planen' && allReady()) launch(); }, READY_MS);
    sync();
    return true;
  }

  function phonesChanged() {
    if (!state || !state.handys || $('view-game').hidden) return;
    if (state.phase === 'verbinden') play('blip');
    sync();
  }

  // Ohne Fernseher und Beamer schaut jeder auf sein eigenes Handy, dann läuft das Rennen auch dort.
  const hasBigScreen = () => Fernseher.isRemote || !HANDHELD;

  function viewFor(id) {
    if (!state) return { phase: 'pause', teams: [] };
    if (!state.handys) return { phase: 'aus', teams: [] };
    const teams = state.teams.map(({ name, color }, i) => ({ name, color, devices: phones.count(i), ready: state.ready[i] }));
    if (!$('view-end').hidden) return { phase: 'ende', teams, places: Rennen.ranking(state.board, state.robots).map(({ team, place }) => [team, place]) };
    if ($('view-game').hidden) return { phase: 'pause', teams };
    if (state.phase === 'verbinden') return { phase: 'verbinden', teams };

    const { team = null } = phones.list().find(d => d.id === id) || {};
    const mine = state.teams[team];
    return {
      phase: state.phase, teams, key: roundKey(), round: state.round, extra: state.extra, preview: state.preview,
      board: state.board, robots: state.robots, dents: state.dents, first: firstTeam(), timer: timer.save(), big: hasBigScreen(),
      programs: state.phase === 'lauf' ? state.programs : null, at: run ? run.at : 0,
      me: mine ? { program: state.programs[team], ok: state.ready[team], report: state.reports && state.reports[team] } : null
    };
  }

  // ==================== UHR ====================
  let ticked = 0;
  let clockShown = false;
  const timer = Basis.createTimer(renderTimer, timeIsUp, () => { if (state) sync(); });

  function renderTimer() {
    const { seconds } = timer;
    $('clock').hidden = !clockShown;
    $('clock').textContent = Basis.clockText(seconds);
    $('clock').classList.toggle('is-over', seconds === 0);
    Basis.renderTimerButton(document.querySelector('.timer'), timer);
    if (clockShown && timer.running && seconds <= LAST_SECONDS && seconds !== ticked) play('tick');
    ticked = seconds;
  }

  // Mit Handys geht es dann mit dem los, was schon da ist.
  function timeIsUp() {
    if (Fernseher.isDisplay) return;
    play('zeit');
    if (state.phase === 'planen' && state.handys) depart();
  }

  // ==================== BILD FÜR ALLE ====================
  const dressed = i => ({ color: state.teams[i].color, dents: state.dents[i] });

  function sceneNow() {
    if (run) return Lauf.scene(state.board, run.list, run.at, dressed, run.fast ? FAST : 1);
    return { board: state.board, robots: state.robots.map((r, i) => ({ ...r, ...dressed(i) })) };
  }

  function announcement() {
    const { round, phase } = state;
    if (joinOpen || phase === 'verbinden') return TeamHandys.joinText();
    if (phase === 'planen') {
      if (allReady()) return ['Alle Programme sind da!', 'Gleich geht es los.'];
      if (!state.handys && state.seconds && round > 1 && timer.seconds === 0) return ['Stifte weg!', 'Die Zeit ist um, alle Zettel nach vorn.'];
      const { name } = state.teams[firstTeam()];
      if (round > 1) return ['Nächstes Programm!', `In dieser Runde fährt immer zuerst: ${name}.`];
      return ['Programmiert euren Roboter!', `${state.handys ? 'Fünf Befehle, dann fahren alle los.' : 'Schreibt fünf Zeichen auf euren Zettel, zum Beispiel 1 R 2 L 3.'} Zuerst fährt immer: ${name}.`];
    }
    if (phase === 'eintippen') return [`Programm von ${state.teams[state.typing].name}`, state.handys ? 'Dieses Team hat kein Handy, die Spielleitung tippt für es.' : 'Zettel nach vorn! Die Spielleitung tippt sie ein.'];
    if (phase === 'lauf') return [`Schritt ${run ? Math.max(1, run.list[run.at].step) : 1} von ${Rennen.STEPS}`, ''];

    // Ergebnis: das Auffälligste zuerst
    const who = test => state.reports.map((r, i) => (test(r) ? state.teams[i].name : null)).filter(Boolean);
    const list = Basis.listNames;
    const home = who(r => r.home);
    const fell = who(r => r.fell);
    const flag = who(r => r.flags && !r.home);
    const hit = who(r => r.hits);
    const headline = names => Basis.headlineNames(names, 'Roboter');
    const below = names => (names.length > 2 ? `${list(names)}. ` : '');   // stehen dann nicht in der Überschrift
    if (home.length) return [`${headline(home)} ${home.length > 1 ? 'sind' : 'ist'} im Ziel!`, `${below(home)}Das Rennen ist nach ${round} ${round === 1 ? 'Runde' : 'Runden'} vorbei.`];
    if (fell.length) return [`${headline(fell)} im Loch!`, `${below(fell)}Neustart an der letzten Fahne.`];
    if (flag.length) return [flag.length > 1 ? 'Neue Fahnen!' : 'Neue Fahne!', `Geschafft: ${list(flag)}.`];
    if (hit.length) return ['Rums!', `Vom Kurs geschoben: ${list(hit)}.`];
    return ['Alle heil geblieben', 'Niemand ist im Weg gewesen.'];
  }

  // Was der Streifen eines Teams in Worten sagt, sonst zeigt er das Programm
  function statusOf(i) {
    if (state.phase === 'verbinden') {
      const n = phones.count(i);
      return n ? [n > 1 ? `${n} Handys verbunden` : 'Handy verbunden', 'gut'] : ['noch kein Handy', ''];
    }
    if (state.phase === 'planen' && state.handys) {
      if (state.ready[i]) return ['Programm fertig', 'gut'];
      if (!phones.count(i)) return ['kein Handy', ''];
    }
    if (state.phase !== 'ergebnis') return null;
    const { home, fell, flags, hits, pushed } = state.reports[i];
    if (home) return ['Im Ziel!', 'gut'];
    if (fell) return ['Ins Loch gefallen', 'schlecht'];
    if (flags) return [`Fahne ${state.robots[i].flag} geholt`, 'gut'];
    if (hits) return [hits === 1 ? 'Einmal gerammt' : `${hits}-mal gerammt`, 'schlecht'];
    return [pushed.length ? 'Hat gerempelt' : 'Heil geblieben', ''];
  }

  // Programme bleiben geheim, bis sie laufen. Nur Zettel tippt die Spielleitung vor aller Augen ein.
  function stripNow(i) {
    const { phase } = state;
    const frame = run && run.list[run.at];
    const open = phase === 'lauf' || (phase === 'eintippen' && state.typists.includes(i));
    return {
      name: state.teams[i].name, color: state.teams[i].color, wins: state.teams[i].score,
      flag: (frame ? frame.robots : state.robots)[i].flag, flags: state.flags,
      program: open ? state.programs[i] : null, count: state.programs[i].length,
      step: frame ? frame.step : 0, status: statusOf(i),
      active: frame ? frame.actor === i && frame.kind !== 'band' : phase === 'eintippen' && state.typing === i
    };
  }

  function extraNow() {
    if (joinOpen) return null;
    if (state.phase === 'eintippen') return { kind: 'tasten', extra: state.extra };
    if (state.phase === 'planen') return state.handys ? { kind: 'zeichen' } : { kind: 'befehle', extra: state.extra };
    if (state.phase === 'lauf') return { kind: 'geschehen', lines: run ? Lauf.log(run.list, names(), run.at) : [] };
    if (state.phase === 'ergebnis') return { kind: 'geschehen', lines: state.log };
    return null;
  }

  function snapshot() {
    if (!state || !$('view-start').hidden) return { view: 'start' };
    const info = `Runde ${state.round} · ${state.flags} Fahnen`;
    if (state.phase === 'ende') return { view: 'end', info, end: endNow() };
    const [title, text] = announcement();
    const turn = state.phase === 'eintippen' ? state.teams[state.typing].color : null;
    return {
      view: 'game', phase: state.phase, info, title, text, turn, timer: timer.save(), clock: Boolean(state.phase === 'planen' && state.seconds && state.round > 1),
      url: joinOpen || state.phase === 'verbinden' ? phones.url : null,
      scene: sceneNow(), extra: extraNow(), strips: state.teams.map((_, i) => stripNow(i))
    };
  }

  // ==================== SIEGEREHRUNG ====================
  const flagsText = n => (n === 1 ? '1 Fahne' : n ? `${n} Fahnen` : 'keine Fahne');

  function endNow() {
    const rows = Rennen.ranking(state.board, state.robots);
    const best = (list, line) => {
      const top = Math.max(...list);
      return top > 0 ? line(Basis.listNames(names().filter((_, i) => list[i] === top)), top) : null;
    };
    return {
      title: `${state.teams[rows[0].team].name} gewinnt!`,
      rows: rows.map(({ team, place, done, flag }) => ({
        ...state.teams[team], wins: state.teams[team].score, face: team, place,
        value: done !== null ? 'im Ziel' : flagsText(flag), share: flag / state.flags
      })),
      awards: [
        best(state.dents, (who, n) => ['Größter Blechschaden', `${who}, ${n === 1 ? 'eine Beule' : `${n} Beulen`}`]),
        best(state.pushes, (who, n) => ['Größter Rempler', `${who}, ${n === 1 ? 'einmal' : `${n}-mal`} andere geschoben`])
      ].filter(Boolean)
    };
  }

  function renderEnd({ title, rows, awards }) {
    $('end-title').textContent = title;
    $('end-list').replaceChildren(...rows.map(row => el('li', { class: `end-row${row.place === 1 ? ' is-first' : ''}`, vars: { '--team': row.color, '--share': row.share } },
      el('span', { class: 'end-rank' }, `${row.place}.`),
      el('span', { class: 'end-name' }, Brett.portrait(row.face), el('span', {}, row.name), row.wins ? el('small', {}, row.wins === 1 ? '1 Sieg' : `${row.wins} Siege`) : null),
      el('span', { class: 'end-score' }, row.value))));
    $('end-awards').replaceChildren(...awards.map(([name, text]) => el('li', {}, el('strong', {}, name), ' ', el('span', {}, text))));
  }

  // ==================== ZEICHNEN ====================
  const brett = Brett.create($('field'));
  let strips = [];
  let shownExtra = '';

  function createStrip(i) {
    const name = el('strong', {});
    const flags = el('span', { class: 'strip-flags' });
    const row = el('div', { class: 'strip-row' });
    const node = el('section', { class: 'strip', onclick: () => { if (!Fernseher.isDisplay) typeFor(i); } }, Brett.portrait(i), name, flags, row);
    let shown = '';
    return {
      node,
      render(data) {
        node.style.setProperty('--team', data.color);
        node.classList.toggle('is-active', Boolean(data.active));
        Basis.fitName(name, data.name);
        flags.textContent = `${data.flag}/${data.flags}`;
        flags.setAttribute('aria-label', `${data.flag} von ${data.flags} Fahnen`);
        // Nur bei Änderungen neu bauen, beim Fahren wird oft gezeichnet.
        const key = JSON.stringify([data.program, data.count, data.step, data.status]);
        if (key === shown) return;
        shown = key;
        const [text, mood] = data.status || [];
        row.replaceChildren(...(text ? [el('span', { class: 'strip-status', 'data-mood': mood }, text)]
          : Brett.slots(data.program, { count: data.count, step: data.step })));
      }
    };
  }

  function renderExtra(extra, board) {
    const key = JSON.stringify([extra, extra && extra.kind === 'zeichen' && [board.belts.length, board.spins.length]]);
    if (key === shownExtra) return;
    shownExtra = key;
    const box = $('extra');
    box.dataset.kind = extra ? extra.kind : '';
    if (!extra) return box.replaceChildren();
    if (extra.kind === 'geschehen') {
      return box.replaceChildren(el('ol', { class: 'log' }, ...extra.lines.map(line => el('li', {}, line))));
    }
    if (extra.kind === 'zeichen') return box.replaceChildren(Brett.legend(board));
    const typing = extra.kind === 'tasten' && !Fernseher.isDisplay;
    box.replaceChildren(el('div', { class: 'palette' }, ...Brett.palette(extra.extra, { letters: true, onPress: typing ? type : null })));
  }

  function show(view) {
    $('view-start').hidden = view !== 'start';
    $('view-game').hidden = view !== 'game';
    $('view-end').hidden = view !== 'end';
    window.scrollTo(0, 0);
    if (view === 'start') renderStart();
    sync();
  }

  function sync() {
    render();
    phones.push();
  }

  function render() {
    draw(snapshot());
    if (!Fernseher.isDisplay) renderControls();
    Fernseher.push();
  }

  // Zeichnet dasselbe auf dem Beamer und am Fernseher
  function draw(now) {
    const root = document.documentElement;
    root.classList.toggle('has-turn', Boolean(now.turn));
    root.style.setProperty('--turn', now.turn || 'transparent');
    if (now.view === 'end') return renderEnd(now.end);
    if (now.view !== 'game') return;
    $('view-game').dataset.phase = now.phase;
    $('round-info').textContent = now.info;
    $('announce-title').textContent = now.title;
    $('announce-text').textContent = now.text;
    $('join').hidden = !now.url;
    $('field').hidden = Boolean(now.url);
    if (now.url) TeamHandys.renderQr($('join'), now.url);
    else brett.render(now.scene);
    renderExtra(now.extra, now.scene.board);
    if (strips.length !== now.strips.length) {
      strips = now.strips.map((_, i) => createStrip(i));
      $('strips').replaceChildren(...strips.map(s => s.node));
      $('strips').style.setProperty('--teams', strips.length);
    }
    strips.forEach((strip, i) => strip.render(now.strips[i]));
    clockShown = now.clock;
    renderTimer();
  }

  function renderControls() {
    if (!state || $('view-game').hidden) return;
    const { phase } = state;
    $('btn-undo').disabled = history.size === 0;
    $('btn-join').hidden = !state.handys || phase === 'verbinden';
    $('btn-join').textContent = joinOpen ? 'QR-Code schließen' : 'QR-Code für Teams';

    const main = label => el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', onclick: primary }, label);
    const other = (label, onclick, extra = '') => el('button', { class: `btn btn-big ${extra}`, onclick }, label);
    const buttons = [];
    if (phase === 'verbinden') buttons.push(main('Los geht’s'));
    if (phase === 'planen') {
      if (state.round === 1) buttons.push(other('Anderes Feld', otherBoard));
      if (state.seconds && state.round > 1) buttons.push(other('', () => timer.toggle(), 'timer'));
      buttons.push(main(!missing().length ? 'Losfahren' : state.handys ? 'Fehlende Programme eintippen' : 'Zettel eintippen'));
    }
    if (phase === 'eintippen') buttons.push(main(nextTypist() === undefined ? 'Losfahren' : 'Nächstes Team'));
    if (phase === 'lauf') buttons.push(other(run && run.fast ? 'Normal schnell' : 'Schneller', primary));
    if (phase === 'ergebnis') buttons.push(main(isOver() ? 'Zur Siegerehrung' : 'Nächste Runde'));
    // Nur neu aufbauen, wenn sich etwas geändert hat: Sonst geht ein Druck auf den Knopf verloren.
    const key = `${phase} ${state.round} ${buttons.map(b => b.textContent).join()}`;
    if ($('actions').dataset.key !== key) {
      $('actions').dataset.key = key;
      $('actions').replaceChildren(...buttons);
      renderTimer();
    }
  }

  function primary() {
    switch (state.phase) {
      case 'verbinden': return startPlanning();
      case 'planen': return depart();
      case 'eintippen': {
        const next = nextTypist();
        return next === undefined ? launch() : typeFor(next);
      }
      case 'lauf':
        run.fast = !run.fast;
        return render();
      case 'ergebnis': return nextRound();
    }
  }

  // ==================== EREIGNISSE ====================
  function openMenu() {
    stopRun();
    clearTimeout(readyTimer);
    if (timer.running) timer.toggle();
    show('start');
  }

  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-undo').addEventListener('click', undo);
  $('btn-join').addEventListener('click', () => { joinOpen = !joinOpen; render(); });
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-again').addEventListener('click', () => newRace(state.teams));
  $('btn-end-undo').addEventListener('click', undo);
  $('btn-end-menu').addEventListener('click', () => show('start'));

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      if (state.phase === 'eintippen') {
        const key = e.key.toUpperCase();
        if (allowed(key)) type(key);
        else if (e.key === 'Backspace' || e.key === 'Delete') type(null);
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') moveTyping(1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') moveTyping(-1);
        else return false;
        return true;
      }
      if (e.key.toLowerCase() === 't' && state.phase === 'planen' && timer.seconds) {
        if (!e.repeat) timer.toggle();
        return true;
      }
      return false;
    }
  });
  window.addEventListener('pagehide', () => { if (state) persist(); });

  Basis.bindTools();
  Fernseher.connect('blechschaden', {
    snapshot,
    show(next) {
      if ($(`view-${next.view}`).hidden) ['start', 'game', 'end'].forEach(id => { $(`view-${id}`).hidden = id !== next.view; });
      draw(next);
      if (next.view === 'game') timer.load(next.timer);
    },
    onChange: () => { if (state && !$('view-game').hidden) sync(); }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('blechschaden') && isRunning(store.get(KEY.game))) resume();
    else show('start');
  }
})();
