/*
 * Raumschiff Wackelkontakt: ein Flug, nur die Regeln, ohne Anzeige und ohne Verbindung.
 *
 * Jedes Schiff hat eine Besatzung aus Geräten. Jedes Gerät (station) hat ein eigenes Schaltpult
 * (panel) und bekommt laufend Befehle (order), deren Schalter auf einem anderen Gerät desselben
 * Schiffs sitzt. Geschaffte Befehle bringen das Schiff voran, verpasste geben eine Beule.
 *
 * t ist überall die Flugzeit in Millisekunden. Sie steht in der Pause still und kommt von außen,
 * genauso der Zufall. So lässt sich ein Flug ohne Uhr und Bildschirm durchspielen
 * (werkzeuge/raumschiff-pruefen.mjs).
 *
 * Phasen eines Schiffs:
 *   start    Countdown
 *   flug     Befehle laufen
 *   alarm    Asteroiden: Alle Geräte müssen gleichzeitig festhalten
 *   panne    Hülle kaputt: Alle halten gleichzeitig fest, dann geht es weiter
 *   sprung   zwischen zwei Sektoren, danach gibt es neue Schalter
 *   ziel     zu Hause
 *   wrack    Bruchlandung (nur, wenn alle in einem Schiff fliegen)
 */
window.Flug = (function () {
  'use strict';

  // ==================== STELLSCHRAUBEN ====================
  const PACE = { ruhig: 1.5, normal: 1, hektisch: 0.75 };
  const LIMIT_S = [16, 14.5, 13, 12, 11, 10, 9];     // Sekunden für einen Befehl, je Sektor
  const QUIZ_EXTRA_S = 4;                            // Rechnen und Nachdenken braucht länger
  const CREW_EXTRA_S = 0.6;                          // je Gerät über drei: Es rufen mehr Leute durcheinander
  const SWITCHES = [3, 4, 4, 5, 5, 6, 6];            // Schalter auf einem Gerät, je Sektor
  const ANSWERS = [4, 4, 6, 6, 6, 8, 8];             // Antworten auf einem Gerät, je Sektor
  const NEED = 5;              // Befehle je Gerät bis zum nächsten Sektor
  const HULL = 5;
  const MAX_CREW = 12;

  const START_MS = 3600;
  const JUMP_MS = 6500;
  const NEXT_MS = 700;         // Atempause bis zum nächsten Befehl
  const AFTER_MISS_MS = 1200;
  const URGENT = 0.35;         // ab diesem Rest der Zeit wird es eng
  const LOCK_MS = 2500;        // falsche Antwort: Pult klemmt kurz, sonst hilft wildes Drücken
  const GRACE_MS = 1500;       // so lange nach Ablauf zählt eine Antwort nicht als falsch

  const ALARM_MS = 10000;
  const ALARM_HOLD_MS = 1000;
  const REPAIR_HOLD_MS = 1800;
  const REPAIR_MAX_MS = 20000; // falls ein Gerät nicht mehr mitmacht
  const EASE = 1.2;            // nach jeder Panne gibt es mehr Zeit, damit langsame Teams auch ankommen
  const MAX_EASE = 2.5;
  const QUIET_MS = 16000;
  const NOTICE_MS = 3000;      // Ansage eines Zwischenfalls verdeckt das Pult
  const FINISH_MS = 45000;     // so lange dürfen die anderen noch fliegen, wenn das erste Schiff zu Hause ist
  const END_MS = 2500;

  const STATIONS = ['Brücke', 'Maschinenraum', 'Küche', 'Funkraum', 'Labor', 'Frachtraum', 'Krankenstation',
    'Gewächshaus', 'Waschküche', 'Sternwarte', 'Werkstatt', 'Schlafkoje'];

  const at = (list, sector) => list[Math.min(list.length, sector) - 1];

  /*
   *   no        Nummer des Flugs, damit späte Nachrichten aus einem früheren nicht zählen
   *   teams     Nummern der Teams, die fliegen
   *   crewOf    crewOf(team) liefert die Kennungen der Geräte, die gerade verbunden sind
   *   together  alle in einem Schiff: Ist die Hülle kaputt, ist der Flug vorbei
   *   mission   { quiz: false, gadgets, say } oder { quiz: true, pairs: [{ q, a }] }, siehe missionen.js
   *   random    () => 0 bis unter 1
   */
  function create({ no = 1, teams, crewOf, together = false, mission, sectors = 5, pace = 'normal', random = Math.random }) {
    const stations = new Map();     // Kennung des Geräts → Station
    const names = new Map();        // Kennung → Name der Station, bleibt den ganzen Flug
    const pairStats = new Map();    // Frage → { q, a, tries, missed, ms }
    const dirty = new Set();        // Geräte, die einen neuen Stand brauchen
    let stageDirty = true;
    let events = [];
    let counter = 0;                // fortlaufende Nummer für Befehle, Meldungen und Zwischenfälle
    let firstHome = null;
    let endAt = null;
    let over = false;

    const answers = mission.quiz ? [...new Set(mission.pairs.map(p => p.a))] : [];
    const ships = teams.map(team => ({
      team, phase: 'start', until: START_MS, sector: 0, done: 0, need: NEED, hull: HULL, crew: [],
      note: null, event: null, quietUntil: 0, dust: 0, incident: null, lastKind: null,
      time: null, place: null, ok: 0, missed: 0, ease: 1
    }));

    // ==================== HILFEN ====================
    const pick = list => list[Math.floor(random() * list.length)];
    function shuffle(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    }

    const emit = (type, ship, extra = {}) => events.push({ type, team: ship.team, ...extra });
    const active = ship => ship.crew.filter(s => !s.gone);
    // Jeder Schalter bekommt eine eigene Kennung, auch über Flüge hinweg eindeutig.
    const control = (gadget, value = 0) => ({ ...gadget, id: no * 100000 + ++counter, value });
    const wake = ship => { ship.crew.forEach(s => dirty.add(s.id)); stageDirty = true; };

    function say(ship, kind, text) {
      ship.note = { n: ++counter, kind, text };
      stageDirty = true;
    }

    // ==================== SCHALTPULTE ====================
    // So viele Stellungen hat ein Schalter; eine Taste hat keine, ihr Wert zählt die Drücke.
    const positions = g => (g.kind === 'stufe' ? g.max + 1 : g.kind === 'zustand' ? g.states.length : 0);
    // Breite Schalter (Stufen, drei Zustände) füllen eine Zeile, schmale teilen sie sich.
    const isWide = g => g.kind === 'stufe' || (g.states && g.states.length > 2);

    // Was andere Schiffe gerade haben, möglichst meiden: Sonst gehorcht man leicht dem Nachbarteam.
    const elsewhere = ship => new Set(ships.filter(x => x !== ship).flatMap(x => x.crew.flatMap(s => s.panel.map(c => c.name))));

    function buildSwitches(ship, count) {
      const wide = shuffle(mission.gadgets.filter(isWide));
      const narrow = shuffle(mission.gadgets.filter(g => !isWide(g)));
      const taken = new Set();
      const others = elsewhere(ship);
      const next = list => {
        const free = list.filter(g => !taken.has(g.name));
        const found = free.find(g => !others.has(g.name) && !ship.recent.has(g.name)) || free.find(g => !others.has(g.name)) || free[0] || list[0];
        taken.add(found.name);
        return found;
      };
      ship.crew.forEach(s => {
        const wides = Math.min(2 + (random() < 0.4 ? 1 : 0), count - 1);
        const panel = Array.from({ length: count }, (_, i) => next(i < wides ? wide : narrow));
        s.panel = shuffle(panel).map(g => control(g, Math.floor(random() * positions(g))));
      });
      ship.recent = taken;
    }

    function buildAnswers(ship, count) {
      const size = Math.min(count, answers.length);
      const others = elsewhere(ship);
      let stock = [];
      ship.crew.forEach(s => {
        const mine = [];
        while (mine.length < size) {
          if (!stock.length) stock = shuffle(answers).sort((a, b) => others.has(a) - others.has(b));
          const i = stock.findIndex(a => !mine.includes(a));
          if (i < 0) stock = [];
          else mine.push(...stock.splice(i, 1));
        }
        s.panel = mine.map(name => control({ kind: 'antwort', name }));
      });
    }

    // Nach einer richtigen Antwort steht auf der Taste etwas Neues.
    function replaceAnswer(ship, s, old) {
      const own = new Set(s.panel.map(c => c.name));
      const onBoard = new Set(ship.crew.flatMap(x => x.panel.map(c => c.name)));
      const wanted = new Set(ship.crew.map(x => x.order && x.order.answer));
      const others = elsewhere(ship);
      const free = answers.filter(a => !onBoard.has(a));
      const quiet = free.filter(a => !others.has(a));
      const fresh = quiet.length ? quiet : free.length ? free : answers.filter(a => !own.has(a) && !wanted.has(a));
      if (!fresh.length) return;
      s.panel = s.panel.map(c => (c === old ? control({ kind: 'antwort', name: pick(fresh) }) : c));
    }

    // ==================== BEFEHLE ====================
    function limitOf(ship) {
      const crew = active(ship).length;
      const seconds = at(LIMIT_S, ship.sector) + (mission.quiz ? QUIZ_EXTRA_S : 0) + Math.max(0, crew - 3) * CREW_EXTRA_S;
      return seconds * 1000 * PACE[pace] * ship.ease;
    }

    const isWanted = (ship, c) => ship.crew.some(x => x.order && (mission.quiz ? x.order.answer === c.name : x.order.control === c.id));

    function giveOrder(ship, s, t) {
      // Auf einem anderen Gerät, möglichst auf dem, das am längsten nichts zu tun hatte
      const others = active(ship).filter(x => x !== s);
      const candidates = (others.length ? shuffle(others).sort((a, b) => a.askedAt - b.askedAt) : [s]);
      for (const target of candidates) {
        const free = shuffle(target.panel).filter(c => !isWanted(ship, c));
        const wanted = free.find(c => c.name !== s.lastName) || free[0];
        if (!wanted) continue;
        const limit = limitOf(ship) * (t < ship.quietUntil ? 1.6 : 1);
        const order = { n: ++counter, target: target.id, control: wanted.id, born: t, limit, deadline: t + limit, urgent: false };
        if (mission.quiz) {
          const fitting = mission.pairs.filter(p => p.a === wanted.name);
          const fresh = fitting.filter(p => p.q !== s.lastQuestion);
          const pair = pick(fresh.length ? fresh : fitting);
          Object.assign(order, { answer: pair.a, text: pair.q });
          s.lastQuestion = pair.q;
        } else {
          const range = positions(wanted);
          order.value = range ? pick(Array.from({ length: range }, (_, i) => i).filter(i => i !== wanted.value)) : null;
          order.text = mission.say(wanted, order.value);
        }
        s.lastName = wanted.name;
        target.askedAt = t;
        s.order = order;
        dirty.add(s.id);
        stageDirty = true;
        return;
      }
      s.nextAt = t + 500;   // gerade ist jeder Schalter schon verlangt
    }

    // Steht der Schalter schon richtig? Das passiert, wenn während einer Ansage noch jemand gedrückt hat.
    function fulfilled(ship, order) {
      if (mission.quiz || order.value === null) return null;
      const holder = ship.crew.find(s => s.id === order.target);
      const c = holder && holder.panel.find(x => x.id === order.control);
      return c && c.value === order.value ? { holder, control: c } : null;
    }

    function record(order, missed, t) {
      if (!mission.quiz) return;
      const key = `${order.text}|${order.answer}`;
      const stat = pairStats.get(key) || { q: order.text, a: order.answer, tries: 0, missed: 0, ms: 0 };
      stat.tries++;
      stat.ms += t - order.born;
      if (missed) stat.missed++;
      pairStats.set(key, stat);
    }

    function finishOrder(ship, caller, presser, c, t) {
      const order = caller.order;
      record(order, false, t);
      caller.order = null;
      caller.nextAt = t + NEXT_MS;
      caller.flash = { n: ++counter, kind: 'ok' };
      caller.calls++;
      caller.callMs += t - order.born;
      presser.hit = { n: ++counter, id: c.id };
      presser.presses++;
      ship.ok++;
      ship.done++;
      dirty.add(caller.id).add(presser.id);
      stageDirty = true;
      emit('ok', ship);
      if (mission.quiz) replaceAnswer(ship, presser, c);
      if (ship.done >= ship.need) endSector(ship, t);
    }

    function missOrder(ship, s, t) {
      const order = s.order;
      record(order, true, t);
      s.expired = mission.quiz ? { answer: order.answer, until: t + GRACE_MS } : null;
      s.order = null;
      s.nextAt = t + AFTER_MISS_MS;
      s.flash = { n: ++counter, kind: 'miss' };
      s.misses++;
      ship.missed++;
      say(ship, 'beule', mission.quiz ? `Verpasst: ${order.text} = ${order.answer}` : `Verpasst: ${order.text}`);
      dirty.add(s.id);
      emit('beule', ship);
      damage(ship, 1, t);
    }

    function damage(ship, n, t) {
      ship.hull = Math.max(0, ship.hull - n);
      wake(ship);
      if (ship.hull > 0) return;
      holdOrders(ship, t);
      if (together) {
        ship.phase = 'wrack';
        ship.time = t;
        say(ship, 'wrack', 'Bruchlandung!');
        emit('wrack', ship);
      } else {
        ship.phase = 'panne';
        ship.event = { n: ++counter, kind: 'panne', born: t, since: null };
        say(ship, 'panne', 'Panne! Alle gleichzeitig festhalten!');
        emit('panne', ship);
      }
    }

    // Während eines Zwischenfalls stehen die Uhren der Befehle.
    function holdOrders(ship, t) {
      ship.heldAt = t;
    }

    function releaseOrders(ship, t, extra = 1200) {
      const gone = t - ship.heldAt + extra;
      ship.crew.forEach(s => {
        if (s.order) {
          s.order.deadline += gone;
          s.order.born += gone;
        }
        s.nextAt = Math.max(s.nextAt, t) + 200;
      });
    }

    // ==================== SEKTOREN ====================
    function beginSector(ship, t) {
      const ids = crewOf(ship.team).slice(0, MAX_CREW);
      if (!ids.length) {        // niemand verbunden: warten, bis jemand da ist
        ship.until = t + 1000;
        return;
      }
      ship.crew.forEach(s => stations.delete(s.id));
      ship.sector++;
      ship.done = 0;
      ship.phase = 'flug';
      ship.quietUntil = 0;
      ship.dust = 0;
      ship.recent = ship.recent || new Set();
      ship.crew = ids.map((id, i) => {
        if (!names.has(id)) {
          const used = new Set(ids.map(x => names.get(x)));
          names.set(id, STATIONS.find(name => !used.has(name)) || `Kabine ${i + 1}`);
        }
        const before = stations.get(id) || ship.before && ship.before.get(id);
        const s = {
          id, ship, name: names.get(id), panel: [], held: 0, gone: false,
          order: null, nextAt: t + 900 + i * 350, askedAt: 0, lockUntil: 0, flash: null, hit: null, expired: null,
          calls: 0, callMs: 0, presses: 0, misses: 0
        };
        if (before) ['calls', 'callMs', 'presses', 'misses'].forEach(k => { s[k] = before[k]; });
        stations.set(id, s);
        return s;
      });
      ship.before = new Map(ship.crew.map(s => [s.id, s]));
      ship.need = NEED * ship.crew.length;
      const bonus = ship.crew.length <= 2 ? 1 : 0;   // zu zweit gäbe es sonst kaum etwas zu suchen
      if (mission.quiz) buildAnswers(ship, Math.min(8, at(ANSWERS, ship.sector) + 2 * bonus));
      else buildSwitches(ship, Math.min(6, at(SWITCHES, ship.sector) + bonus));
      ship.incident = ship.sector > 1 ? { at: Math.round(ship.need * (0.35 + random() * 0.35)), kind: chooseIncident(ship) } : null;
      wake(ship);
      emit('sektor', ship, { sector: ship.sector });
    }

    function endSector(ship, t) {
      ship.crew.forEach(s => { s.order = null; });
      if (ship.sector >= sectors) {
        ship.phase = 'ziel';
        ship.time = t;
        ship.place = ships.filter(x => x.phase === 'ziel').length;
        if (firstHome === null) firstHome = t;
        say(ship, 'ziel', 'Zu Hause!');
        emit('ziel', ship, { place: ship.place });
      } else {
        ship.phase = 'sprung';
        ship.until = t + JUMP_MS;
        ship.hull = Math.min(HULL, ship.hull + 1);
        ship.log = ++counter;
        emit('sprung', ship, { sector: ship.sector + 1 });
      }
      wake(ship);
    }

    // ==================== ZWISCHENFÄLLE ====================
    function chooseIncident(ship) {
      const kinds = ['asteroiden', 'staub', 'tausch'];
      if (!mission.quiz) kinds.push('stille');
      const kind = pick(kinds.filter(k => k !== ship.lastKind && (k !== 'tausch' || ship.crew.length > 1)));
      ship.lastKind = kind;
      return kind;
    }

    const NOTICE = {
      asteroiden: 'Asteroiden! Alle gleichzeitig festhalten!',
      staub: 'Weltraumstaub! Pulte freiwischen!',
      tausch: 'Kurzschluss! Alle Schalter vertauscht!',
      stille: 'Funkstille! Nur noch Zeichensprache!'
    };

    function startIncident(ship, t) {
      const { kind } = ship.incident;
      ship.incident = null;
      ship.event = { n: ++counter, kind, born: t, since: null };
      say(ship, kind, NOTICE[kind]);
      emit('zwischenfall', ship, { kind });
      holdOrders(ship, t);
      if (kind === 'asteroiden') {
        ship.phase = 'alarm';
        ship.until = t + ALARM_MS;
      } else {
        ship.phase = 'ansage';
        ship.until = t + NOTICE_MS;
      }
      wake(ship);
    }

    function applyIncident(ship, t) {
      const { kind, n } = ship.event;
      if (kind === 'staub') ship.dust = n;
      if (kind === 'stille') ship.quietUntil = t + QUIET_MS;
      if (kind === 'tausch') {
        const crew = ship.crew;
        const panels = crew.map(s => s.panel);
        crew.forEach((s, i) => {
          s.panel = panels[(i + 1) % crew.length];
          s.order = null;
          s.nextAt = t + 300 + i * 300;
          s.lastName = null;
        });
      }
    }

    // Alle halten gleichzeitig, seit wann?
    function heldFor(ship, t) {
      const crew = active(ship);
      const all = crew.length > 0 && crew.every(s => s.held === ship.event.n);
      if (!all) ship.event.since = null;
      else if (ship.event.since === null) ship.event.since = t;
      return all ? t - ship.event.since : -1;
    }

    function resume(ship, t, extra) {
      ship.phase = 'flug';
      ship.event = null;
      releaseOrders(ship, t, extra);
      wake(ship);
    }

    // ==================== LAUF DER ZEIT ====================
    function step(ship, t) {
      if (ship.phase === 'start' || ship.phase === 'sprung') {
        if (t >= ship.until) beginSector(ship, t);
      } else if (ship.phase === 'ansage') {
        if (t < ship.until) return;
        applyIncident(ship, t);
        resume(ship, t, ship.dust && ship.dust === ship.event?.n ? 4000 : 1200);
      } else if (ship.phase === 'alarm') {
        if (heldFor(ship, t) >= ALARM_HOLD_MS) {
          say(ship, 'gut', 'Schild hält!');
          emit('gerettet', ship);
          resume(ship, t);
        } else if (t >= ship.until) {
          say(ship, 'beule', 'Erwischt! Der Schild war nicht oben.');
          emit('beule', ship);
          ship.phase = 'flug';
          ship.event = null;
          releaseOrders(ship, t);
          damage(ship, 1, t);
        }
      } else if (ship.phase === 'panne') {
        if (heldFor(ship, t) >= REPAIR_HOLD_MS || t - ship.event.born > REPAIR_MAX_MS) {
          ship.hull = 3;
          ship.ease = Math.min(MAX_EASE, ship.ease * EASE);
          say(ship, 'gut', 'Läuft wieder!');
          emit('gerettet', ship);
          resume(ship, t);
        }
      } else if (ship.phase === 'flug') {
        for (const s of active(ship)) {
          if (ship.phase !== 'flug') return;
          const done = s.order && fulfilled(ship, s.order);
          if (done) finishOrder(ship, s, done.holder, done.control, t);
          else if (!s.order) {
            if (t >= s.nextAt) giveOrder(ship, s, t);
          } else if (t >= s.order.deadline) {
            missOrder(ship, s, t);
          } else if (!s.order.urgent && s.order.deadline - t < s.order.limit * URGENT) {
            s.order.urgent = true;
            stageDirty = true;
          }
        }
        if (ship.quietUntil && t >= ship.quietUntil) {
          ship.quietUntil = 0;
          wake(ship);
        }
        if (ship.phase === 'flug' && ship.incident && ship.done >= ship.incident.at) startIncident(ship, t);
      }
    }

    function tick(t) {
      if (over) return;
      ships.forEach(ship => step(ship, t));
      const flying = ships.filter(ship => !['ziel', 'wrack'].includes(ship.phase));
      if (!flying.length && endAt === null) endAt = t + END_MS;
      if (firstHome !== null && t >= firstHome + FINISH_MS && endAt === null) endAt = t;
      if (endAt !== null && t >= endAt) {
        over = true;
        // Wer nicht angekommen ist, wird nach der Strecke eingereiht.
        const rest = flying.sort((a, b) => distance(b) - distance(a));
        const home = ships.length - flying.length;
        rest.forEach(ship => { ship.place = home + 1 + rest.filter(x => distance(x) > distance(ship)).length; });
        ships.forEach(wake);
        events.push({ type: 'ende' });
      }
    }

    // ==================== EINGABEN ====================
    // Eingaben kommen von fremden Geräten: Nur was zum Schalter passt, zählt.
    const isValid = (c, value) => Number.isInteger(value) && value >= 0 && value < (positions(c) || 1e6);

    /*
     * Ganzer Stand eines Pults: { v: [[Kennung des Schalters, Stellung oder Zahl der Drücke], …],
     * h: Nummer des Zwischenfalls, für den gerade festgehalten wird, sonst 0 }. Geht eine Nachricht
     * verloren, holt die nächste alles nach. Liefert true, wenn etwas davon gilt.
     */
    function input(id, state, t) {
      const s = stations.get(id);
      if (!s || !state || typeof state !== 'object' || over) return false;
      const ship = s.ship;
      let known = false;
      if (ship.event && (state.h === ship.event.n || state.h === 0) && s.held !== state.h) {
        s.held = state.h;
        heldFor(ship, t);
        wake(ship);
        known = true;
      }
      if (!Array.isArray(state.v)) return known;
      const values = new Map(state.v.filter(Array.isArray));
      for (const c of s.panel) {
        const value = values.get(c.id);
        if (!isValid(c, value)) continue;
        known = true;
        if (value === c.value) continue;
        c.value = value;
        dirty.add(id);
        if (ship.phase !== 'flug' || (mission.quiz && t < s.lockUntil)) continue;
        const caller = ship.crew.find(x => x.order && (mission.quiz ? x.order.answer === c.name
          : x.order.control === c.id && (x.order.value === null || x.order.value === value)));
        if (caller) finishOrder(ship, caller, s, c, t);
        else if (mission.quiz) wrongAnswer(ship, s, c.name, t);
      }
      return known;
    }

    function wrongAnswer(ship, s, answer, t) {
      if (ship.crew.some(x => x.expired && x.expired.answer === answer && t < x.expired.until)) return;   // nur zu spät
      s.lockUntil = t + LOCK_MS;
      s.flash = { n: ++counter, kind: 'klemmt' };
      emit('klemmt', ship);
    }

    // Welche Geräte gerade erreichbar sind. Fällt eins aus, verlangt niemand mehr etwas von ihm.
    function presence(ids, t) {
      const here = new Set(ids);
      stations.forEach(s => {
        const gone = !here.has(s.id);
        if (s.gone === gone) return;
        s.gone = gone;
        s.held = 0;
        const { ship } = s;
        if (gone) {
          s.order = null;
          ship.crew.forEach(x => {
            if (x.order && x.order.target === s.id) {
              x.order = null;
              x.nextAt = t + 400;
              dirty.add(x.id);
            }
          });
        } else s.nextAt = t + 1000;
        ship.need = Math.max(ship.done + 1, NEED * Math.max(1, active(ship).length));
        wake(ship);
      });
    }

    // ==================== ANSICHTEN ====================
    const distance = ship => (ship.phase === 'ziel' ? sectors : Math.max(0, ship.sector - (ship.phase === 'sprung' ? 0 : 1)) + (ship.phase === 'sprung' || !ship.sector ? 0 : Math.min(1, ship.done / ship.need)));

    // Was ein Gerät wissen muss
    function view(id, t) {
      const s = stations.get(id);
      if (!s) {
        const waiting = ships.find(x => x.phase === 'start' && crewOf(x.team).includes(id));
        if (waiting) return { phase: 'start', left: Math.max(0, Math.round(waiting.until - t)) };
        return { phase: over ? 'ende' : 'warten' };
      }
      const ship = s.ship;
      const crew = active(ship);
      const base = {
        phase: over ? 'ende' : ship.phase, station: s.name, hull: ship.hull, sector: ship.sector, sectors,
        crew: crew.length, left: Math.max(0, Math.round((ship.until || 0) - t))
      };
      if (base.phase === 'flug') {
        return {
          ...base, left: 0,
          order: s.order && { n: s.order.n, text: s.order.text, left: Math.max(0, Math.round(s.order.deadline - t)), limit: Math.round(s.order.limit) },
          panel: s.panel,
          flash: s.flash, hit: s.hit, lock: Math.max(0, Math.round(s.lockUntil - t)), dust: ship.dust,
          quiet: Math.max(0, Math.round(ship.quietUntil - t)), quiz: Boolean(mission.quiz)
        };
      }
      if (['alarm', 'panne'].includes(base.phase)) return { ...base, event: ship.event.n, held: crew.filter(x => x.held === ship.event.n).length };
      if (base.phase === 'ansage') return { ...base, kind: ship.event.kind };
      if (base.phase === 'sprung') return { ...base, log: ship.log };
      if (['ziel', 'wrack', 'ende'].includes(base.phase)) {
        return { ...base, place: ship.place, home: ship.phase === 'ziel', wreck: ship.phase === 'wrack', time: ship.time, ok: ship.ok, missed: ship.missed };
      }
      return base;
    }

    function windowState(ship, s) {
      if (s.gone) return 'weg';
      if (['alarm', 'panne'].includes(ship.phase)) return s.held === ship.event.n ? 'haelt' : 'ruft';
      return s.order && s.order.urgent ? 'eilig' : s.order ? 'da' : 'frei';
    }

    // Was der große Bildschirm zeigt
    function stage(t) {
      return {
        sectors, over,
        rest: firstHome !== null && !over && ships.length > 1 ? Math.max(0, Math.round((firstHome + FINISH_MS - t) / 1000)) : null,
        ships: ships.map(ship => ({
          team: ship.team, phase: ship.phase, sector: Math.max(1, ship.sector), x: distance(ship) / sectors, hull: ship.hull,
          left: ship.phase === 'start' ? Math.max(0, Math.round(ship.until - t)) : 0,
          note: ship.note, log: ship.phase === 'sprung' ? ship.log : 0, quiet: t < ship.quietUntil, place: ship.place, time: ship.time,
          windows: ship.phase === 'start' ? crewOf(ship.team).map(() => ({ name: '', state: 'da', left: 0, limit: 0, n: 0 })) : ship.crew.map(s => ({ name: s.name, state: windowState(ship, s), left: s.order ? Math.max(0, Math.round(s.order.deadline - t)) : 0, limit: s.order ? Math.round(s.order.limit) : 0, n: s.order ? s.order.n : 0 }))
        }))
      };
    }

    // Auswertung nach dem Flug
    function result() {
      const crews = ships.map(ship => {
        const rated = ship.crew.filter(s => s.calls >= 3).sort((a, b) => a.callMs / a.calls - b.callMs / b.calls);
        const busy = [...ship.crew].sort((a, b) => b.presses - a.presses)[0];
        return {
          team: ship.team, place: ship.place, home: ship.phase === 'ziel', time: ship.time, sector: ship.sector, x: distance(ship) / sectors,
          ok: ship.ok, missed: ship.missed,
          caller: rated.length ? { name: rated[0].name, seconds: rated[0].callMs / rated[0].calls / 1000 } : null,
          busy: busy && busy.presses ? { name: busy.name, presses: busy.presses } : null
        };
      });
      const hard = [...pairStats.values()].map(p => ({ ...p, mean: p.ms / p.tries }))
        .sort((a, b) => b.missed / b.tries - a.missed / a.tries || b.missed - a.missed || b.mean - a.mean);
      return { crews: crews.sort((a, b) => a.place - b.place), hard: hard.filter(p => p.missed > 0).slice(0, 8).map(({ q, a, missed }) => ({ q, a, missed })) };
    }

    // Was sich seit dem letzten Aufruf geändert hat
    function changes() {
      const out = { events, ids: [...dirty], stage: stageDirty };
      events = [];
      dirty.clear();
      stageDirty = false;
      return out;
    }

    return { tick, input, presence, view, stage, result, changes, get over() { return over; }, get ships() { return ships; } };
  }

  return { create, HULL };
})();
