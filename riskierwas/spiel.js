/*
 * Riskier was! – Ablauf einer Frage (state.phase):
 *   spielen  reihum deckt ein Team Antworten auf und sichert seine Punkte, oder es verliert sie
 *   fertig   alles ist aufgedeckt, die Anmerkungen lassen sich in Ruhe lesen
 * Was ein Zug bewirkt, steht in regeln.js. Mit „Erst markieren“ (state.careful) braucht jede Antwort zwei Klicks.
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = { settings: 'riskierwas.einstellungen', game: 'riskierwas.stand', used: 'riskierwas.benutzt' };
  const REST_MS = 500;       // so lange bleibt die Leertaste nach einem Zug ohne Wirkung, gegen doppeltes Drücken

  // ==================== EINSTELLUNGEN ====================
  const AGES = [[10, 'Leicht'], [13, 'Mittel'], [16, 'Schwer']];
  const ROUNDS = [3, 5, 8, 10, 15, 20];
  const CAREFUL = [[false, 'Sofort'], [true, 'Erst markieren']];
  const DECAYS = [[0, 'Ohne'], [5, 'Alle 5 s'], [10, 'Alle 10 s'], [20, 'Alle 20 s'], [30, 'Alle 30 s']];
  const TOPICS = [...RISKIERWAS_FAECHER, [Katalog.OWN, 'Eigene']];

  const settings = Object.assign(
    { ages: AGES.map(([age]) => age), topics: TOPICS.map(([id]) => id), rounds: 8, careful: false, decay: 0 },
    store.get(KEY.settings, {}));

  const points = n => (n === 1 ? '1 Punkt' : `${n} Punkte`);
  const questions = n => (n === 1 ? '1 Frage' : `${n} Fragen`);

  // ==================== STARTANSICHT ====================
  const teamSetup = Basis.createTeamSetup($('team-setup'));

  function renderChoices(container, options, isOn, onPick) {
    Basis.renderChoices(container, options, isOn, value => {
      onPick(value);
      store.set(KEY.settings, settings);
      renderStart();
    });
  }

  function toggle(list, value) {
    settings[list] = settings[list].includes(value) ? settings[list].filter(v => v !== value) : [...settings[list], value];
  }

  function renderStart() {
    const topics = TOPICS.filter(([id]) => id !== Katalog.OWN || Katalog.hasOwn);
    renderChoices($('age-choices'), AGES, age => settings.ages.includes(age), age => toggle('ages', age));
    renderChoices($('topic-choices'), topics, id => settings.topics.includes(id), id => toggle('topics', id));
    renderChoices($('round-choices'), ROUNDS.map(n => [n, n]), n => n === settings.rounds, n => { settings.rounds = n; });
    renderChoices($('careful-choices'), CAREFUL, on => on === settings.careful, on => { settings.careful = on; });
    renderChoices($('decay-choices'), DECAYS, s => s === settings.decay, s => { settings.decay = s; });

    const count = Katalog.questionsFor(settings.ages, settings.topics).length;
    $('topic-info').textContent = count === 0 ? 'Bitte mindestens eine Schwierigkeit und ein Fach auswählen.'
      : `${questions(count)} ausgewählt${count < settings.rounds ? `, das reicht nur für ${count === 1 ? 'eine Runde' : `${count} Runden`}` : ''}. Leicht passt etwa ab 10 Jahren, mittel ab 13, schwer ab 16.`;
    $('careful-info').textContent = settings.careful ? 'Der erste Klick markiert eine Antwort, erst der zweite deckt sie auf. Gut für die Spannung.' : 'Ein Klick deckt die Antwort auf.';
    $('decay-info').textContent = settings.decay ? 'Wer zögert, bekommt für die nächste richtige Antwort jedes Mal ein Zehntel weniger.' : 'Alle dürfen sich so lange beraten, wie sie wollen.';
    const off = Katalog.all().filter(q => q.off).length;
    $('pool-info').textContent = `Alle Fragen ansehen, ändern oder ausschalten und eigene dazuschreiben.${off ? ` Zurzeit ${off === 1 ? 'ist 1 Frage' : `sind ${off} Fragen`} ausgeschaltet.` : ''}`;
    $('btn-start').disabled = count === 0;

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved);
    $('btn-resume').hidden = !open;
    if (open) $('btn-resume').textContent = `Frage ${saved.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // Die ersten eigenen Fragen sind gleich ausgewählt.
  function openPool() {
    const had = Katalog.hasOwn;
    show('pool');
    Fragenwerkstatt.open(() => {
      if (!had && Katalog.hasOwn && !settings.topics.includes(Katalog.OWN)) toggle('topics', Katalog.OWN);
      store.set(KEY.settings, settings);
      show('start');
    });
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let restUntil = 0;
  let leftOnTv = null;            // Anzeige am Fernseher: Zahl der verdeckten Antworten vom Gerät der Spielleitung
  let shownOpen = new Set();      // diese Antworten waren beim letzten Zeichnen schon offen
  const history = Basis.createHistory(60);

  function isRunning(s) {
    return Boolean(s && Array.isArray(s.teams) && Array.isArray(s.answers) && s.phase !== 'ende');
  }

  const persist = () => store.set(KEY.game, state);
  const isLast = () => state.round >= state.rounds;
  const untouched = () => state.phase === 'spielen' && !state.last && state.marked === null && !state.answers.some(a => a.open);
  const leftOver = () => leftOnTv || Riskier.left(state);

  function shuffled(list) {
    const mixed = [...list];
    for (let i = mixed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
    }
    return mixed;
  }

  // Im selben Spiel kommt keine Frage zweimal, auch wenn der Vorrat klein ist.
  function drawQuestion() {
    const pool = Katalog.questionsFor(state.ages, state.topics);
    const fresh = pool.filter(q => !state.seen.includes(q.id));
    const usable = fresh.length ? fresh : pool.length ? pool : Katalog.all().filter(Fragetext.isPlayable);
    return Basis.drawUnused(usable, q => q.id, KEY.used, state.question && state.question.id);
  }

  function setupQuestion() {
    const q = drawQuestion();
    state.question = { id: q.id, text: q.text, topic: TOPICS.find(([id]) => id === q.topic)[1] };
    state.seen = [...state.seen, q.id];
    state.phase = 'spielen';
    state.marked = null;
    Riskier.start(state, shuffled(q.answers));
  }

  function newGame() {
    history.clear();
    const { ages, topics, careful, decay } = settings;
    const available = Katalog.questionsFor(ages, topics).length;
    state = {
      teams: teamSetup.getTeams(), active: 0, round: 1, rounds: Math.min(settings.rounds, available),
      ages: [...ages], topics: [...topics], careful, decay, halted: false, seen: [], question: null
    };
    setupQuestion();
    startDecay();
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
    }
    startDecay();
    show('game');
  }

  function undo() {
    if (state.marked !== null) return mark(null);
    if (!history.size) return;
    state = history.pop();
    startDecay();
    persist();
    play('weiter');
    show('game');
  }

  // Jeder Zug lässt sich zurücknehmen: Stand merken, ändern, sichern, zeichnen
  function act(update, sound = 'weiter') {
    history.push({ ...state, marked: null });
    state.marked = null;
    update();
    startDecay();
    persist();
    restUntil = performance.now() + REST_MS;
    if (sound) play(sound);
    render();
  }

  // ==================== ABLAUF ====================
  function mark(index) {
    state.marked = index;
    persist();
    play('blip');
    render();
  }

  function answerClicked(index) {
    const answer = state.answers[index];
    if (state.phase !== 'spielen' || !answer || answer.open) return;
    if (state.careful && state.marked !== index) {
      mark(index);
      return;
    }
    const complete = answer.right && Riskier.left(state).right === 1;
    act(() => {
      Riskier.open(state, index);
      if (state.done) state.phase = 'fertig';
    }, complete ? 'volltreffer' : answer.right ? 'gut' : 'falsch');
  }

  const pass = () => act(() => Riskier.pass(state), state.pot ? 'aufdecken' : 'weiter');

  function solve() {
    act(() => {
      state.last = null;
      Riskier.finish(state);
      state.phase = 'fertig';
    }, 'aufdecken');
  }

  function nextQuestion() {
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
      setupQuestion();
    });
  }

  function otherQuestion() {
    act(setupQuestion);
  }

  function adjustScore(team, delta) {
    history.push(state);
    state.teams[team].score += delta;
    persist();
    render();
  }

  // Die eine Aktion, die gerade weiterführt (Knopf, Leertaste, Presenter)
  function primary() {
    if (performance.now() < restUntil) return;
    if (state.phase === 'fertig') nextQuestion();
    else if (state.marked !== null) answerClicked(state.marked);
    else pass();
  }

  // ==================== PUNKTEVERFALL ====================
  const timer = Basis.createTimer(() => {}, onDecay, Fernseher.push);

  function startDecay() {
    const on = state.decay > 0 && state.phase === 'spielen';
    timer.reset(on ? state.decay : 0);
    if (on && !state.halted) timer.toggle();
  }

  function onDecay() {
    if (Fernseher.isDisplay) return;
    Riskier.decay(state);
    startDecay();
    persist();
    render();
  }

  function toggleHalt() {
    if (!state.decay || state.phase !== 'spielen') return;
    state.halted = !state.halted;
    timer.toggle();
    persist();
    render();
  }

  // ==================== ANZEIGE ====================
  function show(view) {
    for (const name of ['start', 'pool', 'game', 'end']) $(`view-${name}`).hidden = name !== view;
    window.scrollTo(0, 0);
    if (view === 'start') renderStart();
    if (view === 'game') {
      shownOpen = new Set(state.answers.keys());
      render();
    }
    if (view === 'end') Basis.renderRanking($('end-title'), $('end-list'), state.teams);
    Fernseher.push();
  }

  // Unter der Frage: [was gerade geschah, wer dran ist, was jetzt zu tun ist]
  function announcement() {
    const { last, gain, pot } = state;
    const said = !last ? '' : last.kind === 'falsch' ? `„${last.text}“ ist falsch${last.points ? `, ${points(last.points)} sind weg` : ''}.`
      : last.kind === 'sicher' ? `${points(last.points)} gesichert.` : '';
    if (state.phase === 'fertig') {
      const won = gain ? `${points(gain.points)} für ${state.teams[gain.team].name}!` : '';
      if (!last) return [`Das sind alle Lösungen. ${won}`];
      return [last.kind === 'richtig' ? `Alle richtigen Antworten sind gefunden! ${won}`
        : `„${last.text}“ war die letzte falsche Antwort${last.points ? `, ${points(last.points)} sind weg` : ''}.`];
    }
    const team = `${state.teams[state.active].name}:`;
    if (state.marked !== null) {
      const { text } = state.answers[state.marked];
      return ['', team, `„${text}“, seid ihr sicher?${Fernseher.isDisplay ? '' : ' Noch einmal anklicken deckt auf.'}`];
    }
    if (pot) return ['', team, `${points(pot)} stehen auf dem Spiel. Weiter aufdecken oder sichern?`];
    return [said, team, `Deckt eine Antwort auf. Richtig bringt ${points(state.value)}.`];
  }

  function renderStakes() {
    const { right, wrong } = leftOver();
    const stake = (name, label, ...value) => el('div', { class: 'stake', 'data-stake': name }, el('span', {}, label), el('strong', {}, ...value));
    $('stakes').replaceChildren(
      stake('value', 'Nächste richtige', String(state.value)),
      stake('pot', 'Auf dem Spiel', String(state.pot)),
      stake('left', 'Noch verdeckt', el('span', { class: 'sign is-right', role: 'img', 'aria-label': 'richtig' }), `${right} `, el('span', { class: 'sign', role: 'img', 'aria-label': 'falsch' }), String(wrong)));
  }

  function answerNode(answer, i) {
    const { text, open, right, note, late } = answer;
    const marked = state.marked === i;
    const kind = !open ? '' : right ? ' is-right' : ' is-wrong';
    return el('button', {
      class: `answer${kind}${marked ? ' is-marked' : ''}${late ? ' is-late' : ''}${open && !shownOpen.has(i) ? ' is-new' : ''}`,
      vars: { '--order': i }, disabled: open || state.phase !== 'spielen',
      'aria-label': open ? `${text}: ${right ? 'richtig' : 'falsch'}${note ? `, ${note}` : ''}` : text, onclick: () => answerClicked(i)
    },
      el('span', { class: 'answer-body' }, text, open && note ? el('small', {}, note) : null),
      open ? el('span', { class: 'sign' + (right ? ' is-right' : '') }) : el('span', { class: 'answer-number' }, String(i + 1)));
  }

  function renderAnswers() {
    const count = state.answers.length;   // eigene Fragen dürfen weniger als 16 haben
    $('answers').style.setProperty('--columns', count <= 4 ? 2 : count <= 9 ? 3 : 4);
    $('answers').replaceChildren(...state.answers.map(answerNode));
    shownOpen = new Set(state.answers.map((a, i) => (a.open ? i : -1)));
    fitAnswers();
  }

  /*
   * Auf Beamer und Fernseher ist jede Antwort so groß wie möglich und alle gleich groß; nur was viel länger
   * ist als der Rest, wird für sich kleiner. Kommt eine Anmerkung dazu, muss auch sie noch hineinpassen.
   */
  function fitAnswers() {
    const grid = $('answers');
    const boxes = [...grid.children];
    if (!boxes.length || $('view-game').hidden) return;
    const isList = getComputedStyle(grid).getPropertyValue('--list').trim() === '1';
    boxes.forEach(box => { box.style.fontSize = ''; });
    if (isList) return;
    const fit = (box, max) => Basis.fitSize(box, box.firstElementChild, 10, max);
    const biggest = Math.min(56, boxes[0].clientHeight * 0.44);
    grid.classList.add('is-measuring');           // ohne Anmerkungen
    const sizes = boxes.map(box => fit(box, biggest));
    grid.classList.remove('is-measuring');
    const middle = [...sizes].sort((a, b) => a - b)[Math.floor(sizes.length / 2)];
    const common = Math.max(Math.min(...sizes), middle * 0.78);
    boxes.forEach((box, i) => {
      const size = Math.min(sizes[i], common);
      if (box.querySelector('small')) fit(box, size);
      else box.style.fontSize = `${size}px`;
    });
  }

  function renderActions() {
    const button = (label, onclick) => el('button', { class: 'btn btn-big', onclick }, label);
    const main = label => el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', onclick: primary }, label);
    const buttons = [];
    if (state.phase === 'fertig') buttons.push(main(isLast() ? 'Zur Siegerehrung' : 'Nächste Frage'));
    else {
      buttons.push(untouched() ? button('Andere Frage', otherQuestion) : button('Auflösen', solve));
      if (state.decay) buttons.push(button(state.halted ? 'Verfall läuft weiter' : 'Verfall anhalten', toggleHalt));
      if (state.marked !== null) buttons.push(button(state.pot ? 'Lieber sichern' : 'Lieber weitergeben', pass), main('Aufdecken'));
      else buttons.push(main(state.pot ? `${points(state.pot)} sichern` : 'Weitergeben'));
    }
    $('actions').replaceChildren(...(Fernseher.isDisplay ? [] : buttons));
  }

  function render() {
    const stage = $('view-game');
    const { active, teams, gain } = state;
    const playing = state.phase === 'spielen';
    stage.dataset.phase = state.phase;
    stage.classList.toggle('is-decaying', playing && state.decay > 0);
    stage.style.setProperty('--team', teams[active].color);
    $('round-info').textContent = `Frage ${state.round} von ${state.rounds} · ${state.question.topic}`;
    $('btn-undo').disabled = history.size === 0 && state.marked === null;

    const [said, who, text] = announcement();
    $('announce-title').textContent = state.question.text;
    $('announce-text').replaceChildren(said, said && who ? ' ' : '', ...(who ? [el('strong', {}, who), ` ${text}`] : []));

    renderStakes();
    renderActions();
    Basis.renderScoreboard($('scoreboard'), teams, {
      active: playing ? active : gain ? gain.team : -1,
      step: Riskier.STEP,
      delta: i => (!playing && gain && gain.team === i ? gain.points : null),
      onAdjust: adjustScore
    });
    renderAnswers();   // zuletzt: Erst jetzt steht fest, wie viel Platz bleibt.
    Fernseher.push();
  }

  // ==================== FERNSEHER ====================
  // Ob eine Antwort stimmt, verlässt das Handy erst, wenn sie aufgedeckt ist.
  function tvSnapshot() {
    if ($('view-game').hidden && $('view-end').hidden) return { view: 'start' };
    const { ages, topics, seen, answers, ...shared } = state;
    return {
      view: $('view-end').hidden ? 'game' : 'end', timer: timer.save(), left: Riskier.left(state),
      state: { ...shared, answers: answers.map(a => (a.open ? a : { text: a.text, open: false })) }
    };
  }

  function showOnTv(next, previous) {
    ({ state, left: leftOnTv } = next);
    timer.load(next.timer);
    if (next.view === 'game' && previous && previous.view === 'game') render();
    else show(next.view);
  }

  // ==================== EREIGNISSE ====================
  function openMenu() {
    timer.reset(0);
    show('start');
  }

  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-pool').addEventListener('click', openPool);
  $('btn-undo').addEventListener('click', undo);
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-again').addEventListener('click', newGame);
  $('btn-end-undo').addEventListener('click', undo);
  $('btn-end-menu').addEventListener('click', () => show('start'));

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      const key = e.key.toLowerCase();
      if (['arrowleft', 'backspace', 'pageup'].includes(key)) undo();
      else if (key === 'arrowright') (state.phase === 'fertig' ? primary : solve)();
      else if (key === 't' || key === 'p') toggleHalt();
      else if (key === 'escape' && state.marked !== null) mark(null);
      else return false;
      return true;
    }
  });
  new ResizeObserver(fitAnswers).observe($('answers'));
  document.fonts.addEventListener('loadingdone', fitAnswers);
  window.addEventListener('pagehide', () => { if (state && !Fernseher.isDisplay) persist(); });

  Basis.bindTools();
  Fernseher.connect('riskierwas', {
    snapshot: tvSnapshot, show: showOnTv,
    onChange: () => { if (!$('view-game').hidden) render(); }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('riskierwas') && isRunning(store.get(KEY.game))) resume();
    else show('start');
    Katalog.takeOver().then(added => {
      if (!added || !(added.own || added.changed)) return;
      if ($('view-start').hidden === false) renderStart();
      $('pool-info').textContent = `Aus der bisherigen Fassung übernommen: ${Fragenwerkstatt.describeAdded(added)}.`;
    }).catch(() => { /* Dann gibt es eben nur die mitgelieferten Fragen */ });
  }
})();
