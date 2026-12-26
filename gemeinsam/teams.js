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
  const CODE_KEY = 'team.code';
  const BEAT_MS = 4000;
  const GONE_MS = 13000;
  const PUSH_MS = 120;
  const DIRECT_MS = 50;       // so dicht folgen Nachrichten an ein einzelnes Handy höchstens
  const RETRY_MS = 600;       // so lange wartet das Handy auf die Bestätigung, dann schickt es noch einmal
  const MAX_DEVICES = 60;
  const PAGE = /^[a-z]+\/team\.html$/;
  const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // ohne 0, O, 1, I und L, die sich leicht verwechseln lassen
  const WORD = /^[A-HJKMNP-Z2-9]{5}$/;
  const SITE = 'is.gd/teamspiele';                       // führt zur Startseite, dort steht das Feld für den Code

  const WAYS = [['zettel', 'Spielleitung trägt ein'], ['handys', 'Teams am eigenen Handy']];

  // ==================== SPIEL ====================
  /*
   *   page                  Seite für die Handys, z. B. 'schaetzduell/team.html'
   *   view()                liefert, was die Handys sehen dürfen; geht als JSON an alle
   *   onTip(team, key, tip, id)  neuer Tipp; true, wenn er gilt
   *   onChange()            ein Handy ist dazugekommen, weg oder hat das Team gewechselt
   *   each                  jedes Handy sieht etwas anderes: view(id) gilt nur für dieses Gerät,
   *                         push(id) schickt nur ihm etwas. Für Spiele in Echtzeit mit vielen Geräten.
   *                         Eingaben gelten dann auch ohne gewähltes Team.
   *   withCode              dazu ein kurzer Code für Computer ohne Kamera (siehe joinByCode). Er ist leichter zu
   *                         erraten als der QR-Code, deshalb nur für Spiele ohne persönliche Eingaben.
   *   keep                  unter diesem Namen merkt sich der Tab den Schlüssel des Raums
   */
  function createHost({ page, view, onTip, onChange, each = false, withCode = false, keep = HOST_KEY }) {
    const devices = new Map();   // Kennung → { team, seenAt, v, address, away }
    let secret = null;
    let room = null;
    let run = 0;                 // zählt Räume, damit ein geschlossener nichts mehr bewirkt
    let beating = null;
    let timer = null;
    let pushedAt = 0;
    let online = false;
    let word = '';

    function openCode() {
      const saved = Funk.session.get(CODE_KEY);
      word = WORD.test(saved || '') ? saved : Array.from(crypto.getRandomValues(new Uint32Array(5)), n => LETTERS[n % LETTERS.length]).join('');
      Funk.session.set(CODE_KEY, word);
      let desk = null;
      Funk.openRoom(`code:${word}`, 'spiel', { onOpen() {}, onMessage: m => { if (m.type === 'wo' && desk) desk.send({ type: 'da', page, secret }, m.from); } }).then(opened => { desk = opened; });
    }

    function flushTo(id) {
      const device = devices.get(id);
      if (!device) return;
      clearTimeout(device.timer);
      device.timer = null;
      device.pushedAt = Date.now();
      if (room) room.send({ type: 'state', page, view: view(id), acks: { [id]: device.v }, design: Design.shown }, device.address);
    }

    function pushTo(id) {
      const device = devices.get(id);
      if (!device || device.timer) return;
      device.timer = setTimeout(flushTo, Math.max(0, (device.pushedAt || 0) + DIRECT_MS - Date.now()), id);
    }

    function flush() {
      clearTimeout(timer);
      timer = null;
      pushedAt = Date.now();
      if (!room) return;
      if (each) return devices.forEach((_, id) => flushTo(id));
      const acks = {};
      devices.forEach((device, id) => { acks[id] = device.v; });
      room.send({ type: 'state', page, view: view(), acks, design: Design.shown });
    }

    // Den Stand erst nach der laufenden Änderung abholen und schnelle Folgen zusammenfassen
    function push(id) {
      if (each && id) return pushTo(id);
      if (secret && !timer) timer = setTimeout(flush, Math.max(0, pushedAt + PUSH_MS - Date.now()));
    }

    function receive({ type, id, team, key, tip, v, away, note = null, from }) {
      if (type !== 'team' || !Funk.isSecret(id)) return;
      const known = devices.get(id);
      if (!known && devices.size >= MAX_DEVICES) return;
      const device = known || { v: 0 };
      const before = known ? `${known.team} ${known.away}` : null;
      const isBack = !known || (known.away && !away);
      Object.assign(device, { team: Number.isInteger(team) ? team : null, seenAt: Date.now(), address: from, away: Boolean(away), note });
      devices.set(id, device);
      if ((each || device.team !== null) && tip && v > device.v && onTip(device.team, key, tip, id)) {
        device.v = v;
        push(id);
      }
      if (isBack) push(id);
      if (before !== `${device.team} ${device.away}`) onChange();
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
      const saved = Funk.session.get(keep);
      const again = Funk.isSecret(saved);
      secret = again ? saved : Funk.createSecret();
      Funk.session.set(keep, secret);
      Funk.keepAwake();
      if (withCode) openCode();
      const mine = ++run;
      const onOpen = () => {
        if (mine !== run) return;
        push();
        if (!online) onChange(online = true);
      };
      const onMessage = message => { if (mine === run) receive(message); };
      Funk.openRoom(secret, 'spiel', { onOpen, onMessage }).then(opened => {
        if (mine !== run) return opened.close();
        room = opened;
        beating = setInterval(beat, BEAT_MS);
      }).catch(e => console.error('Verbindung zu den Handys nicht möglich:', e));
      return again;
    }

    // Raum schließen und vergessen: Der alte QR-Code gilt danach nicht mehr.
    function close() {
      run++;
      clearInterval(beating);
      clearTimeout(timer);
      timer = null;
      devices.forEach(device => clearTimeout(device.timer));
      devices.clear();
      if (room) room.close();
      room = secret = null;
      online = false;
      Funk.session.set(keep, null);
    }

    document.addEventListener('visibilitychange', () => { if (room && document.visibilityState === 'visible') room.wake(); });

    return {
      open, close, push,
      count: team => [...devices.values()].filter(device => device.team === team).length,
      // Alle Handys, auch solche, deren Bildschirm gerade aus ist (away); note siehe phone.tell
      list: () => [...devices].map(([id, { team, away, note }]) => ({ id, team, away, note })),
      get online() { return online; },
      get code() { return word ? { site: SITE, word } : null; },
      get url() { return secret ? `${ROOT}${page}#team=${secret}` : ''; }
    };
  }

  // Computer ohne Kamera: fragt mit dem kurzen Code nach dem Raum und zieht dorthin um. onFail(): Code unbekannt
  function joinByCode(text, onFail) {
    const wanted = String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!Funk.available || !WORD.test(wanted)) return onFail();
    let room = null;
    let tries = 0;
    const ask = setInterval(() => {
      if (++tries > 12) {
        clearInterval(ask);
        if (room) room.close();
        return onFail();
      }
      if (room) room.send({ type: 'wo' });
    }, 700);
    Funk.openRoom(`code:${wanted}`, 'team', {
      onOpen: () => { if (room) room.send({ type: 'wo' }); },
      onMessage({ type, page, secret }) {
        if (type !== 'da' || !PAGE.test(page) || !Funk.isSecret(secret)) return;
        clearInterval(ask);
        location.href = `${ROOT}${page}#team=${secret}`;
      }
    }).then(opened => { room = opened; });
  }

  // ==================== ANZEIGE IM SPIEL ====================
  /*
   * Auswahl im Startmenü (settings.tips), wer die Tipps eintippt. Ohne Online-Fassung gibt es
   * keine Verbindung. Elemente mit data-tips="zettel" oder "handys" sind nur passend zu sehen.
   * text: Hinweis, wenn eigene Handys gewählt sind
   */
  function createSetting(choices, info, settings, change, text = 'Vor der ersten Frage erscheint ein QR-Code. Pro Team reicht ein Handy.') {
    let refused = false;
    const active = () => settings.tips === 'handys' && Funk.available;
    return {
      get active() { return active(); },
      render() {
        Basis.renderChoices(choices, WAYS, way => (way === 'handys') === active(), way => change(() => {
          refused = way === 'handys' && !Funk.available;
          if (!refused) settings.tips = way;
        }));
        info.textContent = refused ? 'Eigene Handys gehen nur in der Online-Fassung: gsmzi.github.io/Spiele'
          : active() ? text : '';
        document.querySelectorAll('[data-tips]').forEach(node => { node.hidden = (node.dataset.tips === 'handys') !== active(); });
      }
    };
  }

  // Ansage zum QR-Code vor der ersten Frage
  const joinText = () => ['Handys verbinden',
    `${Fernseher.isRemote ? 'Der QR-Code steht auf dem Fernseher. ' : ''}Ein Handy pro Team scannt den Code und tippt das eigene Team an.`];

  function renderQr(box, url) {
    if (!url || box.dataset.url === url) return;
    box.dataset.url = url;
    box.replaceChildren(QR.svg(url, 'QR-Code für die Handys der Teams'));
  }

  // Stand auf der Karte eines Teams; joining: Es geht noch ums Verbinden, given: Text für einen Tipp, der da ist
  function status(count, { joining, ready, given }) {
    const connected = count > 1 ? `${count} Handys verbunden` : count ? 'Handy verbunden' : 'kein Handy';
    return Basis.el('div', { class: 'tip-status' + ((joining ? count > 0 : ready) ? ' is-ready' : '') },
      joining || (!ready && !count) ? connected : ready ? given : 'überlegt noch');
  }

  // Nur diese Teile der Karten auffrischen: Ein Feld, in das gerade getippt wird, darf nicht neu entstehen.
  function refreshCards(scoreboard, extra) {
    scoreboard.querySelectorAll('.team').forEach((card, i) => {
      const old = card.querySelector('.tip, .tip-status, .bets');
      if (old && !old.contains(document.activeElement)) old.replaceWith(extra(i) || '');
    });
  }

  // ==================== HANDY ====================
  /*
   *   page                diese Seite, wie bei createHost
   *   onView(view, info)  neuer Stand vom Spiel
   *   onStatus(status)    fehlt | connecting | connected | lost
   */
  function createPhone({ page, onView, onStatus }) {
    // team: Platz; key, tip, v: letzter abgeschickter Tipp mit Frage und Nummer
    let mine = { secret: null, id: null, team: null, key: null, tip: null, v: 0 };
    let room = null;
    let status = '';
    let heardAt = 0;
    let host = null;
    let hostN = 0;
    let acked = 0;       // Nummer des letzten bestätigten Tipps
    let retry = null;
    let note = null;

    function setStatus(next) {
      if (status === next) return;
      status = next;
      onStatus(status);
    }

    function hello() {
      const { secret, ...message } = mine;
      if (acked >= mine.v) delete message.tip;     // Was angekommen ist, muss nicht alle paar Sekunden noch einmal hin.
      if (room) room.send({ type: 'team', ...message, note, away: document.visibilityState !== 'visible' });
    }

    function change(update) {
      Object.assign(mine, update);
      Funk.session.set(PHONE_KEY, mine);
      hello();
      clearTimeout(retry);
      if (update.v) retry = setTimeout(() => { if (acked < mine.v) hello(); }, RETRY_MS);
    }

    function receive(message) {
      if (message.type !== 'state') return;
      // Die Spielleitung hat das Spiel gewechselt: Mit demselben Raum und Team geht es dort weiter.
      if (message.page !== page && PAGE.test(message.page)) return location.replace(ROOT + message.page);
      if (message.from === host && message.n < hostN) return;   // überholt
      host = message.from;
      hostN = message.n;
      heardAt = Date.now();
      Design.show(message.design);
      setStatus('connected');
      acked = message.acks[mine.id] || 0;
      onView(message.view, { arrived: acked >= mine.v });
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
      if (!room) return;
      if (document.visibilityState === 'visible') room.wake();
      hello();             // sagt dem Spiel auch, dass der Bildschirm gerade ausgeht
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    window.addEventListener('hashchange', start);
    setTimeout(start);   // erst, wenn der Aufrufer sein Handy-Objekt hat

    return {
      get team() { return mine.team; },
      get id() { return mine.id; },
      tipFor: key => (mine.key === key ? mine.tip : null),
      // Kurze Nachricht über den Stand hier, zum Beispiel welches große Bild schon da ist (siehe list beim Spiel)
      tell(text) {
        if (note === text) return;
        note = text;
        hello();
      },
      pickTeam: team => change({ team, key: null, tip: null }),
      // Die Uhrzeit als Nummer steigt auch nach dem Neuladen weiter.
      sendTip: (key, tip) => change({ key, tip, v: Math.max(Date.now(), mine.v + 1) })
    };
  }

  return { createHost, createPhone, joinByCode, createSetting, joinText, renderQr, status, refreshCards };
})();
