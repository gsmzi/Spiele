/*
 * Spielen mit Fernseher und Handy: Das Handy führt das Spiel und steuert, der Fernseher zeigt es.
 *
 * Dieselbe Spielseite läuft in drei Rollen:
 *   allein    wie immer, ein Bildschirm (oder Beamer und Laptop-Fenster)
 *   Handy     nach dem Scannen des QR-Codes (#tv=Schlüssel): schickt nach jeder Änderung ein Bild
 *             des Spielstands an den Fernseher; <html> trägt dann die Klasse is-remote
 *   Anzeige   in der Startseite am Fernseher eingebettet (?anzeige): zeichnet nur, was vom Handy
 *             kommt; <html> trägt die Klasse is-display
 * Den Fernseher selbst (QR-Code, Verbindung, Ton) betreut anzeige.js auf der Startseite.
 */
window.Fernseher = (function () {
  'use strict';

  const { el } = Basis;
  const ROOT = new URL('../', document.currentScript.src).href;
  const LINK_KEY = 'tv.handy';     // Schlüssel des verbundenen Fernsehers
  const VIEW_KEY = 'tv.ansicht';   // zuletzt gezeigte Ansicht, um nach dem Neuladen weiterzuspielen
  const PING_MS = 5000;
  const LOST_MS = 13000;
  const PUSH_MS = 90;              // so oft geht beim Drehen oder Tippen höchstens ein Stand hinaus
  const TICK_MS = 110;

  const isDisplay = window.parent !== window && new URLSearchParams(location.search).has('anzeige');

  let game = null;
  let handlers = {};
  let secret = null;
  let room = null;
  let run = 0;             // zählt Verbindungen, damit alte nichts mehr bewirken
  let status = 'off';      // off | connecting | connected | lost | replaced
  let heardAt = 0;
  let lastStateSent = 0;
  let pushTimer = null;
  let pushedAt = 0;
  let lastTick = 0;

  // ==================== HANDY ====================
  const send = message => (room ? room.send(message) : Promise.resolve(0));

  async function flush() {
    pushTimer = null;
    pushedAt = Date.now();
    const snapshot = handlers.snapshot();
    Funk.session.set(VIEW_KEY, `${game}:${snapshot.view}`);
    if (status !== 'connected') return;
    const n = await send({ type: 'state', game, snapshot, design: Design.chosen });
    if (n > lastStateSent) lastStateSent = n;
  }

  // Den Stand erst nach der laufenden Änderung abholen und schnelle Folgen zusammenfassen
  function push() {
    if (!secret || pushTimer) return;
    pushTimer = setTimeout(flush, Math.max(0, pushedAt + PUSH_MS - Date.now()));
  }

  // Einmaliges wie Töne oder das große X, das nicht zum Spielstand gehört
  function cue(name, value) {
    if (status !== 'connected') return false;
    send({ type: 'cue', name, value });
    return true;
  }

  // Ist ein Fernseher verbunden, kommt der Ton von dort.
  function routeSound(name) {
    if (isDisplay) return true;
    if (name === 'tick') {
      if (Date.now() - lastTick < TICK_MS) return status === 'connected';
      lastTick = Date.now();
    }
    return cue('sound', name);
  }

  function setStatus(next) {
    if (status === next) return;
    const wasLinked = document.documentElement.classList.contains('is-remote');
    status = next;
    document.documentElement.classList.toggle('is-remote', Boolean(secret));
    renderStrip();
    if (wasLinked !== Boolean(secret) && handlers.onChange) handlers.onChange();
  }

  function leave(next = 'off') {
    run++;
    if (room) room.close();
    room = null;
    secret = null;
    Funk.session.set(LINK_KEY, null);
    Funk.keepAwake(false);
    setStatus(next);
  }

  async function link(newSecret) {
    if (room) room.close();
    room = null;
    secret = newSecret;
    lastStateSent = 0;
    const mine = ++run;
    Funk.session.set(LINK_KEY, secret);
    Funk.keepAwake();
    setStatus('connecting');

    const opened = await Funk.openRoom(secret, 'handy', {
      onOpen: () => send({ type: 'join' }),
      onMessage(message) {
        if (mine !== run) return;
        heardAt = Date.now();
        Design.adopt(message.design);
        if (message.type === 'welcome') {
          if (message.to !== opened.me) return leave('replaced');
          setStatus('connected');
          push();
        } else if (message.type === 'pong') {
          if (status === 'lost') setStatus('connected');
          // Dem Fernseher fehlt der letzte Stand, z. B. nach einem kurzen Verbindungsabbruch
          if (message.stateN !== lastStateSent) push();
        } else if (message.type === 'ask' && handlers.onAsk) {
          handlers.onAsk(message.name, message.value);
        } else if (message.type === 'open' && message.game !== game && /^[a-z]+$/.test(message.game)) {
          location.href = `${ROOT}${message.game}/index.html`;   // am Fernseher wurde ein anderes Spiel gewählt
        }
      }
    });
    if (mine !== run) opened.close();
    else room = opened;
  }

  setInterval(() => {
    if (!room) return;
    room.send({ type: status === 'connecting' ? 'join' : 'ping' });
    if (status === 'connected' && Date.now() - heardAt > LOST_MS) setStatus('lost');
  }, PING_MS);

  function wake() {
    if (!room || document.visibilityState !== 'visible') return;
    room.wake();
    room.send({ type: 'ping' });
  }

  async function disconnect() {
    await send({ type: 'stop' });
    leave();
  }

  // Leiste über dem Spiel: Verbindung und Trennen
  const STATUS_TEXT = {
    connecting: 'Verbindung zum Fernseher wird aufgebaut …',
    connected: 'Mit dem Fernseher verbunden',
    lost: 'Der Fernseher antwortet nicht …',
    replaced: 'Ein anderes Handy steuert jetzt den Fernseher.'
  };
  const strip = el('div', { class: 'tv-strip', role: 'status' });

  function renderStrip() {
    if (status === 'off') {
      strip.remove();
      return;
    }
    strip.dataset.status = status;
    strip.replaceChildren(
      el('span', { class: 'tv-status' }, STATUS_TEXT[status]),
      status === 'replaced' ? el('button', { class: 'btn btn-small', onclick: () => setStatus('off') }, 'Schließen')
        : el('button', { class: 'btn btn-small', onclick: disconnect }, 'Trennen'));
    if (!strip.isConnected) document.body.prepend(strip);
  }

  // Schlüssel aus dem QR-Code übernehmen und aus der Adresszeile entfernen
  function secretFromAddress() {
    const [, found] = location.hash.match(/^#tv=(.+)$/) || [];
    if (!found) return null;
    window.history.replaceState(null, '', location.pathname + location.search);
    return Funk.isSecret(found) ? found : null;
  }

  function startPhone() {
    if (!Funk.available) return;
    const start = found => link(found).catch(e => {
      console.warn('Verbindung zum Fernseher fehlgeschlagen:', e);
      leave();
    });
    const found = secretFromAddress() || Funk.session.get(LINK_KEY);
    if (Funk.isSecret(found)) start(found);
    window.addEventListener('hashchange', () => {
      const next = secretFromAddress();
      if (next) start(next);
    });
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    // Mit „Zurück“ kann eine alte Seite wieder auftauchen: Sie muss sich neu anmelden.
    window.addEventListener('pageshow', e => { if (e.persisted && secret) start(secret); });
  }

  // ==================== ANZEIGE ====================
  function startDisplay() {
    // Der gespeicherte Stand dieses Geräts gehört einem anderen Spiel und bleibt unberührt.
    Basis.store.set = Basis.store.remove = () => {};
    let previous = null;
    let last = '';
    window.addEventListener('message', e => {
      if (e.source !== window.parent || e.origin !== location.origin || !e.data) return;
      const { kind, snapshot, name, value } = e.data;
      if (kind === 'cue' && handlers.onCue) handlers.onCue(name, value);
      if (kind !== 'state') return;
      const text = JSON.stringify(snapshot);
      if (text === last) return;
      last = text;
      handlers.show(snapshot, previous);
      previous = JSON.parse(text);   // Das Spiel arbeitet mit snapshot weiter
    });
    window.parent.postMessage({ kind: 'ready', game }, location.origin);
  }

  // Anzeige: das Handy um etwas bitten, das nur dort liegt (kommt bei onAsk an, Antwort mit cue)
  function ask(name, value) {
    if (isDisplay) window.parent.postMessage({ kind: 'ask', name, value }, location.origin);
  }

  /*
   * Schließt ein Spiel an. Erst aufrufen, wenn das Spiel fertig aufgebaut ist.
   *   snapshot()            Handy: liefert { view: 'start' | 'game' | 'end', … }; geht als JSON hinaus
   *   show(next, previous)  Anzeige: zeichnet diesen Stand
   *   onCue(name, value)    Anzeige: Einmaliges, siehe cue()
   *   onAsk(name, value)    Handy: Bitte der Anzeige, siehe ask()
   *   onChange()            Handy: gerade verbunden oder getrennt, neu zeichnen
   */
  function connect(id, options) {
    game = id;
    handlers = options;
    if (isDisplay) startDisplay();
    else startPhone();
    Design.onPick(push);
  }

  Basis.routeSound(routeSound);
  if (isDisplay) document.documentElement.classList.add('is-display');

  return {
    connect, push, cue, ask, isDisplay,
    // Ein Fernseher ist im Spiel (auf diesem Gerät oder gekoppelt)
    get active() { return isDisplay || Boolean(secret); },
    get isRemote() { return Boolean(secret); },
    // Das Handy wurde mitten im Spiel neu geladen
    wasPlaying: id => Boolean(Funk.session.get(LINK_KEY)) && Funk.session.get(VIEW_KEY) === `${id}:game`
  };
})();
