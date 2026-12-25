/*
 * Schaltpult für ein Gerät der Besatzung, auf Handy und Tablet (team.html) und auf dem Handy der
 * Spielleitung, wenn sie mitfliegt. Zeichnet, was Flug.view liefert, und meldet jede Eingabe als
 * ganzen Stand des Pults (Flug.input).
 *
 * Eigene Schalter reagieren sofort. Vom Spiel kommen nur neue Schalter, nie alte Stellungen:
 * Eine verspätete Nachricht würde sonst zurückdrehen, was gerade gedrückt wurde.
 */
window.Pult = (function () {
  'use strict';

  const { el } = Basis;

  const DUST_COLUMNS = 6;
  const DUST_ROWS = 7;
  const DUST_DONE = 0.82;     // ab diesem Anteil verschwindet der Rest von selbst
  const OK_MS = 650;
  const URGENT = 0.35;

  const NOTICES = {
    staub: ['Weltraumstaub!', 'Gleich ist euer Pult voller Staub. Wischt es mit dem Finger frei.'],
    tausch: ['Kurzschluss!', 'Alle Schalter sind jetzt auf anderen Geräten. Schaut neu nach!'],
    stille: ['Funkstille!', 'Jetzt nicht mehr reden! Zeigt den anderen mit Händen und Füßen, was sie tun sollen.']
  };

  const clock = ms => Basis.clockText(Math.round(ms / 1000));
  const vibrate = ms => { if (navigator.vibrate) navigator.vibrate(ms); };

  function create(root, { onInput }) {
    const values = new Map();       // Kennung des Schalters → eigene Stellung oder Zahl der Drücke
    let held = 0;                   // Zwischenfall, für den gerade festgehalten wird
    let view = { phase: 'warten' };
    let order = null;               // gezeigter Befehl: { n, endsAt, bar }
    let urgentTimer = null;
    let flashTimer = null;
    let lockTimer = null;
    let countTimer = null;
    let seen = { flash: 0, hit: 0, dust: 0 };

    const who = el('span', { class: 'order-call' });
    const text = el('strong', { class: 'order-text' });
    const bar = el('i', { class: 'order-bar' });
    const header = el('header', { class: 'order' }, who, text, bar);
    const station = el('span', { class: 'desk-name' });
    const hull = el('span', { class: 'desk-hull', role: 'img' });
    const switches = el('div', { class: 'switches' });
    const dust = el('div', { class: 'dust', hidden: true });
    const desk = el('section', { class: 'desk' }, el('p', { class: 'desk-head' }, station, hull), el('div', { class: 'desk-area' }, switches, dust));
    const cover = el('section', { class: 'cover-screen', 'aria-live': 'polite' });
    const node = el('div', { class: 'pult' }, header, desk, cover);
    root.replaceChildren(node);

    // ==================== EINGABEN ====================
    function send() {
      onInput({ v: view.panel ? view.panel.map(c => [c.id, values.get(c.id)]) : [], h: held });
    }

    /*
     * Schon beim Aufsetzen des Fingers reagieren, nicht erst beim Loslassen: Auf einem Tablet
     * drücken auch zwei Leute gleichzeitig, ein Klick entsteht dabei nur für einen von beiden.
     * Tastatur und Vorlesehilfen lösen einen Klick ohne Zeiger aus.
     */
    function onPress(button, act) {
      button.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        act();
      });
      button.addEventListener('click', e => { if (e.detail === 0) act(); });
      button.addEventListener('contextmenu', e => e.preventDefault());
    }

    const locked = () => switches.classList.contains('is-locked');

    function set(control, value) {
      if (view.phase !== 'flug' || locked()) return;
      values.set(control.id, value);
      vibrate(12);
      send();
    }

    // ==================== SCHALTER ====================
    function segmentNode(control, labels) {
      const buttons = labels.map((label, value) => {
        const button = el('button', { type: 'button', 'aria-pressed': String(values.get(control.id) === value) }, label);
        onPress(button, () => {
          if (values.get(control.id) === value) return;
          set(control, value);
          buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === values.get(control.id))));
        });
        return button;
      });
      return el('div', { class: 'switch', role: 'group', 'aria-label': control.name },
        el('span', { class: 'switch-name' }, control.name), el('div', { class: 'segments' }, ...buttons));
    }

    function pushNode(control) {
      const long = control.name.length > 11 ? ' is-long' : '';
      const button = el('button', { type: 'button', class: `switch push${control.kind === 'antwort' ? ` answer${long}` : ''}` }, control.name);
      onPress(button, () => {
        set(control, values.get(control.id) + 1);
        button.classList.remove('is-down');
        void button.offsetWidth;            // Animation von vorn
        button.classList.add('is-down');
      });
      return button;
    }

    const isWide = c => c.kind === 'stufe' || Boolean(c.states && c.states.length > 2);

    // Bleibt eine schmale Taste übrig, füllt sie ihre Zeile allein.
    function lonely(panel) {
      const narrow = panel.filter(c => !isWide(c));
      return narrow.length % 2 ? narrow[narrow.length - 1] : null;
    }

    function switchNode(control, wide) {
      const node = control.kind === 'stufe' ? segmentNode(control, Array.from({ length: control.max + 1 }, (_, i) => String(i)))
        : control.kind === 'zustand' ? segmentNode(control, control.states) : pushNode(control);
      node.dataset.id = control.id;
      node.classList.toggle('is-wide', wide);
      return node;
    }

    // Nur ersetzen, was sich geändert hat, damit niemandem der Schalter unter dem Finger wegspringt
    function renderSwitches(panel) {
      const ids = new Set(panel.map(c => c.id));
      [...values.keys()].forEach(id => { if (!ids.has(id)) values.delete(id); });
      panel.forEach(c => { if (!values.has(c.id)) values.set(c.id, c.value); });
      switches.classList.toggle('is-quiz', panel[0].kind === 'antwort');
      const nodes = [...switches.children];
      const alone = lonely(panel);
      const build = c => switchNode(c, isWide(c) || c === alone);
      const fresh = nodes.length !== panel.length || panel.every((c, i) => nodes[i].dataset.id !== String(c.id));
      if (fresh) {
        switches.style.setProperty('--rows', Math.ceil(panel.reduce((sum, c) => sum + (isWide(c) ? 1 : 0.5), 0)));
        switches.replaceChildren(...panel.map(build));
        return;
      }
      panel.forEach((c, i) => {
        if (nodes[i].dataset.id === String(c.id)) return;
        const next = build(c);
        next.classList.add('is-new');
        nodes[i].replaceWith(next);
      });
    }

    // ==================== STAUB ====================
    function spreadDust() {
      dust.hidden = false;
      dust.replaceChildren(...Array.from({ length: DUST_COLUMNS * DUST_ROWS }, () => el('i')));
    }

    function wipe(x, y) {
      const box = dust.getBoundingClientRect();
      const reach = Math.max(box.width / DUST_COLUMNS, box.height / DUST_ROWS) * 0.95;
      const flakes = [...dust.children];
      flakes.forEach(flake => {
        const f = flake.getBoundingClientRect();
        if (Math.hypot(f.left + f.width / 2 - x, f.top + f.height / 2 - y) < reach) flake.classList.add('is-gone');
      });
      if (flakes.filter(f => f.classList.contains('is-gone')).length >= flakes.length * DUST_DONE) dust.hidden = true;
    }
    ['pointerdown', 'pointermove'].forEach(type => dust.addEventListener(type, e => {
      if (type === 'pointerdown' || e.buttons || e.pointerType === 'touch') wipe(e.clientX, e.clientY);
    }));

    // ==================== BEFEHL ====================
    function runBar(left, limit) {
      if (order.bar) order.bar.cancel();
      order.bar = bar.animate([{ transform: `scaleX(${Math.min(1, left / limit)})` }, { transform: 'scaleX(0)' }], { duration: Math.max(1, left), fill: 'forwards' });
      order.endsAt = performance.now() + left;
      clearTimeout(urgentTimer);
      header.classList.toggle('is-urgent', left < limit * URGENT);
      urgentTimer = setTimeout(() => header.classList.add('is-urgent'), Math.max(0, left - limit * URGENT));
    }

    function stopBar() {
      if (order && order.bar) order.bar.cancel();
      order = null;
      clearTimeout(urgentTimer);
      header.classList.remove('is-urgent');
    }

    function flash(kind, message) {
      header.classList.remove('is-ok', 'is-miss');
      void header.offsetWidth;
      header.classList.add(kind);
      text.textContent = message;
      text.style.setProperty('--len', message.length);
      text.style.setProperty('--cap', '15.5cqw');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => {
        flashTimer = null;
        header.classList.remove('is-ok', 'is-miss');
        renderOrder();
      }, OK_MS);
    }

    function renderOrder() {
      const next = view.order;
      if (flashTimer) return;       // „Geschafft!“ bleibt kurz stehen
      header.classList.toggle('is-idle', !next);
      header.classList.toggle('is-quiet', view.quiet > 0);
      who.textContent = view.quiet > 0 ? 'Funkstille: nur zeigen, nicht reden!' : next ? 'Laut rufen!' : 'Ohren auf!';
      if (!next) {
        stopBar();
        text.textContent = 'Hört auf die anderen …';
        text.style.setProperty('--len', 16);
        return;
      }
      if (!order || order.n !== next.n) {
        stopBar();
        order = { n: next.n };
        text.textContent = next.text;
        text.style.setProperty('--len', Math.max(...next.text.split(/[\s-]+/).map(word => word.length), 6));
        text.style.setProperty('--cap', next.text.length <= 8 ? '26cqw' : '15.5cqw');
        header.classList.remove('is-fresh');
        void header.offsetWidth;
        header.classList.add('is-fresh');
        runBar(next.left, next.limit);
      } else if (Math.abs(order.endsAt - performance.now() - next.left) > 500) runBar(next.left, next.limit);
    }

    function renderFlight() {
      station.textContent = `Eure Schalter: ${view.station}`;
      hull.replaceChildren(...Array.from({ length: Flug.HULL }, (_, i) => el('i', { class: i < view.hull ? 'is-ok' : '' })));
      hull.setAttribute('aria-label', `Hülle: ${view.hull} von ${Flug.HULL}`);
      renderSwitches(view.panel);

      if (view.flash && view.flash.n > seen.flash) {
        seen.flash = view.flash.n;
        if (view.flash.kind === 'ok') flash('is-ok', 'Geschafft!');
        if (view.flash.kind === 'miss') flash('is-miss', 'Zu spät!');
        if (view.flash.kind === 'miss') vibrate(120);
      }
      if (view.hit && view.hit.n > seen.hit) {
        seen.hit = view.hit.n;
        vibrate(40);
        const target = switches.querySelector(`[data-id="${view.hit.id}"]`);
        if (target) {
          target.classList.remove('is-hit');
          void target.offsetWidth;
          target.classList.add('is-hit');
        }
      }
      if (view.lock > 0 && !locked()) {
        switches.classList.add('is-locked');
        vibrate(200);
        clearTimeout(lockTimer);
        lockTimer = setTimeout(() => switches.classList.remove('is-locked'), view.lock);
      }
      if (view.dust && view.dust !== seen.dust) {
        seen.dust = view.dust;
        spreadDust();
      }
      renderOrder();
    }

    // ==================== GANZER BILDSCHIRM ====================
    function screen(title, message, ...extra) {
      cover.replaceChildren(el('h1', {}, title), message ? el('p', {}, message) : '', ...extra);
    }

    // Zahlen im Countdown laufen hier weiter, auch wenn das Spiel gerade nichts schickt
    function countdown(left, render) {
      clearInterval(countTimer);
      const endsAt = performance.now() + left;
      const update = () => render(Math.max(0, endsAt - performance.now()));
      update();
      countTimer = setInterval(update, 200);
    }

    let holdButton = null;
    let holdEvent = 0;
    function renderHold(title, message, label) {
      if (holdEvent !== view.event || !holdButton || !holdButton.isConnected) {
        holdEvent = view.event;
        held = 0;
        const count = el('p', { class: 'hold-count' });
        holdButton = el('button', { type: 'button', class: 'hold' }, label);
        const change = on => {
          const next = on ? view.event : 0;
          if (held === next) return;
          held = next;
          holdButton.classList.toggle('is-held', on);
          if (on) vibrate(20);
          send();
        };
        holdButton.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          holdButton.setPointerCapture(e.pointerId);
          change(true);
        });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => holdButton.addEventListener(type, () => change(false)));
        holdButton.addEventListener('contextmenu', e => e.preventDefault());
        holdButton.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); change(true); } });
        holdButton.addEventListener('keyup', () => change(false));
        screen(title, message, holdButton, count);
        vibrate(80);
      }
      cover.querySelector('.hold-count').textContent = view.crew === 1 ? '' : view.held === view.crew ? 'Alle halten fest!' : `${view.held} von ${view.crew} halten fest`;
    }

    const ordinal = place => `Platz ${place}`;

    function renderCover() {
      clearInterval(countTimer);
      const { phase } = view;
      if (phase === 'alarm') return renderHold('Asteroiden!', 'Schild hoch! Alle müssen gleichzeitig festhalten.', 'Schild');
      if (phase === 'panne') return renderHold('Panne!', 'Alle gleichzeitig festhalten, dann springt der Antrieb wieder an.', 'Antrieb');
      if (phase === 'start') {
        return countdown(view.left, left => screen(left > 3000 ? 'Bereit?' : left > 400 ? String(Math.ceil(left / 1000)) : 'Los!',
          'Ruft laut, was oben steht. Drückt, was die anderen rufen.'));
      }
      if (phase === 'sprung') {
        const log = Missionen.LOGBUCH[view.log % Missionen.LOGBUCH.length];
        return screen(`Sektor ${view.sector + 1}`, 'Gleich gibt es neue Schalter.', el('p', { class: 'log' }, el('strong', {}, 'Logbuch: '), log));
      }
      if (phase === 'ansage') return screen(...NOTICES[view.kind]);
      if (phase === 'pause') return screen('Pause', 'Gleich geht es weiter.');
      if (phase === 'warten') return screen('Gleich an Bord', 'Euer Schiff fliegt schon. Ihr steigt beim nächsten Sektor ein.');
      if (phase === 'ziel') return screen('Zu Hause!', view.time ? `${view.place > 1 || view.many ? `${ordinal(view.place)}, ` : ''}Flugzeit ${clock(view.time)}` : '', el('p', { class: 'log' }, view.many ? 'Drückt den anderen die Daumen!' : 'Sauber gelandet!'));
      if (phase === 'wrack') return screen('Bruchlandung!', `Ihr seid bis Sektor ${view.sector} gekommen.`);
      if (phase === 'ende') {
        const title = view.wreck ? 'Bruchlandung!' : !view.many ? 'Zu Hause!' : view.place === 1 ? 'Gewonnen!' : view.place ? ordinal(view.place) : 'Flug vorbei';
        const reached = view.home ? `Flugzeit ${clock(view.time)}` : view.sector ? `Ihr seid bis Sektor ${view.sector} gekommen` : '';
        return screen(title, reached && `${reached}.`, view.ok === undefined ? '' : el('p', { class: 'log' }, `${view.ok} Befehle geschafft, ${view.missed} verpasst.`));
      }
      screen('Einen Augenblick …', '');
    }

    function show(next) {
      const before = view.phase;
      view = next;
      node.dataset.phase = view.phase;
      const flying = view.phase === 'flug';
      header.hidden = desk.hidden = !flying;
      cover.hidden = flying;
      if (flying) {
        clearInterval(countTimer);
        held = 0;
        renderFlight();
        return;
      }
      if (before === 'flug') {
        stopBar();
        clearTimeout(flashTimer);
        flashTimer = null;
        header.classList.remove('is-ok', 'is-miss');
      }
      if (!['ansage', 'alarm', 'flug'].includes(view.phase)) dust.hidden = true;
      renderCover();
    }

    show(view);
    return { show };
  }

  return { create };
})();
