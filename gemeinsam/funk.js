/*
 * Verschlüsselte Verbindung zwischen zwei Seiten: Handy (Steuerung) und Fernseher (Anzeige)
 * oder Spiel und Handys der Teams.
 *
 * Die Spiele liegen auf einem reinen Dateiserver, deshalb vermitteln öffentliche MQTT-Dienste.
 * Eine Seite erzeugt einen Zufallsschlüssel und zeigt ihn als QR-Code. Alle Nachrichten sind
 * damit verschlüsselt (AES-GCM), auch der Name des Themas ist daraus abgeleitet. Der Schlüssel
 * steht im Teil hinter dem # der Adresse und wird dadurch an keinen Server geschickt.
 * Jede Nachricht geht über alle Dienste gleichzeitig, damit der Ausfall eines Dienstes nicht stört.
 */
window.Funk = (function () {
  'use strict';

  const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  const KEEPALIVE_MS = 15000;
  const SILENCE_MS = 40000;
  const MAX_RETRY_MS = 15000;
  const SECRET = /^[\w-]{22}$/;
  const PARTNER = { tv: 'handy', handy: 'tv', spiel: 'team', team: 'spiel' };

  const utf8 = new TextEncoder();

  // Verschlüsseln geht nur auf https-Seiten (und zum Testen auf localhost).
  const available = /^https?:$/.test(location.protocol) && Boolean(window.crypto && crypto.subtle);

  // ==================== MQTT ====================
  // Sehr kleiner Client (Version 3.1.1, nur QoS 0): abonniert feste Themen und verbindet sich selbst neu.
  function concat(...parts) {
    const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
    let pos = 0;
    for (const p of parts) {
      out.set(p, pos);
      pos += p.length;
    }
    return out;
  }

  function text(value) {
    const bytes = utf8.encode(value);
    return concat([bytes.length >> 8, bytes.length & 255], bytes);
  }

  function packet(header, ...body) {
    const content = concat(...body);
    const length = [];
    let rest = content.length;
    do {
      const digit = rest % 128;
      rest = Math.floor(rest / 128);
      length.push(rest > 0 ? digit | 128 : digit);
    } while (rest > 0);
    return concat([header], length, content);
  }

  // Liest das erste vollständige Paket aus dem Puffer, sonst null
  function readPacket(buffer) {
    let length = 0;
    let pos = 1;
    for (let shift = 0; ; shift += 7) {
      if (pos >= buffer.length) return null;
      const digit = buffer[pos++];
      length += (digit & 127) * 2 ** shift;
      if (digit < 128) break;
      if (shift === 21) throw new Error('Ungültige Paketlänge');
    }
    if (buffer.length < pos + length) return null;
    return { header: buffer[0], body: buffer.subarray(pos, pos + length), rest: buffer.slice(pos + length) };
  }

  function connectMqtt(url, topics, { onOpen, onMessage }) {
    let socket = null;
    let open = false;
    let closed = false;
    let retries = 0;
    let retryTimer = 0;
    let startedAt = 0;
    let lastPacketAt = 0;

    function handle(ws, { header, body }) {
      const type = header >> 4;
      if (type === 2) {                         // angenommen: Themen abonnieren
        if (body[1] !== 0) ws.close();
        else ws.send(packet(0x82, [0, 1], ...topics.flatMap(topic => [text(topic), [0]])));
      } else if (type === 9) {                  // abonniert
        open = true;
        retries = 0;
        onOpen();
      } else if (type === 3) {                  // Nachricht
        const qos = (header >> 1) & 3;
        const end = 2 + (body[0] << 8) + body[1];
        onMessage(new TextDecoder().decode(body.subarray(2, end)), body.slice(end + (qos > 0 ? 2 : 0)));
      }
    }

    function drop() {
      clearTimeout(retryTimer);
      const old = socket;
      socket = null;
      open = false;
      if (old) old.close();
    }

    function start() {
      drop();
      if (closed) return;
      startedAt = lastPacketAt = Date.now();
      const ws = new WebSocket(url, 'mqtt');
      let buffer = new Uint8Array(0);
      socket = ws;
      ws.binaryType = 'arraybuffer';
      ws.onopen = () => {
        const clientId = `sp${crypto.getRandomValues(new Uint32Array(2)).join('')}`;
        ws.send(packet(0x10, text('MQTT'), [4, 2, 0, 60], text(clientId)));
      };
      ws.onmessage = e => {
        if (ws !== socket) return;
        lastPacketAt = Date.now();
        buffer = concat(buffer, new Uint8Array(e.data));
        try {
          for (let p = readPacket(buffer); p; p = readPacket(buffer)) {
            buffer = p.rest;
            handle(ws, p);
          }
        } catch (err) {
          ws.close();
        }
      };
      ws.onclose = () => {
        if (ws !== socket) return;
        drop();
        retryTimer = setTimeout(start, Math.min(1000 * 2 ** retries++, MAX_RETRY_MS));
      };
    }

    const keepalive = setInterval(() => {
      if (!socket) return;
      if (Date.now() - lastPacketAt > SILENCE_MS) start();
      else if (open) socket.send(packet(0xc0));
    }, KEEPALIVE_MS);

    start();

    return {
      publish(target, payload) {
        if (!open || socket.readyState !== WebSocket.OPEN) return false;
        socket.send(packet(0x30, text(target), payload));
        return true;
      },
      // Nach dem Aufwecken des Handys: tote Verbindung sofort ersetzen statt auf den Zeitablauf zu warten
      wake() {
        const stale = open ? Date.now() - lastPacketAt > 10000 : Date.now() - startedAt > 3000;
        if (stale) start();
      },
      close() {
        closed = true;
        clearInterval(keepalive);
        drop();
      }
    };
  }

  // ==================== VERSCHLÜSSELTER RAUM ====================
  function createSecret() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /*
   * side: 'tv' oder 'handy' (Fernseher), 'spiel' oder 'team' (Handys der Teams, siehe teams.js).
   * Jede Nachricht trägt ihren Absender (from) und eine laufende Nummer (n). Mit send(message, from)
   * geht sie nur an dieses eine Gerät: Bei vielen Handys muss sonst jedes alles mitlesen.
   */
  async function openRoom(secret, side, { onOpen, onMessage }) {
    const derive = async purpose =>
      new Uint8Array(await crypto.subtle.digest('SHA-256', utf8.encode(`spiele:${purpose}:${secret}`)));
    const key = await crypto.subtle.importKey('raw', await derive('key'), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const name = Array.from((await derive('topic')).slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
    const inbox = `spiele/${name}/${side}`;
    const outbox = `spiele/${name}/${PARTNER[side]}`;

    const me = createSecret();
    const topics = [inbox, `${inbox}/${me}`];
    const seen = new Set();
    let counter = 0;

    async function receive(topic, bytes) {
      let message;
      try {
        const params = { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: utf8.encode(topic) };
        message = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(params, key, bytes.slice(12))));
      } catch (e) {
        return;   // fremde oder beschädigte Nachricht
      }
      // Jede Nachricht kommt über mehrere Dienste an, nur die erste zählt.
      const id = `${message.from}:${message.n}`;
      if (seen.has(id)) return;
      seen.add(id);
      if (seen.size > 1000) seen.delete(seen.values().next().value);
      onMessage(message);
    }

    const clients = BROKERS.map(url => connectMqtt(url, topics, { onOpen, onMessage: receive }));

    return {
      me,
      // Liefert die laufende Nummer der Nachricht oder 0, wenn gerade kein Dienst erreichbar ist
      async send(message, to = null) {
        const target = to ? `${outbox}/${to}` : outbox;
        const n = ++counter;
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const params = { name: 'AES-GCM', iv, additionalData: utf8.encode(target) };
        const cipher = await crypto.subtle.encrypt(params, key, utf8.encode(JSON.stringify({ ...message, from: me, n })));
        const payload = concat(iv, new Uint8Array(cipher));
        return clients.filter(c => c.publish(target, payload)).length > 0 ? n : 0;
      },
      wake: () => clients.forEach(c => c.wake()),
      close: () => clients.forEach(c => c.close())
    };
  }

  // ==================== MERKEN BIS ZUM SCHLIESSEN DES TABS ====================
  const session = {
    get(key) {
      try {
        return JSON.parse(sessionStorage.getItem(`spiele.${key}`));
      } catch (e) {
        return null;
      }
    },
    set(key, value) {
      try {
        if (value === null) sessionStorage.removeItem(`spiele.${key}`);
        else sessionStorage.setItem(`spiele.${key}`, JSON.stringify(value));
      } catch (e) { /* Dann muss nach dem Neuladen neu gescannt werden */ }
    }
  };

  // Bildschirm anlassen, sonst schläft das Handy ein und die Verbindung bricht ab
  let awake = false;
  let lock = null;
  async function keepAwake(on = true) {
    awake = on;
    if (!on) {
      if (lock) lock.release().catch(() => {});
      lock = null;
      return;
    }
    if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
    } catch (e) { /* z. B. im Energiesparmodus nicht erlaubt */ }
  }
  document.addEventListener('visibilitychange', () => { if (awake) keepAwake(); });

  return { available, isSecret: value => SECRET.test(value || ''), createSecret, openRoom, session, keepAwake };
})();
