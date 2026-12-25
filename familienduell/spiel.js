/*
 * Familienduell mit zwei Spielarten (state.mode) und ihren Phasen (state.phase):
 *   duell:  spielen (ein Team rät) → klauen (nach drei Fehlern) → fertig (Punkte sind vergeben)
 *   herde:  frage → antworten (eintragen) → gruppen (zusammenlegen) → fertig
 * Antworten die Teams beim Herdentrieb am eigenen Handy (state.handys, siehe team.html), kommt vor
 * der ersten Frage verbinden (QR-Code) dazu, und antworten entfällt, sobald alle Antworten da sind.
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = {
    settings: 'familienduell.einstellungen',
    game: 'familienduell.stand',
    usedBoards: 'familienduell.tafeln-benutzt',
    usedQuestions: 'familienduell.fragen-benutzt',
    ownQuestions: 'familienduell.eigene-fragen'
  };
  const CHANNEL = 'familienduell-geheim';
  const OWN = 'eigene';
  const STRIKES = 3;
  const MIN_HERD = 3;       // mit zwei Teams hätten beide immer gleich viele Punkte
  const STRIKE_MS = 1300;   // so lange steht das große X im Bild
  const REVEAL_MS = 750;    // Abstand beim Aufdecken der restlichen Antworten
  const MAX_ANSWER = 40;    // Zeichen beim Herdentrieb

  const MODES = [
    ['duell', 'Familienduell', 'Die häufigsten Antworten finden, drei Fehler, dann wird geklaut'],
    ['herde', 'Herdentrieb', 'Alle schreiben auf, was die anderen wohl auch schreiben']
  ];
  const TURNS = [1, 2, 3, 4];
  const ROUNDS = [5, 8, 10, 15];
  const TIMES = [[0, 'Ohne'], [30, '30 Sekunden'], [60, '1 Minute'], [90, '1½ Minuten']];
  const DOUBLE = [[true, 'Doppelte Punkte'], [false, 'Zählt normal']];

  // ==================== TAFELN & FRAGEN ====================
  const number = value => value.toLocaleString('de-DE', { maximumFractionDigits: 2 });

  function toBoard(group, board) {
    const points = Antworten.share(board.answers.map(a => a[1]));
    const source = board.source || `Wikipedia, „${board.wiki}“`;
    const note = board.note ? `${board.note[0].toUpperCase()}${board.note.slice(1)}. ` : '';
    return {
      id: `${group.id}:${board.question}`, topic: group.name, question: board.question,
      traps: board.traps || [],
      source: `${note}Quelle: ${source}`,
      answers: board.answers.map(([text, value, forms = []], i) => ({
        text, value: `${number(value)} ${board.unit}`, points: points[i],
        forms: [text, ...(board.bank ? forms.slice(1) : forms)]   // bei der Weltbank steht vorn der Ländercode
      }))
    };
  }

  function boardsFor(topics) {
    const list = FAMILIENDUELL_TAFELN.filter(g => topics.includes(g.id)).flatMap(g => g.boards.map(b => toBoard(g, b)));
    return topics.includes(OWN) ? [...list, ...Umfragen.boards()] : list;
  }

  const ownQuestions = () => store.get(KEY.ownQuestions, '').split('\n').map(s => s.trim()).filter(Boolean);

  function questionsFor(topics) {
    const list = FAMILIENDUELL_FRAGEN.filter(g => topics.includes(g.id))
      .flatMap(g => g.questions.map(text => ({ id: `${g.id}:${text}`, topic: g.name, text })));
    return topics.includes(OWN) ? [...list, ...ownQuestions().map(text => ({ id: `${OWN}:${text}`, topic: 'Eigene Fragen', text }))] : list;
  }

  // ==================== EINSTELLUNGEN & STARTANSICHT ====================
  const settings = Object.assign({
    mode: 'duell',
    topics: { duell: FAMILIENDUELL_TAFELN.map(g => g.id), herde: FAMILIENDUELL_FRAGEN.map(g => g.id) },
    turns: 2, rounds: 8, seconds: 60, doubleLast: true, tips: 'zettel',
    answersOnPhone: true      // Handy als Steuerung: alle Antworten zeigen oder selbst mitraten
  }, store.get(KEY.settings, {}));

  const teamSetup = Basis.createTeamSetup($('team-setup'));
  const teamCount = () => teamSetup.getTeams().length;
  const phoneSetting = TeamHandys.createSetting($('tips-choices'), $('tips-info'), settings, change);

  function change(update) {
    update();
    store.set(KEY.settings, settings);
    renderStart();
  }

  function renderChoices(container, options, isOn, onPick) {
    Basis.renderChoices(container, options, isOn, value => change(() => onPick(value)));
  }

  // Rundenzahl im Familienduell: Alle beginnen gleich oft, und keine Tafel kommt zweimal.
  function plannedRounds(teams, available) {
    const cycles = Math.min(settings.turns, Math.floor(available / teams));
    return cycles ? cycles * teams : available;
  }

  function topicInfo(count, teams) {
    if (settings.mode === 'herde') {
      if (teams < MIN_HERD) return `Für den Herdentrieb braucht ihr mindestens ${MIN_HERD} Teams.`;
      return count === 0 ? 'Bitte mindestens ein Thema auswählen.' : `${count} Fragen ausgewählt.`;
    }
    if (count === 0) return 'Bitte mindestens ein Thema auswählen.';
    const rounds = plannedRounds(teams, count);
    const boards = count === 1 ? '1 Tafel ausgewählt' : `${count} Tafeln ausgewählt`;
    return rounds < teams * settings.turns ? `${boards}, das reicht für ${rounds === 1 ? '1 Runde' : `${rounds} Runden`}.` : `${boards}.`;
  }

  function renderStart() {
    const herd = settings.mode === 'herde';
    const teams = teamCount();
    Basis.renderModes($('mode-choices'), MODES, settings.mode, mode => change(() => { settings.mode = mode; }));

    const groups = (herd ? FAMILIENDUELL_FRAGEN : FAMILIENDUELL_TAFELN).map(g => [g.id, g.name]);
    if (herd ? ownQuestions().length : Umfragen.boards().length) groups.push([OWN, herd ? 'Eigene Fragen' : 'Eigene Umfragen']);
    const chosen = settings.topics[settings.mode];
    renderChoices($('topic-choices'), groups, id => chosen.includes(id), id => toggleTopic(settings.mode, id));

    $('round-title').textContent = herd ? 'Runden' : 'Jedes Team beginnt';
    if (herd) renderChoices($('round-choices'), ROUNDS.map(n => [n, n]), n => n === settings.rounds, n => { settings.rounds = n; });
    else renderChoices($('round-choices'), TURNS.map(n => [n, `${n}-mal`]), n => n === settings.turns, n => { settings.turns = n; });
    renderChoices($('time-choices'), TIMES, s => s === settings.seconds, s => { settings.seconds = s; });
    phoneSetting.render();
    $('double-title').textContent = herd ? 'Letzte Runde' : 'Letzter Durchgang';
    renderChoices($('double-choices'), DOUBLE, d => d === settings.doubleLast, d => { settings.doubleLast = d; });

    $('own-details').hidden = $('time-section').hidden = $('tips-section').hidden = $('rules-herde').hidden = !herd;
    $('survey-section').hidden = $('rules-duell').hidden = herd;
    const ready = Umfragen.boards().length;
    $('survey-info').textContent = Umfragen.size ? `${Umfragen.size === 1 ? '1 Frage' : `${Umfragen.size} Fragen`} angelegt, ${ready} davon spielbar.` : '';

    const count = (herd ? questionsFor : boardsFor)(chosen).length;
    $('topic-info').textContent = topicInfo(count, teams);
    $('btn-start').disabled = count === 0 || (herd && teams < MIN_HERD);

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved);
    $('btn-resume').hidden = !open;
    if (open) $('btn-resume').textContent = `Runde ${saved.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  function toggleTopic(mode, id, on = !settings.topics[mode].includes(id)) {
    const others = settings.topics[mode].filter(t => t !== id);
    settings.topics[mode] = on ? [...others, id] : others;
  }

  // Kommen die ersten eigenen Inhalte dazu, sind sie gleich ausgewählt, gelöschte nicht mehr.
  function syncOwn(mode, had, has) {
    change(() => { if (had !== has) toggleTopic(mode, OWN, has); });
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let notice = '';            // Meldung zur letzten Eingabe
  let revealing = false;      // Die restlichen Antworten klappen gerade auf
  let selected = null;        // Herdentrieb: angeklickte Gruppe
  let joinOpen = false;       // Herdentrieb: QR-Code für die Handys der Teams ist mitten im Spiel eingeblendet
  let fromHost = null;        // Anzeige am Fernseher: { url, counts, given } vom Gerät der Spielleitung
  let shownOpen = new Set();  // Diese Felder waren beim letzten Zeichnen schon offen
  const history = Basis.createHistory();
  const sequence = Basis.createSequence();

  function isRunning(s) {
    return Boolean(s && Array.isArray(s.teams) && (s.board || s.question) && s.phase !== 'ende');
  }

  const persist = () => store.set(KEY.game, state);
  const isLast = () => state.round >= state.rounds;
  const teamName = i => state.teams[i].name;
  const untouched = () => state.phase === 'spielen' && !state.open.length && !state.wrong;

  function isDouble() {
    if (!state.doubleLast) return false;
    if (state.mode === 'herde') return isLast();
    return state.rounds > state.teams.length && state.round > state.rounds - state.teams.length;
  }
  const factor = () => (isDouble() ? 2 : 1);
  const pot = () => factor() * state.open.reduce((sum, i) => sum + state.board.answers[i].points, 0);

  function setupRound() {
    notice = '';
    selected = null;
    revealing = joinOpen = false;
    if (state.mode === 'duell') {
      state.board = Basis.drawUnused(boardsFor(state.topics), b => b.id, KEY.usedBoards, state.board && state.board.id);
      state.phase = 'spielen';
      state.playing = (state.round - 1) % state.teams.length;
      state.open = [];
      state.late = [];       // erst nach der Punktvergabe aufgedeckt
      state.wrong = 0;
      state.waiting = [];    // Teams, die noch klauen dürfen
      state.gain = null;
    } else {
      state.question = Basis.drawUnused(questionsFor(state.topics), q => q.id, KEY.usedQuestions, state.question && state.question.id);
      state.phase = 'frage';
      state.answers = {};
      state.sent = {};       // Teams, deren Antwort vom eigenen Handy kam
      state.groups = [];
      state.gains = null;
      timer.reset(state.seconds);
    }
  }

  function newGame() {
    sequence.cancel();
    clearStrike();
    history.clear();
    const { mode, seconds, doubleLast } = settings;
    const topics = [...settings.topics[mode]];
    const teams = teamSetup.getTeams();
    const rounds = mode === 'duell'
      ? plannedRounds(teams.length, boardsFor(topics).length)
      : Math.min(settings.rounds, questionsFor(topics).length);
    state = {
      mode, topics, teams, round: 1, rounds, seconds, doubleLast, board: null, question: null,
      game: Date.now(), handys: mode === 'herde' && phoneSetting.active
    };
    setupRound();
    if (state.handys) {
      phones.open();
      if (state.teams.some((_, i) => !phones.count(i))) state.phase = 'verbinden';
    }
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
    // Kennt niemand mehr den alten QR-Code, erscheint gleich ein neuer.
    if (state.handys) joinOpen = !phones.open() && state.phase !== 'verbinden';
    show('game');
  }

  function undo() {
    if (!history.size) return;
    sequence.cancel();
    clearStrike();
    const before = state.round;
    const { answers, sent } = state;
    const key = state.handys && questionKey();
    state = history.pop();
    // Antworten vom Handy gehören dem Team: Bei derselben Frage bleiben sie, das Handy schickt sie nicht noch einmal.
    if (key && state.handys && key === questionKey()) {
      for (const i of Object.keys(sent)) {
        state.sent[i] = true;
        state.answers[i] = answers[i];
      }
    }
    notice = '';
    selected = null;
    revealing = joinOpen = false;
    if (state.round !== before) timer.reset(state.seconds);
    persist();
    show('game');
  }

  // Jeder Schritt lässt sich zurücknehmen: Stand merken, ändern, sichern, zeichnen
  function act(update, sound = 'weiter') {
    history.push(state);
    notice = '';
    selected = null;
    joinOpen = false;
    update();
    persist();
    if (sound) play(sound);
    render();
  }

  function nextRound() {
    if (isLast()) {
      history.push(state);
      state.phase = 'ende';
      persist();
      play('ende');
      show('end');
      return;
    }
    act(() => {
      state.round++;
      setupRound();
    });
  }

  function adjustScore(team, delta) {
    act(() => { state.teams[team].score += delta; }, null);
  }

  // ==================== FAMILIENDUELL ====================
  const guessing = () => state.mode === 'duell' && (state.phase === 'spielen' || state.phase === 'klauen');

  function award(team, stolen) {
    state.gain = { team, points: pot(), stolen };
    state.teams[team].score += state.gain.points;
    state.phase = 'fertig';
  }

  function openAnswer(i) {
    const { answers } = state.board;
    if (revealing || !answers[i] || state.open.includes(i) || state.late.includes(i)) return;
    if (state.phase === 'fertig') {
      act(() => { state.late.push(i); }, 'aufdecken');
      return;
    }
    const stealing = state.phase === 'klauen';
    const complete = state.open.length + 1 === answers.length;
    act(() => {
      state.open.push(i);
      if (stealing) award(state.waiting[0], true);
      else if (complete) award(state.playing, false);
    }, stealing || complete ? 'volltreffer' : 'aufdecken');
  }

  function miss(text = '') {
    if (!guessing()) return;
    const crosses = state.phase === 'spielen' ? state.wrong + 1 : 1;
    act(() => {
      if (state.phase === 'spielen') {
        state.wrong++;
        if (state.wrong === STRIKES) {
          const n = state.teams.length;
          state.phase = 'klauen';
          state.waiting = Array.from({ length: n - 1 }, (_, k) => (state.playing + 1 + k) % n);
        }
      } else {
        state.waiting.shift();
        if (!state.waiting.length) award(state.playing, false);
      }
      if (text) notice = `„${text}“ steht nicht auf der Tafel.`;
    }, 'falsch');
    flashStrike(crosses);
  }

  // Eingetippte Antwort prüfen. Kurzbefehle: Nummer des Feldes oder x für einen Fehler
  function submit(text) {
    const answer = text.trim();
    if (!answer || !guessing()) return;
    const { answers, traps } = state.board;
    let hit = Antworten.find(answer, answers.map(a => a.forms), traps);
    if (hit < 0 && /^[1-8]$/.test(answer) && answers[answer - 1]) hit = answer - 1;
    if (hit === Antworten.NONE) miss(/^x$/i.test(answer) ? '' : answer);
    else if (hit === Antworten.UNCLEAR || state.open.includes(hit)) {
      notice = hit === Antworten.UNCLEAR ? `„${answer}“ ist nicht eindeutig, bitte genauer.` : `„${answers[hit].text}“ steht schon da.`;
      render();
    } else openAnswer(hit);
  }

  function revealRest() {
    const rest = state.board.answers.map((_, i) => i).filter(i => !state.open.includes(i) && !state.late.includes(i)).reverse();
    history.push(state);
    revealing = true;
    sequence.run(rest.map((answer, k) => [k * REVEAL_MS, () => {
      state.late.push(answer);
      if (k === rest.length - 1) revealing = false;
      persist();
      play('aufdecken');
      render();
    }]));
    render();
  }

  // Vor der ersten Antwort lässt sich das spielende Team ändern, z. B. nach einem Buzzer-Duell.
  function pickTeam(i) {
    act(() => {
      if (state.phase === 'spielen') state.playing = i;
      else state.waiting = [i, ...state.waiting.filter(t => t !== i)];
    });
  }

  let strikeTimer = null;
  function clearStrike() {
    clearTimeout(strikeTimer);
    $('strike').replaceChildren();
  }

  function cross() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'cross');
    for (const [color, width] of [['#fff6e2', 26], ['#e8343c', 17]]) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M17 17L83 83M83 17L17 83');
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', width);
      svg.append(path);
    }
    return svg;
  }

  function flashStrike(count) {
    clearStrike();
    Fernseher.cue('strike', count);
    $('strike').replaceChildren(...Array.from({ length: count }, cross));
    strikeTimer = setTimeout(clearStrike, STRIKE_MS);
  }

  // ==================== HERDENTRIEB ====================
  const written = () => Object.entries(state.answers).map(([team, text]) => ({ team: Number(team), text: text.trim() })).filter(a => a.text);
  const bySize = groups => groups.sort((a, b) => b.members.length - a.members.length);

  function goTo(phase) {
    if (timer.running) timer.toggle();
    act(() => { state.phase = phase; });
    const field = document.querySelector('.tip-input');
    if (phase === 'antworten' && field) field.focus();
  }

  function showGroups() {
    if (timer.running) timer.toggle();
    act(() => {
      state.phase = 'gruppen';
      state.groups = [];
      for (const answer of written()) {
        const match = state.groups.find(g => g.members.some(m => Antworten.same(m.text, answer.text)));
        if (match) match.members.push(answer);
        else state.groups.push({ members: [answer] });
      }
      bySize(state.groups);
    });
  }

  function groupClicked(i) {
    if (state.phase !== 'gruppen') return;
    if (selected === null || selected === i) {
      selected = selected === i ? null : i;
      render();
      return;
    }
    const into = selected;
    act(() => {
      state.groups[into].members.push(...state.groups[i].members);
      state.groups.splice(i, 1);
      bySize(state.groups);
    });
  }

  function splitGroup(i) {
    act(() => {
      const [group] = state.groups.splice(i, 1);
      state.groups.push(...group.members.map(m => ({ members: [m] })));
      bySize(state.groups);
    });
  }

  function scoreGroups() {
    act(() => {
      state.gains = state.teams.map(() => 0);
      for (const { members } of state.groups) {
        if (members.length > 1) members.forEach(m => { state.gains[m.team] = members.length * factor(); });
      }
      state.teams.forEach((team, i) => { team.score += state.gains[i]; });
      state.phase = 'fertig';
    }, state.groups.some(g => g.members.length > 1) ? 'gut' : 'daneben');
  }

  // ==================== HANDYS DER TEAMS (HERDENTRIEB) ====================
  const phones = TeamHandys.createHost({ page: 'familienduell/team.html', view: teamView, onTip: receiveAnswer, onChange: refreshAnswers });
  const phoneCount = i => (fromHost ? fromHost.counts[i] : phones.count(i));
  const hasAnswer = i => (fromHost ? fromHost.given[i] : Boolean((state.answers[i] || '').trim()));
  const allAnswered = () => state.teams.every((_, i) => hasAnswer(i));
  const questionKey = () => `${state.game}:${state.round}:${state.question.id}`;
  // Solange Antworten noch geheim sind, stehen sie weder am Fernseher noch auf fremden Handys.
  const isSecret = () => state.handys && ['verbinden', 'frage', 'antworten'].includes(state.phase);

  function receiveAnswer(team, key, text) {
    if (!state || !state.handys || $('view-game').hidden || !state.teams[team] || key !== questionKey()) return false;
    if (state.phase !== 'frage' && state.phase !== 'antworten') return false;
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_ANSWER) return false;
    state.answers[team] = text;
    state.sent[team] = true;
    persist();
    play('weiter');
    refreshAnswers();
    return true;
  }

  function refreshAnswers() {
    if (!state || !state.handys || $('view-game').hidden) return;
    TeamHandys.refreshCards($('scoreboard'), herdControls);
    $('announce-text').textContent = announcement()[1];
    updatePrimary();
    sync();
  }

  function sync() {
    Fernseher.push();
    phones.push();
  }

  // Was die Handys der Teams sehen; fremde Antworten erst, wenn die Punkte vergeben sind
  function teamView() {
    if (!state) return { phase: 'pause', teams: [] };
    if (!state.handys) return { phase: 'aus', teams: [] };
    const teams = state.teams.map(({ name, color, score }, i) => ({ name, color, score, phones: phones.count(i) }));
    if (!$('view-end').hidden) return { phase: 'ende', teams };
    if ($('view-game').hidden) return { phase: 'pause', teams };
    if (state.phase === 'verbinden') return { phase: 'verbinden', teams };
    const next = {
      phase: state.phase, teams, key: questionKey(), round: state.round, rounds: state.rounds, topic: state.question.topic,
      title: state.question.text, given: teams.map((_, i) => hasAnswer(i)), seconds: state.seconds, timer: timer.save()
    };
    if (state.phase === 'fertig') {
      const matesOf = i => (state.groups.find(g => g.members.some(m => m.team === i)) || { members: [] }).members.filter(m => m.team !== i);
      next.result = {
        title: state.question.text, gains: state.gains,
        answers: teams.map((_, i) => (state.answers[i] || '').trim()),
        herds: teams.map((_, i) => matesOf(i).map(m => teamName(m.team)))
      };
    }
    return next;
  }

  // ==================== WEITER ====================
  const restHidden = () => state.open.length + state.late.length < state.board.answers.length;

  // Der Hauptknopf der aktuellen Phase: [Beschriftung, Funktion, gesperrt]
  function nextStep() {
    const further = isLast() ? 'Zur Siegerehrung' : 'Nächste Runde';
    if (state.mode === 'duell') {
      if (state.phase !== 'fertig') return null;
      return restHidden() || revealing ? ['Restliche Antworten zeigen', revealRest, revealing] : [further, nextRound, false];
    }
    switch (state.phase) {
      case 'verbinden': return ['Los geht’s', () => goTo('frage'), false];
      case 'frage': return [!state.handys ? 'Zettel hoch!' : allAnswered() ? 'Antworten vergleichen' : 'Fehlende Antworten eintragen',
        () => (state.handys && allAnswered() ? showGroups() : goTo('antworten')), false];
      case 'antworten': return ['Antworten vergleichen', showGroups, written().length < 2];
      case 'gruppen': return ['Punkte vergeben', scoreGroups, false];
      default: return [further, nextRound, false];
    }
  }

  function primary() {
    const next = nextStep();
    if (next) {
      if (!next[2]) next[1]();
    } else focusAnswer();
  }

  // ==================== ANZEIGE ====================
  const timer = Basis.createTimer(renderTimer, () => play('zeit'), () => sync());

  function renderTimer() {
    Basis.renderTimerButton(document.querySelector('.timer'), timer);
    const visible = Boolean(state && state.mode === 'herde' && state.seconds && state.phase === 'frage');
    $('prompt-clock').textContent = visible ? Basis.clockText(timer.seconds) : '';
    $('prompt-clock').classList.toggle('is-over', visible && timer.seconds === 0);
  }

  // Auf Geräten ohne Maus würde der Fokus die Bildschirmtastatur öffnen.
  function focusAnswer() {
    const input = document.querySelector('.answer-input');
    if (input && matchMedia('(pointer: fine)').matches) input.focus();
  }

  function show(view) {
    for (const name of ['start', 'survey', 'game', 'end']) $(`view-${name}`).hidden = name !== view;
    window.scrollTo(0, 0);
    if (view === 'start') renderStart();
    if (view === 'game') {
      shownOpen = new Set(state.mode === 'duell' ? [...state.open, ...state.late] : []);
      render();
    }
    if (view === 'end') Basis.renderRanking($('end-title'), $('end-list'), state.teams);
    link.push();
    sync();
  }

  function announcement() {
    if (state.phase === 'verbinden') return TeamHandys.joinText();
    if (state.mode === 'herde') {
      const double = isDouble() ? 'Letzte Runde, doppelte Punkte! ' : '';
      const herd = state.phase === 'fertig' && state.groups[0].members;
      return [state.question.text, {
        frage: double + (!state.handys ? 'Schreibt eine einzige Antwort auf.'
          : allAnswered() ? 'Alle Antworten sind da!' : 'Beratet leise und schickt eine einzige Antwort vom Handy ab.'),
        antworten: state.handys ? 'Wer noch nichts geschickt hat, sagt die Antwort jetzt der Spielleitung.'
          : 'Die Spielleitung trägt die Antworten ein, wer keine hat, bleibt leer.',
        gruppen: Fernseher.isDisplay ? 'Was dasselbe meint, kommt zusammen.'
          : selected === null ? 'Meinen zwei Karten dasselbe? Nacheinander anklicken legt sie zusammen.'
          : 'Jetzt die Karte anklicken, die dasselbe meint.',
        fertig: herd && herd.length > 1 ? `Die größte Herde: ${Basis.listNames(herd.map(m => teamName(m.team)))}.` : 'Lauter Einzelgänger, diesmal gibt es keine Punkte.'
      }[state.phase]];
    }
    const said = notice ? `${notice} ` : '';
    let text;
    if (state.phase === 'spielen') text = `${said}Am Zug: ${teamName(state.playing)}`;
    else if (state.phase === 'klauen') text = `${said}Klauen mit einem einzigen Tipp: ${teamName(state.waiting[0])}`;
    else {
      const { team, points, stolen } = state.gain;
      const amount = points === 1 ? '1 Punkt' : `${points} Punkte`;
      text = said + (points === 0 ? 'Diesmal gibt es keine Punkte.'
        : `${stolen ? 'Geklaut! ' : ''}${amount} für ${teamName(team)}!`);
    }
    return [state.board.question, text];
  }

  // Auf dem Handy als Steuerung stehen die Antworten schon da, zu sehen sind sie nur dort.
  const answersShown = () => Fernseher.isRemote && settings.answersOnPhone;

  function secretFlap(a, i) {
    const also = a.forms.slice(1);
    return [
      el('span', { class: 'flap-text' }, a.text, also.length ? el('small', {}, `auch: ${also.join(', ')}`) : null),
      el('span', { class: 'flap-points' }, String(a.points))];
  }

  function renderFlaps() {
    const { answers } = state.board;
    const visible = new Set([...state.open, ...state.late]);
    $('flaps').style.setProperty('--rows', answers.length > 4 ? Math.ceil(answers.length / 2) : answers.length);
    $('flaps').replaceChildren(...answers.map((a, i) => {
      if (!visible.has(i)) {
        return el('button', { class: 'flap' + (answersShown() ? ' is-secret' : ''), 'aria-label': `Antwort ${i + 1} aufdecken`, disabled: revealing, onclick: () => openAnswer(i) },
          ...(answersShown() ? secretFlap(a, i) : [el('span', { class: 'flap-number' }, String(i + 1))]));
      }
      const classes = ['flap', 'is-open', state.late.includes(i) && 'is-late', !shownOpen.has(i) && 'is-new'];
      return el('div', { class: classes.filter(Boolean).join(' ') },
        el('span', { class: 'flap-text' + (a.text.length > 18 ? ' is-long' : '') }, a.text),
        el('span', { class: 'flap-value' }, a.value),
        el('span', { class: 'flap-points' }, String(a.points)));
    }));
    shownOpen = visible;

    $('lamps').replaceChildren(...Array.from({ length: STRIKES }, (_, i) => el('span', { class: 'lamp' + (i < state.wrong ? ' is-on' : '') })));
    $('lamps').setAttribute('aria-label', `${state.wrong} von ${STRIKES} Fehlern`);
    $('pot').textContent = state.gain ? state.gain.points : pot();
    $('pot-note').textContent = isDouble() ? 'Doppelte Punkte' : '';
    $('source').textContent = state.phase === 'fertig' && !restHidden() ? state.board.source : '';
  }

  function renderHerd() {
    const joining = state.phase === 'verbinden' || joinOpen;
    const cards = !joining && (state.phase === 'gruppen' || state.phase === 'fertig');
    $('join').hidden = !joining;
    $('prompt').hidden = joining || cards;
    $('herd').hidden = !cards;
    if (joining) TeamHandys.renderQr($('join'), fromHost ? fromHost.url : phones.url);
    $('prompt-text').textContent = state.phase !== 'antworten' ? 'Was schreiben die anderen wohl auch?' : state.handys ? 'Wer fehlt noch?' : 'Zettel hoch!';
    if (!cards) return;
    $('herd').replaceChildren(...state.groups.map(({ members }, i) => {
      // Schreibweisen derselben Antwort erscheinen nur einmal, zusammengelegte nebeneinander
      const texts = members.map(m => m.text).filter((text, k, all) => !all.slice(0, k).some(t => Antworten.same(t, text))).join(' / ');
      const gain = state.phase === 'fertig' && members.length > 1 ? members.length * factor() : 0;
      const classes = ['group', members.length === 1 && 'is-alone', texts.length > 20 && 'is-long', selected === i && 'is-selected'];
      return el('div', {
        class: classes.filter(Boolean).join(' '), role: 'button', tabindex: state.phase === 'gruppen' ? 0 : null,
        onclick: () => groupClicked(i)
      },
        el('div', { class: 'group-text' }, texts),
        el('div', { class: 'group-teams' }, ...members.map(m => el('span', { class: 'chip', vars: { '--team': state.teams[m.team].color } }, teamName(m.team)))),
        gain ? el('span', { class: 'group-gain' }, `+${gain}`) : null);
    }));
  }

  // Hauptknopf anpassen, ohne ihn neu zu erzeugen: Er könnte gerade gedrückt werden.
  function updatePrimary() {
    const [label, , disabled] = nextStep();
    $('btn-primary').textContent = label;
    $('btn-primary').disabled = disabled;
  }

  function renderActions() {
    const buttons = [];
    const button = (label, onclick, extra = '') => el('button', { class: `btn btn-big ${extra}`, onclick }, label);
    if (guessing()) {
      const input = el('input', { class: 'answer-input', type: 'text', maxlength: 60, autocomplete: 'off', spellcheck: 'false', placeholder: 'Antwort eintippen', 'aria-label': 'Genannte Antwort' });
      if (untouched()) buttons.push(button('Andere Frage', () => act(setupRound)));
      if (Fernseher.isRemote) {
        buttons.push(button(settings.answersOnPhone ? 'Antworten verdecken' : 'Antworten zeigen', () => {
          settings.answersOnPhone = !settings.answersOnPhone;
          store.set(KEY.settings, settings);
          render();
        }));
      }
      if (!answersShown()) buttons.push(
        el('form', { class: 'answer-form', onsubmit: e => { e.preventDefault(); submit(input.value); } }, input, el('button', { class: 'btn btn-main btn-big' }, 'Prüfen')));
      buttons.push(button('Falsch', () => miss(), 'btn-cross'));
    } else {
      if (state.phase === 'frage') {
        buttons.push(button('Andere Frage', () => act(setupRound)));
        if (state.seconds) buttons.push(button('', () => timer.toggle(), 'timer'));
      }
      if (state.phase === 'antworten' || state.phase === 'gruppen') buttons.push(el('button', { class: 'btn btn-big', disabled: history.size === 0, onclick: undo }, 'Zurück'));
      if (selected !== null && state.groups[selected].members.length > 1) buttons.push(button('Karte trennen', () => splitGroup(selected)));
      const [label, step, disabled] = nextStep();
      buttons.push(el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', disabled, onclick: step }, label));
    }
    $('actions').replaceChildren(...buttons);
    renderTimer();
    focusAnswer();
  }

  // Auf jeder Karte steht, wer spielt und wer klaut; anklicken wechselt das Team.
  function roleButton(i) {
    const stealing = state.phase === 'klauen';
    const on = state.phase !== 'fertig' && i === (stealing ? state.waiting[0] : state.playing);
    const allowed = stealing ? state.waiting.includes(i) : untouched();
    return el('div', { class: 'bets' }, el('button', {
      class: 'bet', disabled: !allowed || on, 'aria-pressed': String(on), onclick: () => pickTeam(i)
    }, stealing && i !== state.playing ? 'klaut' : 'spielt'));
  }

  function tipField(i) {
    const input = el('input', { class: 'tip-input', type: 'text', maxlength: MAX_ANSWER, autocomplete: 'off', placeholder: 'Antwort', 'aria-label': `Antwort von ${teamName(i)}` });
    input.value = state.answers[i] || '';
    input.addEventListener('input', () => {
      state.answers[i] = input.value;
      persist();
      sync();
      updatePrimary();
    });
    return el('div', { class: 'tip' }, input);
  }

  // Eigene Handys: Die Spielleitung trägt nur für Teams ohne Handy ein, und das nur, wo es niemand sieht.
  function herdControls(i) {
    const enter = state.phase === 'antworten' || (isSecret() && state.phase === 'frage' && Fernseher.isRemote && !phoneCount(i));
    if (isSecret() && (Fernseher.isDisplay || state.sent[i] || !enter)) {
      return TeamHandys.status(phoneCount(i), { joining: state.phase === 'verbinden', ready: hasAnswer(i), given: 'Antwort ist da' });
    }
    return enter ? tipField(i) : null;
  }

  function gainOf(i) {
    if (state.phase !== 'fertig') return null;
    if (state.mode === 'herde') return state.gains[i] || null;
    return state.gain.team === i && state.gain.points ? state.gain.points : null;
  }

  function render() {
    const duel = state.mode === 'duell';
    $('view-game').dataset.mode = state.mode;
    $('view-game').dataset.phase = state.phase;
    $('round-info').textContent = `Runde ${state.round} von ${state.rounds} · ${(state.board || state.question).topic}`;
    $('btn-undo').disabled = history.size === 0;
    $('btn-secret').hidden = !duel;
    $('btn-join').hidden = !state.handys || state.phase === 'verbinden';
    $('btn-join').textContent = joinOpen ? 'QR-Code schließen' : 'QR-Code für Teams';

    const [title, text] = announcement();
    $('announce-title').textContent = title;
    $('announce-text').textContent = text;

    $('flaps').hidden = !duel;
    if (duel) {
      $('prompt').hidden = $('herd').hidden = $('join').hidden = true;
      renderFlaps();
    } else renderHerd();
    Basis.renderScoreboard($('scoreboard'), state.teams, {
      active: guessing() ? (state.phase === 'klauen' ? state.waiting[0] : state.playing) : -1,
      delta: gainOf,
      extra: duel ? roleButton : herdControls,
      onAdjust: adjustScore
    });
    renderActions();
    renderSecretButton();
    link.push();
    sync();
  }

  // ==================== FERNSEHER ====================
  function tvSnapshot() {
    if ($('view-game').hidden && $('view-end').hidden) return { view: 'start' };
    const { topics, ...shared } = state;
    if (isSecret()) shared.answers = {};
    const handys = state.handys ? {
      url: phones.url, counts: state.teams.map((_, i) => phones.count(i)), given: state.teams.map((_, i) => hasAnswer(i))
    } : null;
    return { view: $('view-end').hidden ? 'game' : 'end', notice, revealing, selected, joinOpen, handys, timer: timer.save(), state: shared };
  }

  function showOnTv(next) {
    ({ state, notice, revealing, selected, joinOpen, handys: fromHost } = next);
    timer.load(next.timer);
    if (next.view === 'game' && !$('view-game').hidden) render();
    else show(next.view);
  }

  // ==================== LAPTOP-FENSTER ====================
  function secretState() {
    if (!isRunning(state) || $('view-game').hidden || state.mode !== 'duell') return null;
    const next = nextStep();
    const active = guessing() ? state.teams[state.phase === 'klauen' ? state.waiting[0] : state.playing] : null;
    return {
      round: state.round, question: state.board.question, text: announcement()[1], source: state.board.source,
      color: active ? active.color : null, guessing: guessing(), wrong: state.wrong, canUndo: history.size > 0,
      next: next && { label: next[0], disabled: next[2] },
      answers: state.board.answers.map((a, i) => ({
        text: a.text, value: a.value, points: a.points, also: a.forms.slice(1), open: state.open.includes(i) || state.late.includes(i)
      }))
    };
  }

  function secretAction({ type, index }) {
    if (!secretState()) return;
    if (type === 'open') openAnswer(index);
    else if (type === 'miss') miss();
    else if (type === 'undo') undo();
    else if (type === 'next' && nextStep()) primary();
  }

  function renderSecretButton() {
    $('btn-secret').textContent = link.connected ? 'Laptop-Fenster verbunden' : 'Laptop-Fenster';
    $('btn-secret').classList.toggle('is-connected', link.connected);
  }

  const link = Basis.createHostLink(CHANNEL, secretState, renderSecretButton, secretAction);

  function openSecretWindow() {
    if (!link.open('geheim.html', 'width=980,height=760')) {
      $('announce-text').textContent = 'Der Browser hat das Laptop-Fenster verhindert. Bitte Pop-ups für diese Seite erlauben.';
    }
  }

  // ==================== EREIGNISSE ====================
  function openMenu() {
    sequence.cancel();
    clearStrike();
    revealing = false;
    if (timer.running) timer.toggle();
    show('start');
  }

  function openSurveys() {
    const had = Umfragen.boards().length > 0;
    show('survey');
    Umfragen.open(() => {
      show('start');
      syncOwn('duell', had, Umfragen.boards().length > 0);
    });
  }

  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-undo').addEventListener('click', undo);
  $('btn-join').addEventListener('click', () => { joinOpen = !joinOpen; render(); });
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-secret').addEventListener('click', openSecretWindow);
  $('btn-survey').addEventListener('click', openSurveys);
  $('btn-again').addEventListener('click', newGame);
  $('btn-end-undo').addEventListener('click', undo);
  $('btn-end-menu').addEventListener('click', () => show('start'));
  $('team-setup').addEventListener('click', renderStart);

  $('own-questions').value = store.get(KEY.ownQuestions, '');
  $('own-questions').addEventListener('input', e => {
    const had = ownQuestions().length > 0;
    store.set(KEY.ownQuestions, e.target.value);
    syncOwn('herde', had, ownQuestions().length > 0);
  });

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      if (e.target.classList.contains('answer-input')) return true;   // das Formular prüft die Antwort
      if (e.target.classList.contains('tip-input')) return Basis.nextTipField(e.target);
      if (e.target.classList.contains('group') && (e.key === 'Enter' || e.key === ' ')) {
        e.target.click();
        return true;
      }
      if (e.repeat) return false;
      const key = e.key.toLowerCase();
      if (state.mode === 'duell' && /^[1-8]$/.test(key)) {
        openAnswer(key - 1);
        return true;
      }
      if (key === 'x' && guessing()) {
        miss();
        return true;
      }
      if (key === 't' && state.phase === 'frage' && state.seconds) {
        timer.toggle();
        return true;
      }
      return false;
    }
  });
  // Im leeren Antwortfeld nimmt Strg+Z den letzten Schritt zurück.
  document.addEventListener('keydown', e => {
    if (!e.target.matches('.answer-input') || e.target.value || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
    e.preventDefault();
    undo();
  });
  window.addEventListener('pagehide', () => { if (state) persist(); });

  Basis.bindTools();
  Fernseher.connect('familienduell', {
    snapshot: tvSnapshot, show: showOnTv,
    onCue: (name, value) => { if (name === 'strike') flashStrike(value); },
    onChange: () => { if (!$('view-game').hidden) render(); }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('familienduell') && isRunning(store.get(KEY.game))) resume();
    else show('start');
  }
})();
