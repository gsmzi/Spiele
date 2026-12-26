/*
 * Die Spielleitung auf dem Handy, für alle Roboter-Spiele gleich.
 *
 * Das Spiel läuft weiter auf dem Rechner am Beamer. Ein Handy kommt als Fernbedienung dazu und darf jederzeit
 * einschlafen. Dafür gibt es einen eigenen verschlüsselten Raum: Mit dem QR-Code der Kinder lässt sich nichts
 * steuern, und der QR-Code der Leitung gilt nur für das erste Handy, das ihn scannt.
 * Führt ein Handy selbst das Spiel (Fernseher und Handy), steht dieselbe Tafel dort unter dem Spielfeld.
 *
 * Wer Hilfe braucht, ist nur auf dieser Tafel zu sehen, nie am Beamer.
 */
window.Leitung = (function () {
  'use strict';

  const { el } = Basis;
  const PAGE = 'leitung/';
  const KEY = { room: 'leitung.raum', seat: 'leitung.handy' };
  const LAZY_MS = 2000;
  const SLOW_MS = 9000;

  // Nur neu bauen, wenn sich etwas geändert hat: Sonst geht ein Druck auf einen Knopf verloren.
  function fill(node, key, build) {
    if (node.dataset.key === key) return;
    node.dataset.key = key;
    node.replaceChildren(...build().filter(Boolean));
  }

  // ==================== AM RECHNER ====================
  /*
   *   view()          Stand für die Tafel, siehe createPanel
   *   onOrder(order)  Befehl vom Handy: { do, value, key }; key ist der Stand, den es dabei gezeigt hat
   */
  function createHost({ view, onOrder }) {
    let seat = Fernseher.isDisplay ? null : Funk.session.get(KEY.seat);      // { id: Kennung des Handys, last: Nummer des letzten Befehls }
    let sent = '';
    let lazy = null;
    let invitedAt = 0;

    const room = TeamHandys.createHost({
      page: PAGE, keep: KEY.room, each: true, onTip: receive, onChange: changed,
      view: id => (seat && id === seat.id ? view() : { view: 'vergeben' })
    });
    const phone = () => (seat && room.list().find(d => d.id === seat.id)) || null;
    const isAwake = () => { const found = phone(); return Boolean(found && !found.away); };

    function sit(next) {
      seat = next;
      Funk.session.set(KEY.seat, seat);
    }

    // Nach dem Neuladen des Rechners schickt das Handy seinen letzten Befehl noch einmal: Jeder gilt nur einmal.
    function receive(team, key, order, id) {
      if (!seat || id !== seat.id) return false;
      if (order && order.n > seat.last) {
        sit({ id, last: order.n });
        onOrder(order);
      }
      return true;
    }

    function changed() {
      const [first] = room.list();
      if (!seat && first) {
        sit({ id: first.id, last: 0 });
        room.push(first.id);
        dialog.close();
        Basis.play('gut');
      }
      render();
    }

    // Neuer Raum mit neuem QR-Code, der alte gilt nicht mehr.
    function invite() {
      room.close();
      sit(null);
      room.open();
      invitedAt = performance.now();
      setTimeout(render, SLOW_MS + 100);
      render();
    }

    function part() {
      room.close();
      sit(null);
      dialog.close();
      render();
    }

    // ---------- Knopf im Startmenü und Dialog ----------
    const button = el('button', { class: 'btn btn-big', type: 'button', id: 'btn-desk', onclick: () => { if (!seat) invite(); dialog.showModal(); render(); } });
    const dialog = el('dialog', { class: 'dialog desk-dialog', id: 'desk-dialog' });
    dialog.addEventListener('close', () => {
      if (!seat) room.close();      // Den gezeigten Code könnte sonst später noch jemand benutzen.
      render();
    });
    document.body.append(dialog);

    function render() {
      button.hidden = Fernseher.isRemote;
      button.disabled = !Funk.available;
      button.textContent = !seat ? 'Leitung aufs Handy' : isAwake() ? 'Dein Handy steuert mit' : 'Dein Handy schläft';
      if (!dialog.open) return;
      const isSlow = !room.online && performance.now() - invitedAt > SLOW_MS;
      const action = (label, onclick) => el('button', { class: 'btn', type: 'button', onclick }, label);
      fill(dialog, [seat ? '' : room.url, isAwake(), isSlow].join(), () => (seat ? [
        el('h2', {}, isAwake() ? 'Dein Handy steuert mit' : 'Dein Handy schläft'),
        el('p', {}, 'Das Spiel läuft auf diesem Rechner. Es läuft auch weiter, wenn dein Handy schläft oder ausgeht.'),
        el('div', { class: 'dialog-actions' }, action('Trennen', part), action('Anderes Handy', invite), action('Schließen', () => dialog.close()))
      ] : [
        el('h2', {}, 'Leitung aufs Handy'),
        el('div', { class: 'desk-qr' }, QR.svg(room.url, 'QR-Code für das Handy der Spielleitung')),
        el('p', {}, isSlow ? 'Keine Verbindung. Dieses Netz sperrt vermutlich die Ports 8884 und 8084. Ein anderes WLAN oder ein Hotspot hilft.'
          : 'Scanne den Code mit deinem Handy, bevor die anderen ihre Geräte holen. Er gilt nur für das erste Handy.'),
        el('div', { class: 'dialog-actions' }, action('Abbrechen', () => dialog.close()))
      ]));
    }

    // Was den Ablauf ändert, geht gleich hinaus, der Überblick höchstens alle zwei Sekunden: Bei 30 Kindern tut sich immer etwas.
    function push() {
      if (!isAwake()) return;
      const { robots, clock, ...flow } = view();
      const now = JSON.stringify([flow, clock && [clock.running, clock.total], robots && robots.map(r => [r.rid, r.here, r.waves])]);
      if (now !== sent) {
        sent = now;
        clearTimeout(lazy);
        lazy = null;
        room.push(seat.id);
      } else if (!lazy) {
        lazy = setTimeout(() => {
          lazy = null;
          if (seat) room.push(seat.id);
        }, LAZY_MS);
      }
    }

    if (seat && Funk.isSecret(Funk.session.get(KEY.room))) room.open();
    else if (seat) sit(null);
    render();
    return { button, push, render };
  }

  // ==================== DIE TAFEL ====================
  /*
   * Zeichnet den Stand in root. order(do, value) gibt einen Befehl. flow: auch die Knöpfe für den Ablauf und die
   * Sperre zeigen; wo das Spiel selbst läuft, stehen sie schon.
   *
   * view: { title, info, heading, clock: Stand einer Stoppuhr oder null, canStop: Uhr lässt sich anhalten,
   *         main: { label, do, value, off } oder null, locked, canUndo, join: Beamer zeigt den QR-Code (null: geht nicht),
   *         stages: [{ label, title, go, off }], stage: Nummer der laufenden, upright: Roboter von vorn, robots, bin }
   * robots: [{ rid, name, look, here, note: woran er arbeitet, help: braucht vielleicht Hilfe, solved, stars, waves }]
   * bin:    [{ rid, name, look }], gelöschte Roboter
   */
  function createPanel(root, { order, flow = true }) {
    let view = null;
    const button = (label, what, value, more = '', off = false) => el('button', { class: `btn ${more}`, type: 'button', disabled: off, onclick: () => order(what, value) }, label);
    const plain = (label, onclick, more = '', off = false) => el('button', { class: `btn ${more}`, type: 'button', disabled: off, onclick }, label);

    // ---------- Ablauf ----------
    const head = el('header', { class: 'desk-head' });
    const clock = el('span', { class: 'clock' });
    const tools = el('div', { class: 'desk-tools' });
    const list = el('div', { class: 'desk-list' });
    const bar = el('div', { class: 'desk-bar' });
    root.classList.add('desk');
    root.replaceChildren(...(flow ? [head, tools, list, bar] : [tools, list]));

    const timer = flow ? Basis.createTimer(() => {
      clock.textContent = view && view.clock ? Basis.clockText(timer.seconds) : '';
      clock.classList.toggle('is-over', Boolean(view && view.canStop && timer.seconds <= 60));
    }, () => {}) : null;

    function renderFlow() {
      const { title, info, heading, main, locked, canStop, canUndo, join, stages, stage } = view;
      const stageButton = plain('Etappe wählen', openStages);
      const runs = Boolean(view.clock && view.clock.running);
      if (!flow) return fill(tools, JSON.stringify([stages, stage]), () => [stageButton]);
      fill(head, JSON.stringify([title, info, heading, locked, canStop, runs]), () => [
        el('p', {}, `${title}, ${info}`), el('h1', {}, heading), clock,
        locked ? el('p', { class: 'desk-locked' }, 'Alle Geräte sind gesperrt, bis du sie freigibst.') : null,
        canStop ? el('div', { class: 'desk-clock' }, button(runs ? 'Uhr anhalten' : 'Uhr starten', 'uhr', !runs, '', !view.clock.left), button('+ 2 Minuten', 'mehr')) : null
      ]);
      fill(tools, JSON.stringify([join, canUndo, stages, stage]), () => [
        stageButton, join === null ? null : button(join ? 'QR-Code verbergen' : 'QR-Code zeigen', 'code', !join), button('Rückgängig', 'zurueck', null, '', !canUndo)
      ]);
      fill(bar, JSON.stringify([main, locked]), () => [button(locked ? 'Geräte freigeben' : 'Alle herschauen', 'sperren', !locked, `btn-big desk-lock${locked ? ' is-on' : ''}`), main ? button(main.label, main.do, main.value, 'btn-big btn-main', main.off) : null]);
    }

    // ---------- Etappe wählen ----------
    const stageDialog = el('dialog', { class: 'dialog desk-stages' });
    function openStages() {
      const { stages, stage } = view;
      let pick = 0;
      const draw = () => stageDialog.replaceChildren(
        el('h2', {}, 'Wohin springen?'),
        el('div', { class: 'desk-options', role: 'group', 'aria-label': 'Etappen' }, ...stages.map(({ label, title, off }, i) => el('button', {
          type: 'button', class: 'desk-option', disabled: off, 'aria-pressed': String(pick === i + 1), onclick: () => { pick = i + 1; draw(); }
        }, el('strong', {}, label), el('span', {}, title), i + 1 === stage ? el('small', {}, 'läuft gerade') : null))),
        el('div', { class: 'dialog-actions' }, plain('Abbrechen', () => stageDialog.close()),
          plain(pick ? stages[pick - 1].go : 'Etappe beginnen', () => { stageDialog.close(); order('etappe', pick); }, 'btn-main', !pick)));
      draw();
      stageDialog.showModal();
    }

    // ---------- Überblick ----------
    const groups = [['hilfe', 'Brauchen vielleicht Hilfe'], ['da', 'Dabei'], ['weg', 'Gerade nicht da'], ['geloescht', 'Gelöscht']].map(([id, title]) => {
      const heading = el('h2', {});
      const box = el('div', { class: 'desk-rows' });
      const node = el('section', { 'data-group': id, hidden: true }, heading, box);
      list.append(node);
      return { id, title, heading, box, node };
    });
    const rows = new Map();      // Kennung → { node, portrait, face, key }
    const groupOf = r => (r.gone ? 'geloescht' : !r.here ? 'weg' : r.help ? 'hilfe' : 'da');

    function rowOf(robot) {
      const { rid, name, look, note, solved, help, gone } = robot;
      const row = rows.get(rid) || { node: el('button', { type: 'button', class: 'desk-row', onclick: () => openRobot(rid) }) };
      rows.set(rid, row);
      const face = JSON.stringify([look, view.upright]);
      const key = face + JSON.stringify([name, note, solved, help, gone]);
      if (row.key === key) return row.node;
      if (row.face !== face) row.portrait = Robbi.portrait(look, {}, true);
      Object.assign(row, { face, key });
      row.node.classList.toggle('is-stuck', Boolean(help));
      row.node.replaceChildren(row.portrait, el('span', { class: 'desk-who' }, el('strong', {}, name), gone ? el('small', {}, 'Antippen holt ihn zurück.') : note ? el('small', {}, note) : ''),
        solved ? el('span', { class: 'desk-solved' }, el('strong', {}, solved), el('small', {}, 'gelöst')) : '');
      return row.node;
    }

    function renderList() {
      Robbi.standUp(Boolean(view.upright));
      const robots = [...view.robots, ...view.bin.map(r => ({ ...r, gone: true }))];
      groups.forEach(({ id, title, heading, box, node }) => {
        const nodes = robots.filter(r => groupOf(r) === id).map(rowOf);
        node.hidden = !nodes.length;
        heading.textContent = `${title} (${nodes.length})`;
        // Nur versetzen, was wirklich woanders steht, sonst verfehlt ein Finger sein Ziel.
        nodes.forEach((row, i) => { if (box.children[i] !== row) box.insertBefore(row, box.children[i] || null); });
        while (box.children.length > nodes.length) box.lastChild.remove();
      });
      const known = new Set(robots.map(r => r.rid));
      [...rows.keys()].forEach(rid => { if (!known.has(rid)) rows.delete(rid); });
    }

    // ---------- Ein Roboter ----------
    const robotDialog = el('dialog', { class: 'dialog desk-robot' });
    let shown = null;
    robotDialog.addEventListener('close', () => { if (!robotDialog.open) shown = null; });
    root.append(stageDialog, robotDialog);

    function openRobot(rid) {
      if (view.bin.some(r => r.rid === rid)) return order('holen', rid);
      shown = rid;
      renderRobot();
      robotDialog.showModal();
    }

    async function askToRemove({ rid, name, here }) {
      const sure = await Basis.confirmDialog({
        title: `${name} löschen?`, ok: 'Löschen',
        text: `${here ? 'Wer an diesem Gerät sitzt, sucht sich dann einen neuen Roboter aus. ' : ''}Unten in der Liste kannst du ihn zurückholen.`
      });
      if (sure) order('loeschen', rid);
    }

    function renderRobot() {
      if (!shown) return;
      const robot = view.robots.find(r => r.rid === shown);
      if (!robot) return robotDialog.close();
      const { rid, name, look, here, note, solved, stars, waves } = robot;
      fill(robotDialog, JSON.stringify([rid, name, look, here, note, solved, stars, waves]), () => [
        el('div', { class: 'desk-robot-head' }, Robbi.portrait(look), el('h2', {}, name)),
        el('ul', {}, ...[here ? note : 'Gerade ist kein Gerät mit diesem Roboter verbunden.', solved && `${solved} Aufgaben dieser Etappe gelöst`, stars === 1 ? '1 Stern insgesamt' : `${stars} Sterne insgesamt`].filter(Boolean).map(line => el('li', {}, line))),
        el('div', { class: 'desk-robot-actions' },
          here ? button(waves ? 'Er winkt gerade …' : 'Auf dem Gerät winken lassen', 'winken', rid, '', waves) : null,
          here ? plain('Anderen Roboter wählen lassen', () => { robotDialog.close(); order('loesen', rid); }) : null,
          plain('Löschen', () => askToRemove(robot)),
          plain('Schließen', () => robotDialog.close(), 'btn-main'))
      ]);
    }

    return {
      render(next) {
        view = next;
        renderFlow();
        if (timer) timer.load(view.clock || { running: false, left: 0, total: 0 });
        renderList();
        renderRobot();
      },
      // Fragen, die gerade offen sind, passen nach einem Sprung oder einer Unterbrechung nicht mehr.
      closeDialogs() { [stageDialog, robotDialog].forEach(d => { if (d.open) d.close(); }); }
    };
  }

  return { PAGE, createHost, createPanel };
})();
