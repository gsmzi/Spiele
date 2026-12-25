/*
 * Raumschiff auf einem Handy oder Tablet der Besatzung: Schiff wählen, warten, dann das Schaltpult.
 * Was zu sehen ist, bestimmt das Spiel (viewFor in spiel.js), jedes Gerät bekommt nur sein eigenes Pult.
 */
(function () {
  'use strict';

  const { el } = Basis;
  const $ = id => document.getElementById(id);

  const SLOW_MS = 9000;     // danach ein Hinweis, woran die Verbindung liegen könnte
  const STATUS_TEXT = {
    fehlt: 'Nicht verbunden',
    connecting: 'Verbindung zum Spiel wird aufgebaut …',
    connected: 'Mit dem Spiel verbunden',
    lost: 'Das Spiel antwortet nicht …'
  };

  let view = null;
  let status = 'connecting';
  let picking = false;       // „Schiff wechseln“ ist offen
  let slow = false;
  let waves = 0;

  const pult = Pult.create($('pult'), { onInput: state => phone.sendTip('flug', state) });
  const phone = TeamHandys.createPhone({
    page: 'raumschiff/team.html',
    onView(next) {
      view = next;
      render();
    },
    onStatus(next) {
      status = next;
      render();
    }
  });
  setTimeout(() => { slow = true; render(); }, SLOW_MS);

  function wait(title, text) {
    $('pick').hidden = true;
    $('wait').hidden = false;
    $('wait-title').textContent = title;
    $('wait-text').textContent = text;
  }

  function renderPick() {
    $('wait').hidden = true;
    $('pick').hidden = false;
    $('pick-list').replaceChildren(...view.teams.map(({ name, color, devices }, i) => el('button', {
      class: 'pick', vars: { '--team': color },
      onclick: () => { picking = false; phone.pickTeam(i); render(); }
    }, name, el('small', {}, devices === 1 ? '1 Gerät an Bord' : `${devices} Geräte an Bord`))));
  }

  function render() {
    $('strip').dataset.status = status === 'fehlt' ? 'lost' : status;
    $('status').textContent = STATUS_TEXT[status];
    // Fliegen alle in einem Schiff, gibt es nichts zu wählen.
    const mine = (view && view.teams[view.together ? 0 : phone.team]) || null;
    document.documentElement.style.setProperty('--team', mine ? mine.color : 'var(--main)');

    const flying = Boolean(mine && !picking && view.me);
    $('lobby').hidden = flying;
    $('pult').hidden = !flying;
    document.body.classList.toggle('is-flying', flying);
    $('btn-team').hidden = !mine || picking || view.together || (flying && view.me.phase !== 'warten');
    $('seat').hidden = !mine || picking || flying;
    $('briefing').hidden = true;
    if (flying) return pult.show(view.me);

    if (mine) {
      $('seat-name').textContent = mine.name;
      $('seat-crew').textContent = mine.devices === 1 ? '1 Gerät' : `${mine.devices} Geräte`;
    }
    if (status === 'fehlt') return wait('QR-Code scannen', 'Der Code für eure Geräte steht auf dem großen Bildschirm.');
    if (!view) {
      return wait('Einen Augenblick …', slow
        ? 'Das dauert ungewöhnlich lange. Vielleicht sperrt dieses WLAN die Verbindung, in Schulen kommt das vor. Probiert ein anderes Netz oder mobile Daten.'
        : 'Die Verbindung wird aufgebaut.');
    }
    if (view.phase === 'pause') return wait('Kurze Pause', 'Gleich geht es weiter.');
    if (!mine || picking) return renderPick();
    wait('Ihr seid an Bord!', mine.devices < 2 ? 'Euer Schiff braucht noch mindestens ein zweites Gerät.' : 'Gleich geht es los. So geht’s:');
    $('briefing').hidden = false;
  }

  $('btn-team').addEventListener('click', () => { picking = true; render(); });
  $('btn-wave').addEventListener('click', () => phone.sendTip('winken', { w: ++waves }));

  Basis.bindTools();
  render();
})();
