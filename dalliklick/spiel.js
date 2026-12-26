/*
 * Dalli Klick – Ablauf eines Bildes (state.phase):
 *   raten    das Bild kommt Schritt für Schritt zum Vorschein (state.step), alle Teams rufen
 *   geloest  Bild und Lösung sind zu sehen, die Punkte sind vergeben (state.gain) oder verfallen
 * Gezeichnet wird in aufdecken.js. Alle Bilder eines Spiels werden am Anfang gezogen (state.queue): So ist das
 * nächste schon geladen, und das Laptop-Fenster kann die Lösungen auflisten. Der Fernseher erfährt nur das
 * aktuelle und das nächste Bild (state.picture, state.upcoming) und die Lösung erst zum Schluss.
 */
(function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = { settings: 'dalliklick.einstellungen', game: 'dalliklick.stand', used: 'dalliklick.benutzt' };
  const CHANNEL = 'dalliklick-geheim';
  const OWN = 'eigene';
  const REST_MS = 800;       // so lange bleibt „weiter“ nach der Lösung ohne Wirkung, gegen doppeltes Drücken
  const KEEP = 6;            // so viele Bilder bleiben geladen
  const ASK_MS = 7000;       // Fernseher: danach noch einmal um ein eigenes Bild bitten

  // ==================== EINSTELLUNGEN ====================
  const ROUNDS = [5, 10, 15, 20, 30];
  const STEPS = [10, 15, 20, 30];
  const AUTOS = [[0, 'Aus'], [2, 'Alle 2 s'], [3, 'Alle 3 s'], [5, 'Alle 5 s'], [8, 'Alle 8 s']];
  const NOISES = [[0, 'Ohne'], [0.5, 'Leicht'], [1, 'Stark']];
  const GRAINS = [[10, 'Groß'], [18, 'Mittel'], [28, 'Klein']];
  const THEMES = [...DALLIKLICK_BILDER.map(({ id, name }) => [id, name]), [OWN, 'Eigene']];
  const BUNDLED = DALLIKLICK_BILDER.flatMap(({ id: theme, pictures }) => pictures.map(([id, name, note = '']) => ({ id, name, note, theme })));

  const settings = Object.assign({
    themes: THEMES.map(([id]) => id), off: [], rounds: 10, modes: Aufdecken.MODES.map(([id]) => id), steps: 20, auto: 0, noise: 1, grain: 18,
    solutionOnPhone: true      // Handy als Steuerung: Lösung zeigen oder selbst mitraten
  }, store.get(KEY.settings, {}));

  const ownPictures = () => EigeneBilder.list.map(({ id, name }) => ({ id, name: name || 'Eigenes Bild', note: '', theme: OWN }));
  const chosenPictures = () => [...BUNDLED, ...ownPictures()].filter(p => settings.themes.includes(p.theme) && !settings.off.includes(p.id));
  const addressOf = p => (p.theme === OWN ? EigeneBilder.url(p.id) : `bilder/${p.id}.webp`);

  const points = n => (n === 1 ? '1 Punkt' : `${n} Punkte`);
  const pictures = n => (n === 1 ? '1 Bild' : `${n} Bilder`);
  const any = list => list[Math.floor(Math.random() * list.length)];

  // ==================== STARTANSICHT ====================
  const teamSetup = Basis.createTeamSetup($('team-setup'));

  function change(update) {
    update();
    store.set(KEY.settings, settings);
    renderStart();
  }

  function renderChoices(container, options, isOn, onPick) {
    Basis.renderChoices(container, options, isOn, value => change(() => onPick(value)));
  }

  function toggle(list, value) {
    settings[list] = settings[list].includes(value) ? settings[list].filter(v => v !== value) : [...settings[list], value];
  }

  function renderStart() {
    const hasOwn = EigeneBilder.list.length > 0;
    renderChoices($('theme-choices'), THEMES.filter(([id]) => id !== OWN || hasOwn), id => settings.themes.includes(id), id => toggle('themes', id));
    renderChoices($('round-choices'), ROUNDS.map(n => [n, n]), n => n === settings.rounds, n => { settings.rounds = n; });
    renderChoices($('mode-choices'), Aufdecken.MODES, id => settings.modes.includes(id), id => {
      if (settings.modes.length > 1 || !settings.modes.includes(id)) toggle('modes', id);   // eine bleibt immer an
    });
    renderChoices($('step-choices'), STEPS.map(n => [n, n]), n => n === settings.steps, n => { settings.steps = n; });
    renderChoices($('auto-choices'), AUTOS, s => s === settings.auto, s => { settings.auto = s; });
    renderChoices($('noise-choices'), NOISES, n => n === settings.noise, n => { settings.noise = n; });
    renderChoices($('grain-choices'), GRAINS, n => n === settings.grain, n => { settings.grain = n; });

    const count = chosenPictures().length;
    $('theme-info').textContent = count === 0 ? 'Bitte mindestens ein Thema auswählen.'
      : `${pictures(count)} ausgewählt${count < settings.rounds ? ', für dieses Spiel sind das etwas wenige' : ''}.`;
    $('mode-info').textContent = settings.modes.length === 1 ? 'Alle Bilder kommen auf dieselbe Art zum Vorschein.' : 'Für jedes Bild wird eine davon ausgelost.';
    $('solution-hint').textContent = Fernseher.isRemote ? 'Die Lösung steht während des Spiels nur auf diesem Handy.'
      : matchMedia('(max-width: 720px)').matches ? 'Auf dieses Handy schauen alle, deshalb steht die Lösung erst nach dem Auflösen da.'
        : 'Die Lösung zeigt das Laptop-Fenster, im Spiel oben rechts. Mit „Fernseher und Handy“ steht sie auf dem Handy.';
    $('btn-start').disabled = count === 0;
    if ($('gallery-details').open) renderGallery();

    const saved = state || store.get(KEY.game);
    const open = isRunning(saved);
    $('btn-resume').hidden = !open;
    if (open) $('btn-resume').textContent = `Bild ${saved.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // Geladen werden die Bilder erst, wenn jemand die Übersicht öffnet und bis zu ihnen scrollt.
  let inGallery = '';
  function renderGallery() {
    const shown = [...BUNDLED, ...ownPictures()].filter(p => settings.themes.includes(p.theme));
    const content = JSON.stringify(shown.map(p => [p.id, p.name]));
    if (content !== inGallery) {
      inGallery = content;
      $('gallery').replaceChildren(...shown.map(p => el('button', {
        class: 'gallery-item', type: 'button', 'data-picture': p.id, onclick: () => change(() => toggle('off', p.id))
      }, el('img', { src: addressOf(p), alt: '', loading: 'lazy' }), el('span', {}, p.name))));
    }
    for (const item of $('gallery').children) item.setAttribute('aria-pressed', String(!settings.off.includes(item.dataset.picture)));
  }

  // ==================== EIGENE BILDER ====================
  const setOwnInfo = text => { $('own-info').textContent = text; };

  function renderOwn() {
    $('own-list').replaceChildren(...EigeneBilder.list.map(({ id, name, thumb }) => {
      const input = el('input', { type: 'text', maxlength: 60, autocomplete: 'off', placeholder: 'Lösung eintippen', 'aria-label': 'Lösung zu diesem Bild', oninput: () => EigeneBilder.rename(id, input.value) });
      input.value = name;
      return el('div', { class: 'own-item' }, el('img', { src: thumb, alt: '' }), input, el('button', {
        class: 'btn btn-small', type: 'button', 'aria-label': `${name || 'Bild'} löschen`,
        onclick: () => { EigeneBilder.remove(id); renderOwn(); renderStart(); }
      }, 'Löschen'));
    }));
  }

  async function addOwn(files) {
    if (!files.length) return;
    setOwnInfo('Bilder werden vorbereitet …');
    const failed = await EigeneBilder.add(files);
    renderOwn();
    change(() => { if (EigeneBilder.list.length && !settings.themes.includes(OWN)) toggle('themes', OWN); });
    const blank = EigeneBilder.list.some(p => !p.name);
    setOwnInfo([`${EigeneBilder.list.length === 1 ? '1 eigenes Bild' : `${EigeneBilder.list.length} eigene Bilder`} gespeichert.`,
      blank && 'Tippe überall die Lösung ein.', failed > 0 && `${failed === 1 ? '1 Datei ließ' : `${failed} Dateien ließen`} sich nicht öffnen.`].filter(Boolean).join(' '));
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let restUntil = 0;
  const history = Basis.createHistory(120);

  function isRunning(s) {
    return Boolean(s && Array.isArray(s.teams) && Array.isArray(s.queue) && s.phase !== 'ende');
  }

  const persist = () => store.set(KEY.game, state);
  const isLast = () => state.round >= state.rounds;
  const solved = () => state.phase !== 'raten';
  const worth = () => Aufdecken.pointsFor(state.step, state.steps);
  const current = () => state.picture || state.queue[state.round - 1];
  const upcoming = () => (state.queue ? state.queue[state.round] : state.upcoming) || null;

  // Im selben Spiel kommt kein Bild zweimal, auch wenn der Vorrat klein ist.
  function drawPicture(queue) {
    const pool = chosenPictures().filter(p => !queue.some(other => other.id === p.id));
    return pool.length ? Basis.drawUnused(pool, p => p.id, KEY.used) : null;
  }

  function setupPicture() {
    const others = state.modes.length > 2 ? state.modes.filter(mode => mode !== state.mode) : state.modes;
    Object.assign(state, { phase: 'raten', step: 0, seed: Math.floor(Math.random() * 2 ** 31), mode: any(others), gain: null });
  }

  function newGame() {
    history.clear();
    const { modes, steps, auto, noise, grain } = settings;
    const queue = [];
    for (let i = Math.min(settings.rounds, chosenPictures().length); i > 0; i--) queue.push(drawPicture(queue));
    state = { teams: teamSetup.getTeams(), round: 1, rounds: queue.length, queue, modes: [...modes], steps, auto, halted: false, noise, grain };
    setupPicture();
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
    show('game');
  }

  function undo() {
    if (!history.size) return;
    state = history.pop();
    persist();
    play('weiter');
    show('game');
  }

  // Jeder Schritt lässt sich zurücknehmen: Stand merken, ändern, sichern, zeichnen
  function act(update, sound = 'weiter') {
    history.push(state);
    update();
    persist();
    if (sound) play(sound);
    render();
  }

  // ==================== ABLAUF ====================
  function uncover() {
    if (solved() || state.step >= state.steps) return;
    act(() => { state.step++; }, `plopp:${(state.step / state.steps).toFixed(2)}`);
  }

  // Zeigt Bild und Lösung; team: bei wem es gestimmt hat, null: niemand
  function solve(team = null) {
    if (solved()) return;
    act(() => {
      if (team !== null) {
        state.gain = { team, points: worth() };
        state.teams[team].score += state.gain.points;
      }
      state.phase = 'geloest';
      restUntil = performance.now() + REST_MS;
    }, team === null ? 'aufdecken' : 'volltreffer');
  }

  function finish() {
    history.push(state);
    state.phase = 'ende';
    persist();
    play('ende');
    show('end');
  }

  function nextPicture() {
    if (isLast()) finish();
    else act(() => {
      state.round++;
      setupPicture();
    });
  }

  // Dasselbe Bild noch einmal von vorn
  const coverAgain = () => act(() => { setupPicture(); });

  function otherPicture() {
    const other = drawPicture(state.queue);
    if (other) act(() => {
      state.queue[state.round - 1] = other;
      setupPicture();
    });
  }

  function adjustScore(team, delta) {
    act(() => { state.teams[team].score += delta; }, null);
  }

  // Die eine Aktion, die gerade weiterführt (Knopf, Leertaste, Presenter)
  function primary() {
    if (solved()) {
      if (performance.now() >= restUntil) nextPicture();
    } else if (state.step < state.steps) uncover();
    else solve();
  }

  // ==================== VON SELBST AUFDECKEN ====================
  const timer = Basis.createTimer(() => {}, () => { if (!Fernseher.isDisplay) uncover(); }, Fernseher.push);
  const isRunningItself = () => state.auto > 0 && !solved() && state.step < state.steps;

  // Die Uhr läuft erst, wenn das Bild geladen ist.
  function startAuto() {
    if (Fernseher.isDisplay) return;
    const on = isRunningItself();
    timer.reset(on ? state.auto : 0);
    if (on && !state.halted && photoOn.image) timer.toggle();
  }

  function toggleHalt() {
    if (!state.auto || solved()) return;
    state.halted = !state.halted;
    persist();
    render();
  }

  // ==================== BILD ====================
  const photo = Aufdecken.create($('photo'));
  const loaded = new Map();                    // Adresse → Versprechen auf das Bild oder null
  let photoOn = { id: null, image: null };     // Bild auf der Zeichenfläche
  let askedAt = 0;

  async function load(picture) {
    if (picture.theme === OWN && !Fernseher.isDisplay) await EigeneBilder.ready;
    const address = addressOf(picture);
    if (!address) return null;
    if (!loaded.has(address)) {
      const image = new Image();
      image.src = address;
      loaded.set(address, image.decode().then(() => image, () => {
        loaded.delete(address);
        return null;
      }));
      if (loaded.size > KEEP) loaded.delete(loaded.keys().next().value);
    }
    return loaded.get(address);
  }

  async function renderPhoto() {
    const { id } = current();
    if (photoOn.id !== id) {
      photoOn = { id, image: null };
      photo.clear();
      $('photo-info').textContent = 'Bild wird geladen …';
      const image = await load(current());
      if (photoOn.id !== id) return;                       // inzwischen ist ein anderes Bild dran
      photoOn.image = image;
      const missing = Fernseher.isDisplay && current().theme === OWN ? 'Das Bild kommt gleich vom Handy …' : 'Dieses Bild gibt es hier nicht.';
      $('photo-info').textContent = image ? '' : missing;
      if (image) $('view-game').style.setProperty('--ratio', Math.min(1.9, Math.max(0.6, image.naturalWidth / image.naturalHeight)).toFixed(3));
      startAuto();
      if (upcoming()) load(upcoming());
    }
    if (!photoOn.image) return;
    const { mode, seed, step, steps, grain, noise } = state;
    photo.show({ image: photoOn.image, mode, seed, step: solved() ? steps : step, steps, grain, noise });
  }

  // Fernseher: Eigene Bilder liegen nur auf dem Handy. Immer eins nach dem anderen holen.
  function askForPicture() {
    if (!state || !Fernseher.isDisplay) return;
    const missing = [current(), upcoming()].find(p => p && p.theme === OWN && !EigeneBilder.url(p.id));
    if (!missing || Date.now() - askedAt < ASK_MS) return;
    askedAt = Date.now();
    Fernseher.ask('bild', missing.id);
  }

  function receivePart(part) {
    askedAt = Date.now();
    if (!EigeneBilder.receive(part)) return;
    askedAt = 0;
    if (state && current().id === part.id) {
      photoOn = { id: null, image: null };
      renderPhoto();
    }
    askForPicture();
  }

  // ==================== ANZEIGE ====================
  const link = Basis.createHostLink(CHANNEL, secretState, renderSecretButton, secretAction);

  function show(view) {
    for (const name of ['start', 'game', 'end']) $(`view-${name}`).hidden = name !== view;
    window.scrollTo(0, 0);
    if (view === 'start') renderStart();
    if (view === 'game') render();
    if (view === 'end') Basis.renderRanking($('end-title'), $('end-list'), state.teams);
    sync();
  }

  // [Überschrift, Zusatz]
  function announcement() {
    if (!solved()) return ['Was ist das?', state.step < state.steps ? 'Ruft laut, sobald ihr es erkennt!' : 'Jetzt ist alles zu sehen. Wer weiß es?'];
    const { name, note } = current();
    const { gain } = state;
    return [name, `${note ? `${note[0].toUpperCase()}${note.slice(1)}. ` : ''}${gain ? `${points(gain.points)} für ${state.teams[gain.team].name}!` : 'Diesmal hat es niemand erkannt.'}`];
  }

  function renderWorth() {
    const box = $('worth');
    box.style.setProperty('--share', (1 - state.step / state.steps).toFixed(3));   // so viel ist noch verdeckt
    box.replaceChildren(el('strong', {}, String(worth())), el('span', {}, worth() === 1 ? 'Punkt' : 'Punkte'),
      el('small', {}, `Schritt ${state.step} von ${state.steps}`));
  }

  // Auf dem Handy als Steuerung: Lösung mit kleinem Bild; wer selbst mitraten will, verdeckt sie
  function renderPeek() {
    const visible = settings.solutionOnPhone;
    const { name, note } = current();
    $('peek').hidden = !Fernseher.isRemote || solved();
    $('view-game').classList.toggle('is-peeking', Fernseher.isRemote && visible);
    $('peek').replaceChildren(
      visible ? el('img', { src: addressOf(current()) || 'data:,', alt: '' }) : '',
      el('span', {}, el('small', {}, visible ? 'Nur hier zu sehen' : 'Du rätst selbst mit'), el('strong', {}, visible ? name : 'Lösung zeigen'),
        visible && note ? el('small', {}, note) : null),
      visible ? el('span', { class: 'peek-hide' }, 'Verdecken') : '');
  }

  function togglePeek() {
    settings.solutionOnPhone = !settings.solutionOnPhone;
    store.set(KEY.settings, settings);
    render();
  }

  const mainLabel = () => (solved() ? (isLast() ? 'Zur Siegerehrung' : 'Nächstes Bild') : state.step < state.steps ? 'Aufdecken' : 'Auflösen');

  function renderActions() {
    const button = (label, onclick) => el('button', { class: 'btn btn-big', onclick }, label);
    const buttons = [];
    if (solved()) {
      if (!isLast()) buttons.push(button('Zur Siegerehrung', finish));
    } else {
      if (state.step === 0) buttons.push(button('Anderes Bild', otherPicture));
      else if (state.step < state.steps) buttons.push(button('Auflösen', () => solve()));
      if (isRunningItself()) buttons.push(button(state.halted ? 'Weiterlaufen' : 'Anhalten', toggleHalt));
    }
    buttons.push(el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', onclick: primary }, mainLabel()));
    $('actions').replaceChildren(...(Fernseher.isDisplay ? [] : buttons));
  }

  function awardButton(i) {
    const { name } = state.teams[i];
    return el('button', {
      class: 'award', disabled: solved(), title: `Taste ${i + 1}`, 'aria-label': `Erkannt! ${points(worth())} für ${name}`, onclick: () => solve(i)
    }, `+${worth()}`);
  }

  function renderSecretButton() {
    $('btn-secret').textContent = link.connected ? 'Laptop-Fenster verbunden' : 'Laptop-Fenster';
    $('btn-secret').classList.toggle('is-connected', link.connected);
  }

  function render() {
    const stage = $('view-game');
    const { gain } = state;
    stage.dataset.phase = state.phase;
    stage.classList.toggle('is-auto', isRunningItself() && !state.halted);
    stage.style.setProperty('--team', gain ? state.teams[gain.team].color : 'var(--main)');
    $('round-info').textContent = `Bild ${state.round} von ${state.rounds}`;
    $('btn-undo').disabled = history.size === 0;

    const [title, text] = announcement();
    $('announce-title').textContent = title;
    // Kurzes bleibt in einer Zeile, sonst muss wenigstens das längste Wort ganz hineinpassen.
    const words = title.length <= 14 ? [title] : title.split(/[\s-]/);
    $('announce-title').style.setProperty('--word', Math.max(...words.map(Basis.textWidth)).toFixed(1));
    $('announce-text').textContent = text;

    renderPeek();
    renderWorth();
    renderActions();
    renderSecretButton();
    Basis.renderScoreboard($('scoreboard'), state.teams, {
      active: gain ? gain.team : -1,
      delta: i => (gain && gain.team === i ? gain.points : null),
      extra: awardButton,
      onAdjust: adjustScore
    });
    renderPhoto();
    startAuto();
    askForPicture();
    sync();
  }

  // Laptop-Fenster und Fernseher auf den neuen Stand bringen
  function sync() {
    link.push();
    Fernseher.push();
  }

  // ==================== FERNSEHER ====================
  function tvSnapshot() {
    if ($('view-game').hidden && $('view-end').hidden) return { view: 'start' };
    const { queue, modes, ...shared } = state;
    const secret = p => (p ? { id: p.id, theme: p.theme } : null);
    return {
      view: $('view-end').hidden ? 'game' : 'end', timer: timer.save(),
      state: { ...shared, picture: solved() ? current() : secret(current()), upcoming: secret(upcoming()) }
    };
  }

  function showOnTv(next) {
    state = next.state;
    timer.load(next.timer);
    if (next.view === 'game' && !$('view-game').hidden) render();
    else show(next.view);
  }

  const sending = new Set();
  async function sendPicture(id) {
    if (sending.has(id)) return;
    sending.add(id);
    await EigeneBilder.sendTo(id, part => Fernseher.cue('bild', part)).catch(() => { /* Der Fernseher fragt noch einmal */ });
    sending.delete(id);
  }

  // ==================== LAPTOP-FENSTER ====================
  function secretState() {
    if (!isRunning(state) || $('view-game').hidden) return null;
    const own = EigeneBilder.list.find(p => p.id === current().id);
    return {
      round: state.round, rounds: state.rounds, solved: solved(), step: state.step, steps: state.steps, points: worth(),
      name: current().name, note: current().note, image: own ? own.thumb : addressOf(current()), names: state.queue.map(p => p.name),
      teams: state.teams.map(({ name, color, score }) => ({ name, color, score })), gain: state.gain,
      main: mainLabel(), canUndo: history.size > 0, auto: isRunningItself() ? (state.halted ? 'Weiterlaufen' : 'Anhalten') : ''
    };
  }

  function secretAction({ type, index }) {
    if (!secretState()) return;
    if (type === 'next') primary();
    else if (type === 'award' && state.teams[index]) solve(index);
    else if (type === 'solve') solve();
    else if (type === 'halt') toggleHalt();
    else if (type === 'undo') undo();
  }

  function openSecretWindow() {
    if (!link.open('geheim.html', 'width=1000,height=760')) {
      $('announce-text').textContent = 'Der Browser hat das Laptop-Fenster verhindert. Bitte Pop-ups für diese Seite erlauben.';
    }
  }

  // ==================== EREIGNISSE ====================
  function openMenu() {
    timer.reset(0);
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
  $('peek').addEventListener('click', togglePeek);
  $('photo').addEventListener('click', () => { if (!Fernseher.isDisplay) uncover(); });
  $('gallery-details').addEventListener('toggle', () => { if ($('gallery-details').open) renderGallery(); });

  $('btn-own').addEventListener('click', () => $('own-file').click());
  $('own-file').addEventListener('change', async e => {
    await addOwn([...e.target.files]);
    e.target.value = '';
  });

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      const key = e.key.toLowerCase();
      if (/^[1-6]$/.test(key)) {
        if (state.teams[key - 1]) solve(key - 1);
      } else if (['arrowleft', 'backspace', 'pageup'].includes(key)) undo();
      else if (key === 'l') solve();
      else if (key === 'n') nextPicture();
      else if (key === 'r') coverAgain();
      else if (key === 'p' || key === 't') toggleHalt();
      else return false;
      return true;
    }
  });
  window.addEventListener('pagehide', () => { if (state && !Fernseher.isDisplay) persist(); });
  if (Fernseher.isDisplay) setInterval(askForPicture, 2000);

  Basis.bindTools();
  Fernseher.connect('dalliklick', {
    snapshot: tvSnapshot, show: showOnTv,
    onCue: (name, value) => { if (name === 'bild') receivePart(value); },
    onAsk: (name, value) => { if (name === 'bild') sendPicture(value); },
    onChange: () => { if ($('view-game').hidden) renderStart(); else render(); }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('dalliklick') && isRunning(store.get(KEY.game))) resume();
    else show('start');
    EigeneBilder.ready.then(() => {
      renderOwn();
      if (!$('view-start').hidden) renderStart();
    });
  }
})();
