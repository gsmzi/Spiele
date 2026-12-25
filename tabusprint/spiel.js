/*
 * Tabu-Sprint – Ablauf für jedes Team (state.phase):
 *   bereit      eine Person setzt sich auf den heißen Stuhl, mit dem Rücken zum Bild
 *   sprint      die Uhr läuft, ein Begriff nach dem anderen (angehalten: Karte verdeckt)
 *   auswertung  alle Begriffe des Sprints, einzeln korrigierbar; danach zählen die Punkte
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = {
    settings: 'tabusprint.einstellungen',
    game: 'tabusprint.stand',
    used: 'tabusprint.benutzt',
    own: 'tabusprint.eigene'
  };
  const OWN_PACK = 'eigene';
  const LOW_SECONDS = 10;    // ab hier tickt die Uhr
  const PACE = 6;            // so viele Sekunden braucht ein Begriff etwa, nur für den Hinweis im Startmenü

  // So lange bleiben Tasten nach einem Wechsel ohne Wirkung (Millisekunden), gegen doppeltes Drücken
  const REST = { card: 250, turn: 600, end: 1300 };

  // ==================== EINSTELLUNGEN ====================
  const CYCLES = [1, 2, 3, 4, 5];
  const TIMES = [[30, '30 s'], [45, '45 s'], [60, '60 s'], [90, '90 s'], [120, '120 s']];
  const TABOO = [[true, 'Mit'], [false, 'Ohne']];

  const PACKS = TABUSPRINT_BEGRIFFE.map(p => ({ ...p, cards: TabuKarten.parse(p.text).cards }));

  const settings = Object.assign(
    { packs: PACKS.filter(p => !p.subject).map(p => p.id), cycles: 3, seconds: 60, taboo: true },
    store.get(KEY.settings, {}));

  function saveSettings() {
    store.set(KEY.settings, settings);
  }

  const ownCards = () => TabuKarten.parse(store.get(KEY.own, ''));

  function cardsOf(packIds) {
    const cards = PACKS.filter(p => packIds.includes(p.id)).flatMap(p => p.cards);
    if (packIds.includes(OWN_PACK)) cards.push(...ownCards().cards);
    return cards;
  }

  // ==================== STARTANSICHT ====================
  const teamSetup = Basis.createTeamSetup($('team-setup'));

  function renderChoices(container, options, isOn, onPick) {
    Basis.renderChoices(container, options, isOn, value => { onPick(value); saveSettings(); renderStart(); });
  }

  function togglePack(id) {
    settings.packs = settings.packs.includes(id) ? settings.packs.filter(p => p !== id) : [...settings.packs, id];
  }

  function renderStart() {
    const own = ownCards();
    const packs = PACKS.filter(p => !p.subject).map(p => [p.id, p.name]);
    if (own.cards.length) packs.push([OWN_PACK, 'Eigene']);
    const isOn = id => settings.packs.includes(id);

    renderChoices($('pack-choices'), packs, isOn, togglePack);
    renderChoices($('subject-choices'), PACKS.filter(p => p.subject).map(p => [p.id, p.name]), isOn, togglePack);
    renderChoices($('cycle-choices'), CYCLES.map(n => [n, `${n}×`]), n => n === settings.cycles, n => { settings.cycles = n; });
    renderChoices($('time-choices'), TIMES, s => s === settings.seconds, s => { settings.seconds = s; });
    renderChoices($('taboo-choices'), TABOO, t => t === settings.taboo, t => { settings.taboo = t; });
    $('taboo-info').textContent = settings.taboo ? 'Unter jedem Begriff stehen Wörter, die beim Erklären nicht fallen dürfen.'
      : 'Nur der Begriff selbst und seine Teile sind verboten, gut für jüngere Klassen.';

    const count = cardsOf(settings.packs).length;
    const needed = teamSetup.getTeams().length * settings.cycles * Math.ceil(settings.seconds / PACE);
    $('pack-info').textContent = count === 0 ? 'Bitte mindestens ein Thema auswählen.'
      : (count === 1 ? '1 Begriff ausgewählt.' : `${count} Begriffe ausgewählt.`)
        + (count < needed ? ' Das ist wenig für diese Spiellänge, manche kommen dann mehrmals dran.' : '');
    $('btn-start').disabled = count === 0;

    const lines = own.cards.length === 1 ? '1 eigener Begriff gespeichert.' : `${own.cards.length} eigene Begriffe gespeichert.`;
    const skipped = own.invalid === 1 ? ' 1 Zeile hat keinen Begriff und wird übersprungen.'
      : ` ${own.invalid} Zeilen haben keinen Begriff und werden übersprungen.`;
    $('own-info').textContent = own.cards.length || own.invalid ? lines + (own.invalid ? skipped : '') : '';

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved);
    $('btn-resume').hidden = !open;
    if (open) $('btn-resume').textContent = `Runde ${saved.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let restUntil = 0;
  const history = Basis.createHistory();

  function isRunning(s) {
    return Boolean(s && Array.isArray(s.teams) && Array.isArray(s.cards) && s.phase !== 'ende');
  }

  const rest = ms => { restUntil = performance.now() + ms; };
  const resting = () => performance.now() < restUntil;
  const paused = () => state.phase === 'sprint' && !timer.running && timer.seconds > 0;

  const countOf = result => state.cards.filter(c => c.result === result).length;

  // Punkte des laufenden Sprints; unter null geht es nicht
  function turnPoints() {
    return ['sprint', 'auswertung'].includes(state.phase) ? Math.max(0, countOf('richtig') - countOf('tabu')) : 0;
  }

  function persist() {
    state.left = timer.save().left;
    store.set(KEY.game, state);
  }

  function drawCard() {
    let pool = cardsOf(state.packs);
    if (!pool.length) pool = PACKS[0].cards;   // eigene Begriffe wurden mitten im Spiel gelöscht
    const last = state.cards[state.cards.length - 1];
    return Basis.drawUnused(pool, card => card.term, KEY.used, last && last.term);
  }

  function setupTurn() {
    state.phase = 'bereit';
    state.card = null;
    state.cards = [];   // { term, result: 'richtig' | 'passen' | 'tabu' | 'offen' }
    timer.reset(state.seconds);
    rest(REST.turn);
  }

  function newGame() {
    history.clear();
    state = {
      teams: teamSetup.getTeams(), active: 0, round: 1,
      cycles: settings.cycles, seconds: settings.seconds, taboo: settings.taboo, packs: [...settings.packs]
    };
    setupTurn();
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
      // Ein unterbrochener Sprint wartet angehalten, bis alle wieder bereit sind.
      const left = state.phase === 'sprint' ? state.left : state.seconds * 1000;
      timer.load({ running: false, total: state.seconds * 1000, left });
    }
    show('game');
  }

  // Im Sprint läuft die Uhr beim Zurücknehmen weiter, nur die letzte Karte kommt wieder.
  function undo() {
    if (!history.size) return;
    state = history.pop();
    rest(0);
    if (state.phase !== 'sprint') timer.reset(state.seconds);
    persist();
    play('weiter');
    show('game');
  }

  // ==================== ABLAUF ====================
  function startSprint() {
    history.push(state);
    state.phase = 'sprint';
    state.card = drawCard();
    timer.reset(state.seconds);
    timer.toggle();
    rest(REST.card);
    persist();
    play('weiter');
    render();
  }

  const SOUND = { richtig: 'gut', passen: 'weiter', tabu: 'falsch' };

  function decide(result) {
    if (state.phase !== 'sprint' || !timer.running || resting()) return;
    history.push(state);
    state.cards.push({ term: state.card.term, result });
    state.card = drawCard();
    rest(REST.card);
    persist();
    play(SOUND[result]);
    render();
  }

  function togglePause() {
    if (state.phase !== 'sprint' || !timer.seconds) return;
    timer.toggle();
    persist();
    render();
  }

  /*
   * Der letzte Begriff bleibt offen: Ob er noch rechtzeitig erraten war, entscheidet die Spielleitung
   * in der Auswertung. Die einzelnen Schritte des Sprints lassen sich ab hier nicht mehr zurücknehmen,
   * dafür ist jeder Begriff einzeln änderbar.
   */
  function finishSprint() {
    if (timer.running) timer.toggle();
    state.cards.push({ term: state.card.term, result: 'offen' });
    state.card = null;
    state.phase = 'auswertung';
    history.clear();
    rest(REST.end);
    persist();
    play('zeit');
    render();
  }

  const NEXT_RESULT = { offen: 'richtig', richtig: 'passen', passen: 'tabu', tabu: 'richtig' };

  function changeResult(index) {
    history.push(state);
    const card = state.cards[index];
    card.result = NEXT_RESULT[card.result];
    persist();
    play('weiter');
    render();
  }

  function repeatTurn() {
    history.push(state);
    setupTurn();
    persist();
    play('weiter');
    render();
  }

  const isLastTurn = () => state.round >= state.cycles && state.active === state.teams.length - 1;

  function nextTurn() {
    history.push(state);
    state.teams[state.active].score += turnPoints();
    if (isLastTurn()) {
      state.phase = 'ende';
      persist();
      play('ende');
      show('end');
      return;
    }
    state.active = (state.active + 1) % state.teams.length;
    if (state.active === 0) state.round++;
    setupTurn();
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
    if (state.phase === 'sprint') return paused() ? togglePause() : decide('richtig');
    if (resting()) return;
    if (state.phase === 'bereit') startSprint();
    else if (state.phase === 'auswertung') nextTurn();
  }

  // ==================== UHR ====================
  let ticked = 0;
  const timer = Basis.createTimer(renderTimer, () => {
    if (!Fernseher.isDisplay && state.phase === 'sprint') finishSprint();
  }, Fernseher.push);

  function renderTimer() {
    const s = timer.seconds;
    const low = s <= LOW_SECONDS;
    $('countdown').textContent = String(s);
    $('view-game').classList.toggle('is-low', low);
    if (timer.running && low && s > 0 && s !== ticked) play('tick');
    ticked = s;
  }

  // ==================== ANZEIGE ====================
  function show(view) {
    $('view-start').hidden = view !== 'start';
    $('view-game').hidden = view !== 'game';
    $('view-end').hidden = view !== 'end';
    window.scrollTo(0, 0);
    if (view === 'start') renderStart();
    if (view === 'game') render();
    if (view === 'end') Basis.renderRanking($('end-title'), $('end-list'), state.teams);
    Fernseher.push();
  }

  // Ansage als [Titel, wer, was]; im Sprint gehört der Platz der Karte
  function announcement() {
    const team = state.teams[state.active].name;
    if (state.phase === 'bereit') {
      return [`Jetzt dran: ${team}`, 'Eine Person aus diesem Team',
        `setzt sich auf den heißen Stuhl, mit dem Rücken zum Bild.${Fernseher.isRemote ? ' Auch dieses Handy darf sie nicht sehen.' : ''}`];
    }
    if (state.phase === 'auswertung') {
      const points = turnPoints();
      const counts = [[countOf('richtig'), 'richtig'], [countOf('passen'), 'gepasst'], [countOf('tabu'), 'Tabu']]
        .filter(([n], i) => n || !i).map(([n, name]) => `${n} ${name}`).join(', ');
      return [points === 1 ? `1 Punkt für ${team}` : `${points || 'Keine'} Punkte für ${team}`, '',
        `${counts}.${Fernseher.isDisplay ? '' : ' Stimmt etwas nicht? Begriff antippen, bis es passt.'}`];
    }
    return ['', '', ''];
  }

  // Breite des längsten Textes (mindestens min) für die Schriftgröße, siehe --fit in tabusprint.css
  const longest = (texts, min) => Math.max(min, ...texts.map(TabuKarten.width)).toFixed(1);

  function termNode(term) {
    const lines = TabuKarten.lines(term);
    const vars = { '--len': longest(lines, 4), '--lines': lines.length };
    return el('p', { class: 'term', vars }, ...lines.map(line => el('span', {}, line)));
  }

  function rulesNode() {
    const taboo = state.taboo ? 'der Begriff selbst, Teile davon und die Wörter darunter.' : 'der Begriff selbst und Teile davon.';
    const rule = (who, what) => el('p', {}, el('strong', {}, who), ' ', what);
    return el('div', { class: 'brief' },
      rule('Das Team', 'sieht den Begriff und erklärt ihn. Alle dürfen rufen.'),
      rule('Verboten:', taboo),
      rule('Die anderen Teams', 'passen auf und rufen „Tabu!“, das kostet 1 Punkt.'));
  }

  function renderCard() {
    const card = $('card');
    const words = state.taboo && state.card ? state.card.taboo : [];
    card.classList.toggle('is-covered', state.phase === 'bereit' || paused());
    card.style.setProperty('--words', Math.max(3, words.length));
    if (state.phase === 'bereit') card.replaceChildren(rulesNode());
    else if (paused()) card.replaceChildren(termNode('Pause'));
    else if (state.card) {
      card.replaceChildren(termNode(state.card.term),
        words.length ? el('ul', { class: 'taboo', 'aria-label': 'Verbotene Wörter', vars: { '--len': longest(words, 8) } },
          ...words.map(word => el('li', {}, word))) : '');
    }
  }

  const RESULT = { richtig: 'richtig', passen: 'gepasst', tabu: 'Tabu', offen: 'noch geschafft?' };

  function renderLog() {
    const n = state.cards.length;
    const columns = n <= 8 ? 2 : n <= 24 ? 3 : 4;
    $('log').style.setProperty('--columns', columns);
    $('log').style.setProperty('--rows', Math.ceil(n / columns));
    $('log').style.setProperty('--len', longest(state.cards.map(c => c.term), 12));
    $('log').replaceChildren(...state.cards.map(({ term, result }, i) => el('button', {
      class: 'entry', 'data-result': result, 'aria-label': `${term}: ${RESULT[result]}`, title: 'Anklicken zum Ändern',
      onclick: () => changeResult(i)
    }, el('span', { class: 'mark' }), el('span', { class: 'entry-term' }, term), result === 'offen' && el('small', {}, RESULT[result]))));
  }

  function renderActions() {
    const button = (label, key, onclick, className = '') => el('button', { class: `btn btn-big ${className}`, onclick },
      label, key && el('kbd', {}, key));
    const main = (label, key) => el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', onclick: primary },
      label, key && el('kbd', {}, key));
    const buttons = [];

    if (state.phase === 'bereit') {
      buttons.push(main('Sitzt, los geht’s', 'Leertaste'));
    } else if (paused()) {
      buttons.push(button('Sprint beenden', '', finishSprint), main('Weiter', 'Leertaste'));
    } else if (state.phase === 'sprint') {
      buttons.push(button('Pause', 'T', togglePause), button('Tabu!', 'X', () => decide('tabu'), 'btn-cross'),
        button('Passen', '← Rücktaste', () => decide('passen')), main('Richtig', 'Leertaste'));
    } else if (state.phase === 'auswertung') {
      buttons.push(button('Sprint wiederholen', '', repeatTurn), main(isLastTurn() ? 'Zur Siegerehrung' : 'Nächstes Team', 'Leertaste'));
    }
    $('actions').replaceChildren(...(Fernseher.isDisplay ? [] : buttons));
  }

  function render() {
    const active = state.teams[state.active];
    const stage = $('view-game');
    stage.dataset.phase = state.phase;
    stage.style.setProperty('--team', active.color);
    stage.style.setProperty('--digits', String(state.seconds).length);
    stage.classList.toggle('is-paused', paused());

    $('round-info').textContent = `Runde ${state.round} von ${state.cycles}`;
    $('btn-undo').disabled = history.size === 0;

    const [title, who, text] = announcement();
    $('announce-title').textContent = title;
    $('announce-text').replaceChildren(...(who ? [el('strong', {}, who), ' '] : []), text);

    const review = state.phase === 'auswertung';
    $('card').hidden = $('side').hidden = review;
    $('log').hidden = !review;
    if (review) renderLog();
    else renderCard();
    const hits = countOf('richtig');
    $('hits').textContent = state.phase === 'sprint' ? `${hits} richtig` : 'Sekunden';

    renderActions();
    renderTimer();
    Basis.renderScoreboard($('scoreboard'), state.teams, {
      active: state.active,
      shown: i => state.teams[i].score + (i === state.active ? turnPoints() : 0),
      delta: i => (review && i === state.active ? turnPoints() : null),
      onAdjust: adjustScore
    });
    Fernseher.push();
  }

  // ==================== FERNSEHER ====================
  function tvSnapshot() {
    if ($('view-game').hidden && $('view-end').hidden) return { view: 'start' };
    return { view: $('view-end').hidden ? 'game' : 'end', timer: timer.save(), state };
  }

  function showOnTv(next) {
    state = next.state;
    timer.load(next.timer);
    if (next.view === 'game' && !$('view-game').hidden) render();
    else show(next.view);
  }

  // ==================== EREIGNISSE ====================
  function openMenu() {
    if (timer.running) togglePause();
    show('start');
  }

  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-undo').addEventListener('click', undo);
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-again').addEventListener('click', newGame);
  $('btn-end-undo').addEventListener('click', undo);
  $('btn-end-menu').addEventListener('click', () => show('start'));
  $('team-setup').addEventListener('click', renderStart);

  $('own-cards').value = store.get(KEY.own, '');
  $('own-cards').addEventListener('input', e => {
    const had = ownCards().cards.length > 0;
    store.set(KEY.own, e.target.value);
    const has = ownCards().cards.length > 0;
    // Die ersten eigenen Begriffe sind gleich mit dabei, gelöschte nicht mehr.
    if (has && !had && !settings.packs.includes(OWN_PACK)) settings.packs.push(OWN_PACK);
    if (!has) settings.packs = settings.packs.filter(p => p !== OWN_PACK);
    saveSettings();
    renderStart();
  });

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      if (state.phase !== 'sprint') return false;
      const key = e.key.toLowerCase();
      const action = {
        backspace: () => decide('passen'), pageup: () => decide('passen'), x: () => decide('tabu'), t: togglePause
      }[key];
      if (action && !e.repeat) action();
      return Boolean(action);
    }
  });
  window.addEventListener('pagehide', () => { if (state && !Fernseher.isDisplay) persist(); });

  Basis.bindTools();
  Fernseher.connect('tabusprint', {
    snapshot: tvSnapshot, show: showOnTv,
    onChange: () => { if (!$('view-game').hidden) render(); }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('tabusprint') && isRunning(store.get(KEY.game))) resume();
    else show('start');
  }
})();
