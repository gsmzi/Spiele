/*
 * Die Roboter-Werkstatt auf iPad, Handy oder Computer, für alle Roboter-Spiele gleich:
 * Roboter aussuchen, programmieren, Aufgaben lösen, beim gemeinsamen Auftritt zuschauen.
 * Die Gegenseite ist werkstatt.js auf dem Gerät der Spielleitung.
 *
 * WerkstattHandy.start({ … }) braucht vom Spiel:
 *   page                diese Seite, zum Beispiel 'robosumo/team.html'
 *   kit                 Bausteine für Baukasten.create, dazu isProgram(program) und sizeOf(program).
 *                       Mit own { title, take } bleibt das Werk für den Auftritt von den Übungen getrennt:
 *                       title heißt der Knopf dafür, take übernimmt eine gelöste Übung.
 *                       live: Änderungen gelten sofort, auch während einer Fahrt (run.adopt(program)).
 *   tasks, partners     Aufgaben { id, stage, title, text, tips } und freies Training [[Kennung, Name], …]
 *   createRun(task, program, extra)   ein Versuch: { state, won, parts(), step(), events, tick: Sekunden je Schritt,
 *                       time: Zeit in Sekunden, daraus wird die eigene Bestzeit }
 *   createStage(root)   Zeichenfläche mit draw(run), drawShow(show, rid) und watch(run) → [Regel, Befehl]
 *   createShow(data)    der gemeinsame Auftritt: { t, step(), … }
 *   story(result)       eigenes Ergebnis als Zeilen
 *   extra               { value, render(box, value, stage, onChange, own) }: Einstellung neben dem Programm;
 *                       own: Gerade ist das eigene Werk dran, keine Übung
 * Ein Versuch mit quiet endet ohne Meldung, sein Ergebnis bleibt einfach stehen.
 */
