/*
 * Raumschiff Wackelkontakt – Ablauf (state.phase):
 *   platz   Startplatz: Handys und Tablets verbinden sich und wählen ihr Schiff
 *   flug    der Flug läuft; seine Regeln stehen in flug.js
 *   ende    Ergebnis, danach auf Wunsch der nächste Flug mit denselben Geräten
 *
 * Dieses Gerät (Rechner oder Handy der Spielleitung) rechnet, alle anderen zeigen nur an: Der
 * Fernseher bekommt mit snapshot() das ganze Bild, jedes Handy mit viewFor() nur sein eigenes Pult.
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = {
    settings: 'raumschiff.einstellungen',
    game: 'raumschiff.stand',
    own: 'raumschiff.eigene',
    best: 'raumschiff.rekorde'
  };
  const OWN = 'eigene';
  const LOCAL = 'spielleitung';    // steht für das Handy der Spielleitung, wenn sie selbst mitfliegt
  const STEP_MS = 100;
  const WAVE_MS = 1600;
  const SLOW_MS = 9000;            // danach ein Hinweis, woran die Verbindung liegen könnte
  const MIN_CREW = 2;
  const HANDHELD = matchMedia('(pointer: coarse)').matches;
  const TOGETHER = { name: 'Euer Schiff', color: '#ffd658', score: 0 };

  // ==================== EINSTELLUNGEN ====================
  const MODES = [
    ['wettflug', 'Wettflug', 'Jedes Team fliegt sein eigenes Schiff. Wer ist zuerst zu Hause?'],
    ['gemeinsam', 'Ein Schiff für alle', 'Alle retten zusammen ein Schiff. Gut für kleine Gruppen.']
  ];
  const SECTORS = [[3, 'Kurz'], [5, 'Normal'], [7, 'Lang']];
  const SECTOR_INFO = { 3: '3 Sektoren, etwa 2 bis 3 Minuten.', 5: '5 Sektoren, etwa 4 bis 6 Minuten.', 7: '7 Sektoren, etwa 6 bis 9 Minuten.' };
  const PACES = [['ruhig', 'Gemütlich'], ['normal', 'Normal'], ['hektisch', 'Hektisch']];
  const PACE_INFO = {
    ruhig: 'Viel Zeit für jeden Befehl, gut zum Kennenlernen und für Jüngere.',
    normal: 'Es wird von Sektor zu Sektor schneller.',
    hektisch: 'Nur für eingespielte Besatzungen.'
  };

  const settings = Object.assign({ mode: 'wettflug', mission: 'quatsch', sectors: 5, pace: 'normal' }, store.get(KEY.settings, {}));
  const ownPairs = () => Missionen.parsePairs(store.get(KEY.own, ''));
  const ownReady = () => ownPairs().answers >= Missionen.MIN_ANSWERS;

  function missionOf(id) {
    if (id === OWN && ownReady()) return { id: OWN, name: 'Eigene Paare', info: 'Eure eigenen Paare.', pairs: () => ownPairs().pairs };
    return Missionen.LIST.find(m => m.id === id) || Missionen.LIST[0];
  }

  // ==================== STARTANSICHT ====================
  const teamSetup = Basis.createTeamSetup($('team-setup'));

  function choose(key, value) {
    settings[key] = value;
    store.set(KEY.settings, settings);
    renderStart();
  }

  function renderStart() {
    const pick = (box, options, key) => Basis.renderChoices($(box), options, value => value === settings[key], value => choose(key, value));
    const missions = fun => Missionen.LIST.filter(m => (m.group === 'Spaß') === fun).map(m => [m.id, m.name]);
    const own = ownPairs();
    if (settings.mission === OWN && !ownReady()) settings.mission = 'quatsch';

    Basis.renderModes($('mode-choices'), MODES, settings.mode, mode => choose('mode', mode));
    $('teams-section').hidden = settings.mode === 'gemeinsam';
    pick('fun-choices', missions(true), 'mission');
    pick('learn-choices', [...missions(false), ...(ownReady() ? [[OWN, 'Eigene Paare']] : [])], 'mission');
    $('mission-info').textContent = missionOf(settings.mission).info;
    pick('sector-choices', SECTORS, 'sectors');
    $('sector-info').textContent = SECTOR_INFO[settings.sectors];
    pick('pace-choices', PACES, 'pace');
    $('pace-info').textContent = PACE_INFO[settings.pace];

    const count = own.pairs.length === 1 ? '1 eigenes Paar gespeichert.' : `${own.pairs.length} eigene Paare gespeichert.`;
    const skipped = own.invalid === 1 ? ' 1 Zeile ist unvollständig und wird übersprungen.' : ` ${own.invalid} Zeilen sind unvollständig und werden übersprungen.`;
    $('own-info').textContent = !own.pairs.length && !own.invalid ? ''
      : count + (own.invalid ? skipped : '') + (ownReady() ? '' : ` Gebraucht werden mindestens ${Missionen.MIN_ANSWERS} verschiedene Antworten.`);

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved) && saved.mode === settings.mode;
    $('offline').hidden = Funk.available;
    $('btn-start').disabled = !Funk.available;
    $('btn-start').textContent = open ? 'Neues Spiel starten' : 'Zum Startplatz';
    $('btn-resume').hidden = !open;
    $('btn-resume').disabled = !Funk.available;
    if (open) $('btn-resume').textContent = `Flug ${saved.flight} vorbereiten`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let flight = null;          // laufender oder gerade beendeter Flug
  let paused = false;
  let elapsed = 0;            // Flugzeit bis zur letzten Pause
  let startedAt = 0;
  let counted = 0;            // zuletzt getickte Sekunde des Countdowns
  let openedAt = 0;
  const waves = new Map();    // Gerät → so lange winkt jemand aus seinem Fenster

  const isRunning = s => Boolean(s && Array.isArray(s.teams) && s.flight > 1);
  const together = () => state.mode === 'gemeinsam';
  const time = () => elapsed + (paused ? 0 : performance.now() - startedAt);

  const phones = TeamHandys.createHost({ page: 'raumschiff/team.html', view: viewFor, onTip: receive, onChange: crewChanged, each: true });

  // Auf einem Handy oder Tablet kann die Spielleitung selbst mitfliegen, auch ganz ohne Fernseher.
  const canJoin = () => !Fernseher.isDisplay && (Fernseher.isRemote || HANDHELD);

  // Alle Geräte, die gerade mitspielen können, samt dem der Spielleitung
  function devices() {
    const list = phones.list().filter(d => !d.away).map(d => ({ id: d.id, team: together() ? 0 : d.team }));
    if (canJoin() && state.seat !== null) list.unshift({ id: LOCAL, team: together() ? 0 : state.seat });
    return list.filter(d => state.teams[d.team]);
  }
  const crewOf = team => devices().filter(d => d.team === team).map(d => d.id);

  function persist() {
    const { teams, mode, flight: number, seat } = state;
    store.set(KEY.game, { teams, mode, flight: number, seat });
  }

  function prepare() {
    Object.assign(state, { phase: 'platz', mission: settings.mission, sectors: settings.sectors, pace: settings.pace, result: null });
    if (state.seat === undefined) state.seat = together() ? 0 : null;
    flight = null;
    paused = false;
    phones.open();
    openedAt = performance.now();
    setTimeout(() => { if (state.phase === 'platz' && !phones.online) render(); }, SLOW_MS + 100);
    persist();
    show('game');
  }

  async function startClicked() {
    if (isRunning(state || store.get(KEY.game)) && !(await Basis.confirmNewGame())) return;
    state = { teams: settings.mode === 'gemeinsam' ? [{ ...TOGETHER }] : teamSetup.getTeams(), mode: settings.mode, flight: 1 };
    play('weiter');
    prepare();
  }

  function resume() {
    if (!state) state = store.get(KEY.game);
    play('weiter');
    prepare();
  }

  // ==================== FLUG ====================
  const ready = () => {
    const full = state.teams.filter((_, i) => crewOf(i).length >= MIN_CREW).length;
    return full >= (together() ? 1 : 2);
  };

  function launch() {
    if (state.phase !== 'platz' || !ready()) return;
    const mission = missionOf(state.mission);
    flight = Flug.create({
      no: Math.floor(Date.now() / 1000) % 1000000,
      teams: state.teams.map((_, i) => i).filter(i => crewOf(i).length >= MIN_CREW),
      crewOf, together: together(), sectors: state.sectors, pace: state.pace,
      mission: mission.pairs ? { quiz: true, pairs: mission.pairs() } : { quiz: false, gadgets: mission.gadgets(), say: Missionen.say }
    });
    state.phase = 'flug';
    paused = false;
    elapsed = 0;
    startedAt = performance.now();
    counted = 0;
    phones.push();
    render();
  }

  const SOUND = {
    ok: 'blip', beule: 'rums', zwischenfall: 'alarm', panne: 'alarm', gerettet: 'gut', sprung: 'sprung',
    ziel: 'volltreffer', wrack: 'daneben', ende: 'ende'
  };

  // Weitergeben, was sich im Flug geändert hat
  function spread() {
    const { events, ids, stage } = flight.changes();
    new Set(events.map(e => SOUND[e.type]).filter(Boolean)).forEach(sound => play(sound));
    ids.forEach(id => (id === LOCAL ? renderPult() : phones.push(id)));
    if (flight.over && state.phase === 'flug') return finish();
    if (stage) render();
  }

  function step() {
    if (!flight || paused || state.phase !== 'flug') return;
    const left = Math.max(0, ...flight.ships.filter(s => s.phase === 'start').map(s => s.until)) - time();
    const second = Math.ceil(left / 1000);
    if (second !== counted) {
      if (second > 0 && second <= 3) play('weiter');
      if (second <= 0 && counted > 0) play('gut');
      counted = second;
    }
    flight.tick(time());
    spread();
  }

  function finish() {
    const result = flight.result();
    const solo = result.crews.length === 1;
    let record = false;
    if (solo) {
      const key = `${state.mode}:${state.mission}:${state.sectors}:${state.pace}`;
      const best = store.get(KEY.best, {});
      const [crew] = result.crews;
      const old = best[key];
      record = !old || (crew.home ? !old.home || crew.time < old.time : !old.home && crew.x > old.x);
      if (record) store.set(KEY.best, { ...best, [key]: { home: crew.home, time: crew.time, x: crew.x } });
      record = record && Boolean(old);
    } else result.crews.filter(c => c.place === 1).forEach(c => { state.teams[c.team].score++; });
    state.result = { ...result, record };
    state.phase = 'ende';
    state.flight++;
    persist();
    phones.push();
    renderPult();
    show('end');
  }

  function togglePause(on = !paused) {
    if (!flight || state.phase !== 'flug' || on === paused) return;
    if (on) elapsed = time();
    else startedAt = performance.now();
    paused = on;
    play('weiter');
    phones.push();
    renderPult();
    render();
  }

  async function leaveFlight(next) {
    if (state.phase === 'flug') {
      const before = paused;
      togglePause(true);
      const sure = await Basis.confirmDialog({ title: 'Flug abbrechen?', text: 'Dieser Flug zählt dann nicht.', ok: 'Abbrechen', cancel: 'Weiterfliegen' });
      if (!sure) return togglePause(before);
    }
    flight = null;
    state.phase = 'platz';
    next();
  }

  // ==================== GERÄTE DER BESATZUNG ====================
  function crewChanged() {
    if (!state) return;
    if (flight && state.phase === 'flug') {
      flight.presence(devices().map(d => d.id), time());
      spread();
    } else if (state.phase === 'platz' && !$('view-game').hidden) {
      play('blip');
      render();
    }
    phones.push();
  }

  function receive(team, key, tip, id) {
    if (!state) return false;
    if (key === 'winken') {
      if (state.phase === 'platz') {
        waves.set(id, performance.now() + WAVE_MS);
        setTimeout(render, WAVE_MS + 50);
        render();
      }
      return true;
    }
    if (key !== 'flug' || !flight || paused) return false;
    const valid = flight.input(id, tip, time());
    spread();
    return valid;
  }

  function deskOf(id) {
    if (paused) return { phase: 'pause' };
    return { ...flight.view(id, time()), many: flight.ships.length > 1 };
  }

  // Was ein Gerät der Besatzung sieht
  function viewFor(id) {
    if (!state) return { phase: 'pause', teams: [], together: false, me: null };
    const list = devices();
    const teams = state.teams.map(({ name, color }, i) => ({ name, color, devices: list.filter(d => d.team === i).length }));
    const away = !$('view-start').hidden;
    return { phase: away ? 'pause' : state.phase, teams, together: together(), me: flight && !away && list.some(d => d.id === id) ? deskOf(id) : null };
  }

  const pult = Pult.create($('pult'), {
    onInput(input) {
      if (!flight || paused) return;
      flight.input(LOCAL, input, time());
      spread();
    }
  });

  // Die Spielleitung fliegt selbst mit: Dann zeigt ihr Handy das Schaltpult statt der Schiffe.
  const isAboard = () => Boolean(canJoin() && flight && state.phase === 'flug' && state.seat !== null);

  function renderPult() {
    const aboard = isAboard();
    $('pult').hidden = !aboard;
    document.body.classList.toggle('is-flying', aboard);
    if (!aboard) return;
    $('pult').style.setProperty('--team', state.teams[together() ? 0 : state.seat].color);
    pult.show(deskOf(LOCAL));
  }

  // ==================== BILD FÜR ALLE ====================
  const names = list => Basis.listNames(list.map(ship => ship.name));

  function boardingText() {
    const missing = state.teams.filter((_, i) => crewOf(i).length < MIN_CREW);
    if (!phones.online) {
      return performance.now() - openedAt < SLOW_MS ? 'Verbindung wird aufgebaut …'
        : 'Keine Verbindung. Dieses Netz sperrt vermutlich die Ports 8884 und 8084. Ein anderes WLAN oder ein Hotspot hilft.';
    }
    if (together()) return ready() ? 'Alle da? Dann los!' : 'Scannt den Code mit mindestens zwei Handys oder Tablets.';
    if (!ready()) return 'Jedes Team scannt den Code mit mindestens zwei Handys oder Tablets und wählt sein Schiff.';
    if (missing.length) return `Noch nicht startklar: ${names(missing)}. Jedes Schiff braucht zwei Geräte.`;
    const counts = state.teams.map((_, i) => crewOf(i).length);
    return Math.max(...counts) - Math.min(...counts) > 1 ? 'Alle startklar! Am fairsten ist es mit gleich vielen Geräten pro Schiff.' : 'Alle startklar!';
  }

  function flightTitle(stage) {
    if (paused) return ['Pause', ''];
    if (together()) {
      const [ship] = stage.ships;
      const name = Missionen.SEKTOREN[(state.flight * 3 + ship.sector) % Missionen.SEKTOREN.length];
      return [ship.phase === 'ziel' ? 'Zu Hause!' : ship.phase === 'wrack' ? 'Bruchlandung!' : ship.sector === state.sectors ? 'Anflug auf Zuhause' : name, ''];
    }
    const home = stage.ships.filter(ship => ship.phase === 'ziel');
    if (!home.length) return ['Wer ist zuerst zu Hause?', ''];
    const first = home.find(ship => ship.place === 1);
    return [`${first.name} ist zu Hause!`, stage.rest === null ? '' : `Noch ${stage.rest} Sekunden für die anderen.`];
  }

  function stageNow() {
    const team = i => ({ name: state.teams[i].name, color: state.teams[i].color, wins: state.teams[i].score });
    if (flight) {
      const stage = flight.stage(time());
      return { ...stage, together: together(), paused, ships: stage.ships.map(ship => ({ ...ship, ...team(ship.team) })) };
    }
    const now = performance.now();
    return {
      together: together(), sectors: state.sectors, lobby: true,
      ships: state.teams.map((_, i) => ({
        ...team(i), phase: 'lobby', sector: 1, x: 0, hull: Flug.HULL, note: null,
        windows: crewOf(i).map(id => ({ name: '', state: (waves.get(id) || 0) > now ? 'winkt' : 'da' }))
      }))
    };
  }

  function snapshot() {
    if (!state || !$('view-start').hidden) return { view: 'start' };
    const info = `Flug ${state.phase === 'ende' ? state.flight - 1 : state.flight} · ${missionOf(state.mission).name}`;
    if (state.phase === 'ende') return { view: 'end', info, end: endNow() };
    const stage = stageNow();
    const [title, text] = stage.lobby ? ['Alle an Bord!', boardingText()] : flightTitle(stage);
    return { view: 'game', info, stage, title, text, url: stage.lobby ? phones.url : '' };
  }

  // ==================== ERGEBNIS ====================
  const number = n => n.toFixed(1).replace('.', ',');

  function endNow() {
    const { crews, hard, record } = state.result;
    const solo = crews.length === 1;
    const [first] = crews;
    const winners = crews.filter(c => c.place === 1).map(c => state.teams[c.team]);
    const title = solo ? (first.home ? 'Zu Hause!' : `Bruchlandung in Sektor ${first.sector}`)
      : winners.length === 1 ? `${winners[0].name} gewinnt!` : `Gleichstand: ${Basis.headlineNames(winners.map(team => team.name), 'Teams auf Platz 1')}`;
    return {
      title, solo,
      note: record ? 'Neuer Rekord für diese Mission!' : solo && first.home ? 'Alle sind heil gelandet.' : solo ? `Ihr habt ${Math.round(first.x * 100)} % der Strecke geschafft.` : '',
      rows: crews.map(c => ({
        name: state.teams[c.team].name, color: state.teams[c.team].color, place: solo ? null : c.place,
        value: c.home ? Basis.clockText(Math.round(c.time / 1000)) : `Sektor ${c.sector}`,
        wins: solo ? 0 : state.teams[c.team].score,
        facts: [`${c.ok} Befehle geschafft, ${c.missed} verpasst`,
          c.caller && `Schnellste Ansagen: ${c.caller.name}, im Schnitt ${number(c.caller.seconds)} Sekunden`,
          c.busy && `Meiste Schalter: ${c.busy.name} mit ${c.busy.presses}`].filter(Boolean)
      })),
      hard
    };
  }

  function renderEnd({ title, note, rows, hard }) {
    $('end-title').textContent = title;
    $('end-note').textContent = note;
    $('end-list').replaceChildren(...rows.map(row => el('li', { class: `flight-row${row.place === 1 ? ' is-first' : ''}`, vars: { '--team': row.color } },
      el('span', { class: 'flight-place' }, row.place ? `${row.place}.` : ''),
      el('strong', { class: 'flight-name' }, row.name, row.wins ? el('small', {}, row.wins === 1 ? '1 Sieg' : `${row.wins} Siege`) : null),
      el('span', { class: 'flight-value' }, row.value),
      el('p', { class: 'flight-facts' }, row.facts.join('. ') + '.'))));
    $('end-hard').hidden = !hard.length;
    $('end-pairs').replaceChildren(...hard.map(({ q, a }) => el('li', {}, el('span', {}, q), ' ', el('strong', {}, a))));
  }

  // ==================== ZEICHNEN ====================
  const buehne = Buehne.create($('sky'));

  function show(view) {
    $('view-start').hidden = view !== 'start';
    $('view-game').hidden = view !== 'game';
    $('view-end').hidden = view !== 'end';
    window.scrollTo(0, 0);
    if (view === 'start') {
      renderStart();
      Fernseher.push();
      phones.push();
    } else render();
  }

  function render() {
    draw(snapshot());
    if (!Fernseher.isDisplay) renderControls();
    Fernseher.push();
  }

  // Zeichnet dasselbe auf dem Beamer und am Fernseher
  function draw(now) {
    if (now.view === 'end') return renderEnd(now.end);
    if (now.view !== 'game') return;
    const { stage } = now;
    $('view-game').dataset.phase = stage.lobby ? 'platz' : 'flug';
    $('view-game').classList.toggle('is-together', stage.together);
    $('round-info').textContent = now.info;
    $('announce-title').textContent = now.title;
    $('announce-text').textContent = now.text;
    buehne.render(stage);
    $('join').hidden = !stage.lobby;
    if (stage.lobby) TeamHandys.renderQr($('join'), now.url);
  }

  function renderControls() {
    if (!state || $('view-game').hidden) return;
    const boarding = state.phase === 'platz';
    $('btn-pause').hidden = boarding;
    $('btn-pause').textContent = paused ? 'Weiter' : 'Pause';
    $('seat-choice').hidden = !boarding || !canJoin();
    if (!$('seat-choice').hidden) {
      const options = together() ? [[0, 'Ja'], [null, 'Nein']] : [[null, 'Nein'], ...state.teams.map((t, i) => [i, t.name])];
      Basis.renderChoices($('seat-choices'), options, value => value === state.seat, value => { state.seat = value; phones.push(); render(); });
    }
    const buttons = [];
    if (boarding) {
      if (navigator.clipboard) buttons.push(el('button', { class: 'btn btn-big', title: 'Zum Verschicken an Geräte, die den Code nicht scannen können', onclick: copyLink }, copied ? 'Link kopiert' : 'Link kopieren'));
      buttons.push(el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', disabled: !ready(), onclick: launch }, 'Abflug!'));
    } else if (paused) {
      buttons.push(el('button', { class: 'btn btn-big', onclick: () => leaveFlight(prepare) }, 'Flug abbrechen'),
        el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', onclick: () => togglePause(false) }, 'Weiterfliegen'));
    }
    // Nur neu aufbauen, wenn sich etwas geändert hat: Während des Flugs wird oft gezeichnet.
    const key = `${buttons.map(b => b.textContent + b.disabled).join()}`;
    if ($('actions').dataset.key !== key) {
      $('actions').dataset.key = key;
      $('actions').replaceChildren(...buttons);
    }
    renderPult();
  }

  let copied = false;
  function copyLink() {
    navigator.clipboard.writeText(phones.url).then(() => {
      copied = true;
      renderControls();
      setTimeout(() => { copied = false; renderControls(); }, 2500);
    }).catch(() => {});
  }

  // ==================== EREIGNISSE ====================
  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-pause').addEventListener('click', () => togglePause());
  $('btn-menu').addEventListener('click', () => leaveFlight(() => show('start')));
  $('btn-again').addEventListener('click', prepare);
  $('btn-end-menu').addEventListener('click', () => show('start'));

  $('own-pairs').value = store.get(KEY.own, '');
  $('own-pairs').addEventListener('input', e => {
    const had = ownReady();
    store.set(KEY.own, e.target.value);
    if (ownReady() && !had) settings.mission = OWN;     // die ersten eigenen Paare sind gleich ausgewählt
    store.set(KEY.settings, settings);
    renderStart();
  });

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary: () => { if (paused) togglePause(false); else launch(); },
    undo: () => {},
    onKey(e) {
      if (e.key.toLowerCase() !== 'p') return false;
      if (!e.repeat) togglePause();
      return true;
    }
  });

  if (!Fernseher.isDisplay) setInterval(step, STEP_MS);

  Basis.bindTools();
  Fernseher.connect('raumschiff', {
    snapshot,
    show(next) {
      if ($(`view-${next.view}`).hidden) ['start', 'game', 'end'].forEach(id => { $(`view-${id}`).hidden = id !== next.view; });
      draw(next);
    },
    onChange: () => { if (state && !$('view-game').hidden) { phones.push(); render(); } }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('raumschiff') && store.get(KEY.game)) resume();
    else show('start');
  }
})();
