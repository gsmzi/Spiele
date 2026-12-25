/*
 * Eigene Handys der Teams: Jedes Team scannt einen QR-Code und schickt seine Tipps selbst.
 *
 * Das Gerät, auf dem das Spiel läuft (Rechner oder Handy der Spielleitung), öffnet dafür einen
 * eigenen verschlüsselten Raum. Er ist unabhängig vom Fernseher: Mit dem QR-Code für die Teams
 * lässt sich das Spiel weder steuern noch die Lösung sehen.
 *
 * Nachrichten können verloren gehen. Deshalb wiederholen beide Seiten regelmäßig ihren ganzen
 * Stand, und das Spiel bestätigt jeden Tipp mit dessen Nummer (acks).
 */
window.TeamHandys = (function () {
  'use strict';

  const ROOT = new URL('../', document.currentScript.src).href;
  const HOST_KEY = 'team.raum';
  const PHONE_KEY = 'team.platz';
  const BEAT_MS = 4000;
  const GONE_MS = 13000;
  const PUSH_MS = 120;
  const MAX_DEVICES = 60;

  // ==================== SPIEL ====================
  /*
   *   page                  Seite für die Handys, z. B. 'schaetzduell/team.html'
   *   view()                liefert, was die Handys sehen dürfen; geht als JSON an alle
   *   onTip(team, key, tip) neuer Tipp; true, wenn er gilt
   *   onChange()            ein Handy ist dazugekommen, weg oder hat das Team gewechselt
   */
  function createHost({ page, view, onTip, onChange }) {
    const devices = new Map();   // Kennung → { team, seenAt, v }
    let secret = null;
    let room = null;
    let timer = null;
    let pushedAt = 0;

    function flush() {
      clearTimeout(timer);
      timer = null;
      pushedAt = Date.now();
      if (!room) return;
      const acks = {};
      devices.forEach((device, id) => { acks[id] = device.v; });
      room.send({ type: 'state', view: view(), acks });
    }

    // Den Stand erst nach der laufenden Änderung abholen und schnelle Folgen zusammenfassen
    function push() {
      if (secret && !timer) timer = setTimeout(flush, Math.max(0, pushedAt + PUSH_MS - Date.now()));
    }

    function receive({ type, id, team, key, tip, v }) {
      if (type !== 'team' || !Funk.isSecret(id)) return;
      const known = devices.get(id);
      if (!known && devices.size >= MAX_DEVICES) return;
      const device = { team: Number.isInteger(team) ? team : null, seenAt: Date.now(), v: known ? known.v : 0 };
      devices.set(id, device);
      if (device.team !== null && tip && v > device.v && onTip(device.team, key, tip)) {
        device.v = v;
        push();
      }
      if (!known) push();
      if (!known || known.team !== device.team) onChange();
    }

    function beat() {
      if (!room) return;
      const before = devices.size;
      devices.forEach((device, id) => { if (Date.now() - device.seenAt > GONE_MS) devices.delete(id); });
      if (devices.size !== before) onChange();
      flush();
    }

    // Liefert true, wenn die Handys von vorhin (vor dem Neuladen) noch passen.
    function open() {
      if (secret) return true;
      const saved = Funk.session.get(HOST_KEY);
      const again = Funk.isSecret(saved);
      secret = again ? saved : Funk.createSecret();
      Funk.session.set(HOST_KEY, secret);
      Funk.keepAwake();
      Funk.openRoom(secret, 'spiel', { onOpen: push, onMessage: receive }).then(opened => {
        room = opened;
        setInterval(beat, BEAT_MS);
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') room.wake(); });
      }).catch(e => console.error('Verbindung zu den Handys nicht möglich:', e));
      return again;
    }

    return {
      open, push,
      count: team => [...devices.values()].filter(device => device.team === team).length,
      get url() { return secret ? `${ROOT}${page}#team=${secret}` : ''; }
    };
  }

  // ==================== HANDY ====================
  /*
   *   onView(view, info)  neuer Stand vom Spiel
   *   onStatus(status)    fehlt | connecting | connected | lost
   */
  function createPhone({ onView, onStatus }) {
    // team: Platz; key, tip, v: letzter abgeschickter Tipp mit Frage und Nummer
    let mine = { secret: null, id: null, team: null, key: null, tip: null, v: 0 };
    let room = null;
    let status = '';
    let heardAt = 0;
    let host = null;
    let hostN = 0;

    function setStatus(next) {
      if (status === next) return;
      status = next;
      onStatus(status);
    }

    function hello() {
      const { secret, ...message } = mine;
      if (room) room.send({ type: 'team', ...message });
    }

    function change(update) {
      Object.assign(mine, update);
      Funk.session.set(PHONE_KEY, mine);
      hello();
    }

    function receive(message) {
      if (message.type !== 'state') return;
      if (message.from === host && message.n < hostN) return;   // überholt
      host = message.from;
      hostN = message.n;
      heardAt = Date.now();
      setStatus('connected');
      onView(message.view, { arrived: message.acks[mine.id] >= mine.v });
    }

    function start() {
      const [, found] = location.hash.match(/^#team=(.+)$/) || [];
      if (found) window.history.replaceState(null, '', location.pathname + location.search);
      const saved = Funk.session.get(PHONE_KEY);
      const secret = Funk.isSecret(found) ? found : saved && saved.secret;
      if (!Funk.available || !Funk.isSecret(secret)) return setStatus('fehlt');
      mine = saved && saved.secret === secret ? saved : { ...mine, secret, id: Funk.createSecret(), team: null, key: null, tip: null, v: 0 };
      Funk.session.set(PHONE_KEY, mine);
      Funk.keepAwake();
      if (room) room.close();
      room = null;
      setStatus('connecting');
      Funk.openRoom(secret, 'team', { onOpen: hello, onMessage: receive }).then(opened => { room = opened; });
    }

    setInterval(() => {
      hello();
      if (status === 'connected' && Date.now() - heardAt > GONE_MS) setStatus('lost');
    }, BEAT_MS);
    const wake = () => {
      if (!room || document.visibilityState !== 'visible') return;
      room.wake();
      hello();
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    window.addEventListener('hashchange', start);
    setTimeout(start);   // erst, wenn der Aufrufer sein Handy-Objekt hat

    return {
      get team() { return mine.team; },
      tipFor: key => (mine.key === key ? mine.tip : null),
      pickTeam: team => change({ team, key: null, tip: null }),
      // Die Uhrzeit als Nummer steigt auch nach dem Neuladen weiter.
      sendTip: (key, tip) => change({ key, tip, v: Math.max(Date.now(), mine.v + 1) })
    };
  }

  return { createHost, createPhone };
})();
