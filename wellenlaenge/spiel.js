/*
 * Wellenlänge – Ablauf einer Runde (state.phase):
 *   bereit    Begriffspaar steht, eine Person wird bestimmt
 *   geheim    diese Person sieht die Zielzone (Knopf gedrückt halten oder Geheimfenster)
 *   raten     das Team dreht den Zeiger
 *   tippen    die anderen Teams tippen links oder rechts
 *   aufloesen Zielzone offen, Punkte vergeben
 */
(function () {
  'use strict';

  const { store, el, play, confirmDialog } = Basis;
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
  const DRUM_MS = 1450;
  const SCORE_MS = 900;
  const MAX_UNDO = 40;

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
    container.replaceChildren(...options.map(([value, label]) => el('button', {
      class: 'choice', type: 'button', 'aria-pressed': String(isOn(value)),
      onclick: () => { onPick(value); saveSettings(); renderStart(); }
    }, String(label))));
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
  let undoStack = [];
  let peeking = false;       // Ziel ist gerade im Spielfenster zu sehen
  let seen = false;          // Ziel wurde in dieser Runde schon angesehen
  let opened = false;        // Abdeckung ist bei der Auflösung offen
  let scored = false;        // Punkte der Auflösung werden schon angezeigt
  let revealTimers = [];

  function isRunning(s) {
    return Boolean(s && Array.isArray(s.teams) && s.pair && s.phase !== 'ende');
  }

  function totalRounds() {
    return state.teams.length * state.cycles;
  }

  function persist() {
    store.set(KEY.game, state);
  }

  function pushUndo() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > MAX_UNDO) undoStack.shift();
  }

  function undo() {
    if (!undoStack.length) return;
    const before = state.phase;
    state = JSON.parse(undoStack.pop());
    cancelReveal();
    // Eine schon aufgelöste Runde erscheint sofort fertig, ohne neuen Trommelwirbel.
    opened = scored = state.phase === 'aufloesen';
    peeking = false;
    seen = true;
    if (state.phase === 'raten' && before !== 'raten') timer.reset(state.seconds);
    persist();
    show('game');
  }

  function cancelReveal() {
    revealTimers.forEach(clearTimeout);
    revealTimers = [];
  }

  const pairId = pair => pair.join('|');

  // Schon gespielte Paare kommen erst wieder dran, wenn alle ausgewählten durch sind.
  function drawPair(pool, current) {
    const used = new Set(store.get(KEY.used, []));
    let fresh = pool.filter(p => !used.has(pairId(p)));
    if (!fresh.length) {
      pool.forEach(p => used.delete(pairId(p)));
      fresh = pool.filter(p => !current || pairId(p) !== pairId(current));
      if (!fresh.length) fresh = pool;
    }
    const pair = fresh[Math.floor(Math.random() * fresh.length)];
    used.add(pairId(pair));
    store.set(KEY.used, [...used]);
    return pair;
  }

  // Die Mitte der Zielzone bleibt vom Rand weg, damit sie immer erreichbar ist.
  function drawTarget() {
    return 10 + Math.floor(Math.random() * 161);
  }

  function setupRound() {
    state.phase = 'bereit';
    state.pair = drawPair(state.pool, state.pair);
    state.target = drawTarget();
    state.needle = 90;
    state.clue = '';
    state.bets = {};
    state.result = null;
    peeking = seen = opened = scored = false;
  }

  function newGame() {
    const teams = teamSetup.getTeams();
    cancelReveal();
    undoStack = [];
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
    if (isRunning(state || store.get(KEY.game))) {
      const ok = await confirmDialog({
        title: 'Neues Spiel starten?',
        text: 'Das laufende Spiel und seine Punkte gehen dabei verloren.',
        ok: 'Neu starten'
      });
      if (!ok) return;
    }
    newGame();
  }

  function resume() {
    if (!state) {
      state = store.get(KEY.game);
      undoStack = [];
      timer.reset(state.seconds);
    }
    opened = scored = state.phase === 'aufloesen';
    seen = state.phase !== 'bereit';
    show('game');
  }

  // ==================== RUNDENABLAUF ====================
  function goTo(phase) {
    pushUndo();
    state.phase = phase;
    if (phase === 'geheim') seen = false;
    if (phase === 'raten') timer.reset(state.seconds);
    persist();
    play('weiter');
    render();
  }

  function otherPair() {
    pushUndo();
    state.pair = drawPair(state.pool, state.pair);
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
    link.push();
    persistSoon();
  }

  let persistHandle = null;
  function persistSoon() {
    clearTimeout(persistHandle);
    persistHandle = setTimeout(persist, 300);
  }

  function setBet(team, side) {
    pushUndo();
    if (state.bets[team] === side) delete state.bets[team];
    else state.bets[team] = side;
    persist();
    play('weiter');
    render();
  }

  function reveal() {
    pushUndo();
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
    revealTimers = [
      setTimeout(() => { opened = true; renderDial(true); link.push(); }, DRUM_MS),
      setTimeout(() => {
        scored = true;
        play(points === 4 ? 'volltreffer' : points > 0 ? 'gut' : 'daneben');
        render();
      }, DRUM_MS + SCORE_MS)
    ];
  }

  function nextRound() {
    pushUndo();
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
    pushUndo();
    state.teams[team].score += delta;
    persist();
    render();
  }

  // Die eine Aktion, die in der jeweiligen Phase weiterführt (Knopf, Enter, Presenter)
  function primary() {
    switch (state.phase) {
      case 'bereit': return goTo('geheim');
      case 'geheim': if (canLeaveSecret()) goTo('raten'); return;
      case 'raten': return goTo('tippen');
      case 'tippen': return reveal();
      case 'aufloesen': if (scored) nextRound(); return;
    }
  }

  function canLeaveSecret() {
    return !peeking && (seen || link.connected);
  }

  // ==================== STOPPUHR ====================
  const timer = Basis.createTimer(renderTimer, () => play('zeit'));

  function renderTimer() {
    const button = document.querySelector('.timer');
    if (!button) return;
    const s = timer.seconds;
    const clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    button.textContent = s === 0 ? 'Zeit ist um' : timer.running ? clock : `${clock} starten`;
    button.classList.toggle('is-running', timer.running);
    button.classList.toggle('is-over', s === 0);
    button.disabled = s === 0;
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
    if (view === 'end') renderEnd();
    link.push();
  }

  function listNames(names) {
    return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
  }

  function announcement() {
    const team = state.teams[state.active].name;
    const clue = state.clue.trim();
    switch (state.phase) {
      case 'bereit':
        return [`Jetzt dran: ${team}`, 'Wer aus dem Team gibt den Hinweis? Nach vorne kommen!'];
      case 'geheim':
        return link.connected
          ? ['Geheimer Blick', 'Das Ziel steht im Geheimfenster. Nur die Person mit dem Hinweis schaut dorthin.']
          : ['Alle umdrehen!', 'Nur die Person mit dem Hinweis schaut nach vorne und hält den Knopf gedrückt.'];
      case 'raten':
        return [clue ? `Wo liegt „${clue}“?` : 'Wo liegt der Hinweis?', `Beraten und den Zeiger drehen: ${team}`];
      case 'tippen':
        return ['Links oder rechts?', 'Die anderen Teams tippen: Auf welcher Seite vom Zeiger liegt die Mitte der Zielzone?'];
      case 'aufloesen': {
        if (!scored) return ['Und die Zielzone liegt …', '\u00a0'];
        const { points, side, gains } = state.result;
        if (points === 4) return ['Volltreffer!', `4 Punkte für ${team}. Die Tipps der anderen zählen diesmal nicht.`];
        const winners = state.teams.filter((_, i) => i !== state.active && gains[i] > 0).map(t => t.name);
        const title = points === 0 ? 'Daneben!' : points === 3 ? 'Ganz knapp dran!' : 'Getroffen!';
        const own = points === 0 ? `Keine Punkte für ${team}.` : `${points} Punkte für ${team}.`;
        const bets = winners.length ? ` Richtig auf ${side} getippt: ${listNames(winners)}.` : '';
        return [title, own + bets];
      }
    }
    return ['', ''];
  }

  function renderDial(animated) {
    const visible = peeking || (state.phase === 'aufloesen' && opened);
    if (visible) dial.setTarget(state.target, state.zone);
    dial.setOpen(visible, animated);
    if (!visible) dial.setTarget(null);
    dial.setNeedle(state.needle);
    dial.setInteractive(state.phase === 'raten');
    $('dial').classList.toggle('hide-needle', state.phase === 'bereit' || state.phase === 'geheim');
  }

  function renderActions() {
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
      buttons.push(hold, main('Gemerkt, alle wieder umdrehen', !canLeaveSecret()));
    } else if (state.phase === 'raten') {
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
    $('btn-undo').disabled = undoStack.length === 0;
    $('btn-secret').textContent = link.connected ? 'Geheimfenster verbunden' : 'Geheimfenster';
    $('btn-secret').classList.toggle('is-connected', link.connected);

    const [title, text] = announcement();
    $('announce-title').textContent = title;
    $('announce-text').textContent = text;
    $('pole-left').textContent = state.pair[0];
    $('pole-right').textContent = state.pair[1];

    const clue = $('clue');
    if (document.activeElement !== clue) clue.value = state.clue;
    clue.readOnly = state.phase !== 'raten';
    clue.parentElement.classList.toggle('is-empty', !state.clue.trim() && state.phase !== 'raten');

    renderDial(state.phase === 'aufloesen' || state.phase === 'bereit');
    renderActions();

    const showGains = state.phase === 'aufloesen' && scored;
    Basis.renderScoreboard($('scoreboard'), state.teams, {
      active: state.active,
      shown: i => state.teams[i].score - (state.phase === 'aufloesen' && !scored ? state.result.gains[i] : 0),
      delta: i => (showGains && (state.result.gains[i] > 0 || i === state.active) ? state.result.gains[i] : null),
      extra: betButtons,
      onAdjust: adjustScore
    });
    link.push();
  }

  function renderEnd() {
    const list = Basis.ranking(state.teams);
    const winners = list.filter(t => t.rank === 1).map(t => t.name);
    $('end-title').textContent = winners.length === 1 ? `Sieg für ${winners[0]}!` : `Gleichstand: ${listNames(winners)}`;
    const top = Math.max(1, ...list.map(t => t.score));
    $('end-list').replaceChildren(...list.map(team =>
      el('li', { class: 'end-row' + (team.rank === 1 ? ' is-first' : ''), vars: { '--team': team.color, '--share': Math.max(0, team.score) / top } },
        el('span', { class: 'end-rank' }, `${team.rank}.`),
        el('span', { class: 'end-name' }, team.name),
        el('span', { class: 'end-score' }, team.score === 1 ? '1 Punkt' : `${team.score} Punkte`))));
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
    cancelReveal();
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
    persistSoon();
  });

  document.addEventListener('keydown', e => {
    if ($('view-game').hidden || Basis.dialogOpen()) return;
    const typing = e.target.closest('input, textarea');
    if (typing) {
      if (e.key === 'Enter' || e.key === 'Escape') e.target.blur();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === ' ' && state.phase === 'geheim') {
      e.preventDefault();
      if (!e.repeat) holdStart();
      return;
    }
    const onButton = e.target.closest('button, a, summary');
    if (((e.key === ' ' || e.key === 'Enter') && !onButton) || e.key === 'PageDown') {
      e.preventDefault();
      if (!e.repeat) primary();
      return;
    }
    if (state.phase === 'raten' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      moveNeedle(state.needle + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
      return;
    }
    if (e.repeat) return;
    switch (e.key.toLowerCase()) {
      case 'f': Basis.toggleFullscreen(); break;
      case 'm': Basis.toggleSound(); break;
      case 't': if (state.phase === 'raten') timer.toggle(); break;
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
  show('start');
})();