window.WerkstattHandy = (function () {
  'use strict';

  const { el } = Basis;
  const $ = id => document.getElementById(id);
  const KEEP = 'werkstatt.entwurf';
  const SLOW_MS = 9000;
  const TIP_AFTER = 3;          // so viele Fehlversuche, dann der nächste Tipp
  const STATUS_TEXT = {
    fehlt: 'Nicht verbunden', connecting: 'Verbindung zum Spiel wird aufgebaut …', connected: 'Mit dem Spiel verbunden', lost: 'Das Spiel antwortet nicht …'
  };

  const STAR = 'M12 2.500L15 9L22 9.700L16.700 14.400L18.300 21.300L12 17.700L5.700 21.300L7.300 14.400L2 9.700L9 9Z';
  const star = on => Basis.svg('svg', { viewBox: '0 0 24 24', class: `star${on ? ' is-on' : ''}`, 'aria-hidden': 'true' }, Basis.svg('path', { d: STAR }));
  const starRow = n => el('span', { class: 'stars', 'aria-label': `${n} von 3 Sternen` }, ...[1, 2, 3].map(i => star(n >= i)));

  function build() {
    document.body.classList.add('maker');
    document.body.prepend(
      el('div', { id: 'strip', class: 'tv-strip', role: 'status' }, el('span', { id: 'status', class: 'tv-status' })),
      el('main', { id: 'lobby', class: 'phone' },
        el('section', { id: 'wait' }, el('h1', { id: 'wait-title' }), el('p', { id: 'wait-text' }), el('div', { id: 'wait-extra' })),
        el('section', { id: 'pick', hidden: true }, el('h1', {}, 'Welcher Roboter ist deiner?'), el('div', { id: 'pick-list', class: 'garage' }), el('button', { id: 'btn-new', class: 'btn btn-main btn-big' }, 'Ich bin neu hier')),
        el('section', { id: 'look', hidden: true },
          el('h1', {}, 'So sieht dein Roboter aus:'), el('p', { class: 'look-name' }, el('strong', { id: 'look-name' }), el('button', { id: 'btn-name', class: 'btn btn-small' }, 'Anderer Name')),
          el('div', { id: 'chooser', class: 'chooser' }), el('button', { id: 'btn-look', class: 'btn btn-main btn-big' }, 'Fertig'))),
      el('main', { id: 'shop', class: 'shop', hidden: true },
        el('header', { class: 'shop-head' }, el('button', { id: 'btn-me', class: 'shop-me', title: 'Aussehen ändern' }), el('strong', { id: 'shop-name' }),
          el('div', { id: 'slots', class: 'shop-slots', role: 'group', hidden: true }, el('button', { id: 'btn-own' }), el('button', { id: 'btn-practice' }, 'Übung')),
          el('span', { id: 'shop-stars', class: 'shop-stars' }), el('span', { id: 'shop-clock', class: 'shop-clock' })),
        el('section', { class: 'shop-train' },
          el('div', { id: 'stage', class: 'shop-stage' }, el('div', { id: 'verdict', class: 'verdict', hidden: true })),
          el('div', { class: 'shop-task' },
            el('button', { id: 'btn-tasks', class: 'task-name', 'aria-haspopup': 'dialog' }), el('p', { id: 'task-text' }), el('p', { id: 'task-parts', class: 'task-parts' }), el('p', { id: 'task-tip', class: 'task-tip', hidden: true })),
          el('div', { class: 'shop-run' }, el('button', { id: 'btn-run', class: 'btn btn-main btn-big' }), el('button', { id: 'btn-fast', class: 'btn', 'aria-pressed': 'false' }, 'schneller'))),
        el('section', { class: 'shop-code' }, el('div', { id: 'extra', class: 'shop-extra' }), el('div', { id: 'kit' }))),
      el('dialog', { id: 'tasks', class: 'dialog tasks' }, el('h2', {}, 'Training'), el('div', { id: 'task-list' }), el('button', { class: 'btn', id: 'btn-tasks-close' }, 'Schließen')));
  }

  function start({ page, kit, tasks, partners = [], createRun, createStage, createShow, story, extra = null, emptyProgram }) {
    build();
    let view = null;
    let status = 'connecting';
    let slow = false;
    let looking = false;        // „Aussehen ändern“ ist offen
    let want = null;            // gewünschter Platz: 'neu' oder Kennung eines Roboters
    // Eigener Roboter: gilt hier, das Spiel bekommt nach jeder Änderung den ganzen Stand.
    // work: Programme der Übungen, bleiben auf diesem Gerät; latest: zuletzt bearbeitete Übung
    let mine = { rid: null, look: Robbi.random(), program: emptyProgram(), work: {}, latest: null, extra: extra ? extra.value : null, stars: {}, best: {}, changes: 0, dice: 0 };
    let ready = false;          // unser Stand ist geladen
    let current = tasks[0];
    let run = null;             // laufender Versuch
    let fails = 0;
    let tipAt = 0;
    let fast = false;
    let frame = 0;
    let show = null;            // laufender Auftritt: { key, sim, begun }
    let shownShow = '';

    const editor = Baukasten.create($('kit'), {
      ...kit, onChange(program, dragging = false) {
        if (isOwn()) mine.program = program;
        else {
          mine.work[current.id] = program;
          mine.latest = current.id;
        }
        if (!dragging) mine.changes++;
        if (kit.live && run && !run.over) run.adopt(program);
        else {
          stopRun();
          renderPreview();
        }
        save();
      }
    });
    const chooser = Robbi.createChooser($('chooser'), { onChange(look) { mine.look = look; dress(); save(); } });
    const dress = () => { $('stage').dataset.look = JSON.stringify(mine.look); };
    const stageView = createStage($('stage'));
    const timer = Basis.createTimer(renderClock, () => {});
    const phone = TeamHandys.createPhone({
      page,
      onView(next) {
        view = next;
        if (view.timer) timer.load(view.timer);
        adopt();
        render();
      },
      onStatus(next) {
        status = next;
        render();
      }
    });
    setTimeout(() => { slow = true; render(); }, SLOW_MS);

    // ==================== EIGENES WERK UND ÜBUNGEN ====================
    const isOwn = () => !kit.own || Boolean(current.free);
    const programNow = () => (isOwn() ? mine.program : mine.work[current.id] || emptyProgram());
    // Wer noch nichts Eigenes hat, tritt mit seiner letzten Übung auf.
    const forShow = () => (kit.own && !kit.sizeOf(mine.program) && mine.work[mine.latest]) || mine.program;
    let practice = null;        // Übung, zu der „Übung“ zurückführt
    const copy = program => JSON.parse(JSON.stringify(program));

    function takeOver() {
      const program = copy(programNow());
      pickTask(partners[0]);
      editor.replace(program);
    }

    // ==================== STAND ====================
    function save(now = false) {
      Funk.session.set(KEEP, { page, game: view && view.game, mine });
      if (!ready && !want) return;
      clearTimeout(save.timer);
      save.timer = setTimeout(() => {
        const { look, extra: value, stars, best, changes, dice } = mine;
        phone.sendTip('robo', ready ? { want, look, program: forShow(), extra: value, stars, best, changes, dice } : { want });
      }, now ? 0 : 350);
    }

    // Vom Spiel kommt der eigene Roboter nur, wenn er hier noch fehlt, zum Beispiel in der nächsten Woche.
    function adopt() {
      if (!view || !view.rid) {
        ready = false;
        return;
      }
      if (ready && mine.rid === view.rid) return;
      const saved = Funk.session.get(KEEP);
      if (saved && saved.page === page && saved.game === view.game && saved.mine.rid === view.rid) mine = saved.mine;
      else if (view.robot) mine = { ...mine, ...view.robot, rid: view.rid };
      else return phone.tell('');           // Der Roboter fehlt noch: bitte schicken.
      ready = true;
      looking = !mine.done;
      chooser.load(mine.look);
      dress();
      if (!kit.isProgram(mine.program)) mine.program = emptyProgram();
      editor.load(mine.program);
      mine.program = editor.program;
      phone.tell(view.rid);
      save(true);
      pickTask(nextTask());
    }

    const starsOf = id => mine.stars[id] || 0;
    const total = () => Object.values(mine.stars).reduce((a, b) => a + b, 0);
    const stageNow = () => (view && view.stage) || 1;
    const openTasks = () => tasks.filter(t => t.stage <= stageNow());
    const nextTask = () => tasks.find(t => t.stage === stageNow() && !starsOf(t.id)) || openTasks().find(t => !starsOf(t.id)) || openTasks().pop();

    // ==================== TRAINING ====================
    function pickTask(task) {
      stopRun();
      current = task;
      if (!task.free) practice = task;
      fails = 0;
      tipAt = 0;
      if (kit.own) editor.load(programNow());
      renderSlots();
      renderExtra();
      renderTask();
      renderPreview();
    }

    function renderExtra() {
      if (extra) extra.render($('extra'), mine.extra, stageNow(), value => { mine.extra = value; mine.changes++; stopRun(); save(); render(); renderPreview(); }, isOwn());
    }

    // Vor dem Start steht alles an seinem Platz.
    function renderPreview() {
      $('verdict').hidden = true;
      if (run || $('shop').hidden) return;
      const idle = createRun(current, programNow(), mine.extra);
      stageView.draw(idle, true);
      renderParts(idle);
    }

    function startRun() {
      if (run && run.over) stopRun();
      else if (run) return stopRun(true);
      run = createRun(current, programNow(), mine.extra);
      $('verdict').hidden = true;
      document.body.classList.add('is-running');
      renderTask();
      let before = performance.now();
      let owed = 0;
      cancelAnimationFrame(frame);
      (function loop(now) {
        if (!run) return;
        owed = Math.min(0.25, owed + (now - before) / 1000 * (fast ? 3 : 1));
        before = now;
        const events = [];
        while (owed >= run.tick && run.state === 'laeuft') {
          run.step();
          events.push(...run.events);
          owed -= run.tick;
        }
        stageView.draw(run, false, events);
        editor.setActive(...stageView.watch(run));
        renderParts();
        if (run.state !== 'laeuft') return finishRun();
        frame = requestAnimationFrame(loop);
      })(before);
    }

    function stopRun(byHand = false) {
      if (!run) return;
      cancelAnimationFrame(frame);
      run = null;
      document.body.classList.remove('is-running');
      editor.setActive(-1, -1);
      if (byHand) miss();
      renderTask();
      renderPreview();
    }

    function miss() {
      if (current.free || starsOf(current.id)) return;
      fails++;
      if (fails % TIP_AFTER === 0) tipAt = Math.min(tipAt + 1, (current.tips || []).length);
    }

    const seconds = n => `${n.toFixed(1).replace('.', ',')} Sekunden`;

    // Eigene Bestzeit: Verglichen wird nur mit sich selbst.
    function timeText() {
      const { time } = run;
      if (!time) return null;
      const old = mine.best[current.id];
      if (old && time > old - 0.05) return `${seconds(time)}, deine Bestzeit ist ${seconds(old)}.`;
      mine.best[current.id] = Math.round(time * 100) / 100;
      save(true);
      return old ? `${seconds(time)}: neue Bestzeit!` : `Deine Zeit: ${seconds(time)}`;
    }

    function finishRun() {
      const { won, state } = run;
      run.over = true;
      if (run.quiet) {
        cancelAnimationFrame(frame);
        editor.setActive(-1, -1);
        return renderTask();
      }
      const time = timeText();
      const timeNode = () => (time ? el('p', { class: 'verdict-time' }, time) : null);
      cancelAnimationFrame(frame);
      const box = $('verdict');
      box.hidden = false;
      box.dataset.kind = won ? 'gut' : '';
      if (won && !current.free) {
        const n = 1 + (won.quick ? 1 : 0) + (won.small ? 1 : 0);
        const better = n > starsOf(current.id);
        if (better) {
          mine.stars[current.id] = n;
          save(true);
        }
        const { quick = 'Geht es auch schneller?', small = 'Schaffst du es mit weniger Bausteinen?' } = kit.hints || {};
        const hint = n === 3 ? won.more || 'Alle drei Sterne!' : !won.quick ? quick : small;
        const next = nextTask();
        const more = next && next !== current && !starsOf(next.id);
        box.replaceChildren(starRow(n), el('strong', {}, 'Geschafft!'), timeNode() || '', el('p', {}, hint),
          el('div', { class: 'verdict-buttons' }, el('button', { class: 'btn', onclick: () => stopRun() }, 'Weiter tüfteln'),
            kit.own ? el('button', { class: `btn${more ? '' : ' btn-main'}`, onclick: takeOver }, kit.own.take) : null,
            more ? el('button', { class: 'btn btn-main', onclick: () => pickTask(next) }, 'Nächste Aufgabe') : null));
        fails = 0;
      } else {
        miss();
        box.replaceChildren(el('strong', {}, current.free ? 'Ende der Probe' : state === 'vorbei' ? 'Noch nicht ganz' : 'Fertig'), timeNode() || '', el('p', {}, current.free ? 'Noch einmal?' : 'Ändere etwas am Programm und probiere es gleich noch einmal.'),
          el('div', { class: 'verdict-buttons' }, el('button', { class: 'btn btn-main', onclick: () => stopRun() }, 'Weiter tüfteln')));
      }
      renderTask();
      renderHead();
    }

    function renderParts(from = run || createRun(current, programNow(), mine.extra)) {
      $('task-parts').textContent = from.parts().map(([name, have, goal]) => (goal ? `${have} von ${goal} ${name}` : `${have} ${name}`)).join(' · ');
    }

    function renderTask() {
      const known = current.free ? null : starRow(starsOf(current.id));
      const best = mine.best[current.id];
      $('btn-tasks').replaceChildren(el('strong', {}, current.title), known || '', best ? el('span', { class: 'task-best' }, `${best.toFixed(1).replace('.', ',')} s`) : '', el('span', { class: 'task-more' }, 'Aufgaben'));
      $('task-text').textContent = current.text;
      const running = Boolean(run && !run.over);
      $('btn-run').textContent = running ? 'Stopp' : run ? 'Noch einmal' : 'Start';
      $('btn-run').classList.toggle('btn-main', !running);
      $('btn-fast').setAttribute('aria-pressed', String(fast));
      const tips = (current.tips || []).slice(0, tipAt);
      $('task-tip').hidden = !tips.length;
      $('task-tip').textContent = tips.length ? `Tipp: ${tips[tips.length - 1]}` : '';
      renderParts();
    }

    function renderSlots() {
      if (!kit.own) return;
      $('slots').hidden = false;
      $('btn-own').textContent = kit.own.title;
      $('btn-own').setAttribute('aria-pressed', String(isOwn()));
      $('btn-practice').setAttribute('aria-pressed', String(!isOwn()));
    }

    function renderTasks() {
      const stages = [...new Set(tasks.map(t => t.stage))];
      const go = task => { $('tasks').close(); pickTask(task); };
      const free = partners.length ? el('section', {}, el('h3', {}, kit.own ? kit.own.title : 'Freies Training'), ...partners.map(task => el('button', { class: 'task-row', disabled: (task.stage || 1) > stageNow(), 'aria-current': String(task === current), onclick: () => go(task) }, el('span', {}, task.title), (task.stage || 1) > stageNow() ? el('small', {}, 'kommt noch') : null))) : '';
      $('task-list').replaceChildren(kit.own ? free : '', ...stages.map(n => el('section', {}, el('h3', {}, `Etappe ${n}`),
        ...tasks.filter(t => t.stage === n).map(t => el('button', { class: 'task-row', disabled: n > stageNow(), 'aria-current': String(t === current), onclick: () => go(t) }, el('span', {}, t.title), n > stageNow() ? el('small', {}, 'kommt noch') : starRow(starsOf(t.id)))))),
      kit.own ? '' : free);
    }

    // ==================== GEMEINSAMER AUFTRITT ====================
    function watchShow() {
      const { data, key, at } = view.show;
      if (data) show = { key, sim: createShow(data), data, base: performance.now() - at * 1000 };
      if (!show || show.key !== key) return phone.tell(`${mine.rid}`);      // Daten fehlen: noch einmal, bitte
      phone.tell(`${mine.rid}|${key}`);
      show.base = performance.now() - at * 1000;
      show.paused = view.show.paused;
      if (shownShow === key) return;
      shownShow = key;
      const me = show.data.robots.find(r => r.rid === mine.rid);
      if (kit.own && me) editor.load(me.program);
      const loop = () => {
        if (!show || !view || view.phase !== 'show') return;
        const events = [];
        if (!show.paused) {
          const now = Math.min(show.data.seconds, (performance.now() - show.base) / 1000);
          while (show.sim.t < now) {
            show.sim.step();
            events.push(...show.sim.events);
          }
        }
        stageView.drawShow(show, mine.rid, events);
        editor.setActive(...stageView.watchShow(show, mine.rid));
        requestAnimationFrame(loop);
      };
      loop();
    }

    // ==================== ANSICHTEN ====================
    // Mit kit.work steht für den Roboter sein Werk, sobald es eins gibt.
    const portrait = () => (kit.work && kit.sizeOf(forShow()) ? kit.work({ program: forShow(), extra: mine.extra }) : Robbi.portrait(mine.look));

    function open(id) {
      ['wait', 'pick', 'look'].forEach(name => { $(name).hidden = name !== id; });
      $('lobby').hidden = id === 'shop';
      const wasHidden = $('shop').hidden;
      $('shop').hidden = id !== 'shop';
      document.body.classList.toggle('is-shop', id === 'shop');
      if (id === 'shop' && wasHidden) setTimeout(renderPreview, 30);
    }

    function wait(title, text, more = null) {
      open('wait');
      $('wait-title').textContent = title;
      $('wait-text').textContent = text;
      $('wait-extra').replaceChildren(...(more || []));
    }

    function renderHead() {
      $('btn-me').replaceChildren(Robbi.portrait(mine.look, {}, true));
      $('shop-name').textContent = view.name;
      $('shop-stars').replaceChildren(star(true), String(total()));
      renderClock();
    }

    function renderClock() {
      const on = Boolean(view && view.phase === 'werkstatt' && view.hasClock);
      $('shop-clock').textContent = on ? Basis.clockText(timer.seconds) : view && view.stage ? `Etappe ${view.stage}` : '';
      $('shop-clock').classList.toggle('is-over', on && timer.seconds <= 60);
    }

    function renderPick() {
      open('pick');
      $('pick-list').replaceChildren(...view.free.map(({ rid, name, look }) => el('button', { class: 'garage-robot', onclick: () => { want = rid; save(true); } }, Robbi.portrait(look), el('span', {}, name))));
    }

    function render() {
      $('strip').dataset.status = status === 'fehlt' ? 'lost' : status;
      $('status').textContent = STATUS_TEXT[status];
      document.documentElement.style.setProperty('--team', Robbi.colorOf(mine.look));
      if (status === 'fehlt') return wait('QR-Code scannen', 'Der Code steht auf dem großen Bildschirm.');
      if (!view) return wait('Einen Augenblick …', slow ? 'Das dauert ungewöhnlich lange. Vielleicht sperrt dieses WLAN die Verbindung. Sag kurz Bescheid.' : 'Die Verbindung wird aufgebaut.');
      if (view.phase === 'pause') return wait('Kurze Pause', 'Gleich geht es weiter. Dein Programm bleibt gespeichert.');
      if (!view.rid) {
        if (view.free.length && !want) return renderPick();
        if (!want) {
          want = 'neu';
          save(true);
        }
        return wait('Einen Augenblick …', 'Dein Roboter wird zusammengebaut.');
      }
      if (!ready) return wait('Einen Augenblick …', 'Dein Roboter wird geladen.');
      if (view.phase !== 'show') shownShow = '';
      if (looking && view.phase !== 'show') {
        open('look');
        $('look-name').textContent = view.name;
        return;
      }
      if (view.phase === 'platz') return wait('Alles bereit!', 'Gleich geht es in die Werkstatt.', [Robbi.portrait(mine.look), el('strong', { class: 'own-name' }, view.name)]);
      if (view.phase === 'ende') return wait('Geschafft!', '', [certificate()]);
      if (view.phase === 'preise') {
        stopRun();
        return wait(view.prize ? view.prize.name : 'Gut gemacht!', view.prize ? view.prize.text : 'So lief es bei dir:', [portrait(), el('ul', { class: 'story' }, ...(view.result ? story(view.result) : []).map(line => el('li', {}, line)))]);
      }
      open('shop');
      const showing = view.phase === 'show';
      document.body.classList.toggle('is-show', showing);
      renderHead();
      editor.setStage(stageNow());
      renderExtra();
      if (showing) {
        stopRun();
        $('verdict').hidden = true;
        return watchShow();
      }
      // Eine neue Etappe beginnt mit ihrer ersten Aufgabe.
      if (render.stage !== stageNow()) {
        render.stage = stageNow();
        pickTask(nextTask());
      } else if (!run) renderTask();
    }

    function certificate() {
      const { titles = [] } = view;
      return el('div', { class: 'certificate' }, portrait(), el('strong', { class: 'own-name' }, view.name), el('p', {}, `${total() === 1 ? '1 Stern' : `${total()} Sterne`} im Training, ${mine.changes === 1 ? '1 Änderung' : `${mine.changes} Änderungen`} am Programm.`),
        titles.length ? el('p', {}, `Ausgezeichnet als ${Basis.listNames(titles)}.`) : null);
    }

    // ==================== EREIGNISSE ====================
    $('btn-new').addEventListener('click', () => { want = 'neu'; save(true); render(); });
    $('btn-name').addEventListener('click', () => { mine.dice++; save(true); });
    $('btn-look').addEventListener('click', () => { looking = false; mine.done = true; save(true); render(); });
    $('btn-me').addEventListener('click', () => { stopRun(); looking = true; render(); });
    $('btn-own').addEventListener('click', () => { if (!isOwn()) pickTask(partners[0]); });
    $('btn-practice').addEventListener('click', () => { if (isOwn()) pickTask(practice || nextTask()); });
    $('btn-run').addEventListener('click', startRun);
    $('btn-fast').addEventListener('click', () => { fast = !fast; renderTask(); });
    $('btn-tasks').addEventListener('click', () => { stopRun(); renderTasks(); $('tasks').showModal(); });
    $('btn-tasks-close').addEventListener('click', () => $('tasks').close());

    Basis.bindTools();
    render();
  }

  return { start, star, starRow };
})();
