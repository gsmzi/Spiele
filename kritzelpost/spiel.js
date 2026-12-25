/*
 * Kritzelpost – Ablauf (state.phase):
 *   verbinden   Handys und Tablets melden sich an
 *   arbeit      alle zeichnen oder raten gleichzeitig, state.step zählt die Stationen
 *   zeigen      Blatt für Blatt, Karte für Karte, am Ende jedes Blatts gibt es Herzen
 *   ende        Punkte, danach auf Wunsch die nächste Runde mit denselben Geräten
 *
 * Die Regeln stehen in post.js. Ein Platz ist ein Team oder ein einzelnes Gerät (state.mode).
 * Dieses Gerät verteilt die Blätter: Jedes Handy bekommt mit viewFor() nur seine eigene Aufgabe,
 * der Fernseher mit snapshot() erst dann Bilder, wenn sie für alle bestimmt sind.
 */
(function () {
  'use strict';

  const { store, el, svg, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = { settings: 'kritzelpost.einstellungen', game: 'kritzelpost.stand', own: 'kritzelpost.eigene', used: 'kritzelpost.benutzt' };
  const OWN = 'eigene';
  const LOCAL = 'spielleitung';    // steht für das Handy der Spielleitung, wenn sie selbst mitspielt
  const MIN_PLACES = 2;
  const NEXT_MS = 1300;            // so lange lässt sich der letzte Beitrag noch zurückholen
  const GRACE_MS = 2500;           // nach Ablauf der Zeit sind noch Blätter unterwegs
  const SLOW_MS = 9000;            // danach ein Hinweis, woran die Verbindung liegen könnte
  const HURRY_S = 10;
  const HANDHELD = matchMedia('(pointer: coarse)').matches;
  const COLORS = ['#ff9068', '#6fcfff', '#ffd658', '#93e283', '#d8a6ff', '#ffa8cf'];

  // Spielt jedes Gerät für sich, bekommt es einen Tiernamen. So muss niemand seinen eigenen verraten.
  const ANIMALS = ('Otter Dachs Fuchs Igel Biber Luchs Marder Hase Reh Elch Robbe Pinguin Möwe Eule Falke Specht Storch Kranich Rabe Frosch '
    + 'Molch Hecht Krebs Qualle Biene Hummel Käfer Libelle Schnecke Kamel Lama Panda Koala Zebra Giraffe Nashorn Faultier Waschbär Hamster '
    + 'Ziege Gans Pfau Papagei Delfin Seepferd Krake Gecko Leguan Tukan Kolibri Flamingo Erdmännchen Alpaka Büffel Tiger Leopard Gepard '
    + 'Gorilla Schwan Uhu').split(' ');

  // ==================== EINSTELLUNGEN ====================
  const MODES = [
    ['teams', 'Teams', 'Pro Team ein Handy oder Tablet. Am schönsten ab vier Teams.'],
    ['alle', 'Alle einzeln', 'Jedes Gerät zeichnet für sich. Gut für Tablet-Klassen und kleine Runden.']
  ];
  const STATIONS = [[2, 'Kurz'], [4, 'Normal'], [6, 'Lang']];
  const STATION_INFO = {
    2: 'Einmal zeichnen, einmal raten.',
    4: 'Zeichnen, raten, zeichnen, raten. Dafür braucht es vier Teams oder Geräte.',
    6: 'Dreimal zeichnen, dreimal raten. Dafür braucht es sechs Teams oder Geräte.'
  };
  const TIMES = [[0, 'Ohne Uhr'], [45, '45 Sekunden'], [60, '1 Minute'], [90, '1½ Minuten'], [120, '2 Minuten']];

  const settings = Object.assign({ mode: 'teams', topics: ['quatsch'], stations: 4, seconds: 90 }, store.get(KEY.settings, {}));
  const teamSetup = Basis.createTeamSetup($('team-setup'));
  const ownTerms = () => Post.parseTerms(store.get(KEY.own, ''));
  const guessSeconds = seconds => (seconds ? Math.max(30, seconds / 2) : 0);

  function termsFor(topics) {
    const lists = KRITZELPOST_BEGRIFFE.filter(t => topics.includes(t.id)).map(t => Post.parseTerms(t.text).terms);
    if (topics.includes(OWN)) lists.push(ownTerms().terms);
    return [...new Set(lists.flat())];
  }

  function change(update) {
    update();
    store.set(KEY.settings, settings);
    renderStart();
  }

  function renderStart() {
    const own = ownTerms();
    if (!own.terms.length) settings.topics = settings.topics.filter(t => t !== OWN);
    const topics = fun => KRITZELPOST_BEGRIFFE.filter(t => Boolean(t.fun) === fun).map(t => [t.id, t.name]);
    const pickTopics = (box, options) => Basis.renderChoices($(box), options, id => settings.topics.includes(id), id => change(() => {
      settings.topics = settings.topics.includes(id) ? settings.topics.filter(t => t !== id) : [...settings.topics, id];
    }));
    const pick = (box, options, key) => Basis.renderChoices($(box), options, value => value === settings[key], value => change(() => { settings[key] = value; }));

    Basis.renderModes($('mode-choices'), MODES, settings.mode, mode => change(() => { settings.mode = mode; }));
    $('teams-section').hidden = settings.mode === 'alle';
    pickTopics('fun-choices', topics(true));
    pickTopics('learn-choices', [...topics(false), ...(own.terms.length ? [[OWN, 'Eigene Begriffe']] : [])]);
    const count = termsFor(settings.topics).length;
    $('topic-info').textContent = !count ? 'Bitte mindestens ein Thema auswählen.' : count === 1 ? '1 Begriff ausgewählt.' : `${count} Begriffe ausgewählt.`;
    pick('station-choices', STATIONS, 'stations');
    $('station-info').textContent = STATION_INFO[settings.stations];
    pick('time-choices', TIMES, 'seconds');
    $('time-info').textContent = settings.seconds ? `Zum Raten gibt es ${guessSeconds(settings.seconds)} Sekunden.` : 'Es geht weiter, sobald alle fertig sind.';

    const saved = own.terms.length === 1 ? '1 eigener Begriff gespeichert.' : `${own.terms.length} eigene Begriffe gespeichert.`;
    const skipped = own.tooLong === 1 ? ' 1 Zeile ist zu lang und wird übersprungen.' : ` ${own.tooLong} Zeilen sind zu lang und werden übersprungen.`;
    $('own-info').textContent = own.terms.length || own.tooLong ? saved + (own.tooLong ? skipped : '') : '';

    const old = state || store.get(KEY.game);
    const open = isRunning(old);
    $('offline').hidden = Funk.available;
    $('btn-start').disabled = !Funk.available || !count;
    $('btn-start').textContent = open ? 'Neues Spiel starten' : 'QR-Code zeigen';
    $('btn-resume').hidden = !open;
    $('btn-resume').disabled = !Funk.available;
    if (open) $('btn-resume').textContent = `Runde ${old.round} weiterspielen`;
    $('btn-start').classList.toggle('btn-main', !open);
    $('btn-resume').classList.toggle('btn-main', open);
  }

  // ==================== SPIELSTAND ====================
  let state = null;
  let joinOpen = false;          // QR-Code ist mitten im Spiel eingeblendet
  let nextTimer = null;
  let openedAt = 0;
  const history = Basis.createHistory(12);

  const isRunning = s => Boolean(s && s.totals && (s.phase === 'arbeit' || s.phase === 'zeigen' || s.round > 1));
  const persist = () => store.set(KEY.game, state);
  const solo = () => state.mode === 'alle';
  const workKey = () => `${state.game}:${state.round}:${state.step}`;

  const phones = TeamHandys.createHost({ page: 'kritzelpost/team.html', view: viewFor, onTip: receive, onChange: phonesChanged, each: true });

  // ==================== PLÄTZE ====================
  // Auf einem Handy oder Tablet kann die Spielleitung selbst mitspielen, auch ganz ohne Fernseher.
  const canJoin = () => !Fernseher.isDisplay && (Fernseher.isRemote || HANDHELD);
  const isSeated = () => canJoin() && state.seat !== null;

  function devices() {
    const list = phones.list();
    if (isSeated()) list.unshift({ id: LOCAL, team: solo() ? null : state.seat, away: false });
    return solo() ? list : list.filter(d => state.teams[d.team]);
  }

  // Jedes Gerät behält seinen Tiernamen, solange das Spiel läuft.
  function animalOf(id) {
    if (state.animals[id] === undefined) {
      const taken = new Set(Object.values(state.animals));
      const free = ANIMALS.map((_, i) => i).filter(i => !taken.has(i));
      state.animals[id] = free.length ? free[Math.floor(Math.random() * free.length)] : Object.keys(state.animals).length % ANIMALS.length;
    }
    return state.animals[id];
  }

  // Wer säße jetzt an welchem Platz? key: Team oder Kennung des Geräts
  function seats() {
    if (!solo()) return state.teams.map(({ name, color }, i) => ({ key: String(i), name, color, devices: devices().filter(d => d.team === i).length }));
    return devices().map(({ id }) => {
      const name = ANIMALS[animalOf(id)];
      return { key: id, name, color: COLORS[Object.keys(state.animals).indexOf(id) % COLORS.length], devices: 1 };     // die ersten sechs sind verschieden
    });
  }
  const takenSeats = () => seats().filter(seat => seat.devices);

  const seatOf = device => (state.places ? state.places.findIndex(place => place.key === (solo() ? device.id : String(device.team))) : -1);

  function placeOf(id) {
    const device = devices().find(d => d.id === id);
    return device ? seatOf(device) : -1;
  }

  const presentPlaces = () => new Set(devices().map(seatOf));

  // Einzelne Geräte: Wer den Tab geschlossen hat und neu scannt, übernimmt den verwaisten Platz.
  function adoptOrphans() {
    if (!solo() || !state.places || !['arbeit', 'zeigen'].includes(state.phase)) return;
    phones.list().filter(d => seatOf(d) < 0).forEach(({ id }) => {
      const here = presentPlaces();
      const orphan = state.places.findIndex((_, i) => !here.has(i));
      if (orphan < 0) return;
      const place = state.places[orphan];
      state.animals[id] = ANIMALS.indexOf(place.name);
      state.totals[id] = state.totals[place.key];
      place.key = id;
    });
  }

  // ==================== START UND RUNDE ====================
  function prepare() {
    Object.assign(state, {
      phase: 'verbinden', topics: settings.topics, stations: settings.stations, seconds: settings.seconds,
      places: null, sheets: null, entries: null, step: 0, steps: 0
    });
    joinOpen = false;
    timer.reset(0);
    phones.open();
    openedAt = performance.now();
    setTimeout(() => { if (state.phase === 'verbinden' && !phones.online) render(); }, SLOW_MS + 100);
    persist();
    show('game');
  }

  async function startClicked() {
    if (isRunning(state || store.get(KEY.game)) && !(await Basis.confirmNewGame())) return;
    history.clear();
    state = {
      game: Date.now(), mode: settings.mode, teams: settings.mode === 'teams' ? teamSetup.getTeams() : [],
      round: 1, totals: {}, animals: {}, seat: null
    };
    play('weiter');
    prepare();
  }

  function resume() {
    if (!state) {
      state = store.get(KEY.game);
      history.clear();
      timer.reset(state.phase === 'arbeit' ? secondsNow() : 0);
    }
    joinOpen = !phones.open() && state.phase !== 'verbinden';
    openedAt = performance.now();
    if (state.phase === 'ende') return prepare();
    show('game');
  }

  const secondsNow = () => (Post.kindOf(state.step) === 'text' ? guessSeconds(state.seconds) : state.seconds);

  function shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // Zuerst Begriffe, die in diesem Browser noch nicht dran waren
  function drawTerms(count) {
    const pool = shuffle(termsFor(state.topics));
    const used = new Set(store.get(KEY.used, []));
    const fresh = pool.filter(t => !used.has(t));
    if (fresh.length < count) pool.forEach(t => used.delete(t));
    const terms = [...fresh, ...pool.filter(t => !fresh.includes(t))].slice(0, count);
    terms.forEach(t => used.add(t));
    store.set(KEY.used, [...used]);
    return terms;
  }

  function launch() {
    if (state.phase !== 'verbinden' || takenSeats().length < MIN_PLACES) return;
    state.places = takenSeats().map(({ key, name, color }) => ({ key, name, color, base: state.totals[key] || 0 }));
    const n = state.places.length;
    state.steps = Post.stationsFor(state.stations, n);
    state.sheets = Post.createSheets(n, drawTerms(n * 3));
    state.phase = 'arbeit';
    startStep(0);
  }

  function startStep(step) {
    Object.assign(state, { step, over: false, entries: state.places.map(() => null) });
    joinOpen = false;
    persist();
    play('sprung');
    timer.reset(secondsNow());
    if (timer.seconds) timer.toggle();
    sync();
  }

  function closeStep() {
    clearTimeout(nextTimer);
    if (state.phase !== 'arbeit') return;
    history.push(state);
    Post.closeStep(state.sheets, state.step, state.entries);
    if (state.step + 1 < state.steps) return startStep(state.step + 1);
    if (timer.running) timer.toggle();
    Object.assign(state, {
      phase: 'zeigen', entries: null, k: 0, n: 1,
      order: solo() ? shuffle(state.sheets.map((_, i) => i)) : state.sheets.map((_, i) => i)
    });
    persist();
    play('trommel');
    sync();
  }

  // Auf diese Plätze warten noch alle. Wer weg ist, hält niemanden auf, sein Entwurf zählt trotzdem.
  function waitingFor() {
    const here = presentPlaces();
    return state.places.map((_, i) => i).filter(i => here.has(i) && !(state.entries[i] && state.entries[i].ok));
  }
  const allDone = () => state.entries.some(e => e && e.ok) && !waitingFor().length;

  function closeSoon(delay, test = () => true) {
    clearTimeout(nextTimer);
    const key = workKey();
    nextTimer = setTimeout(() => { if (state.phase === 'arbeit' && key === workKey() && test()) closeStep(); }, delay);
  }

  function checkDone(delay = NEXT_MS) {
    if (allDone()) closeSoon(state.over ? NEXT_MS / 4 : delay, allDone);
    else if (!state.over) clearTimeout(nextTimer);
  }

  // Schluss für alle: Die Geräte schicken, was sie haben.
  function endStep() {
    if (state.over) return closeStep();
    state.over = true;
    platz.finish();
    if (state.phase === 'arbeit' && !allDone()) closeSoon(GRACE_MS);
    sync();
  }

  function undo() {
    if (!history.size) return;
    clearTimeout(nextTimer);
    const { animals, places } = state;
    state = history.pop();
    // Neu gescannte Geräte behalten ihren Platz.
    if (places && state.places) state.places.forEach((place, i) => { place.key = places[i].key; });
    Object.assign(state, { over: false, animals: { ...state.animals, ...animals } });
    joinOpen = false;
    timer.reset(state.phase === 'arbeit' ? secondsNow() : 0);
    persist();
    show('game');
  }

  // ==================== BEITRÄGE ====================
  function takeEntry(place, { w, d, ok }, by) {
    const task = Post.taskOf(state.sheets, state.step, place);
    if (typeof d !== 'string' || (task.kind === 'bild' ? !Stift.isDrawing(d) : d.length > Post.MAX_TEXT * 2)) return false;
    const before = state.entries[place];
    // Zeichnen zwei Geräte für dasselbe Team, zählt das erste fertige Blatt, sonst das vollere.
    if (before && before.by !== by && (before.ok || (!ok && before.data.length > d.length))) return true;
    state.entries[place] = { term: typeof w === 'string' ? w : null, data: task.kind === 'text' ? Post.cleanText(d) : d, ok: Boolean(ok), by };
    if (Boolean(ok) !== Boolean(before && before.ok)) {
      if (ok) play('blip');
      persist();
      checkDone();
      sync();
    }
    return true;
  }

  const sheetNow = () => state.sheets[state.order[state.k]];
  const isLaidOut = () => state.phase === 'zeigen' && state.n > sheetNow().cards.length;
  const showKey = () => `${state.game}:${state.round}:b${state.order[state.k]}`;

  function takeVote(place, card) {
    const sheet = sheetNow();
    if (!isLaidOut()) return false;
    if (card === null) delete sheet.votes[place];
    else if (Post.mayVote(sheet, place, card)) sheet.votes[place] = card;
    else return false;
    play('blip');
    persist();
    sync();
    return true;
  }

  function receive(team, key, tip, id) {
    if (!state || !tip || $('view-game').hidden) return false;
    const place = placeOf(id);
    if (place < 0) return false;
    if (state.phase === 'arbeit' && key === workKey()) return takeEntry(place, tip, id);
    if (state.phase === 'zeigen' && key === showKey()) return takeVote(place, tip.card);
    return false;
  }

  function phonesChanged() {
    if (!state || $('view-game').hidden) return;
    adoptOrphans();
    if (state.phase === 'verbinden') play('blip');
    if (state.phase === 'arbeit') checkDone(GRACE_MS);
    sync();
  }

  // ==================== ZEIGEN ====================
  function turnCard() {
    history.push(state);
    const sheet = sheetNow();
    if (!isLaidOut()) {
      state.n++;
      play(!isLaidOut() ? 'aufdecken' : Post.hasArrived(sheet) ? 'volltreffer' : 'gut');
    } else if (state.k + 1 < state.order.length) {
      state.k++;
      state.n = 1;
      play('weiter');
    } else return finish();
    persist();
    sync();
  }

  // Die Spielleitung darf anders entscheiden, wenn es fast dasselbe Wort ist.
  function toggleArrived() {
    history.push(state);
    const sheet = sheetNow();
    sheet.ok = !Post.hasArrived(sheet);
    play(sheet.ok ? 'volltreffer' : 'weiter');
    persist();
    sync();
  }

  // Es zählen nur Blätter, die alle gesehen haben.
  function pointsNow() {
    const seen = state.order.slice(0, state.k + (isLaidOut() || state.phase === 'ende' ? 1 : 0)).map(i => state.sheets[i]);
    const gained = Post.scores(seen, state.places.length);
    return state.places.map((place, i) => place.base + gained[i]);
  }

  function finish() {
    if (state.phase === 'zeigen' && !isLaidOut() && state.k > 0) {      // mitten im Blatt beendet: Das zählt nicht mehr
      state.k--;
      state.n = sheetNow().cards.length + 1;
    }
    const points = pointsNow();
    state.places.forEach((place, i) => { state.totals[place.key] = points[i]; });
    state.phase = 'ende';
    persist();
    play('ende');
    show('end');
  }

  function stopShow() {
    history.push(state);
    finish();
  }

  function nextRound() {
    history.clear();
    state.round++;
    play('weiter');
    prepare();
  }

  // ==================== HANDYS ====================
  // Ohne Fernseher und Beamer schaut jeder auf sein eigenes Gerät, dann kommen die Karten auch dorthin.
  const hasBigScreen = () => Fernseher.isRemote || !HANDHELD;
  const openNames = () => waitingFor().map(i => state.places[i].name);

  function taskFor(place, known) {
    const { sheet, ...task } = Post.taskOf(state.sheets, state.step, place);
    const entry = state.entries[place];
    const key = workKey();
    return {
      ...task, key, solo: solo(), from: task.from === undefined ? null : state.places[task.from].name,
      picture: task.kind !== 'text' ? undefined : known === key ? null : task.picture,
      ok: Boolean(entry && entry.ok), over: state.over, open: openNames()
    };
  }

  // known: So viele Karten hat das Gerät schon, deren Bilder müssen nicht noch einmal hin.
  function cardsNow(known = 0) {
    const sheet = sheetNow();
    const { places } = state;
    const all = [
      { call: 'Der Begriff', name: '', color: null, kind: 'text', data: sheet.term },
      ...sheet.cards.map(({ by, kind, data }, i) => ({
        call: kind === 'bild' ? 'gezeichnet von' : 'geraten von', name: places[by].name, color: places[by].color, kind, data,
        hearts: isLaidOut() ? Post.heartsOf(sheet, i) : 0
      }))
    ];
    const cards = all.slice(0, state.n).map((card, i) => (i < known && card.kind === 'bild' ? { ...card, data: null } : card));
    return { key: showKey(), cards, total: all.length, arrived: isLaidOut() && Post.hasArrived(sheet) };
  }

  // Ein Handy meldet nach jeder Karte „Blatt#Anzahl“ zurück.
  function knownCards(note) {
    const [key, n] = String(note).split('#');
    return key === showKey() ? Number(n) : 0;
  }

  function voteFor(place) {
    const sheet = sheetNow();
    if (!isLaidOut()) return null;
    return {
      key: showKey(), solo: solo(), mine: sheet.votes[place] === undefined ? null : sheet.votes[place],
      cards: sheet.cards.map(({ by, kind, data }, card) => ({ card, kind, data: kind === 'bild' ? Boolean(data) : data, name: state.places[by].name, color: state.places[by].color, own: by === place }))
    };
  }

  function rankOf(place) {
    const points = pointsNow();
    return { place: points.filter(p => p > points[place]).length + 1, points: points[place], of: points.length };
  }

  function viewFor(id) {
    if (!state) return { phase: 'pause', teams: [] };
    const teams = solo() ? [] : seats().map(({ name, color, devices: n }) => ({ name, color, devices: n }));
    const base = { solo: solo(), teams };
    if (!$('view-start').hidden) return { ...base, phase: 'pause' };
    if (state.phase === 'verbinden') {
      const mine = solo() ? seats().find(seat => seat.key === id) : null;
      return { ...base, phase: 'verbinden', me: mine ? { name: mine.name, color: mine.color } : null, count: takenSeats().length };
    }
    const place = placeOf(id);
    if (place < 0) return { ...base, phase: 'warten', me: null };
    const { name, color } = state.places[place];
    const view = { ...base, phase: state.phase, me: { name, color }, big: hasBigScreen() };
    const { note } = phones.list().find(d => d.id === id) || {};
    if (state.phase === 'arbeit') {
      return { ...view, timer: timer.save(), hasClock: Boolean(state.seconds), task: taskFor(place, note) };
    }
    if (state.phase === 'zeigen') return { ...view, sheet: `Blatt ${state.k + 1} von ${state.order.length}`, vote: voteFor(place), show: view.big ? null : cardsNow(knownCards(note)) };
    return { ...view, rank: rankOf(place) };
  }

  // ==================== EIGENER PLATZ DER SPIELLEITUNG ====================
  const platz = Platz.create($('desk'), { onInput: entry => takeEntry(placeOf(LOCAL), entry, LOCAL) });

  const localPlace = () => (state && isSeated() ? placeOf(LOCAL) : -1);

  function renderDesk() {
    const place = localPlace();
    const busy = place >= 0 && state.phase === 'arbeit' && !joinOpen && !$('view-game').hidden && !(state.entries[place] && state.entries[place].ok);
    $('desk').hidden = !busy;
    document.body.classList.toggle('is-writing', busy);
    if (busy) {
      $('desk').style.setProperty('--team', state.places[place].color);
      platz.show(taskFor(place, null));
    }
    const vote = place >= 0 && state.phase === 'zeigen' ? voteFor(place) : null;
    $('votes').hidden = !vote;
    if (vote) Karten.votes($('votes'), vote, card => takeVote(place, card));
  }

  // ==================== UHR ====================
  let clockShown = false;
  let ticked = 0;
  const timer = Basis.createTimer(renderTimer, timeIsUp, () => { if (state) Fernseher.push(); });

  function renderTimer() {
    const { seconds } = timer;
    const text = Basis.clockText(seconds);
    $('clock').hidden = !clockShown;
    $('clock').textContent = text;
    $('clock').classList.toggle('is-over', seconds <= HURRY_S);
    Basis.renderTimerButton(document.querySelector('.timer'), timer);
    if (!Fernseher.isDisplay && clockShown) platz.setClock(text, seconds <= HURRY_S);
    if (clockShown && timer.running && seconds <= 5 && seconds !== ticked) play('tick');
    ticked = seconds;
  }

  function timeIsUp() {
    if (Fernseher.isDisplay || !state || state.phase !== 'arbeit') return;
    play('zeit');
    endStep();
  }

  // ==================== BILD FÜR ALLE ====================
  function announcement() {
    const { phase } = state;
    if (joinOpen) return ['Wieder dabei sein', 'Code scannen, dann geht es auf dem Gerät weiter.'];
    if (phase === 'verbinden') {
      const n = takenSeats().length;
      if (!phones.online) {
        return ['Holt eure Stifte raus!', performance.now() - openedAt < SLOW_MS ? 'Verbindung wird aufgebaut …'
          : 'Keine Verbindung. Dieses Netz sperrt vermutlich die Ports 8884 und 8084. Ein anderes WLAN oder ein Hotspot hilft.'];
      }
      const missing = solo() ? [] : seats().filter(seat => !seat.devices).map(seat => seat.name);
      if (n < MIN_PLACES) return ['Holt eure Stifte raus!', solo() ? 'Alle scannen den Code. Jedes Gerät bekommt einen Tiernamen.' : 'Pro Team scannt ein Handy oder Tablet den Code und tippt sein Team an.'];
      return ['Holt eure Stifte raus!', solo() ? `${n} Geräte sind dabei.` : missing.length ? `Noch nicht dabei: ${Basis.listNames(missing)}.` : 'Alle Teams sind dabei!'];
    }
    if (phase === 'arbeit') {
      const drawing = Post.kindOf(state.step) === 'bild';
      const text = state.step === 0 ? 'Begriff aussuchen und zeichnen. Buchstaben und Zahlen sind verboten.'
        : drawing ? 'Aus dem geratenen Begriff wird wieder ein Bild.' : 'Jedes Blatt ist weitergewandert. Was könnte das Bild bedeuten?';
      if (allDone()) return ['Alle sind fertig!', 'Gleich wandern die Blätter weiter.'];
      if (state.over) return ['Stifte weg!', 'Die Blätter wandern weiter.'];
      return [drawing ? 'Zeichnen!' : 'Was soll das sein?', text];
    }
    if (!isLaidOut()) return [state.n === 1 ? 'Damit fing es an' : 'Und dann?', ''];
    const votes = Object.keys(sheetNow().votes).length;
    return ['Das ist daraus geworden!', votes < state.places.length ? 'Welche Karte ist die lustigste? Verteilt eure Herzen am Handy.' : 'Alle Herzen sind verteilt.'];
  }

  function placesNow() {
    if (state.phase === 'verbinden') {
      return seats().map(({ name, color, devices: n }) => ({ name, color, state: n ? 'da' : 'leer', text: solo() ? '' : n > 1 ? `${n} Geräte` : n ? 'ist dabei' : 'noch kein Gerät' }));
    }
    const kind = Post.kindOf(state.step);
    const here = presentPlaces();
    return state.places.map(({ name, color }, i) => {
      const entry = state.entries[i];
      return entry && entry.ok ? { name, color, state: 'fertig', text: 'fertig' }
        : here.has(i) ? { name, color, state: kind, text: kind === 'bild' ? 'zeichnet' : 'rätselt' } : { name, color, state: 'weg', text: 'nicht verbunden' };
    });
  }

  function snapshot() {
    if (!state || !$('view-start').hidden) return { view: 'start' };
    const { phase } = state;
    if (phase === 'ende') return { view: 'end', end: endNow() };
    const [title, text] = announcement();
    const info = `Runde ${state.round}${phase === 'arbeit' ? ` · Station ${state.step + 1} von ${state.steps}` : phase === 'zeigen' ? ` · Blatt ${state.k + 1} von ${state.order.length}` : ''}`;
    return {
      view: 'game', phase, info, title, text, solo: solo(), timer: timer.save(), clock: phase === 'arbeit' && Boolean(state.seconds) && !joinOpen,
      url: joinOpen || phase === 'verbinden' ? phones.url : null,
      places: phase === 'zeigen' ? null : placesNow(), show: phase === 'zeigen' && !joinOpen ? cardsNow() : null
    };
  }

  // ==================== SIEGEREHRUNG ====================
  const LISTED = 8;
  function endNow() {
    const points = pointsNow();
    const teams = state.places.map(({ name, color }, i) => ({ name, color, score: points[i] })).sort((a, b) => b.score - a.score);
    // Einzelne Geräte: nur die Besten. Wer leer ausgeht, steht nicht als Letzter an der Tafel.
    const none = teams[0].score === 0;
    return { teams: solo() && !none ? teams.filter(t => t.score && t.score >= teams[Math.min(LISTED, teams.length) - 1].score).slice(0, 12) : teams.slice(0, 12), none };
  }

  function renderEnd({ teams, none }) {
    Basis.renderRanking($('end-title'), $('end-list'), teams);
    if (none) $('end-title').textContent = 'Schöne Bilder!';
  }

  // ==================== ZEICHNEN ====================
  const karten = Karten.create($('cards'), { animate: Fernseher.isDisplay || !HANDHELD, follow: () => HANDHELD && !Fernseher.active });
  let places = [];

  const paperArt = () => svg('svg', { viewBox: '0 0 120 100', class: 'place-art', 'aria-hidden': 'true' },
    svg('rect', { x: 14, y: 6, width: 74, height: 88, class: 'art-paper' }),
    svg('path', { d: 'M26 66Q34 20 46 44T64 52 78 30', class: 'art-line', pathLength: 1 }),
    svg('text', { x: 51, y: 68, class: 'art-guess' }),
    svg('g', { class: 'art-pen' }, svg('path', { d: 'M0 0L6 -16 34 -52 46 -43 18 -7Z', class: 'art-pen-body' }), svg('path', { d: 'M0 0L6 -16 18 -7Z', class: 'art-pen-tip' })));
  const letterArt = () => svg('svg', { viewBox: '0 0 120 100', class: 'place-letter', 'aria-hidden': 'true' },
    svg('rect', { x: 10, y: 18, width: 100, height: 66, class: 'art-paper' }), svg('path', { d: 'M10 18L60 58 110 18M10 84L46 47M110 84L74 47', class: 'art-fold' }), svg('circle', { cx: 60, cy: 58, r: 11, class: 'art-seal' }));

  function createPlace() {
    const name = el('strong', {});
    const text = el('span', {});
    const paper = paperArt();
    paper.querySelector('.art-guess').textContent = '?';
    const node = el('article', { class: 'place' }, el('div', { class: 'place-picture' }, paper, letterArt()), name, text);
    return {
      node,
      render(data) {
        node.style.setProperty('--team', data.color);
        node.dataset.state = data.state;
        name.textContent = data.name;
        name.style.setProperty('--len', Math.max(6, data.name.length));
        text.textContent = data.text;
      }
    };
  }

  function renderPlaces(list, lobby) {
    if (places.length !== list.length) {
      places = list.map(createPlace);
      $('places').replaceChildren(...places.map(p => p.node));
    }
    const n = Math.max(1, list.length);
    // Im Startraum steht der QR-Code daneben, da ist nur die halbe Breite frei.
    const cols = lobby ? (n <= 6 ? Math.min(n, 2) : Math.ceil(Math.sqrt(n * 1.1))) : n <= 6 ? n : Math.ceil(Math.sqrt(n * 2.4));
    $('places').style.setProperty('--cols', cols);
    $('places').style.setProperty('--rows', Math.ceil(n / cols));
    $('places').classList.toggle('is-lobby', lobby);
    $('places').classList.toggle('is-many', n > 8);
    places.forEach((place, i) => place.render(list[i]));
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
    if (now.view === 'end') return renderEnd(now.end);
    if (now.view !== 'game') return;
    $('view-game').dataset.phase = now.url ? 'verbinden' : now.phase;
    $('view-game').classList.toggle('is-solo', now.solo);
    $('round-info').textContent = now.info;
    $('announce-title').textContent = now.title;
    $('announce-text').textContent = now.text;
    $('join').hidden = !now.url;
    if (now.url) TeamHandys.renderQr($('join'), now.url);
    $('places').hidden = !now.places || (Boolean(now.url) && now.phase !== 'verbinden');
    if (now.places) renderPlaces(now.places, now.phase === 'verbinden');
    $('cards').hidden = !now.show;
    if (now.show) karten.render(now.show);
    clockShown = now.clock;
    renderTimer();
  }

  function renderControls() {
    if (!state) return;
    renderDesk();
    if ($('view-game').hidden) return;
    const { phase } = state;
    const boarding = phase === 'verbinden';
    $('btn-undo').disabled = history.size === 0;
    $('btn-undo').hidden = boarding;
    $('btn-join').hidden = boarding;
    $('btn-join').textContent = joinOpen ? 'QR-Code schließen' : 'QR-Code';
    $('seat-choice').hidden = !boarding || !canJoin();
    if (!$('seat-choice').hidden) {
      $('seat-question').textContent = 'Zeichnest du selbst mit?';
      const options = solo() ? [[0, 'Ja'], [null, 'Nein']] : [[null, 'Nein'], ...state.teams.map((team, i) => [i, team.name])];
      Basis.renderChoices($('seat-choices'), options, value => value === state.seat, value => { state.seat = value; persist(); sync(); });
    }

    const main = (label, disabled = false) => el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', disabled, onclick: primary }, label);
    const other = (label, onclick, extra = '') => el('button', { class: `btn btn-big ${extra}`, onclick }, label);
    const buttons = [];
    if (boarding) {
      if (navigator.clipboard) buttons.push(other(copied ? 'Link kopiert' : 'Link kopieren', copyLink));
      buttons.push(main('Los geht’s', takenSeats().length < MIN_PLACES));
    }
    if (phase === 'arbeit') {
      if (state.seconds) buttons.push(other('', () => timer.toggle(), 'timer'));
      buttons.push(other('Nicht länger warten', primary));
    }
    if (phase === 'zeigen') {
      const last = state.k + 1 === state.order.length;
      if (isLaidOut()) buttons.push(other(Post.hasArrived(sheetNow()) ? 'Doch nicht angekommen' : 'Zählt als angekommen', toggleArrived));
      if (isLaidOut() && !last && solo()) buttons.push(other('Zur Siegerehrung', stopShow));
      buttons.push(main(!isLaidOut() ? 'Nächste Karte' : last ? 'Zur Siegerehrung' : 'Nächstes Blatt'));
    }
    // Nur neu aufbauen, wenn sich etwas geändert hat: Sonst geht ein Druck auf den Knopf verloren.
    const key = buttons.map(b => `${b.textContent}${b.disabled}${b.className}`).join();
    if ($('actions').dataset.key !== key) {
      $('actions').dataset.key = key;
      $('actions').replaceChildren(...buttons);
      renderTimer();
    }
  }

  function primary() {
    if (state.phase === 'verbinden') return launch();
    if (state.phase === 'arbeit') return endStep();
    if (state.phase === 'zeigen') return turnCard();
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
  function openMenu() {
    clearTimeout(nextTimer);
    if (timer.running) timer.toggle();
    show('start');
  }

  $('btn-start').addEventListener('click', startClicked);
  $('btn-resume').addEventListener('click', resume);
  $('btn-undo').addEventListener('click', undo);
  $('btn-join').addEventListener('click', () => { joinOpen = !joinOpen; render(); });
  $('btn-menu').addEventListener('click', openMenu);
  $('btn-again').addEventListener('click', nextRound);
  $('btn-end-undo').addEventListener('click', undo);
  $('btn-end-menu').addEventListener('click', () => show('start'));

  $('own-terms').value = store.get(KEY.own, '');
  $('own-terms').addEventListener('input', e => {
    const had = ownTerms().terms.length > 0;
    store.set(KEY.own, e.target.value);
    // Die ersten eigenen Begriffe sind gleich ausgewählt.
    change(() => { if (ownTerms().terms.length && !had && !settings.topics.includes(OWN)) settings.topics = [OWN]; });
  });

  Basis.bindGameKeys({
    active: () => !$('view-game').hidden && !Fernseher.isDisplay,
    primary,
    undo,
    onKey(e) {
      if (e.key.toLowerCase() !== 't' || state.phase !== 'arbeit' || !timer.seconds) return false;
      if (!e.repeat) timer.toggle();
      return true;
    }
  });
  window.addEventListener('pagehide', () => { if (state) persist(); });

  Basis.bindTools();
  Fernseher.connect('kritzelpost', {
    snapshot,
    show(next) {
      if ($(`view-${next.view}`).hidden) ['start', 'game', 'end'].forEach(id => { $(`view-${id}`).hidden = id !== next.view; });
      draw(next);
      if (next.view === 'game') timer.load(next.timer);
    },
    onChange: () => { if (state && !$('view-game').hidden) sync(); }
  });
  if (!Fernseher.isDisplay) {
    if (Fernseher.wasPlaying('kritzelpost') && isRunning(store.get(KEY.game))) resume();
    else show('start');
  }
})();
