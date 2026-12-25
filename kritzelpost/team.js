/*
 * Kritzelpost auf einem Handy oder Tablet: anmelden, zeichnen und raten (platz.js), Herzen verteilen.
 * Was zu sehen ist, bestimmt das Spiel (viewFor in spiel.js), jedes Gerät bekommt nur seine Aufgabe.
 */
(function () {
  'use strict';

  const { el } = Basis;
  const $ = id => document.getElementById(id);

  const SLOW_MS = 9000;     // danach ein Hinweis, woran die Verbindung liegen könnte
  const HURRY_S = 10;
  const STATUS_TEXT = {
    fehlt: 'Nicht verbunden',
    connecting: 'Verbindung zum Spiel wird aufgebaut …',
    connected: 'Mit dem Spiel verbunden',
    lost: 'Das Spiel antwortet nicht …'
  };

  let view = null;
  let status = 'connecting';
  let arrived = true;        // Das Spiel hat unsere letzte Änderung.
  let picking = false;       // „Team wechseln“ ist offen
  let slow = false;
  let myVote = null;         // { key, card }: schon angetippt, aber vielleicht noch unterwegs
  let shown = { key: '', cards: [] };    // Karten, die schon hier sind

  const platz = Platz.create($('desk'), { onInput: entry => { arrived = false; phone.sendTip(view.task.key, entry); } });
  const karten = Karten.create($('cards'), { follow: () => true });
  const timer = Basis.createTimer(renderClock, () => platz.finish());
  const phone = TeamHandys.createPhone({
    page: 'kritzelpost/team.html',
    onView(next, info) {
      view = next;
      arrived = info.arrived;
      render();
    },
    onStatus(next) {
      status = next;
      render();
    }
  });
  setTimeout(() => { slow = true; render(); }, SLOW_MS);

  const say = (many, one) => (view && view.solo ? one : many);

  function renderClock() {
    const on = Boolean(view && view.phase === 'arbeit' && view.hasClock);
    platz.setClock(on ? Basis.clockText(timer.seconds) : '', on && timer.seconds <= HURRY_S);
  }

  function open(id) {
    ['pick', 'wait', 'show'].forEach(name => { $(name).hidden = name !== id; });
    $('own-name').hidden = $('briefing').hidden = true;
  }

  function wait(title, text) {
    open('wait');
    $('wait-title').textContent = title;
    $('wait-text').textContent = text;
  }

  function renderPick() {
    open('pick');
    $('pick-list').replaceChildren(...view.teams.map(({ name, color, devices }, i) => el('button', {
      class: 'pick', vars: { '--team': color },
      onclick: () => { picking = false; phone.pickTeam(i); render(); }
    }, el('span', {}, name), devices ? el('small', {}, devices === 1 ? '1 Gerät dabei' : `${devices} Geräte dabei`) : null)));
  }

  function renderWork() {
    const { task } = view;
    platz.show(task, arrived);
    if (task.kind === 'text' && platz.hasPicture(task.key)) phone.tell(task.key);
    timer.load(view.timer);
    if (task.over) platz.finish();
  }

  // Ohne großen Bildschirm kommen die Karten auch hierher; schon bekannte Bilder schickt das Spiel nicht noch einmal.
  function renderCards(show) {
    $('cards').hidden = !show;
    if (!show) return;
    const before = show.key === shown.key ? shown.cards : [];
    const cards = show.cards.map((card, i) => (card.data === null && before[i] ? { ...card, data: before[i].data } : card));
    if (cards.some(card => card.data === null)) return phone.tell('');       // Es fehlt etwas: alles noch einmal, bitte.
    shown = { key: show.key, cards };
    karten.render({ ...show, cards });
    phone.tell(`${show.key}#${cards.length}`);
  }

  function renderShow() {
    open('show');
    const { vote, show, sheet } = view;
    $('show-title').textContent = vote ? 'Welche Karte ist die lustigste?' : show ? sheet : 'Augen nach vorn!';
    renderCards(show);
    $('votes').hidden = !vote;
    if (!vote) {
      $('show-text').textContent = show ? '' : `${sheet}: Karte für Karte seht ihr, was daraus geworden ist.`;
      return;
    }
    const mine = myVote && myVote.key === vote.key && !arrived ? myVote.card : vote.mine;
    $('show-text').textContent = mine === null ? say('Gebt ihr euer Herz.', 'Gib ihr dein Herz.') : say('Euer Herz ist vergeben. Ihr könnt es noch verschieben.', 'Dein Herz ist vergeben. Du kannst es noch verschieben.');
    Karten.votes($('votes'), { ...vote, mine }, card => {
      myVote = { key: vote.key, card };
      arrived = false;
      phone.sendTip(vote.key, { card });
      render();
    });
  }

  function render() {
    $('strip').dataset.status = status === 'fehlt' ? 'lost' : status;
    $('status').textContent = STATUS_TEXT[status];
    const team = view && !view.solo && phone.team !== null ? view.teams[phone.team] : null;
    const me = view && (view.me || (team && { name: team.name, color: team.color }));
    const choosing = Boolean(view && !view.solo && view.teams.length && (!team || picking));
    document.documentElement.style.setProperty('--team', me ? me.color : 'var(--main)');

    const working = Boolean(view && view.phase === 'arbeit' && view.task && !choosing);
    $('desk').hidden = !working;
    $('lobby').hidden = working;
    document.body.classList.toggle('is-writing', working);
    $('btn-team').hidden = !team || picking || working;
    $('seat').hidden = !me || choosing || working || !view || view.phase === 'verbinden' && view.solo;
    if (me) $('seat-name').textContent = me.name;
    $('seat-info').textContent = view && view.sheet && view.phase === 'zeigen' ? view.sheet : '';

    if (status === 'fehlt') return wait('QR-Code scannen', 'Der Code für eure Geräte steht auf dem großen Bildschirm.');
    if (!view) {
      return wait('Einen Augenblick …', slow
        ? 'Das dauert ungewöhnlich lange. Vielleicht sperrt dieses WLAN die Verbindung, in Schulen kommt das vor. Probiert ein anderes Netz oder mobile Daten.'
        : 'Die Verbindung wird aufgebaut.');
    }
    if (view.phase === 'pause') return wait('Kurze Pause', 'Gleich geht es weiter.');
    if (choosing) return renderPick();
    if (working) return renderWork();
    if (view.phase === 'verbinden') {
      wait(view.solo ? 'Du bist:' : 'Ihr seid dabei!', 'Gleich geht es los. So geht’s:');
      $('own-name').hidden = !view.solo;
      $('own-name').textContent = me ? me.name : '';
      $('briefing').hidden = false;
      return;
    }
    if (view.phase === 'warten') return wait('Gleich seid ihr dabei', 'Diese Runde läuft schon. In der nächsten zeichnet ihr mit.');
    if (view.phase === 'zeigen') return renderShow();
    if (view.phase === 'ende') {
      const { place, points, of } = view.rank;
      return wait(place === 1 && points ? 'Gewonnen!' : `Platz ${place}`, `${points === 1 ? '1 Punkt' : `${points} Punkte`}, ${of} ${view.solo ? 'Geräte' : 'Teams'} haben mitgespielt.`);
    }
    wait('Einen Augenblick …', 'Gleich geht es weiter.');
  }

  $('btn-team').addEventListener('click', () => { picking = true; render(); });

  Basis.bindTools();
  render();
})();
