/*
 * Wellenlänge – Ablauf einer Runde (state.phase):
 *   bereit    Begriffspaar steht, eine Person wird bestimmt
 *   geheim    diese Person sieht die Zielzone (Knopf gedrückt halten oder Geheimfenster)
 *   hinweis   sie sagt ihren Hinweis und gibt am Fernseher das Handy ans Team weiter
 *   raten     das Team dreht den Zeiger
 *   tippen    die anderen Teams tippen links oder rechts
 *   aufloesen Zielzone offen, Punkte vergeben
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = {
    settings: 'wellenlaenge.einstellungen',
    game: 'wellenlaenge.stand',
    used: 'wellenlaenge.benutzt',
    own: 'wellenlaenge.eigene'
  };
  const OWN_PACK = 'eigene';
  const CHANNEL = 'wellenlaenge-geheim';
  const HOLD_MS = 350;
  const STEP = 2;            // Grad je Antippen eines Pfeils, gehalten läuft der Zeiger weiter
  const REPEAT_MS = 50;
  const DRUM_MS = 1450;
  const SCORE_MS = 900;

  // ==================== EINSTELLUNGEN ====================
  const CYCLES = [1, 2, 3, 4, 5];
  const TIMES = [[0, 'Ohne'], [60, '1 Minute'], [90, '1½ Minuten'], [120, '2 Minuten'], [180, '3 Minuten']];
  const ZONES = [[10, 'Breit'], [8, 'Normal'], [6, 'Schmal']];

  const settings = Object.assign(
    { packs: WELLENLAENGE_PAARE.map(p => p.id), cycles: 3, seconds: 90, zone: 8 },
    store.get(KEY.settings, {}));

  function saveSettings() {
    store.set(KEY.settings, settings);
  }

  // Eigene Paare: "links | rechts", eine Zeile pro Paar
  function parseOwnPairs(text) {
    const pairs = [];
    let invalid = 0;
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const parts = line.split('|').map(s => s.trim());
      if (parts.length === 2 && parts[0] && parts[1]) pairs.push(parts);
      else invalid++;
    }
    return { pairs, invalid };
  }

  function selectedPairs() {
    const pairs = WELLENLAENGE_PAARE.filter(p => settings.packs.includes(p.id)).flatMap(p => p.pairs);
    if (settings.packs.includes(OWN_PACK)) pairs.push(...parseOwnPairs(store.get(KEY.own, '')).pairs);
    return pairs;
  }

  // ==================== STARTANSICHT ====================
  const teamSetup = Basis.createTeamSetup($('team-setup'));

  function renderChoices(container, options, isOn, onPick) {
    Basis.renderChoices(container, options, isOn, value => { onPick(value); saveSettings(); renderStart(); });
  }

  function renderStart() {
    const own = parseOwnPairs(store.get(KEY.own, ''));
    const packs = WELLENLAENGE_PAARE.map(p => [p.id, p.name]);
    if (own.pairs.length) packs.push([OWN_PACK, 'Eigene']);

    renderChoices($('pack-choices'), packs, id => settings.packs.includes(id), id => {
      settings.packs = settings.packs.includes(id) ? settings.packs.filter(p => p !== id) : [...settings.packs, id];
    });
    renderChoices($('cycle-choices'), CYCLES.map(n => [n, `${n}×`]), n => n === settings.cycles, n => { settings.cycles = n; });
    renderChoices($('time-choices'), TIMES, s => s === settings.seconds, s => { settings.seconds = s; });
    renderChoices($('zone-choices'), ZONES, z => z === settings.zone, z => { settings.zone = z; });

    const count = selectedPairs().length;
    $('pack-info').textContent = count === 0 ? 'Bitte mindestens ein Thema auswählen.'
      : count === 1 ? '1 Begriffspaar ausgewählt.' : `${count} Begriffspaare ausgewählt.`;
    $('btn-start').disabled = count === 0;

    const lines = own.pairs.length === 1 ? '1 eigenes Paar gespeichert.' : `${own.pairs.length} eigene Paare gespeichert.`;
    const skipped = own.invalid === 1 ? ' 1 Zeile ist unvollständig und wird übersprungen.'
      : ` ${own.invalid} Zeilen sind unvollständig und werden übersprungen.`;
    $('own-info').textContent = own.pairs.length || own.invalid ? lines + (own.invalid ? skipped : '') : '';

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved);
    $('btn-resume').hidden = !open;
    if (open) $('btn-resume').textContent = `Runde ${saved.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let peeking = false;       // Ziel ist gerade im Spielfenster zu sehen
  let seen = false;          // Ziel wurde in dieser Runde schon angesehen
  let opened = false;        // Abdeckung ist bei der Auflösung offen
  let scored = false;        // Punkte der Auflösung werden schon angezeigt
  const history = Basis.createHistory();
  const sequence = Basis.createSequence();

  function isRunning(s) {
    return Boolean(s && Array.isArray(s.teams) && s.pair && s.phase !== 'ende');
  }

  function totalRounds() {
    return state.teams.length * state.cycles;
  }

  function persist() {
    store.set(KEY.game, state);
  }

  function undo() {
    if (!history.size) return;
    const before = state.phase;
    state = history.pop();
    sequence.cancel();
    // Eine schon aufgelöste Runde erscheint sofort fertig, ohne neuen Trommelwirbel.
    opened = scored = state.phase === 'aufloesen';
    peeking = false;
    seen = true;
    if (state.phase === 'raten' && before !== 'raten') timer.reset(state.seconds);
    persist();
    show('game');
  }

  const pairId = pair => pair.join('|');

  function drawPair() {
    return Basis.drawUnused(state.pool, pairId, KEY.used, state.pair && pairId(state.pair));
  }

  // Die Mitte der Zielzone bleibt vom Rand weg, damit sie immer erreichbar ist.
  function drawTarget() {
    return 10 + Math.floor(Math.random() * 161);
  }

  function setupRound() {
    state.phase = 'bereit';
    state.pair = drawPair();
    state.target = drawTarget();
    state.needle = 90;
    state.clue = '';
    state.bets = {};
    state.result = null;
    peeking = seen = opened = scored = false;
  }

  function newGame() {
    const teams = teamSetup.getTeams();
    sequence.cancel();
    history.clear();
    state = {
      teams, active: 0, round: 1,
      cycles: settings.cycles, seconds: settings.seconds, zone: settings.zone,
      pool: selectedPairs(), pair: null
    };
    setupRound();
    persist();
    play('weiter');
    show('game');
  }

  async function startClicked() {
    if (isRunning(state || store.get(KEY.game)) && !(await Basis.confirmNewGame())) return;
    newGame();
  }

  function resume() {
    if (!state) {
      state = store.get(KEY.game);
      history.clear();
      timer.reset(state.seconds);
    }
    opened = scored = state.phase === 'aufloesen';
    seen = state.phase !== 'bereit';
    show('game');
  }

  // ==================== RUNDENABLAUF ====================
  function goTo(phase) {
    history.push(state);
    state.phase = phase;
    if (phase === 'geheim') seen = false;
    if (phase === 'raten') timer.reset(state.seconds);
    persist();
    play('weiter');
    render();
  }

  function otherPair() {
    history.push(state);
    state.pair = drawPair();
    persist();
    play('weiter');
    render();
  }

  // Erst nach kurzem Halten zeigen: Ein versehentliches Antippen darf nichts verraten.
  let holdHandle = null;
  function holdStart() {
    clearTimeout(holdHandle);
    holdHandle = setTimeout(() => setPeeking(true), HOLD_MS);
  }
  function holdEnd() {
    clearTimeout(holdHandle);
    setPeeking(false);
  }

  function setPeeking(on) {
    if (peeking === on || (on && state.phase !== 'geheim')) return;
    peeking = on;
    if (on) seen = true;
    renderDial(false);
    if (on) renderHeldButton();
    else render();
  }

  function moveNeedle(pos) {
    if (state.phase !== 'raten') return;
    const next = Math.min(180, Math.max(0, pos));
    if (Math.floor(next / 5) !== Math.floor(state.needle / 5)) play('tick');
    state.needle = next;
    dial.setNeedle(next);
    sync();
    persistSoon();
  }

  // Pfeil auf dem Handy: Antippen dreht ein kleines Stück, Halten dreht weiter
  function stepButton(label, delta) {
    const button = el('button', { class: 'btn' }, label);
    let handle = null;
    let pressed = false;
    const step = () => moveNeedle(state.needle + delta);
    const again = () => {
      if (state.phase !== 'raten' || !button.isConnected) return;
      step();
      handle = setTimeout(again, REPEAT_MS);
    };
    const stop = () => clearTimeout(handle);
    button.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      pressed = true;
      stop();
      step();
      handle = setTimeout(again, HOLD_MS);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => button.addEventListener(type, stop));
    window.addEventListener('blur', stop);
    button.addEventListener('contextmenu', e => e.preventDefault());
    // Tastatur und Vorlesehilfen lösen nur einen Klick aus
    button.addEventListener('click', () => {
      if (!pressed) step();
      pressed = false;
    });
    return button;
  }
  const needleSteps = el('div', { class: 'needle-steps', role: 'group', 'aria-label': 'Zeiger drehen' },
    stepButton('← Nach links', -STEP), stepButton('Nach rechts →', STEP));

  let persistHandle = null;
  function persistSoon() {
    clearTimeout(persistHandle);
    persistHandle = setTimeout(persist, 300);
  }

  function setBet(team, side) {
    history.push(state);
    if (state.bets[team] === side) delete state.bets[team];
    else state.bets[team] = side;
    persist();
    play('weiter');
    render();
  }

  function reveal() {
    history.push(state);
    if (timer.running) timer.toggle();
    const points = Skala.pointsFor(state.needle, state.target, state.zone);
    const side = state.target < state.needle ? 'links' : 'rechts';
    const gains = state.teams.map((_, i) => {
      if (i === state.active) return points;
      return points !== 4 && state.bets[i] === side ? 1 : 0;
    });
    state.result = { points, side, gains };
    state.teams.forEach((team, i) => { team.score += gains[i]; });
    state.phase = 'aufloesen';
    opened = scored = false;
    persist();
    render();

    play('trommel');
    sequence.run([
      [DRUM_MS, () => { opened = true; renderDial(true); sync(); }],
      [DRUM_MS + SCORE_MS, () => {
        scored = true;
        play(points === 4 ? 'volltreffer' : points > 0 ? 'gut' : 'daneben');
        render();
      }]
    ]);
  }

  function nextRound() {
    history.push(state);
    if (state.round >= totalRounds()) {
      state.phase = 'ende';
      persist();
      play('ende');
      show('end');
      return;
    }
    state.round++;
    state.active = (state.active + 1) % state.teams.length;
    setupRound();
    persist();
    play('weiter');
    render();
  }

  function adjustScore(team, delta) {
    history.push(state);
    state.teams[team].score += delta;
    persist();
    render();
  }

  // Die eine Aktion, die in der jeweiligen Phase weiterführt (Knopf, Enter, Presenter)
  function primary() {
    switch (state.phase) {
      case 'bereit': return goTo('geheim');
      case 'geheim': if (canLeaveSecret()) goTo('hinweis'); return;
      case 'hinweis': return goTo('raten');
      case 'raten': return goTo('tippen');
      case 'tippen': return reveal();
      case 'aufloesen': if (scored) nextRound(); return;
    }
  }

  function canLeaveSecret() {
    return !peeking && (seen || link.connected);
  }

  // ==================== STOPPUHR ====================
  const timer = Basis.createTimer(renderTimer, () => play('zeit'), Fernseher.push);

  function renderTimer() {
    Basis.renderTimerButton(document.querySelector('.timer'), timer);
    const clock = document.querySelector('.clock');   // Anzeige am Fernseher
    if (!clock) return;
    clock.textContent = timer.seconds ? Basis.clockText(timer.seconds) : 'Zeit ist um';
    clock.classList.toggle('is-over', timer.seconds === 0);
  }

  // ==================== ANZEIGE ====================
  const dial = Skala.create($('dial'), { onInput: moveNeedle });

  const link = Basis.createHostLink(CHANNEL, secretState, () => {
    if (state && !$('view-game').hidden) render();
  });

  function secretState() {
    if (!isRunning(state)) return null;
    return {
      round: state.round, phase: state.phase, pair: state.pair, target: state.target, zone: state.zone,
      needle: state.needle, team: state.teams[state.active].name, color: state.teams[state.active].color, opened
    };
  }

  function show(view) {
    $('view-start').hidden = view !== 'start';
    $('view-game').hidden = view !== 'game';
    $('view-end').hidden = view !== 'end';
    window.scrollTo(0, 0);
    if (view === 'start') renderStart();
    if (view === 'game') render();
    if (view === 'end') Basis.renderRanking($('end-title'), $('end-list'), state.teams);
    sync();
  }

  /*
   * Ansage als [Titel, wer, was]. Jede sagt, wer jetzt was wie tut. Das Handy spricht
   * dabei die Person an, die es gerade hat, der Fernseher und der Beamer alle im Raum.
   */
  function announcement() {
    const team = state.teams[state.active].name;
    const clue = state.clue.trim();
    const { isRemote, active: onTv } = Fernseher;
    switch (state.phase) {
      case 'bereit':
        return [`Jetzt dran: ${team}`, 'Eine Person aus diesem Team',
          `${onTv ? 'bekommt jetzt das Handy' : 'kommt nach vorne'}. Nur sie sieht gleich die geheime Zielzone.`];
      case 'geheim':
        if (isRemote) return ['Nur du darfst schauen', 'Halte den Knopf gedrückt', 'und merk dir, wo die bunte Zielzone liegt.'];
        if (onTv) return ['Geheimer Blick', 'Die Person mit dem Handy', 'sieht jetzt die Zielzone und merkt sie sich. Alle anderen warten kurz.'];
        return link.connected
          ? ['Geheimer Blick', 'Nur die Person mit dem Hinweis', 'schaut ins Geheimfenster und merkt sich, wo die bunte Zielzone liegt.']
          : ['Alle umdrehen!', 'Nur die Person vorne', 'schaut hin, hält den Knopf gedrückt und merkt sich, wo die bunte Zielzone liegt.'];
      case 'hinweis': {
        const rule = 'der genau zur Zielzone passt. Verboten sind Zahlen und Wörter von der Skala.';
        if (isRemote) return ['Sag jetzt laut deinen Hinweis', 'Ein einziger Begriff,', rule];
        return ['Jetzt kommt der Hinweis', onTv ? 'Die Person mit dem Handy' : 'Die Person mit dem Hinweis', `sagt laut einen einzigen Begriff, ${rule}`];
      }
      case 'raten': {
        const title = clue ? `Wo liegt „${clue}“?` : 'Wo liegt der Hinweis?';
        if (isRemote) return [title, `${team}:`, 'Beratet euch. Zieht den Zeiger mit dem Finger oder tippt auf die Pfeile.'];
        return [title, `${team}:`, `Beratet euch und ${onTv ? 'dreht den Zeiger auf dem Handy' : 'zieht den Zeiger an die passende Stelle'}. Wer den Hinweis gegeben hat, sagt nichts mehr.`];
      }
      case 'tippen': {
        const others = state.teams.filter((_, i) => i !== state.active).map(t => t.name);
        const names = others.length > 2 ? '' : Basis.listNames(others);
        const question = 'Liegt die Mitte der Zielzone links oder rechts vom Zeiger?';
        if (isRemote) return ['Links oder rechts?', `Fragt ${names || 'die anderen Teams'}:`, `${question} Tippt die Antwort unten beim Team an.`];
        return ['Links oder rechts?', `${names || 'Die anderen Teams'}:`, `${question} ${onTv ? 'Sagt es laut an.' : 'Wählt es unten bei eurem Team aus.'}`];
      }
      case 'aufloesen': {
        if (!scored) return ['Und die Zielzone liegt …', '', '\u00a0'];
        const { points, side, gains } = state.result;
        if (points === 4) return ['Volltreffer!', '', `4 Punkte für ${team}. Die Tipps der anderen zählen diesmal nicht.`];
        const winners = state.teams.filter((_, i) => i !== state.active && gains[i] > 0).map(t => t.name);
        const title = points === 0 ? 'Daneben!' : points === 3 ? 'Ganz knapp dran!' : 'Getroffen!';
        const own = points === 0 ? `Keine Punkte für ${team}.` : `${points} Punkte für ${team}.`;
        const bets = winners.length ? ` Richtig auf ${side} getippt: ${Basis.listNames(winners)}.` : '';
        return [title, '', own + bets];
      }
    }
    return ['', '', ''];
  }

  function renderDial(animated) {
    const visible = peeking || (state.phase === 'aufloesen' && opened);
    if (visible) dial.setTarget(state.target, state.zone);
    dial.setOpen(visible, animated);
    if (!visible) dial.setTarget(null);
    dial.setNeedle(state.needle);
    dial.setInteractive(state.phase === 'raten');
    $('dial').classList.toggle('hide-needle', ['bereit', 'geheim', 'hinweis'].includes(state.phase));
  }

  function renderActions() {
    if (Fernseher.isDisplay) {
      $('actions').replaceChildren(state.phase === 'raten' && state.seconds ? el('div', { class: 'clock' }) : '');
      renderTimer();
      return;
    }
    const main = (label, disabled = false) =>
      el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', disabled, onclick: primary }, label);
    const buttons = [];

    if (state.phase === 'bereit') {
      buttons.push(el('button', { class: 'btn btn-big', onclick: otherPair }, 'Anderes Begriffspaar'), main('Weiter zum geheimen Blick'));
    } else if (state.phase === 'geheim') {
      const hold = el('button', { class: 'btn btn-big btn-hold', id: 'btn-hold', title: 'Leertaste gedrückt halten' }, 'Ziel zeigen: gedrückt halten');
      hold.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        hold.setPointerCapture(e.pointerId);
        holdStart();
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => hold.addEventListener(type, holdEnd));
      hold.addEventListener('contextmenu', e => e.preventDefault());
      buttons.push(hold, main(Fernseher.isRemote || link.connected ? 'Gemerkt, weiter' : 'Gemerkt, alle wieder umdrehen', !canLeaveSecret()));
    } else if (state.phase === 'hinweis') {
      if (!link.connected) buttons.push(el('button', { class: 'btn btn-big', onclick: () => goTo('geheim') }, 'Nochmal ansehen'));
      buttons.push(main(Fernseher.isRemote ? 'Gesagt, Handy ans Team geben' : 'Hinweis ist gesagt'));
    } else if (state.phase === 'raten') {
      buttons.push(needleSteps);
      if (state.seconds) buttons.push(el('button', { class: 'btn btn-big timer', title: 'Taste T', onclick: () => timer.toggle() }));
      buttons.push(main('Zeiger steht'));
    } else if (state.phase === 'tippen') {
      buttons.push(el('button', { class: 'btn btn-big', onclick: undo }, 'Zurück'), main('Auflösen'));
    } else if (state.phase === 'aufloesen') {
      buttons.push(main(state.round >= totalRounds() ? 'Zur Siegerehrung' : 'Nächste Runde', !scored));
    }
    $('actions').replaceChildren(...buttons);
    renderTimer();
  }

  // Solange der Knopf gehalten wird, darf er nicht neu erzeugt werden, sonst reißt das Halten ab.
  function renderHeldButton() {
    $('btn-primary').disabled = true;
    $('btn-hold').classList.add('is-held');
  }

  // Bleiben beim Auflösen sichtbar: Man sieht, wer was getippt hat, und die Skala behält ihre Größe.
  function betButtons(i) {
    const open = state.phase === 'tippen';
    if ((!open && state.phase !== 'aufloesen') || i === state.active) return null;
    const button = (side, label) => el('button', {
      class: 'bet', disabled: !open, 'aria-pressed': String(state.bets[i] === side), onclick: () => setBet(i, side)
    }, label);
    return el('div', { class: 'bets', role: 'group', 'aria-label': `Tipp von ${state.teams[i].name}` },
      button('links', 'Links'), button('rechts', 'Rechts'));
  }

  function render() {
    if (peeking) return; // siehe renderHeldButton
    const active = state.teams[state.active];
    const stage = $('view-game');
    stage.dataset.phase = state.phase;
    stage.style.setProperty('--team', active.color);

    $('round-info').textContent = `Runde ${state.round} von ${totalRounds()}`;
    $('btn-undo').disabled = history.size === 0;
    $('btn-secret').textContent = link.connected ? 'Geheimfenster verbunden' : 'Geheimfenster';
    $('btn-secret').classList.toggle('is-connected', link.connected);

    const [title, who, text] = announcement();
    $('announce-title').textContent = title;
    $('announce-text').replaceChildren(...(who ? [el('strong', {}, who), ' '] : []), text);
    $('pole-left').textContent = state.pair[0];
    $('pole-right').textContent = state.pair[1];

    const clue = $('clue');
    if (document.activeElement !== clue) clue.value = state.clue;
    clue.readOnly = !['hinweis', 'raten'].includes(state.phase);
    clue.parentElement.classList.toggle('is-empty', !state.clue.trim() && (clue.readOnly || Fernseher.isDisplay));

    renderDial(state.phase === 'aufloesen' || state.phase === 'bereit');
    renderActions();

    const showGains = state.phase === 'aufloesen' && scored;
    Basis.renderScoreboard($('scoreboard'), state.teams, {
      active: state.active,
      turn: state.phase === 'tippen' ? -1 : state.active,
      shown: i => state.teams[i].score - (state.phase === 'aufloesen' && !scored ? state.result.gains[i] : 0),
      delta: i => (showGains && (state.result.gains[i] > 0 || i === state.active) ? state.result.gains[i] : null),
      extra: betButtons,
      onAdjust: adjustScore
    });
    sync();
  }

  // Geheimfenster und Fernseher auf den neuen Stand bringen
  function sync() {
    link.push();
    Fernseher.push();
  }

  // ==================== FERNSEHER ====================
  // Das Ziel verlässt das Handy erst, wenn es für alle zu sehen ist.
  function tvSnapshot() {
    if ($('view-game').hidden && $('view-end').hidden) return { view: 'start' };
    const { pool, target, ...shared } = state;
    return {
      view: $('view-end').hidden ? 'game' : 'end', opened, scored, timer: timer.save(),
      state: { ...shared, target: opened ? target : null }
    };
  }

  const withoutNeedle = next => JSON.stringify({ ...next, timer: next.timer.running, state: { ...next.state, needle: 0 } });

  function showOnTv(next, previous) {
    const turned = previous && withoutNeedle(next) === withoutNeedle(previous);
    ({ state, opened, scored } = next);
    timer.load(next.timer);
    if (turned) dial.glideNeedle(state.needle);
    else if (next.view === 'game' && !$('view-game').hidden) render();
    else show(next.view);
  }

  // ==================== EREIGNISSE ====================
  function openSecretWindow() {
    const ok = link.open('geheim.html', 'width=980,height=760');
    if (!ok) {
      $('announce-title').textContent = 'Fenster blockiert';
      $('announce-text').textContent = 'Der Browser hat das Geheimfenster verhindert. Bitte Pop-ups für diese Seite erlauben.';
    }
  }

  function openMenu() {
    sequence.cancel();
    if (state.phase === 'aufloesen') opened = scored = true;
    holdEnd();
    if (timer.running) timer.toggle();
    show('start');
  }

  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-secret').addEventListener('click', openSecretWindow);
  $('btn-undo').addEventListener('click', undo);
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-again').addEventListener('click', newGame);
  $('btn-end-undo').addEventListener('click', undo);
  $('btn-end-menu').addEventListener('click', () => show('start'));

  $('own-pairs').value = store.get(KEY.own, '');
  $('own-pairs').addEventListener('input', e => {
    const had = parseOwnPairs(store.get(KEY.own, '')).pairs.length > 0;
    store.set(KEY.own, e.target.value);
    const has = parseOwnPairs(e.target.value).pairs.length > 0;
    // Die ersten eigenen Paare sind gleich mit dabei, gelöschte nicht mehr.
    if (has && !had && !settings.packs.includes(OWN_PACK)) settings.packs.push(OWN_PACK);
    if (!has) settings.packs = settings.packs.filter(p => p !== OWN_PACK);
    saveSettings();
    renderStart();
  });

  $('clue').addEventListener('input', e => {
    state.clue = e.target.value;
    $('announce-title').textContent = announcement()[0];
    Fernseher.push();
    persistSoon();
  });

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      if (e.target === $('clue')) return false;
      if (e.key === ' ' && state.phase === 'geheim') {
        if (!e.repeat) holdStart();
        return true;
      }
      if (state.phase !== 'raten') return false;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        moveNeedle(state.needle + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
        return true;
      }
      if (e.key.toLowerCase() === 't') {
        if (!e.repeat) timer.toggle();
        return true;
      }
      return false;
    }
  });
  document.addEventListener('keyup', e => {
    if (e.key === ' ' && state && state.phase === 'geheim') {
      e.preventDefault();
      holdEnd();
    }
  });
  // Verliert das Fenster den Fokus, kommt kein keyup mehr an: Ziel sicher verdecken.
  window.addEventListener('blur', () => { if (state) holdEnd(); });
  window.addEventListener('pagehide', () => { if (state) persist(); });

  Basis.bindTools();
  Fernseher.connect('wellenlaenge', {
    snapshot: tvSnapshot, show: showOnTv,
    onChange: () => { if (!$('view-game').hidden) render(); }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('wellenlaenge') && isRunning(store.get(KEY.game))) resume();
    else show('start');
  }
})();
