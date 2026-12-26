/*
 * Startseite als Fernseher-Bildschirm: Spiel aussuchen, QR-Code zeigen, dann anzeigen, was das
 * Handy schickt. Das Spiel läuft dabei eingebettet mit ?anzeige (siehe fernseher.js). So bleiben
 * Vollbild, Ton und Verbindung bestehen, auch wenn das Handy zu einem anderen Spiel wechselt.
 */
(function () {
  'use strict';

  const { el, store, play } = Basis;
  const $ = id => document.getElementById(id);

  const HOST_KEY = 'tv.fernseher';   // { secret, game }, damit der Fernseher nach dem Neuladen weitermacht
  const DEVICE_KEY = 'geraet';
  const AREA_KEY = 'bereich';
  const LOST_MS = 13000;
  const SLOW_MS = 9000;              // danach ein Hinweis, woran die Verbindung liegen könnte
  const FOLLOW_MS = 8000;            // so lange hat das Handy Zeit, dem Fernseher in ein anderes Spiel zu folgen

  const tiles = [...document.querySelectorAll('.game[data-game]')];
  const titleOf = id => tiles.find(t => t.dataset.game === id).querySelector('h2').textContent;
  const isGame = id => tiles.some(t => t.dataset.game === id);

  // Browser auf Samsung-, LG- und Fire-TV-Geräten: Dort ist die Seite gleich der Fernseher.
  const isTvBrowser = /SMART-TV|SmartTV|Web0S|NetCast|HbbTV|Android TV|GoogleTV|\bAFT[A-Z]/i.test(navigator.userAgent);
  const DEVICES = [['rechner', 'Ein Rechner für alles'], ['tv', 'Fernseher und Handy']];
  let device = Funk.available && (isTvBrowser || new URLSearchParams(location.search).has('tv')) ? 'tv' : store.get(DEVICE_KEY, 'rechner');
  if (!Funk.available) device = 'rechner';

  // ==================== AUSWAHL ====================
  const LEADS = {
    rechner: 'Ein Beamer, ein Rechner, mehrere Teams. Was ihr sonst noch braucht, steht bei jedem Spiel.',
    tv: 'Hier am großen Bildschirm ein Spiel aussuchen, dann den QR-Code mit dem Handy scannen. Das Handy steuert, der Fernseher zeigt das Spiel.',
    handy: 'Das Handy ist mit dem Fernseher verbunden. Welches Spiel soll dort laufen?'
  };

  // Drei Bereiche, damit die Auswahl übersichtlich bleibt. Mit #roboter hinter der Adresse geht es direkt dorthin.
  const AREAS = [
    ['quiz', 'Quiz und Raten', 'Schätzen, erklären, erraten. Ein Rechner reicht.'],
    ['geraete', 'Mit Handys und Tablets', 'Jedes Team oder jede Person hat ein Gerät in der Hand.'],
    ['roboter', 'Roboter programmieren', 'Befehle, Regeln und Sensoren, ab Klasse 5.']
  ];
  const isArea = id => AREAS.some(([known]) => known === id);
  const areaOf = tile => tile.closest('.games').dataset.area;
  let area = [location.hash.slice(1), store.get(AREA_KEY, ''), AREAS[0][0]].find(isArea);

  function pickArea(id) {
    area = id;
    store.set(AREA_KEY, id);
    window.history.replaceState(window.history.state, '', `${location.pathname}${location.search}#${id}`);
    renderPage();
  }

  function renderAreas() {
    const focused = document.activeElement && document.activeElement.dataset.area;
    $('areas').replaceChildren(...AREAS.map(([id, title, text]) => el('button', { type: 'button', class: 'area', 'data-area': id, 'aria-pressed': String(id === area), onclick: () => pickArea(id) }, el('strong', {}, title), el('span', {}, text))));
    document.querySelectorAll('.games').forEach(box => { box.hidden = box.dataset.area !== area; });
    if (focused) $('areas').querySelector(`[data-area="${focused}"]`)?.focus();
  }

  function pickDevice(value) {
    if (value === 'tv' && !Funk.available) {
      $('device-info').textContent = 'Dafür muss diese Seite im Internet liegen (https), damit das Handy sie öffnen kann. Als Datei auf dem Rechner läuft sie nur mit „Ein Rechner für alles“.';
      return;
    }
    device = value;
    store.set(DEVICE_KEY, device);
    renderPage();
  }

  function renderPage() {
    const phone = Fernseher.isRemote;
    document.body.classList.toggle('is-tv', device === 'tv' && !phone);
    $('lead').textContent = LEADS[phone ? 'handy' : device];
    $('device').hidden = phone;
    Basis.renderChoices($('device-choices'), DEVICES, value => value === device, pickDevice);
    $('code-form').hidden = phone || !Funk.available;
    renderAreas();
  }

  // Computer ohne Kamera kommen mit dem Code vom Beamer in ein laufendes Spiel.
  $('code-form').addEventListener('submit', e => {
    e.preventDefault();
    $('code-info').textContent = 'Einen Augenblick …';
    TeamHandys.joinByCode($('code-input').value, () => { $('code-info').textContent = 'Diesen Code gibt es gerade nicht. Stimmen alle fünf Zeichen?'; });
  });
  window.addEventListener('hashchange', () => { if (isArea(location.hash.slice(1))) pickArea(location.hash.slice(1)); });

  tiles.forEach(tile => tile.addEventListener('click', e => {
    if (device !== 'tv' || Fernseher.isRemote) return;   // sonst einfach das Spiel öffnen
    e.preventDefault();
    enterFullscreen();
    play('weiter', true);   // Töne erlaubt der Browser erst nach einem Klick
    window.history.pushState({ tv: true }, '');
    wanted = tile.dataset.game;
    askedAt = 0;
    open(tile.dataset.game);
  }));

  // Fernbedienung: Pfeiltasten springen von Kachel zu Kachel
  document.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || chosen || !document.body.classList.contains('is-tv')) return;
    const stops = [...$('device-choices').children, ...document.querySelectorAll('.design-choice'), ...$('areas').children, ...tiles.filter(tile => areaOf(tile) === area)];
    const next = stops[Math.min(stops.length - 1, Math.max(0, stops.indexOf(document.activeElement) + step))];
    e.preventDefault();
    next.focus();
  });

  // ==================== VERBINDUNG ====================
  let chosen = null;      // Spiel auf dem Fernseher, null: Auswahl ist zu sehen
  let secret = null;
  let room = null;
  let status = 'connecting';   // connecting | waiting | paired | lost
  let slow = false;
  let phone = null;
  let heardAt = 0;
  let stateN = 0;
  let latest = null;      // letzter Stand vom Handy: { game, snapshot }
  let wanted = null;      // gerade am Fernseher gewähltes Spiel, bis auch das Handy dort ist
  let askedAt = 0;

  // Ist das Handy noch in einem anderen Spiel, wechselt es mit. Bis dahin zählt sein alter Stand nicht.
  function isFollowing(game) {
    if (!wanted || game === wanted) {
      wanted = null;
      return false;
    }
    if (!askedAt) {
      askedAt = Date.now();
      room.send({ type: 'open', game: wanted });
    }
    if (Date.now() - askedAt < FOLLOW_MS) return true;
    wanted = null;
    return false;
  }

  function setStatus(next) {
    if (status === next) return;
    status = next;
    render();
  }

  function onMessage(message) {
    if (message.type === 'join' || (message.type === 'ping' && !phone)) {
      if (phone !== message.from) stateN = 0;
      phone = message.from;
      room.send({ type: 'welcome', to: phone, design: Design.chosen });
    }
    if (message.from !== phone) {
      if (message.type === 'ping') room.send({ type: 'welcome', to: phone });   // ein anderes Handy hat übernommen
      return;
    }
    heardAt = Date.now();
    if (message.type === 'stop') {
      phone = null;
      latest = null;
      setStatus('waiting');
      return;
    }
    setStatus('paired');
    if (message.type === 'ping') room.send({ type: 'pong', stateN, design: Design.chosen });
    else if (message.type === 'cue') {
      if (!chosen) return;
      if (message.name === 'sound') play(message.value, true);
      else post({ kind: 'cue', name: message.name, value: message.value });
    } else if (message.type === 'state' && message.n > stateN) {   // ältere Stände können später eintreffen
      stateN = message.n;
      Design.adopt(message.design);
      if (chosen && isFollowing(message.game)) return;
      latest = { game: message.game, snapshot: message.snapshot };
      if (chosen && isGame(latest.game) && latest.game !== chosen) {
        chosen = latest.game;
        remember();
      }
      render();
    }
  }

  const remember = () => Funk.session.set(HOST_KEY, { secret, game: chosen });

  async function openHost() {
    if (secret) return;
    const saved = Funk.session.get(HOST_KEY);
    secret = saved && Funk.isSecret(saved.secret) ? saved.secret : Funk.createSecret();
    setTimeout(() => { slow = true; render(); }, SLOW_MS);
    room = await Funk.openRoom(secret, 'tv', {
      onOpen: () => { if (status === 'connecting') setStatus('waiting'); },
      onMessage
    });
    setInterval(() => { if (status === 'paired' && Date.now() - heardAt > LOST_MS) setStatus('lost'); }, 2000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') room.wake(); });
  }

  function open(game) {
    chosen = game;
    openHost().catch(e => console.error('Verbindung nicht möglich:', e));
    remember();
    Funk.keepAwake();
    if (status === 'paired' && latest && isFollowing(latest.game)) latest = null;
    render();
  }

  function close() {
    if (!chosen) return;
    const tile = tiles.find(t => t.dataset.game === chosen);
    chosen = null;
    Funk.keepAwake(false);
    render();
    if (areaOf(tile) !== area) pickArea(areaOf(tile));
    tile.focus();
  }

  // ==================== EINGEBETTETES SPIEL ====================
  let frame = null;
  let frameReady = false;

  function post(message) {
    if (frame && frameReady) frame.contentWindow.postMessage(message, location.origin);
  }

  function loadFrame(game) {
    if (frame && frame.dataset.game === game) return;
    frameReady = false;
    // Immer ein neues Element: Ein Wechsel der Adresse käme sonst in den Verlauf der Zurück-Taste.
    frame = el('iframe', { src: `${game}/index.html?anzeige`, title: titleOf(game), tabindex: -1, 'data-game': game });
    $('tv-frame').replaceChildren(frame);
  }

  window.addEventListener('message', e => {
    if (!frame || e.source !== frame.contentWindow || e.origin !== location.origin || !e.data) return;
    if (e.data.kind === 'ask' && room) room.send({ type: 'ask', name: e.data.name, value: e.data.value });
    if (e.data.kind !== 'ready') return;
    frameReady = true;
    render();
  });

  // ==================== ANZEIGE ====================
  function enterFullscreen() {
    if (document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen().catch(() => {});
  }

  let qr = { url: '', node: null };
  function qrCode() {
    const url = new URL(`${chosen}/#tv=${secret}`, location.href.replace(/[?#].*$/, '')).href;
    if (qr.url !== url) qr = { url, node: QR.svg(url, 'QR-Code zum Verbinden mit dem Handy') };
    return qr.node;
  }

  function cardContent() {
    const choosing = status === 'paired' && latest && latest.snapshot.view === 'menu';
    const title = el('h1', {}, choosing ? 'Was spielen wir?' : titleOf(chosen));
    if (status === 'paired') {
      const text = !latest ? 'Einen Augenblick …'
        : choosing ? 'Auf dem Handy ein Spiel aussuchen.' : 'Auf dem Handy die Teams eintragen und das Spiel starten.';
      return [title, el('p', { class: 'tv-big' }, 'Handy verbunden'), el('p', {}, text)];
    }
    const waiting = status === 'connecting';
    return [title, qrCode(),
      el('p', { class: 'tv-big' }, waiting ? 'Verbindung wird aufgebaut …' : 'Mit der Handykamera scannen'),
      el('p', {}, !waiting ? 'Das Handy wird zur Steuerung, ohne App und ohne Anmeldung.'
        : slow ? 'Das dauert ungewöhnlich lange. Gebraucht werden Internet und die Ports 8884 oder 8084, in Schulnetzen sind sie oft gesperrt.' : '\u00a0')];
  }

  let sounding = false;            // Gerade läuft ein Spiel, vielleicht mit Musik.
  function render() {
    const live = Boolean(chosen && latest && latest.game === chosen && ['game', 'end'].includes(latest.snapshot.view) && (status === 'paired' || status === 'lost'));
    if (sounding && !live) play('stille', true);
    sounding = live;
    $('tv').hidden = !chosen;
    $('page').hidden = Boolean(chosen);
    if (!chosen) return;
    if (status === 'paired') loadFrame(chosen);
    if (live) post({ kind: 'state', snapshot: latest.snapshot });

    const shown = live && frameReady;
    $('tv').classList.toggle('is-playing', shown);
    $('tv-card').hidden = shown;
    if (!shown) $('tv-card').replaceChildren(...cardContent());
    $('tv-lost').hidden = !(shown && status === 'lost');
    if (!$('tv-lost').hidden) {
      $('tv-lost').replaceChildren(qrCode(), el('p', {}, 'Das Handy antwortet nicht. Bildschirm einschalten oder neu scannen.'));
    }
    $('tv-fullscreen').hidden = Boolean(document.fullscreenElement) || !document.documentElement.requestFullscreen;
  }

  $('tv-fullscreen').addEventListener('click', () => {
    enterFullscreen();
    play('weiter', true);
  });
  $('tv-back').addEventListener('click', () => window.history.back());
  document.addEventListener('fullscreenchange', render);
  window.addEventListener('popstate', close);

  // ==================== START ====================
  Fernseher.connect('menu', { snapshot: () => ({ view: 'menu' }), onChange: renderPage });
  renderPage();
  const saved = Funk.session.get(HOST_KEY);
  if (device === 'tv' && window.history.state && window.history.state.tv && saved && isGame(saved.game)) open(saved.game);
  else if (document.body.classList.contains('is-tv')) tiles.find(tile => areaOf(tile) === area).focus({ preventScroll: true });
})();
