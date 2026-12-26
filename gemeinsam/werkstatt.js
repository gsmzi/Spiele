/*
 * Ablauf der Roboter-Spiele auf dem Gerät der Spielleitung, für alle gleich (state.phase):
 *   platz      alle verbinden sich und suchen sich einen Roboter aus
 *   werkstatt  programmieren und Aufgaben lösen, der Beamer zeigt den neuen Baustein im Beispiel
 *   show       gemeinsamer Auftritt in mehreren Durchgängen (state.act)
 *   preise     Auszeichnungen, dann die nächste Etappe
 *   ende       alle Roboter noch einmal
 *
 * Jedes Gerät hat einen eigenen Roboter. Sein Stand liegt hier (state.robots) und bleibt im Browser
 * gespeichert, so geht es in der nächsten Woche weiter. Die Gegenseite ist werkstatt-handy.js.
 *
 * Werkstatt.create({ … }) braucht vom Spiel:
 *   id, page          Kennung und Seite für die Geräte
 *   stages            [{ title, text, demo: { task, program, extra } }], die Etappen; mit programs und labels
 *                     zeigt das Beispiel mehrere Programme im Wechsel
 *   finale            [{ title, text }], Durchgänge am Schluss
 *   acts              so viele Durchgänge hat ein gewöhnlicher Auftritt
 *   kit               Bausteine, dazu isProgram und showMinutes, so lange dauern Auftritt und Auszeichnungen etwa;
 *                     gauge(show) liefert beim Auftritt laufend die zweite Zeile, music(data, Sekunde) den Ton;
 *                     isExtra(value) prüft die Einstellung neben dem Programm;
 *                     mit work(robot) zeigen Auszeichnungen und Abschluss sein Werk statt des Roboters;
 *                     takes(show, rid, at), voteText, isDone: Stimmen der Geräte beim Auftritt (show.votes);
 *                     panel(box, show) füllt beim Auftritt den Platz des Beispiels; scoreOf(robot), perGear,
 *                     teamText(n), doneText(Name, Titel), endText(Roboter, n): eigene Zählung und Texte;
 *                     place: anderer Ort statt „Werkstatt“ (weiblich, zum Beispiel „Klinik“);
 *                     stageOf(Aufgabe): ihre Etappe, für den Überblick der Leitung
 *   endActions        Knöpfe am Schluss: [{ label, onclick(Roboter) }]
 *   createRun, createStage, createShow   wie in werkstatt-handy.js
 *   actData(context)  Daten für einen Durchgang: { seconds, … }; geht an alle Geräte
 *   results(sim, data)      Werte je Roboter nach dem Durchgang
 *   award(bots, count)      Auszeichnungen
 *   ticker(event, name)     Text zu einem Ereignis im Auftritt oder null
 *   sounds(event)           Ton zu einem Ereignis oder null
 *
 * Die Leitung auf dem Handy (leitung.js) steuert über obey() mit und sieht deskView().
 */
