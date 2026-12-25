/*
 * Schätz-Duell mit zwei Spielarten (state.mode) und ihren Phasen (state.phase):
 *   schaetzen:  frage → tipps (Zahlen eintragen) → linie (Tipps am Maßband) → aufloesen
 *   vergleich:  raten (mehr oder weniger?) → aufloesen
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = {
    settings: 'schaetzduell.einstellungen',
    game: 'schaetzduell.stand',
    used: 'schaetzduell.benutzt',
    own: 'schaetzduell.eigene'
  };
  const OWN_TOPIC = 'eigene';
  const DRUM_MS = 1450;
  const SCORE_MS = 900;
  const COUNT_MS = 1200;   // Hochzählen der rechten Karte
  const CHAIN = 5;         // so viele Vergleiche bleiben in einem Thema

  const MODES = [
    ['schaetzen', 'Schätzen am Maßband', 'Zahl aufschreiben, Tipps vergleichen, Lösung mit Trommelwirbel'],
    ['vergleich', 'Mehr oder weniger?', 'Zwei Dinge im Vergleich, schnelle Runden für die ganze Klasse']
  ];
  const ROUNDS = { schaetzen: [5, 8, 10, 15], vergleich: [10, 15, 20, 30] };
  const TIMES = [[0, 'Ohne'], [30, '30 Sekunden'], [60, '1 Minute'], [90, '1½ Minuten'], [120, '2 Minuten']];
  const VOTES = [['teams', 'Teams tippen'], ['aufstehen', 'Alle stehen auf']];
  const DOUBLE = [[true, 'Doppelte Punkte'], [false, 'Zählt normal']];

  // ==================== FRAGEN ====================
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const idOf = q => `${q.topicId}:${q.text}`;

  function toQuestion(topic, item) {
    const base = { topicId: topic.id, topic: topic.name, year: Boolean(topic.year) };
    if (!Array.isArray(item)) {
      return { ...base, name: '', text: item.question, value: item.value, unit: item.unit, note: item.note || '', source: `Wikipedia, „${item.source}“` };
    }
    const [name, gap, value, source, note] = item;
    return {
      ...base, name, text: topic.question.replace('{}', gap), value, unit: topic.unit, note: note || '',
      source: topic.source || `Wikipedia, „${source}“`
    };
  }

  // Eigene Fragen: "Frage | Zahl | Einheit", eine Zeile pro Frage, Einheit freiwillig
  function parseOwn(text) {
    const questions = [];
    let invalid = 0;
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const [question, number, unit = '', ...rest] = line.split('|').map(s => s.trim());
      const year = /^jahr$/i.test(unit);
      const q = { topicId: OWN_TOPIC, topic: 'Eigene Fragen', year, name: '', text: question, unit: year ? '' : unit, note: '', source: '' };
      q.value = number ? Zahlen.parse(number, q) : null;
      if (question && q.value !== null && !rest.length) questions.push(q);
      else invalid++;
    }
    return { questions, invalid };
  }

  const ownQuestions = () => parseOwn(store.get(KEY.own, ''));

  function questionsFor(topicIds) {
    const list = SCHAETZDUELL_DATEN.filter(t => topicIds.includes(t.id)).flatMap(t => t.items.map(i => toQuestion(t, i)));
    return topicIds.includes(OWN_TOPIC) ? [...list, ...ownQuestions().questions] : list;
  }

  const comparable = topicIds => SCHAETZDUELL_DATEN.filter(t => t.compare && topicIds.includes(t.id));

  // ==================== EINSTELLUNGEN & STARTANSICHT ====================
  const settings = Object.assign({
    mode: 'schaetzen', topics: SCHAETZDUELL_DATEN.map(t => t.id),
    rounds: { schaetzen: 8, vergleich: 15 }, seconds: 60, vote: 'teams', doubleLast: true
  }, store.get(KEY.settings, {}));

  const teamSetup = Basis.createTeamSetup($('team-setup'));

  function change(update) {
    update();
    store.set(KEY.settings, settings);
    renderStart();
  }

  function renderChoices(container, options, isOn, onPick) {
    Basis.renderChoices(container, options, isOn, value => change(() => onPick(value)));
  }

  function renderStart() {
    const compare = settings.mode === 'vergleich';
    const own = ownQuestions();

    Basis.renderModes($('mode-choices'), MODES, settings.mode, id => change(() => { settings.mode = id; }));

    const topics = SCHAETZDUELL_DATEN.filter(t => !compare || t.compare).map(t => [t.id, t.name]);
    if (!compare && own.questions.length) topics.push([OWN_TOPIC, 'Eigene Fragen']);
    renderChoices($('topic-choices'), topics, id => settings.topics.includes(id), id => {
      settings.topics = settings.topics.includes(id) ? settings.topics.filter(t => t !== id) : [...settings.topics, id];
    });
    renderChoices($('round-choices'), ROUNDS[settings.mode].map(n => [n, n]), n => n === settings.rounds[settings.mode],
      n => { settings.rounds[settings.mode] = n; });
    renderChoices($('time-choices'), TIMES, s => s === settings.seconds, s => { settings.seconds = s; });
    renderChoices($('vote-choices'), VOTES, v => v === settings.vote, v => { settings.vote = v; });
    renderChoices($('double-choices'), DOUBLE, d => d === settings.doubleLast, d => { settings.doubleLast = d; });

    $('own-details').hidden = compare;
    $('time-section').hidden = compare;
    $('vote-section').hidden = !compare;
    $('double-section').hidden = compare && settings.vote === 'aufstehen';
    $('rules-schaetzen').hidden = compare;
    $('rules-vergleich').hidden = !compare;
    $('vote-info').textContent = settings.vote === 'teams'
      ? 'Jedes Team legt sich gemeinsam fest, die Spielleitung klickt die Tipps an.'
      : 'Alle stehen und zeigen ihren Tipp mit den Armen. Punkte vergibt die Spielleitung mit + an den Team-Karten.';

    const count = compare ? comparable(settings.topics).length : questionsFor(settings.topics).length;
    $('topic-info').textContent = count === 0 ? 'Bitte mindestens ein Thema auswählen.'
      : compare ? '' : count === 1 ? '1 Frage ausgewählt.' : `${count} Fragen ausgewählt.`;
    $('btn-start').disabled = count === 0;

    const lines = own.questions.length === 1 ? '1 eigene Frage gespeichert.' : `${own.questions.length} eigene Fragen gespeichert.`;
    const skipped = own.invalid === 1 ? ' 1 Zeile ist unvollständig und wird übersprungen.'
      : ` ${own.invalid} Zeilen sind unvollständig und werden übersprungen.`;
    $('own-info').textContent = own.questions.length || own.invalid ? lines + (own.invalid ? skipped : '') : '';

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved);
    $('btn-resume').hidden = !open;
    if (open) $('btn-resume').textContent = `Runde ${saved.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let done = false;          // Auflösung ist fertig, Punkte werden angezeigt
  let landed = false;        // Lösung steht schon am Maßband
  const history = Basis.createHistory();
  const sequence = Basis.createSequence();

  function isRunning(s) {
    return Boolean(s && Array.isArray(s.teams) && (s.question || s.b) && s.phase !== 'ende');
  }

  const isLast = () => state.round >= state.rounds;
  const factor = () => (state.doubleLast && isLast() ? 2 : 1);
  const persist = () => store.set(KEY.game, state);

  // Erst das Thema losen, dann die Frage: So kommen kleine Themen genauso oft dran wie große.
  function drawQuestion() {
    const pool = questionsFor(state.topics);
    const used = new Set(store.get(KEY.used, []));
    const topicsOf = list => [...new Set(list.map(q => q.topicId))];
    let topics = topicsOf(pool.filter(q => !used.has(idOf(q))));
    if (!topics.length) topics = topicsOf(pool);
    const others = topics.filter(id => !state.question || id !== state.question.topicId);
    const topic = pick(others.length ? others : topics);
    return Basis.drawUnused(pool.filter(q => q.topicId === topic), idOf, KEY.used, state.question && idOf(state.question));
  }

  // Zu ähnliche Zahlen wären reines Glück.
  function isFairPair(a, b) {
    if (a.year) return Math.abs(a.value - b.value) >= 3;
    return Math.abs(a.value - b.value) >= 0.05 * Math.max(Math.abs(a.value), Math.abs(b.value));
  }

  // Die rechte Karte rückt nach links; nach CHAIN Vergleichen wechselt das Thema.
  function drawPair() {
    const itemsOf = topic => topic.items.map(i => toQuestion(topic, i));
    const topics = comparable(state.topics);
    let topic = topics.find(t => state.b && t.id === state.b.topicId);
    if (topic && state.chain < CHAIN) {
      const candidates = itemsOf(topic).filter(q => !state.seen.includes(idOf(q)) && isFairPair(state.b, q));
      if (candidates.length) {
        state.a = state.b;
        state.b = pick(candidates);
        state.seen.push(idOf(state.b));
        state.chain++;
        return;
      }
    }
    const others = topics.filter(t => t !== topic);
    topic = pick(others.length ? others : topics);
    state.a = pick(itemsOf(topic));
    state.b = pick(itemsOf(topic).filter(q => isFairPair(state.a, q)));
    state.compare = { question: topic.compare, more: topic.more, less: topic.less };
    state.seen = [idOf(state.a), idOf(state.b)];
    state.chain = 1;
  }

  function setupRound() {
    state.result = null;
    done = landed = false;
    if (state.mode === 'vergleich') {
      state.phase = 'raten';
      state.bets = {};
      drawPair();
    } else {
      state.phase = 'frage';
      state.tipTexts = {};
      state.question = drawQuestion();
      timer.reset(state.seconds);
    }
  }

  function newGame() {
    sequence.cancel();
    history.clear();
    const { mode } = settings;
    const topics = mode === 'vergleich' ? comparable(settings.topics).map(t => t.id) : settings.topics;
    const available = mode === 'vergleich' ? Infinity : questionsFor(topics).length;
    state = {
      mode, topics, teams: teamSetup.getTeams(), round: 1,
      rounds: Math.min(settings.rounds[mode], available), seconds: settings.seconds,
      vote: settings.vote, doubleLast: settings.doubleLast && !(mode === 'vergleich' && settings.vote === 'aufstehen'),
      question: null, a: null, b: null, seen: [], chain: 0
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
    done = landed = state.phase === 'aufloesen';
    show('game');
  }

  function undo() {
    if (!history.size) return;
    sequence.cancel();
    const before = state.round;
    state = history.pop();
    // Eine schon aufgelöste Runde erscheint sofort fertig, ohne neuen Trommelwirbel.
    done = landed = state.phase === 'aufloesen';
    if (state.round !== before) timer.reset(state.seconds);
    persist();
    show('game');
  }

  // ==================== RUNDENABLAUF ====================
  function goTo(phase) {
    history.push(state);
    if (timer.running) timer.toggle();
    state.phase = phase;
    persist();
    play('weiter');
    render();
    if (phase === 'tipps') document.querySelector('.tip-input').focus();
  }

  function otherQuestion() {
    history.push(state);
    setupRound();
    persist();
    play('weiter');
    render();
  }

  // Gültige Tipps als Zahlen; invalid zählt Eingaben, die keine Zahl sind
  function readTips() {
    const tips = {};
    let invalid = 0;
    for (const [team, text] of Object.entries(state.tipTexts)) {
      if (!text.trim()) continue;
      const n = Zahlen.parse(text, state.question);
      if (n === null) invalid++;
      else tips[team] = n;
    }
    return { tips, invalid };
  }

  function tipsReady() {
    const { tips, invalid } = readTips();
    return invalid === 0 && Object.keys(tips).length > 0;
  }

  function setBet(team, side) {
    history.push(state);
    if (state.bets[team] === side) delete state.bets[team];
    else state.bets[team] = side;
    persist();
    play('weiter');
    render();
  }

  function applyGains(gains) {
    state.teams.forEach((team, i) => { team.score += gains[i]; });
    state.phase = 'aufloesen';
    done = landed = false;
    persist();
  }

  function revealEstimate() {
    history.push(state);
    const { gains, best, bullseyes } = Zahlen.score(readTips().tips, state.question, state.teams.length, factor());
    state.result = { gains, best, bullseyes };
    applyGains(gains);
    render();
    play('trommel');
    sequence.run([
      [DRUM_MS, () => { landed = true; line.setSolution('steht', state.question); Fernseher.push(); }],
      [DRUM_MS + SCORE_MS, () => {
        done = true;
        play(bullseyes.length ? 'volltreffer' : 'gut');
        render();
      }]
    ]);
  }

  function revealCompare() {
    history.push(state);
    const side = state.b.value > state.a.value ? 'more' : 'less';
    const gains = state.teams.map((_, i) => (state.bets[i] === side ? factor() : 0));
    state.result = { gains, side };
    applyGains(gains);
    render();
    play('trommel');
    countUp();
    sequence.run([[COUNT_MS + 250, () => {
      done = true;
      play(state.vote === 'aufstehen' || gains.some(Boolean) ? 'gut' : 'daneben');
      render();
    }]]);
  }

  // Die rechte Zahl läuft vom linken Wert zum richtigen.
  function countUp() {
    const { a, b } = state;
    const start = performance.now();
    const digits = Number.isInteger(b.value) ? 0 : 1;
    (function step(now) {
      const node = $('value-b');
      if (done || state.phase !== 'aufloesen' || state.b !== b || !node) return;
      const t = Math.min(1, Math.max(0, now - start) / COUNT_MS);
      const eased = 1 - (1 - t) ** 3;
      const value = t === 1 ? b.value : Number((a.value + (b.value - a.value) * eased).toFixed(digits));
      node.textContent = Zahlen.format(value, b);
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  function nextRound() {
    history.push(state);
    if (isLast()) {
      state.phase = 'ende';
      persist();
      play('ende');
      show('end');
      return;
    }
    state.round++;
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

  function primary() {
    switch (state.phase) {
      case 'frage': return goTo('tipps');
      case 'tipps': if (tipsReady()) goTo('linie'); return;
      case 'linie': return revealEstimate();
      case 'raten': return revealCompare();
      case 'aufloesen': if (done) nextRound(); return;
    }
  }

  // ==================== ANZEIGE ====================
  const line = Zahlenstrahl.create($('line'));
  const timer = Basis.createTimer(renderTimer, () => play('zeit'), Fernseher.push);

  function renderTimer() {
    Basis.renderTimerButton(document.querySelector('.timer'), timer);
    const show = Boolean(state && state.seconds && state.phase === 'frage');
    $('prompt-clock').textContent = show ? Basis.clockText(timer.seconds) : '';
    $('prompt-clock').classList.toggle('is-over', show && timer.seconds === 0);
  }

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

  const namesOf = indices => Basis.listNames(indices.map(i => state.teams[i].name));

  function announcement() {
    const double = factor() === 2 ? 'Letzte Runde, doppelte Punkte! ' : '';
    if (state.mode === 'vergleich') {
      const { question, more, less } = state.compare;
      const title = `${state.b.name}: ${question}`;
      const stand = state.vote === 'aufstehen';
      if (state.phase === 'raten') {
        return [title, stand ? `Arme hoch für „${more}“, Arme verschränken für „${less}“.` : `${double}Alle Teams legen sich gleichzeitig fest.`];
      }
      if (!done) return [title, '\u00a0'];
      const answer = `${state.compare[state.result.side]}!`;
      const right = state.teams.map((_, i) => i).filter(i => state.result.gains[i] > 0);
      if (stand) return [title, `${answer} Wer falsch lag, setzt sich.`];
      return [title, `${answer} ${right.length ? `Richtig getippt: ${namesOf(right)}.` : 'Diesmal lag kein Team richtig.'}`];
    }

    const title = state.question.text;
    switch (state.phase) {
      case 'frage': return [title, `${double}Beratet leise und schreibt eure Zahl auf.`];
      case 'tipps': return [title, 'Zettel hoch! Die Spielleitung trägt die Tipps ein, wer keinen hat, bleibt leer.'];
      case 'linie': return [title, 'Wer ist am nächsten dran?'];
      case 'aufloesen': {
        if (!done) return [title, '\u00a0'];
        const { best, bullseyes } = state.result;
        const closest = `Am nächsten dran: ${namesOf(best)}.`;
        return [title, bullseyes.length ? `${closest} Punktlandung: ${namesOf(bullseyes)}!` : closest];
      }
    }
    return [title, ''];
  }

  function renderBoard() {
    const estimate = state.mode === 'schaetzen';
    const onLine = estimate && (state.phase === 'linie' || state.phase === 'aufloesen');
    $('prompt').hidden = !estimate || onLine;
    $('line').hidden = !onLine;
    $('duel').hidden = estimate;

    if (onLine) {
      const revealed = state.phase === 'aufloesen';
      line.render({
        question: state.question, teams: state.teams, tips: readTips().tips,
        revealed, result: done ? state.result : null
      });
      line.setSolution(!revealed ? 'aus' : landed ? 'steht' : 'sucht', state.question);
    } else if (estimate) {
      const { year, unit } = state.question;
      $('prompt-unit').textContent = year ? 'Jahr ?' : `? ${unit}`.trim();
    } else {
      const known = state.phase === 'aufloesen';
      const card = (q, value, id, badge) => el('div', { class: 'duel-card' + (badge ? ' is-solved' : '') },
        el('div', { class: 'duel-name' }, q.name),
        el('div', { class: 'duel-value', id }, value),
        el('div', { class: 'duel-note' }, badge || (id === 'value-a' || done ? q.note : '') || '\u00a0'));
      $('duel').replaceChildren(
        card(state.a, Zahlen.format(state.a.value, state.a), 'value-a'),
        card(state.b, known && done ? Zahlen.format(state.b.value, state.b) : '?', 'value-b', done ? state.compare[state.result.side] : ''));
    }
    const source = estimate ? state.question.source : state.b.source;
    $('source').textContent = done && source ? `Quelle: ${source}` : '\u00a0';
  }

  function renderActions() {
    const main = (label, disabled = false) =>
      el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', disabled, onclick: primary }, label);
    const other = (label, onclick, extra = '') => el('button', { class: `btn btn-big ${extra}`, onclick }, label);
    const buttons = [];
    if (state.phase === 'frage') {
      buttons.push(other('Andere Frage', otherQuestion));
      if (state.seconds) buttons.push(other('', () => timer.toggle(), 'timer'));
      buttons.push(main('Zettel hoch!'));
    } else if (state.phase === 'tipps') {
      buttons.push(other('Zurück', undo), main('Auf das Maßband', !tipsReady()));
    } else if (state.phase === 'linie') {
      buttons.push(other('Zurück', undo), main('Auflösen'));
    } else if (state.phase === 'raten') {
      buttons.push(main('Auflösen'));
    } else if (state.phase === 'aufloesen') {
      buttons.push(main(isLast() ? 'Zur Siegerehrung' : state.mode === 'vergleich' ? 'Weiter' : 'Nächste Frage', !done));
    }
    $('actions').replaceChildren(...buttons);
    renderTimer();
  }

  function tipField(i) {
    const { question } = state;
    const preview = el('div', { class: 'tip-preview' });
    const input = el('input', {
      class: 'tip-input', type: 'text', inputmode: 'decimal', maxlength: 24, autocomplete: 'off',
      placeholder: 'Tipp', 'aria-label': `Tipp von ${state.teams[i].name}`
    });
    // So sieht die Spielleitung sofort, wie die Eingabe verstanden wurde.
    const update = () => {
      const text = input.value.trim();
      const n = text ? Zahlen.parse(text, question) : null;
      preview.textContent = !text ? '\u00a0' : n === null ? 'Keine Zahl' : Zahlen.format(n, question);
      input.classList.toggle('is-invalid', Boolean(text) && n === null);
    };
    input.value = state.tipTexts[i] || '';
    input.addEventListener('input', () => {
      state.tipTexts[i] = input.value;
      persist();
      Fernseher.push();
      update();
      $('btn-primary').disabled = !tipsReady();
    });
    update();
    return el('div', { class: 'tip' }, input, preview);
  }

  function betButtons(i) {
    const open = state.phase === 'raten';
    const button = side => el('button', {
      class: 'bet', disabled: !open, 'aria-pressed': String(state.bets[i] === side), onclick: () => setBet(i, side)
    }, state.compare[side]);
    return el('div', { class: 'bets', role: 'group', 'aria-label': `Tipp von ${state.teams[i].name}` }, button('less'), button('more'));
  }

  function extraControls(i) {
    if (state.phase === 'tipps') return tipField(i);
    if (state.mode === 'vergleich' && state.vote === 'teams') return betButtons(i);
    return null;
  }

  function render() {
    $('view-game').dataset.phase = state.phase;
    $('round-info').textContent = `Runde ${state.round} von ${state.rounds} · ${(state.question || state.b).topic}`;
    $('btn-undo').disabled = history.size === 0;

    const [title, text] = announcement();
    $('announce-title').textContent = title;
    $('announce-text').textContent = text;

    renderBoard();
    renderActions();

    const solved = state.phase === 'aufloesen';
    const showGains = solved && done && !(state.mode === 'vergleich' && state.vote === 'aufstehen');
    Basis.renderScoreboard($('scoreboard'), state.teams, {
      shown: i => state.teams[i].score - (solved && !done ? state.result.gains[i] : 0),
      delta: i => (showGains && state.result.gains[i] > 0 ? state.result.gains[i] : null),
      extra: extraControls,
      onAdjust: adjustScore
    });
    Fernseher.push();
  }

  // ==================== FERNSEHER ====================
  function tvSnapshot() {
    if ($('view-game').hidden && $('view-end').hidden) return { view: 'start' };
    const { seen, topics, ...shared } = state;
    return { view: $('view-end').hidden ? 'game' : 'end', done, landed, timer: timer.save(), state: shared };
  }

  function showOnTv(next, previous) {
    ({ state, done, landed } = next);
    timer.load(next.timer);
    if (next.view === 'game' && !$('view-game').hidden) render();
    else show(next.view);
    const revealing = state.mode === 'vergleich' && state.phase === 'aufloesen' && !done;
    if (revealing && previous && previous.state && previous.state.phase === 'raten') countUp();
  }

  // ==================== EREIGNISSE ====================
  function openMenu() {
    sequence.cancel();
    if (state.phase === 'aufloesen') done = landed = true;
    if (timer.running) timer.toggle();
    show('start');
  }

  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-undo').addEventListener('click', undo);
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-again').addEventListener('click', newGame);
  $('btn-end-undo').addEventListener('click', undo);
  $('btn-end-menu').addEventListener('click', () => show('start'));

  $('own-questions').value = store.get(KEY.own, '');
  $('own-questions').addEventListener('input', e => {
    const had = ownQuestions().questions.length > 0;
    store.set(KEY.own, e.target.value);
    const has = ownQuestions().questions.length > 0;
    change(() => {
      // Die ersten eigenen Fragen sind gleich mit dabei, gelöschte nicht mehr.
      if (has && !had && !settings.topics.includes(OWN_TOPIC)) settings.topics.push(OWN_TOPIC);
      if (!has) settings.topics = settings.topics.filter(t => t !== OWN_TOPIC);
    });
  });

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      if (e.target.classList.contains('tip-input')) {
        return Basis.nextTipField(e.target);   // beim letzten Team verlässt Enter das Feld
      }
      if (e.key.toLowerCase() === 't' && state.phase === 'frage' && state.seconds) {
        if (!e.repeat) timer.toggle();
        return true;
      }
      return false;
    }
  });
  window.addEventListener('pagehide', () => { if (state) persist(); });

  Basis.bindTools();
  Fernseher.connect('schaetzduell', { snapshot: tvSnapshot, show: showOnTv });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('schaetzduell') && isRunning(store.get(KEY.game))) resume();
    else show('start');
  }
})();
