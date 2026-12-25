/*
 * Blechschaden auf dem Handy oder Tablet eines Teams: fünf Befehle zusammenstellen und zusehen.
 * Was zu sehen ist, bestimmt das Spiel (viewFor in spiel.js). Mehrere Geräte eines Teams zeigen
 * dasselbe Programm: Jede Änderung geht sofort an das Spiel und von dort an die anderen.
 */
(function () {
  'use strict';

  const { el, svg } = Basis;
  const $ = id => document.getElementById(id);

  const SLOW_MS = 9000;     // danach ein Hinweis, woran die Verbindung liegen könnte
  const SECTIONS = ['pick', 'wait', 'plan', 'result'];
  const STATUS_TEXT = {
    fehlt: 'Nicht verbunden',
    connecting: 'Verbindung zum Spiel wird aufgebaut …',
    connected: 'Mit dem Spiel verbunden',
    lost: 'Das Spiel antwortet nicht …'
  };

  let view = null;
  let status = 'connecting';
  let arrived = true;        // Das Spiel hat unsere letzte Änderung.
  let picking = false;       // „Team wechseln“ ist offen
  let slow = false;
  let shownRound = '';
  let program = '';          // eigener Entwurf
  let ready = false;
  let selected = -1;         // angetippter Platz, den der nächste Befehl ersetzt
  let drive = null;          // die Runde läuft: { key, list, at, player }

  const brett = Brett.create($('map'));
  const timer = Basis.createTimer(renderClock, () => {});
  const phone = TeamHandys.createPhone({
    page: 'blechschaden/team.html',
    onView(next, info) {
      view = next;
      arrived = info.arrived;
      if (view.timer) timer.load(view.timer);
      adopt();
      render();
    },
    onStatus(next) {
      status = next;
      render();
    }
  });
  setTimeout(() => { slow = true; render(); }, SLOW_MS);

  const mineOf = v => (v && phone.team !== null && v.teams[phone.team]) || null;
  const names = () => view.teams.map(team => team.name);

  // ==================== PROGRAMM ====================
  // Was das Spiel kennt, gilt, außer unsere letzte Änderung ist noch unterwegs.
  function adopt() {
    if (!view.me) return;
    const round = `${view.key} ${phone.team}`;
    if (round === shownRound && !arrived) return;
    if (round !== shownRound) selected = -1;
    shownRound = round;
    program = view.me.program;
    ready = view.me.ok;
  }

  function send() {
    arrived = false;
    phone.sendTip(view.key, { p: program, ok: ready });
    render();
  }

  const canEdit = () => Boolean(view && view.me && view.phase === 'planen' && !ready && !picking);

  function press(key) {
    if (!canEdit()) return;
    const at = selected;
    selected = -1;
    if (key === null) program = at < 0 ? program.slice(0, -1) : program.slice(0, at) + program.slice(at + 1);
    else if (at >= 0) program = program.slice(0, at) + key + program.slice(at + 1);
    else if (program.length < Rennen.STEPS) program += key;
    else return;
    if (navigator.vibrate) navigator.vibrate(12);
    send();
  }

  function pickSlot(i) {
    if (!canEdit()) return;
    selected = i === selected || i >= program.length ? -1 : i;
    render();
  }

  function toggleReady() {
    if (!view || view.phase !== 'planen' || !view.me) return;
    ready = !ready;
    selected = -1;
    send();
  }

  // ==================== KARTE ====================
  // Auf schmalen Handys passt nur ein Teil des Felds ins Bild: das Wichtigste in die Mitte rücken
  function center(must, wish) {
    const box = $('map');
    const cell = brett.node.getBoundingClientRect().width / view.board.w;
    if (!cell || brett.node.getBoundingClientRect().width <= box.clientWidth + 1) return;
    const span = xs => [Math.min(...xs), Math.max(...xs) + 1];
    const fits = ([from, to]) => (to - from) * cell <= box.clientWidth;
    const [from, to] = [span([...must, ...wish]), span(must), span(must.slice(-1))].find(fits) || span(must.slice(-1));
    box.scrollTo({ left: (from + to) / 2 * cell - box.clientWidth / 2, behavior: 'smooth' });
  }

  function direction(robot, flag) {
    const [x, y] = view.board.flags[flag];
    const steps = [[x - robot.x, 'nach rechts', 'nach links'], [y - robot.y, 'nach unten', 'nach oben']]
      .filter(([n]) => n).map(([n, plus, minus]) => `${Math.abs(n)} ${n > 0 ? plus : minus}`);
    return `Zu Fahne ${flag + 1}: ${steps.join(', ')}`;
  }

  const dressed = i => ({ color: view.teams[i].color, dents: view.dents[i], active: i === phone.team });

  function renderMap() {
    const robot = view.robots[phone.team];
    const scene = { board: view.board, robots: view.robots.map((r, i) => ({ ...r, ...dressed(i) })), next: robot.flag + 1 };
    const hint = $('map-hint');
    let route = null;
    if (view.preview && program) {
      route = Rennen.preview(view.board, robot, program);
      const { x, y, turn } = route.end;
      scene.track = { ...route, end: { x, y, turn }, face: phone.team, color: view.teams[phone.team].color };
    }
    hint.classList.toggle('is-bad', Boolean(route && route.falls));
    hint.classList.toggle('is-good', Boolean(route && !route.falls && route.flags));
    hint.textContent = route && route.falls ? 'Vorsicht, dieser Weg endet im Loch!'
      : route && route.flags ? (route.end.done !== null ? 'Damit seid ihr im Ziel!' : `Damit holt ihr Fahne ${route.end.flag}!`)
      : direction(robot, robot.flag);
    brett.render(scene);
    center([robot.x, ...(route ? route.path.map(([x]) => x) : [])], [view.board.flags[robot.flag][0]]);
  }

  // ==================== ANSICHTEN ====================
  function open(id) {
    SECTIONS.forEach(name => { $(name).hidden = name !== id; });
    document.body.classList.toggle('is-result', id === 'result');
  }

  function wait(title, text) {
    open('wait');
    $('wait-title').textContent = title;
    $('wait-text').textContent = text;
  }

  function renderPick() {
    open('pick');
    $('pick-list').replaceChildren(...view.teams.map(({ name, color, devices }, i) => el('button', {
      class: 'pick', vars: { '--team': color },
      onclick: () => { picking = false; shownRound = ''; phone.pickTeam(i); render(); }
    }, el('span', {}, name), devices ? el('small', {}, devices === 1 ? '1 Gerät dabei' : `${devices} Geräte dabei`) : null)));
  }

  function renderClock() {
    const show = Boolean(view && view.phase === 'planen' && view.timer && view.timer.total && view.round > 1);
    $('seat-clock').textContent = show ? Basis.clockText(timer.seconds) : view && view.round ? `Runde ${view.round}` : '';
    $('seat-clock').classList.toggle('is-over', show && timer.seconds <= 10);
  }

  // Tasten nur einmal bauen: Eine neue Nachricht darf keinen Druck verschlucken.
  let shownKeys = null;
  function renderKeys() {
    if (shownKeys === view.extra) return;
    shownKeys = view.extra;
    $('keys').replaceChildren(...Brett.palette(view.extra, { onPress: press }));
  }

  function renderPlan() {
    open('plan');
    $('plan').classList.toggle('is-sent', ready);
    $('plan-title').hidden = true;
    $('map').hidden = false;
    $('keys').hidden = $('btn-ready').hidden = false;
    renderKeys();
    renderMap();
    $('slots').replaceChildren(...Brett.slots(program, { selected, onPick: pickSlot }));
    const n = view.teams.length;
    const place = (phone.team - view.first + n) % n + 1;
    const others = view.teams.filter((team, i) => !team.ready && i !== phone.team).map(team => team.name);
    $('plan-text').textContent = ready
      ? (!arrived ? 'Wird gesendet …' : others.length ? `Angekommen! Es fehlt noch: ${Basis.listNames(others)}.` : 'Alle sind fertig, gleich geht es los!')
      : selected >= 0 ? `Tippt an, was an Stelle ${selected + 1} stehen soll.`
      : `In jedem Schritt fahrt ihr als ${place}. von ${n}.`;
    $('btn-ready').textContent = ready ? 'Doch noch ändern' : 'Programm fertig';
    $('btn-ready').classList.toggle('btn-main', !ready);
  }

  // Die Runde läuft: mit großem Bildschirm nur das eigene Programm, sonst auch das Feld
  function startDrive() {
    const key = `${view.key} ${view.programs.join()}`;
    if (drive && drive.key === key) return;
    stopDrive();
    drive = { key, at: view.at, list: Lauf.frames(view.board, view.robots, view.programs, { first: view.first, round: view.round }) };
    drive.player = Lauf.play(drive.list, {
      from: view.at,
      onFrame(i) {
        drive.at = i;
        const { kind, actor, victims } = drive.list[i];
        const hurt = (kind === 'rums' && victims.includes(phone.team)) || (kind === 'loch' && actor === phone.team);
        if (hurt && navigator.vibrate) navigator.vibrate(kind === 'loch' ? 350 : 140);
        renderDrive();
      },
      onEnd: () => {}
    });
  }

  function stopDrive() {
    if (drive && drive.player) drive.player.stop();
    drive = null;
  }

  function renderDrive() {
    if (!drive || !view || view.phase !== 'lauf' || picking) return;
    open('plan');
    const { step } = drive.list[drive.at];
    $('plan').classList.remove('is-sent');
    $('plan-title').hidden = false;
    $('plan-title').textContent = view.big ? 'Augen nach vorn!' : `Schritt ${Math.max(1, step)} von ${Rennen.STEPS}`;
    $('map').hidden = view.big;
    $('map-hint').classList.remove('is-bad', 'is-good');
    $('map-hint').textContent = view.big ? '' : Lauf.log(drive.list, names(), drive.at).pop() || '';
    $('keys').hidden = $('btn-ready').hidden = true;
    $('slots').replaceChildren(...Brett.slots(view.programs[phone.team], { step }));
    $('plan-text').textContent = 'Das ist euer Programm.';
    if (!view.big) {
      const scene = Lauf.scene(view.board, drive.list, drive.at, dressed);
      scene.robots.forEach((r, i) => { r.active = i === phone.team; });
      brett.render(scene);
      center([scene.robots[phone.team].x], []);
    }
  }

  const LINES = 'M-58 -44L-74 -62M-34 -62L-40 -84M44 -58L56 -78M66 -36L86 -48';

  // Der eigene Roboter: im Loch, frisch gerammt oder heil
  function picture({ fell, by }) {
    const bot = Brett.portrait(phone.team).firstChild;
    const hit = Boolean(fell || by.length);
    return svg('svg', { viewBox: '-92 -92 184 168', class: 'bot', 'aria-hidden': 'true' },
      svg('path', { d: hit ? LINES : '', class: 'crash-lines' }),
      ...(fell ? [svg('ellipse', { cx: 0, cy: 42, rx: 84, ry: 28, class: 'crash-hole' })] : []),
      svg('clipPath', { id: 'loch' }, svg('path', { d: 'M-92 -92H92V42Q84 70 0 70T-92 42Z' })),
      svg('g', fell ? { 'clip-path': 'url(#loch)' } : {}, svg('g', { transform: hit ? 'translate(2 4) rotate(20) scale(1.25)' : 'scale(1.3)' }, bot)));
  }

  function renderResult() {
    open('result');
    const [title, text] = Lauf.story(view.me.report, phone.team, names(), view.robots[phone.team].flag);
    $('result-picture').replaceChildren(picture(view.me.report));
    $('result-title').textContent = title;
    $('result-text').textContent = text;
  }

  function renderEnd() {
    const [, place] = view.places.find(([team]) => team === phone.team);
    open('result');
    $('result-picture').replaceChildren(picture({ fell: null, by: [] }));
    $('result-title').textContent = place === 1 ? 'Gewonnen!' : `Platz ${place}`;
    $('result-text').textContent = place === 1 ? 'Euer Roboter war als erster im Ziel.' : `Von ${view.teams.length} Robotern im Rennen.`;
  }

  function render() {
    $('strip').dataset.status = status === 'fehlt' ? 'lost' : status;
    $('status').textContent = STATUS_TEXT[status];
    const mine = mineOf(view);
    document.documentElement.style.setProperty('--team', mine ? mine.color : 'var(--main)');
    const choosing = Boolean(view && view.teams.length && (!mine || picking));
    $('btn-team').hidden = !mine || picking || view.phase === 'lauf';
    $('seat').hidden = !mine || picking;
    $('briefing').hidden = true;
    if (mine) $('seat-name').textContent = mine.name;
    renderClock();
    if (!view || view.phase !== 'lauf') stopDrive();

    if (status === 'fehlt') return wait('QR-Code scannen', 'Der Code für die Handys der Teams steht auf dem großen Bildschirm.');
    if (!view) {
      return wait('Einen Augenblick …', slow
        ? 'Das dauert ungewöhnlich lange. Vielleicht sperrt dieses WLAN die Verbindung, in Schulen kommt das vor. Probiert ein anderes Netz oder mobile Daten.'
        : 'Die Verbindung wird aufgebaut.');
    }
    if (view.phase === 'aus') return wait('Hier braucht ihr kein Handy', 'In diesem Rennen tippt die Spielleitung die Programme ein.');
    if (view.phase === 'pause') return wait('Kurze Pause', 'Gleich geht es weiter.');
    if (choosing) return renderPick();
    if (view.phase === 'verbinden') {
      wait('Ihr seid dabei!', 'Gleich geht es los. So geht’s:');
      $('briefing').hidden = false;
      return;
    }
    if (view.phase === 'ende') return renderEnd();
    if (!view.me) return wait('Einen Augenblick …', 'Euer Team wird angemeldet.');
    if (view.phase === 'planen') return renderPlan();
    if (view.phase === 'eintippen') return wait('Gleich geht es los', 'Die Spielleitung tippt noch ein fehlendes Programm ein.');
    if (view.phase === 'lauf') {
      startDrive();
      return renderDrive();
    }
    if (view.phase === 'ergebnis') return renderResult();
  }

  // ==================== EREIGNISSE ====================
  $('btn-team').addEventListener('click', () => { picking = true; render(); });
  $('btn-ready').addEventListener('click', toggleReady);
  // Am Laptop geht es auch mit den Buchstaben vom Zettel.
  document.addEventListener('keydown', e => {
    if (!canEdit() || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toUpperCase();
    if (Rennen.COMMANDS.some(c => c.key === key && (view.extra || !c.extra))) press(key);
    else if (e.key === 'Backspace') press(null);
    else return;
    e.preventDefault();
  });

  Basis.bindTools();
  render();
})();