window.Werkstatt = (function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const LEAD_S = 3.5;              // Countdown vor jedem Durchgang
  const STARS_PER_GEAR = 40;       // So viele Sterne ergeben zusammen ein goldenes Zahnrad.
  const SLOW_MS = 9000;
  const NAME_LIMIT = 45;           // so viele Roboter passen auf den Beamer
  // Ab hier zeigt die Leitung, dass ein Kind vielleicht Hilfe braucht: zwei Tipps hat es dann schon bekommen.
  const STUCK_TRIES = 6;
  const STUCK_MINUTES = 3;
  const WAVE_MS = 6000;
  const BIN_LIMIT = 12;

  const GEAR = 'M10.300 2H13.700L14.300 4.600L16.300 5.500L18.600 4L21 6.400L19.500 8.700L20.300 10.700L23 11.300V14.700L20.300 15.300L19.500 17.300L21 19.600L18.600 22L16.300 20.500L14.300 21.400L13.700 24H10.300L9.700 21.400L7.700 20.500L5.400 22L3 19.600L4.500 17.300L3.700 15.300L1 14.700V11.300L3.700 10.700L4.500 8.700L3 6.400L5.400 4L7.700 5.500L9.700 4.600ZM12 9A4 4 0 1 0 12 17A4 4 0 1 0 12 9Z';
  const gear = on => Basis.svg('svg', { viewBox: '0 0 24 26', class: `gear${on ? ' is-on' : ''}`, 'aria-hidden': 'true' }, Basis.svg('path', { d: GEAR, 'fill-rule': 'evenodd' }));

  function build() {
    $('view-game').append(
      el('header', { class: 'bar' }, el('span', { id: 'round-info', class: 'round-info' }),
        el('div', { class: 'bar-tools' }, el('button', { id: 'btn-join', class: 'btn btn-small' }), el('button', { id: 'btn-undo', class: 'btn btn-small', title: 'Strg+Z' }, 'Rückgängig'),
          el('button', { class: 'btn btn-small', 'data-tool': 'ton', title: 'Taste M' }), el('button', { class: 'btn btn-small', 'data-tool': 'vollbild', title: 'Taste F' }), el('button', { id: 'btn-menu', class: 'btn btn-small', title: 'Der Spielstand bleibt gespeichert' }, 'Menü'))),
      el('div', { class: 'announce', 'aria-live': 'polite' }, el('h1', { id: 'announce-title' }), el('p', { id: 'announce-text' })),
      el('div', { id: 'clock', class: 'clock', hidden: true }),
      el('div', { class: 'board' }, el('div', { id: 'join', class: 'join' }), el('div', { id: 'garage', class: 'garage' }),
        el('div', { id: 'arena', class: 'arena' }, el('div', { id: 'countdown', class: 'countdown-big', hidden: true })), el('div', { id: 'prizes', class: 'prizes' })),
      el('aside', { id: 'side', class: 'side' }, el('div', { id: 'example' }), el('ol', { id: 'ticker', class: 'ticker' }), el('div', { id: 'team-stars', class: 'team-stars' })),
      el('div', { id: 'desk', hidden: true }), el('div', { id: 'actions', class: 'actions' }));
    $('view-end').append(el('h1', { id: 'end-title' }), el('p', { id: 'end-text', class: 'end-note' }), el('div', { id: 'end-garage', class: 'garage is-end' }),
      el('div', { class: 'start-actions' }, el('button', { id: 'btn-more', class: 'btn btn-main btn-big' }, 'Weiter trainieren'), el('button', { id: 'btn-end-menu', class: 'btn btn-big' }, 'Zum Menü')));
  }

  function create({ id, page, stages, finale, acts, kit, isExtra, createRun, createStage, createShow, actData, results, award, ticker, sounds, endActions = [] }) {
    build();
    const PLACE = kit.place || 'Werkstatt';
    const KEY = { game: `${id}.stand`, settings: `${id}.einstellungen` };
    const settings = Object.assign({ minutes: 10 }, store.get(KEY.settings, {}));
    let state = null;
    let show = null;             // laufender Durchgang: { key, data, sim, at, base, paused, over }
    let joinOpen = false;
    let openedAt = 0;
    let news = [];               // Meldungen am Rand
    let copied = false;
    const doing = new Map();     // rid → { task, fails, at }: woran jedes Kind arbeitet, nur für die Leitung
    const waving = new Set();
    let awakeAt = 0;             // seit wann alle ungestört arbeiten können
    const history = Basis.createHistory(12);
    const view = createStage($('arena'));

    const isRunning = s => Boolean(s && s.robots && (s.stage > 1 || s.phase !== 'platz' || Object.keys(s.robots).length));
    let persistTimer = null;
    const persist = (now = false) => {
      clearTimeout(persistTimer);
      if (now) store.set(KEY.game, state);
      else persistTimer = setTimeout(() => store.set(KEY.game, state), 1500);
    };

    const phones = TeamHandys.createHost({ page, view: viewFor, onTip: receive, onChange: phonesChanged, each: true, withCode: true });
    const desk = Leitung.createHost({ view: deskView, onOrder: obey });
    const panel = Leitung.createPanel($('desk'), { flow: false, order: (what, value) => obey({ do: what, value, key: stateKey() }) });

    // ==================== ROBOTER ====================
    const present = () => new Set(phones.list().map(d => state.seats[d.id]).filter(Boolean));
    const all = () => state.order.map(rid => ({ rid, ...state.robots[rid] }));
    // Mitmachen darf jeder, der gerade da ist. Wer schon wieder weg ist, hält niemanden auf.
    const active = () => { const here = present(); return all().filter(r => here.has(r.rid)); };
    const starsOf = r => Object.values(r.stars).reduce((a, b) => a + b, 0);
    const teamStars = () => all().reduce((sum, r) => sum + (kit.scoreOf ? kit.scoreOf(r) : starsOf(r)), 0);

    function newRobot() {
      const rid = `r${Date.now().toString(36)}${Object.keys(state.robots).length}`;
      state.robots[rid] = { name: Namen.robot(all().map(r => r.name)), look: Robbi.random(), program: null, extra: null, stars: {}, best: {}, changes: 0, dice: 0, titles: [], last: null };
      state.order.push(rid);
      return rid;
    }

    const validBest = best => Object.fromEntries(Object.entries(best || {}).filter(([key, n]) => /^[a-z0-9-]{1,20}$/.test(key) && typeof n === 'number' && n > 0 && n < 1000).slice(0, 40));
    const validStars = stars => Object.fromEntries(Object.entries(stars || {}).filter(([key, n]) => kit.tasks.includes(key) && [1, 2, 3].includes(n)));

    function receive(team, key, tip, device) {
      if (!state || key !== 'robo' || !tip || $('view-game').hidden) return false;
      let rid = state.seats[device];
      if (!rid) {
        const free = tip.want !== 'neu' && state.robots[tip.want] && !present().has(tip.want);
        if (!free && tip.want !== 'neu') return false;
        rid = free ? tip.want : newRobot();
        state.seats[device] = rid;
        play('blip');
        persist();
        sync();
        return true;
      }
      const robot = state.robots[rid];
      if (!kit.isProgram(tip.program) || !Robbi.isLook(tip.look) || !isExtra(tip.extra)) return true;      // nur { want }: Der Roboter lädt noch
      const before = JSON.stringify([robot.look, robot.stars, robot.name]);
      const old = { ...robot.stars };
      Object.assign(robot, { look: tip.look, program: tip.program, extra: tip.extra, stars: { ...robot.stars, ...validStars(tip.stars) }, best: { ...robot.best, ...validBest(tip.best) }, changes: Math.min(9999, Number(tip.changes) || 0) });
      if (Number(tip.dice) > robot.dice) {
        robot.dice = Number(tip.dice);
        robot.name = Namen.robot(all().filter(r => r.rid !== rid).map(r => r.name));
      }
      Object.keys(robot.stars).filter(task => !old[task]).forEach(task => tell(kit.doneText ? kit.doneText(robot.name, kit.titleOf(task)) : `${robot.name} hat „${kit.titleOf(task)}“ geschafft!`));
      const { task = '', fails = 0 } = tip.doing || {};
      doing.set(rid, { task: String(task), fails: Math.min(99, Number(fails) || 0), at: Date.now() });
      takeVote(rid, tip.vote);
      persist();
      if (before !== JSON.stringify([robot.look, robot.stars, robot.name])) sync();
      else renderDesk();
      return true;
    }

    // Beim Auftritt darf jedes Gerät eine Stimme abgeben, wenn das Spiel das vorsieht.
    function takeVote(rid, vote) {
      if (!kit.takes || !show || show.over || !vote || vote.key !== show.key || typeof vote.at !== 'string' || show.votes[rid] === vote.at || !kit.takes(show, rid, vote.at)) return;
      show.votes[rid] = vote.at;
      const line = kit.voteText && kit.voteText(show, rid);
      if (line) tell(line);
      if (kit.isDone && kit.isDone(show)) show.data.seconds = Math.min(show.data.seconds, Math.max(0, elapsed()) + 3);
      render();
    }

    function tell(text) {
      news = [text, ...news].slice(0, 7);
    }

    function phonesChanged() {
      if (!state || $('view-game').hidden) return;
      sync();
    }

    // Was ein Gerät sieht; große Daten nur, wenn es sie noch nicht hat
    function viewFor(device) {
      if (!state || !$('view-start').hidden) return { phase: 'pause', rid: null, free: [] };
      const { note } = phones.list().find(d => d.id === device) || {};
      const [knownRobot, knownShow] = String(note || '').split('|');
      const rid = state.seats[device] || null;
      const base = { game: state.game, phase: state.phase, stage: Math.min(state.stage, stages.length), rid, timer: timer.save(), hasClock: Boolean(settings.minutes), locked: Boolean(state.locked), waves: waving.has(rid) };
      if (!rid) {
        const here = present();
        return { ...base, free: all().filter(r => !here.has(r.rid)).map(r => ({ rid: r.rid, name: r.name, look: r.look })) };
      }
      const robot = state.robots[rid];
      const { look, program, extra, stars, best = {}, changes, dice } = robot;
      const titles = [...new Set(robot.titles.map(t => t.name))];
      const next = { ...base, name: robot.name, titles, robot: knownRobot === rid ? null : { look, stars, best, changes, dice, done: Boolean(program), ...(program ? { program, extra } : {}) } };
      if (state.phase === 'show' && show) next.show = { key: show.key, at: elapsed(), paused: show.paused, data: knownShow === show.key ? null : show.data };
      if (state.phase === 'preise') Object.assign(next, { prize: state.awards.find(a => a.key === rid) || null, result: robot.last ? { sum: robot.last, before: robot.before || null } : null });
      return next;
    }

    // ==================== ABLAUF ====================
    const isFinale = () => state.stage > stages.length;
    const actCount = () => (isFinale() ? finale.length : acts);

    function startGame() {
      history.clear();
      state = { game: Date.now(), phase: 'platz', stage: 1, act: 0, robots: {}, order: [], seats: {}, awards: [], rounds: [] };
      enter();
    }

    function enter(name = 'game') {
      if (kit.music) play('stille');       // Nach dem Neuladen spielt der Fernseher sonst weiter.
      awakeAt = Date.now();
      phones.open();
      openedAt = performance.now();
      setTimeout(() => { if (state.phase === 'platz' && !phones.online) render(); }, SLOW_MS + 100);
      persist(true);
      play('weiter');
      open(name);
    }

    async function startClicked() {
      if (isRunning(state || store.get(KEY.game)) && !(await Basis.confirmDialog({ title: 'Ganz neu anfangen?', text: 'Alle gespeicherten Roboter und Sterne gehen dabei verloren.', ok: 'Neu anfangen' }))) return;
      startGame();
    }

    // In der nächsten Woche haben alle Geräte neue Kennungen: Dann sucht sich jedes Kind seinen Roboter aus der Liste.
    function resume() {
      if (!state) {
        state = store.get(KEY.game);
        state.locked = null;
        history.clear();
        timer.reset(0);
      }
      const again = phones.open();
      if (!again) state.seats = {};
      const done = again && state.phase === 'ende';
      if (!done) {
        // Nach Finale und Abschluss geht es mit der letzten Etappe weiter.
        state.stage = Math.min(state.stage, stages.length);
        if (['show', 'ende'].includes(state.phase) || !again) state.phase = again ? 'werkstatt' : 'platz';
      }
      enter(done ? 'end' : 'game');
    }

    function goTo(phase, update = {}) {
      history.push({ ...state, seats: {} });
      stopShow();
      Object.assign(state, { phase }, update);
      if (phase === 'ende') state.locked = null;      // Dort sehen die Kinder ihre Urkunde.
      joinOpen = false;
      news = [];
      awakeAt = Date.now();
      timer.reset(phase === 'werkstatt' && settings.minutes ? settings.minutes * 60 : 0);
      if (phase === 'werkstatt') startClock();
      persist(true);
      play(phase === 'preise' ? 'volltreffer' : 'weiter');
      open(phase === 'ende' ? 'end' : 'game');
    }

    function undo() {
      if (!history.size) return;
      stopShow();
      const { robots, order, seats, bin, locked } = state;
      const old = history.pop();
      // Programme und Sterne bleiben, nur Titel und Ablauf gehen einen Schritt zurück.
      Object.keys(robots).forEach(rid => { if (old.robots[rid]) Object.assign(robots[rid], { titles: old.robots[rid].titles, last: old.robots[rid].last, before: old.robots[rid].before }); });
      state = { ...old, robots, order, seats, bin, locked, awards: old.awards.filter(a => robots[a.key]) };
      if (state.phase === 'show') state.phase = isFinale() ? 'preise' : 'werkstatt';
      timer.reset(state.phase === 'werkstatt' && settings.minutes ? 120 : 0);
      persist(true);
      open('game');
    }

    // ==================== AUFTRITT ====================
    const elapsed = () => (show.paused || show.over ? show.at : (performance.now() - show.base) / 1000);

    function startAct(act) {
      const cast = active().filter(r => r.program);
      const data = actData({ stage: state.stage, act, finale: isFinale(), seed: Math.floor(Date.now() / 1000) % 1000000 + act, robots: cast.map(({ rid, name, look, program, extra }) => ({ rid, name, look, program, extra })) });
      state.act = act;
      if (act === 0) state.rounds = [];
      news = [];
      show = { key: `${state.game}:${state.stage}:${act}:${Date.now()}`, data, sim: createShow(data), at: -LEAD_S, base: performance.now() + LEAD_S * 1000, paused: false, over: false, ticked: 9, votes: {} };
      persist(true);
      sync();
    }

    // Musik begleitet den Auftritt, wenn das Spiel eine hat (kit.music). Bei Pause schweigt sie.
    // Liefert kit.music nichts, hat dieser Durchgang keine Musik.
    const tune = () => (kit.music ? kit.music(show.data, Math.max(0, elapsed())) : null);
    const music = on => { if (tune() && !Fernseher.isDisplay) play(on ? tune() : 'stille'); };

    function stopShow() {
      if (show && !show.over) music(false);
      show = null;
      view.reset();
    }

    function advance() {
      if (!show || show.paused || show.over || (state && state.phase !== 'show')) return;
      const now = elapsed();
      const left = Math.ceil(-now);
      if (left < show.ticked) {
        show.ticked = left;
        if (left > 0) play('weiter');
        else if (tune()) music(true);
        else play('gut');
      }
      const events = [];
      while (show.sim.t < Math.min(now, show.data.seconds)) {
        show.sim.step();
        events.push(...show.sim.events);
      }
      if (!Fernseher.isDisplay) new Set(events.map(sounds).filter(Boolean)).forEach(name => play(name));
      const lines = events.map(e => ticker(e, i => show.data.robots[i] && show.data.robots[i].name)).filter(Boolean);
      if (lines.length) {
        lines.forEach(tell);
        renderNews(news);
      }
      show.pending = [...(show.pending || []), ...events];
      const early = events.some(e => e.type === 'sieg');
      if (early) show.data.seconds = Math.min(show.data.seconds, show.sim.t + 2.5);
      if (show.sim.t >= show.data.seconds) {
        show.over = true;
        show.at = show.data.seconds;
        if (!Fernseher.isDisplay) finishAct();
      }
    }

    function paint() {
      if (show && !$('view-game').hidden) {
        advance();
        if (show) {
          view.drawShow(show, null, show.pending || []);
          if (kit.panel) kit.panel($('example'), show);
          show.pending = [];
          const left = Math.ceil(-(show.over ? 0 : elapsed()));
          $('countdown').hidden = left <= 0;
          $('countdown').textContent = left > 0 ? String(left) : '';
          const rest = Math.max(0, Math.ceil(show.data.seconds - Math.max(0, show.sim.t)));
          if (!show.over) $('clock').textContent = Basis.clockText(rest);
          if (kit.gauge && !show.over && left <= 0) {
            const line = kit.gauge(show);
            if ($('announce-text').textContent !== line) $('announce-text').textContent = line;
          }
        }
      }
      requestAnimationFrame(paint);
    }

    function finishAct() {
      const values = results(show.sim, show.data, show.votes);
      show.data.robots.forEach((r, i) => { if (values[i].bonus && state.robots[r.rid]) state.robots[r.rid].bonus = (state.robots[r.rid].bonus || 0) + values[i].bonus; });
      state.rounds.push(Object.fromEntries(show.data.robots.map((r, i) => [r.rid, values[i]])));
      persist(true);
      play('ende');
      sync();
    }

    const actsDone = () => Boolean(show && show.over && state.act + 1 >= actCount());

    function givePrizes() {
      const cast = Object.keys(state.rounds.reduce((sum, r) => ({ ...sum, ...r }), {})).filter(rid => state.robots[rid]);
      const bots = cast.map(rid => {
        const robot = state.robots[rid];
        const sum = kit.total(state.rounds.map(r => r[rid]).filter(Boolean));
        return { key: rid, sum, last: robot.last, size: kit.sizeOf(robot.program), changes: robot.changes - (robot.counted || 0), titles: robot.titles.length, had: robot.titles.map(t => t.id), stars: robot.stars };
      });
      const awards = award(bots, Math.min(6, Math.max(1, bots.length)));
      goTo('preise', { awards });
      bots.forEach(({ key, sum }) => {
        const robot = state.robots[key];
        Object.assign(robot, { before: robot.last, last: sum, counted: robot.changes });
      });
      awards.forEach(a => state.robots[a.key].titles.push({ id: a.id, name: a.name }));
      persist(true);
      sync();
    }

    function primary() {
      switch (state.phase) {
        case 'platz': if (all().length) goTo('werkstatt'); return;
        case 'werkstatt':
          if (!active().some(r => r.program)) return;
          goTo('show');
          return startAct(0);
        case 'show':
          if (!show || !show.over) return togglePause();
          return actsDone() ? givePrizes() : startAct(state.act + 1);
        case 'preise':
          if (isFinale()) return goTo('ende');
          state.stage++;
          if (isFinale()) {
            state.phase = 'show';
            open('game');
            return startAct(0);
          }
          return goTo('werkstatt');
      }
    }

    function togglePause() {
      if (!show || show.over) return;
      if (show.paused) show.base = performance.now() - show.at * 1000;
      else show.at = elapsed();
      show.paused = !show.paused;
      if (show.at > 0) music(!show.paused);
      sync();
    }

    // ==================== LEITUNG ====================
    // Springt in eine Etappe, danach kommen Finale und Abschluss.
    function jump(n) {
      if (n <= stages.length) return goTo('werkstatt', { stage: n, act: 0 });
      if (n > stages.length + 1) return goTo('ende');
      if (!active().some(r => r.program)) return;
      goTo('show', { stage: n });
      startAct(0);
    }

    // Alle herschauen: Die Geräte zeigen nur noch das. Solange warten die Uhr und ein Auftritt, bei dem alle mitmachen.
    function lock(on) {
      if (Boolean(state.locked) === on) return;
      if (on) {
        state.locked = { clock: timer.running, show: Boolean(kit.takes && show && !show.over && !show.paused) };
        if (timer.running) timer.toggle();
        if (state.locked.show) togglePause();
      } else {
        const held = state.locked;
        state.locked = null;
        awakeAt = Date.now();
        if (held.clock && state.phase === 'werkstatt') startClock();
        if (held.show && show && show.paused) togglePause();
      }
      persist(true);
      play('weiter');
      sync();
    }

    // Das Gerät eines Roboters winkt, damit es im Raum zu finden ist.
    function wave(rid) {
      waving.add(rid);
      sync();
      setTimeout(() => { waving.delete(rid); sync(); }, WAVE_MS);
    }

    // Das Kind sucht sich noch einmal einen Roboter aus.
    function release(rid) {
      Object.keys(state.seats).forEach(device => { if (state.seats[device] === rid) delete state.seats[device]; });
      doing.delete(rid);
      persist(true);
      sync();
    }

    function remove(rid) {
      state.bin = [...(state.bin || []), { rid, robot: state.robots[rid] }].slice(-BIN_LIMIT);
      delete state.robots[rid];
      state.order = state.order.filter(other => other !== rid);
      state.awards = state.awards.filter(a => a.key !== rid);
      release(rid);
    }

    function restore(rid) {
      const found = (state.bin || []).find(b => b.rid === rid);
      if (!found) return;
      state.bin = state.bin.filter(b => b !== found);
      state.robots[rid] = found.robot;
      state.order.push(rid);
      persist(true);
      sync();
    }

    // Befehle der Leitung. Hat inzwischen schon jemand am Rechner weitergeschaltet, passt der Stand (key) nicht mehr.
    const stateKey = () => [state.game, state.phase, state.stage, state.act, show ? Number(show.over) : ''].join(':');
    function obey({ do: what, value, key }) {
      if (!state || $('view-start').hidden === false) return;
      const fits = key === stateKey();
      const known = state.order.includes(value);
      switch (what) {
        case 'weiter': if (fits && nextStep()) primary(); return;
        case 'zurueck': if (fits) undo(); return;
        case 'etappe': if (fits && Number.isInteger(value) && value > 0) jump(value); return;
        case 'pause': if (show && show.paused !== value) togglePause(); return;
        case 'uhr': if (state.phase === 'werkstatt' && timer.running !== value) timer.toggle(); return;
        case 'mehr': if (state.phase === 'werkstatt' && settings.minutes) addTime(); return;
        case 'sperren': return lock(Boolean(value));
        case 'code':
          joinOpen = Boolean(value) && state.phase !== 'platz';
          return render();
        case 'winken': if (known) wave(value); return;
        case 'loesen': if (known) release(value); return;
        case 'loeschen': if (known) remove(value); return;
        case 'holen': return restore(value);
      }
    }

    // Zeile zu einem Roboter: woran das Kind arbeitet und ob es vielleicht Hilfe braucht
    function workOf(r) {
      const { task, fails, at } = doing.get(r.rid) || {};
      if (state.phase !== 'werkstatt' || !task) return {};
      const title = kit.tasks.includes(task) ? kit.titleOf(task) : kit.own ? kit.own.title : 'Freies Training';
      const now = kit.tasks.filter(id => kit.stageOf(id) === state.stage);
      const done = now.filter(id => r.stars[id]).length;
      const still = state.locked || done === now.length ? 0 : Math.floor((Date.now() - Math.max(at, awakeAt)) / 60000);
      const help = fails >= STUCK_TRIES || still >= STUCK_MINUTES;
      return { help, solved: `${done} von ${now.length}`, note: still >= STUCK_MINUTES ? `${title}, seit ${still} Minuten nichts geändert` : fails ? `${title}, ${fails === 1 ? '1 Versuch' : `${fails} Versuche`}` : title };
    }

    // Alles, was die Leitung auf dem Handy sieht. Beschreibung bei createPanel in leitung.js
    function deskView() {
      const title = document.title;
      if (!state || !$('view-start').hidden) return { view: 'start', title };
      const { phase, stage } = state;
      const running = phase === 'show' && show && !show.over;
      const next = nextStep();
      const here = present();
      const inShop = phase === 'werkstatt' && Boolean(settings.minutes);
      return {
        view: 'game', title, key: stateKey(), info: phase === 'ende' ? 'Abschluss' : isFinale() ? 'Finale' : `Etappe ${stage} von ${stages.length}`,
        heading: phase === 'ende' ? 'Geschafft!' : phase === 'werkstatt' ? stages[stage - 1].title : announcement(false)[0],
        clock: inShop ? timer.save() : running ? { running: !show.paused, left: Math.max(0, show.data.seconds - elapsed()) * 1000, total: show.data.seconds * 1000 } : null,
        canStop: inShop, main: running ? { label: show.paused ? 'Weiter' : 'Pause', do: 'pause', value: !show.paused } : next && { label: next[0], do: 'weiter', value: null, off: Boolean(next[1]) },
        locked: Boolean(state.locked), canUndo: history.size > 0, join: phase === 'platz' || phase === 'ende' ? null : joinOpen,
        stages: [...stages.map((s, i) => ({ label: `Etappe ${i + 1}`, title: s.title, go: `Etappe ${i + 1} beginnen` })),
          { label: 'Finale', title: finale.map(f => f.title).join(', '), go: 'Finale beginnen', off: !active().some(r => r.program) },
          { label: 'Abschluss', title: 'Alle Roboter und die Urkunden', go: 'Zum Abschluss' }],
        stage: phase === 'ende' ? stages.length + 2 : stage, upright: Robbi.isStanding,
        robots: all().map(r => ({ rid: r.rid, name: r.name, look: r.look, here: here.has(r.rid), stars: starsOf(r), waves: waving.has(r.rid), ...workOf(r) })),
        bin: (state.bin || []).map(({ rid, robot }) => ({ rid, name: robot.name, look: robot.look }))
      };
    }

    // Führt dieses Handy selbst das Spiel, steht die Tafel unter dem Spielfeld.
    function renderDesk() {
      if (Fernseher.isDisplay) return;
      desk.push();
      $('desk').hidden = !Fernseher.isRemote || !state || $('view-game').hidden;
      if (!$('desk').hidden) panel.render(deskView());
    }

    // ==================== UHR ====================
    let clockShown = false;
    // Sind die Geräte gesperrt, läuft die Uhr erst danach los.
    function startClock() {
      if (state.locked) state.locked.clock = true;
      else if (timer.seconds && !timer.running) timer.toggle();
    }
    function addTime() {
      timer.reset(timer.seconds + 120);
      startClock();
    }
    const timer = Basis.createTimer(renderTimer, () => { if (!Fernseher.isDisplay) play('zeit'); }, () => { if (state) sync(); });
    function renderTimer() {
      if (state && state.phase === 'show') return;
      if (!clockShown) return;
      $('clock').textContent = Basis.clockText(timer.seconds);
      $('clock').classList.toggle('is-over', timer.seconds <= 60);
      Basis.renderTimerButton(document.querySelector('.timer'), timer);
    }

    // ==================== BILD FÜR ALLE ====================
    function announcement(joining = joinOpen) {
      const stage = stages[state.stage - 1];
      if (joining) return ['Mitmachen', 'Code scannen, dann geht es auf dem Gerät weiter.'];
      if (state.phase === 'platz') {
        if (!phones.online) return [`Roboter-${PLACE}`, performance.now() - openedAt < SLOW_MS ? 'Verbindung wird aufgebaut …' : 'Keine Verbindung. Dieses Netz sperrt vermutlich die Ports 8884 und 8084. Ein anderes WLAN oder ein Hotspot hilft.'];
        const n = active().length;
        return ['Holt euch euren Roboter!', n ? `${n === 1 ? 'Ein Roboter ist' : `${n} Roboter sind`} schon in der ${PLACE}.` : 'Jedes Gerät scannt den Code und bekommt einen eigenen Roboter.'];
      }
      if (state.phase === 'werkstatt') return [`Etappe ${state.stage}: ${stage.title}`, stage.text];
      if (state.phase === 'show') {
        const info = isFinale() ? finale[state.act] : null;
        if (show && show.over) return [actsDone() ? 'Das war’s!' : 'Gleich geht es weiter', actsDone() ? 'Zeit für die Auszeichnungen.' : 'Kurz durchatmen.'];
        return [info ? info.title : kit.actTitle(state.act + 1, actCount(), show && show.data), info ? info.text : kit.actText];
      }
      return ['Auszeichnungen', isFinale() ? 'Was für ein Finale!' : state.stage === stages.length ? 'Und jetzt kommt das große Finale.' : 'Und in der nächsten Etappe geht es weiter.'];
    }

    function snapshot() {
      if (!state || !$('view-start').hidden) return { view: 'start' };
      const robots = (state.phase === 'platz' ? all() : active()).slice(0, NAME_LIMIT).map(({ rid, name, look }) => ({ rid, name, look }));
      const here = state.phase === 'platz' ? present() : null;
      if (state.phase === 'ende') return { view: 'end', robots: all().slice(0, NAME_LIMIT).map(r => ({ name: r.name, look: r.look, titles: [...new Set(r.titles.map(t => t.name))], ...pieceOf(r) })), stars: teamStars() };
      const [title, text] = announcement();
      return {
        view: 'game', phase: state.phase, stage: state.stage, title, text, news, stars: teamStars(), timer: timer.save(),
        info: isFinale() ? 'Finale' : `Etappe ${state.stage} von ${stages.length}`, clock: state.phase === 'werkstatt' && Boolean(settings.minutes),
        url: joinOpen || state.phase === 'platz' ? phones.url : null, code: phones.code || '', robots: here ? robots.map(r => ({ ...r, away: !here.has(r.rid) })) : robots,
        awards: state.phase === 'preise' ? state.awards.map(a => ({ ...a, ...pickRobot(a.key) })) : null,
        show: show && state.phase === 'show' ? { key: show.key, data: show.data, at: elapsed(), paused: show.paused, over: show.over, votes: show.votes } : null
      };
    }
    const pieceOf = ({ program, extra }) => (kit.work && program ? { program, extra } : {});
    const pickRobot = rid => ({ robot: state.robots[rid].name, look: state.robots[rid].look, ...pieceOf(state.robots[rid]) });
    const portrait = robot => (kit.work && robot.program ? kit.work(robot) : Robbi.portrait(robot.look));

    // ==================== ZEICHNEN ====================
    let demo = null;           // Beispiel am Beamer: { stage, run }
    let demoAt = 0;

    function runDemo() {
      if (!demo || show || $('view-game').hidden || $('arena').hidden) return;
      const { run } = demo;
      const events = [];
      for (let i = 0; i < 2 && run.state === 'laeuft'; i++) {
        run.step();
        events.push(...run.events);
      }
      view.draw(run, false, events);
      const [r, s] = view.watch(run);
      $('example').querySelectorAll('.is-active').forEach(node => node.classList.remove('is-active'));
      const node = $('example').querySelector(`[data-rule="${r}"]`);
      if (node) {
        node.classList.add('is-active');
        const chip = node.querySelector(`[data-at="${r}.${s}"]`);
        if (chip) chip.classList.add('is-active');
      }
      if (run.state !== 'laeuft' && !demoAt) demoAt = performance.now();
      if (demoAt && performance.now() - demoAt > 1800) startDemo(demo.stage);
    }

    function startDemo(stage) {
      const { demo: info } = stages[stage - 1];
      const programs = info.programs || [info.program];
      const again = demo && demo.stage === stage;
      const turn = again ? (demo.turn + 1) % programs.length : 0;
      demoAt = 0;
      demo = { stage, turn, run: createRun(info.task, programs[turn], info.extra) };
      if (!again || programs.length > 1) $('example').replaceChildren(el('p', { class: 'example-title' }, info.labels ? info.labels[turn] : 'Zum Beispiel:'), Baukasten.preview(programs[turn], kit.kitOf ? kit.kitOf(info.task) : kit, kit.level || stage));
    }

    const garageNode = ({ name, away, titles, ...robot }) => el('figure', { class: `garage-robot${away ? ' is-away' : ''}` }, portrait(robot), el('figcaption', { vars: { '--len': Math.max(...name.split('-').map(part => part.length + 1)) } }, name), titles && titles.length ? el('small', {}, titles.length > 1 ? `${titles.length} Titel` : titles[0]) : null);

    function renderNews(list) {
      const key = list.join('|');
      if ($('ticker').dataset.key === key) return;
      $('ticker').dataset.key = key;
      $('ticker').replaceChildren(...list.map(line => el('li', {}, line)));
    }

    function draw(now) {
      if (now.view === 'end') return renderEnd(now);
      if (now.view !== 'game') return;
      const root = $('view-game');
      root.dataset.phase = now.url ? 'platz' : now.phase;
      $('round-info').textContent = now.info;
      $('announce-title').textContent = now.title;
      $('announce-text').textContent = now.text;
      $('join').hidden = !now.url;
      if (now.url) {
        TeamHandys.renderQr($('join'), now.url);
        const old = $('join').querySelector('.join-code');
        if (now.code && !old) $('join').append(el('p', { class: 'join-code' }, 'Ohne Kamera: ', el('strong', {}, now.code.site), ' und Code ', el('strong', {}, now.code.word)));
      }
      const lobby = Boolean(now.url);
      $('garage').hidden = !lobby;
      if (lobby) {
        const key = JSON.stringify(now.robots);
        if ($('garage').dataset.key !== key) {
          $('garage').dataset.key = key;
          $('garage').replaceChildren(...now.robots.map(garageNode));
          const cols = Math.max(3, Math.ceil(Math.sqrt(now.robots.length * 1.7)));
          $('garage').style.setProperty('--cols', cols);
          $('garage').style.setProperty('--rows', Math.max(1, Math.ceil(now.robots.length / cols)));
        }
      }
      const working = now.phase === 'werkstatt' && !lobby;
      $('arena').hidden = lobby || now.phase === 'preise';
      $('prizes').hidden = lobby || !now.awards;
      if (now.awards && $('prizes').dataset.key !== JSON.stringify(now.awards)) {
        $('prizes').dataset.key = JSON.stringify(now.awards);
        $('prizes').replaceChildren(...now.awards.map(a => el('article', { class: 'prize', vars: { '--team': Robbi.colorOf(a.look) } }, portrait(a), el('h2', {}, a.name), el('strong', {}, a.robot), el('p', {}, a.text))));
      }
      $('example').hidden = !(working || (kit.panel && now.phase === 'show' && !lobby));
      if (working && (!demo || demo.stage !== now.stage)) startDemo(now.stage);
      if (!working) demo = null;
      renderNews(lobby ? [] : now.news);
      $('team-stars').hidden = lobby;
      const perGear = kit.perGear || STARS_PER_GEAR;
      const gears = Math.floor(now.stars / perGear);
      $('team-stars').replaceChildren(...[el('p', {}, kit.teamText ? kit.teamText(now.stars) : now.stars === 1 ? '1 Stern gesammelt' : `${now.stars} Sterne gemeinsam gesammelt`), el('div', { class: 'team-bar', vars: { '--part': (now.stars % perGear) / perGear } }), gears ? el('div', { class: 'gears', 'aria-label': `${gears} goldene Zahnräder` }, ...Array.from({ length: Math.min(18, gears) }, () => gear(true))) : null].filter(Boolean));
      clockShown = now.clock;
      $('clock').hidden = lobby || !(now.clock || now.phase === 'show');
      $('clock').classList.remove('is-over');
      renderTimer();
    }

    function renderEnd(now) {
      $('end-title').textContent = `Geschafft, ${PLACE} zu!`;
      $('end-text').textContent = `${kit.endText ? kit.endText(now.robots.length, now.stars) : `${now.robots.length} Roboter, ${now.stars} Sterne.`} Beim nächsten Mal könnt ihr mit denselben Robotern weitermachen.`;
      const cols = Math.max(4, Math.ceil(Math.sqrt(now.robots.length * 3.2)));
      $('end-garage').style.setProperty('--cols', cols);
      $('end-garage').style.setProperty('--rows', Math.max(1, Math.ceil(now.robots.length / cols)));
      $('end-garage').replaceChildren(...now.robots.map(garageNode));
    }

    // Der Knopf, mit dem es weitergeht: [Beschriftung, gesperrt] oder null, solange ein Auftritt läuft
    function nextStep() {
      switch (state.phase) {
        case 'platz': return [state.stage > 1 ? `Weiter in der ${PLACE}` : `In die ${PLACE}`, !all().length];
        case 'werkstatt': return [kit.goLabel, !active().some(r => r.program)];
        case 'show': return show && !show.over ? null : [actsDone() ? 'Zu den Auszeichnungen' : 'Nächste Runde'];
        case 'preise': return [isFinale() ? 'Zum Abschluss' : state.stage === stages.length ? 'Zum großen Finale' : `Weiter mit Etappe ${state.stage + 1}`];
        default: return null;
      }
    }

    function renderControls() {
      if (!state || $('view-game').hidden) return;
      const { phase } = state;
      $('btn-undo').disabled = history.size === 0;
      $('btn-join').hidden = phase === 'platz';
      $('btn-join').textContent = joinOpen ? 'QR-Code schließen' : 'QR-Code';
      const other = (label, onclick, more = '') => el('button', { class: `btn btn-big ${more}`, onclick }, label);
      const buttons = [];
      // Am Rechner nur zum Aufheben, falls das Handy der Leitung gerade schläft.
      if (state.locked) buttons.push(other('Geräte freigeben', () => lock(false), 'desk-lock is-on'));
      else if (Fernseher.isRemote) buttons.push(other('Alle herschauen', () => lock(true), 'desk-lock'));
      if (phase === 'platz' && navigator.clipboard) buttons.push(other(copied ? 'Link kopiert' : 'Link kopieren', copyLink));
      if (phase === 'werkstatt' && settings.minutes) buttons.push(other('', () => timer.toggle(), 'timer'), other('+ 2 Minuten', addTime));
      const next = nextStep();
      if (next) buttons.push(el('button', { class: 'btn btn-main btn-big', id: 'btn-primary', disabled: Boolean(next[1]), onclick: primary }, next[0]));
      else if (phase === 'show') buttons.push(other(show.paused ? 'Weiter' : 'Pause', togglePause));
      const key = buttons.map(b => `${b.textContent}${b.disabled}${b.className}`).join();
      if ($('actions').dataset.key !== key) {
        $('actions').dataset.key = key;
        $('actions').replaceChildren(...buttons);
        renderTimer();
      }
    }

    function copyLink() {
      navigator.clipboard.writeText(phones.url).then(() => {
        copied = true;
        renderControls();
        setTimeout(() => { copied = false; renderControls(); }, 2500);
      }).catch(() => {});
    }

    function open(name) {
      $('view-start').hidden = name !== 'start';
      $('view-game').hidden = name !== 'game';
      $('view-end').hidden = name !== 'end';
      window.scrollTo(0, 0);
      if (name === 'start') renderStart();
      sync();
    }

    function sync() {
      render();
      phones.push();
    }

    function render() {
      draw(snapshot());
      if (!Fernseher.isDisplay) renderControls();
      renderDesk();
      Fernseher.push();
    }

    // ==================== START ====================
    const MINUTES = [[6, '6 Minuten'], [8, '8 Minuten'], [10, '10 Minuten'], [12, '12 Minuten'], [0, 'Ohne Uhr']];
    function renderStart() {
      Basis.renderChoices($('minute-choices'), MINUTES, n => n === settings.minutes, n => {
        settings.minutes = n;
        store.set(KEY.settings, settings);
        renderStart();
      });
      const total = Math.round((stages.length * (settings.minutes + (kit.showMinutes || 5)) + 15) / 5) * 5;
      $('minute-info').textContent = settings.minutes ? `Alle ${stages.length} Etappen mit Auftritten und Finale dauern zusammen etwa ${total} Minuten.` : 'Du entscheidest, wann es weitergeht.';
      const saved = state || store.get(KEY.game);
      const running = isRunning(saved);
      $('offline').hidden = Funk.available;
      $('btn-start').disabled = !Funk.available;
      $('btn-start').textContent = running ? 'Ganz neu anfangen' : 'Los geht’s';
      $('btn-resume').hidden = !running;
      $('btn-resume').disabled = !Funk.available;
      if (running) $('btn-resume').textContent = `Weiter bei Etappe ${Math.min(saved.stage, stages.length)} (${saved.order.length} Roboter)`;
      $('btn-start').classList.toggle('btn-main', !running);
      $('btn-resume').classList.toggle('btn-main', running);
      desk.render();
    }

    // ==================== EREIGNISSE ====================
    endActions.forEach(({ label, onclick }) => $('btn-end-menu').before(el('button', { class: 'btn btn-big', onclick: () => onclick(all()) }, label)));
    $('btn-resume').after(desk.button);
    $('btn-start').addEventListener('click', startClicked);
    $('btn-resume').addEventListener('click', resume);
    $('btn-undo').addEventListener('click', undo);
    $('btn-join').addEventListener('click', () => { joinOpen = !joinOpen; render(); });
    $('btn-menu').addEventListener('click', () => { if (show && !show.paused) togglePause(); if (timer.running) timer.toggle(); open('start'); });
    $('btn-more').addEventListener('click', () => { state.stage = Math.min(state.stage, stages.length); goTo('werkstatt'); });
    $('btn-end-menu').addEventListener('click', () => open('start'));
    Basis.bindGameKeys({
      active: () => !$('view-game').hidden && !Fernseher.isDisplay, primary, undo,
      onKey(e) {
        if (e.key.toLowerCase() !== 't' || state.phase !== 'werkstatt' || !timer.seconds) return false;
        if (!e.repeat) timer.toggle();
        return true;
      }
    });
    window.addEventListener('pagehide', () => { if (state) persist(true); });
    window.addEventListener('ton', ({ detail: on }) => { if (on && show && !show.paused && !show.over && elapsed() > 0) music(true); });

    requestAnimationFrame(paint);
    setInterval(() => { runDemo(); if (document.hidden) advance(); }, 66);
    setInterval(() => { if (Fernseher.isRemote) renderDesk(); }, 5000);      // „seit 3 Minuten …“

    Basis.bindTools();
    Fernseher.connect(id, {
      snapshot,
      show(next) {
        if ($(`view-${next.view}`).hidden) ['start', 'game', 'end'].forEach(name => { $(`view-${name}`).hidden = name !== next.view; });
        state = next.view === 'game' ? { phase: next.phase } : null;
        if (next.show) {
          if (!show || show.key !== next.show.key) {
            news = [];
            show = { ...next.show, sim: createShow(next.show.data), ticked: 0 };
          }
          Object.assign(show, { paused: next.show.paused, over: next.show.over, votes: next.show.votes || {}, at: next.show.at, base: performance.now() - next.show.at * 1000 });
        } else if (show) stopShow();
        draw(show ? { ...next, news: news.length ? news : next.news } : next);
        if (next.view === 'game') timer.load(next.timer);
      },
      onChange: () => { desk.render(); if (state && !$('view-game').hidden) sync(); }
    });
    if (!Fernseher.isDisplay) {
      if (Fernseher.wasPlaying(id) && isRunning(store.get(KEY.game))) resume();
      else open('start');
    }
  }

  return { create };
})();
