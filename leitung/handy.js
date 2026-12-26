/*
 * Das Handy der Spielleitung: verbindet sich mit dem Rechner am Beamer und zeigt die Tafel aus gemeinsam/leitung.js.
 * Hier läuft kein Spiel. Schläft das Handy ein oder ist die Verbindung weg, geht am Rechner alles weiter.
 */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const SLOW_MS = 9000;
  const STATUS_TEXT = {
    fehlt: 'Nicht verbunden', connecting: 'Verbindung zum Rechner wird aufgebaut …', connected: 'Mit dem Rechner verbunden', lost: 'Der Rechner antwortet nicht …'
  };

  let view = null;
  let status = 'connecting';
  let slow = false;
  let last = 0;            // Nummer des letzten Befehls, auch nach dem Neuladen steigend

  const panel = Leitung.createPanel($('desk'), {
    order(what, value) {
      if (status !== 'connected') return;
      last = Math.max(Date.now(), last + 1);
      $('desk').classList.add('is-waiting');      // bis der Rechner antwortet
      phone.sendTip('leitung', { do: what, value, key: view.key, n: last });
    }
  });
  const phone = TeamHandys.createPhone({
    page: Leitung.PAGE,
    onView(next) {
      view = next;
      $('desk').classList.remove('is-waiting');
      render();
    },
    onStatus(next) {
      status = next;
      render();
    }
  });
  setTimeout(() => { slow = true; render(); }, SLOW_MS);

  function message() {
    if (status === 'fehlt') return ['Noch nicht verbunden', 'Öffne am Rechner ein Roboter-Spiel, tippe im Startmenü auf „Leitung aufs Handy“ und scanne den Code.'];
    if (!view) return ['Einen Augenblick …', slow ? 'Das dauert ungewöhnlich lange. Gilt der Code am Rechner noch? Sonst sperrt vielleicht das WLAN die Verbindung, dann hilft mobiles Internet.' : 'Die Verbindung wird aufgebaut.'];
    if (view.view === 'vergeben') return ['Schon vergeben', 'Hier steuert bereits ein anderes Handy. Neu verbinden geht am Rechner im Startmenü.'];
    if (view.view === 'start') return ['Verbunden!', 'Am Rechner ist das Startmenü offen. Sobald dort das Spiel läuft, steuerst du hier mit.'];
    return null;
  }

  function render() {
    $('strip').dataset.status = status === 'fehlt' ? 'lost' : status;
    $('status').textContent = STATUS_TEXT[status];
    const text = message();
    $('wait').hidden = !text;
    $('desk').hidden = Boolean(text);
    $('desk').inert = status !== 'connected';
    if (text) {
      $('wait-title').textContent = text[0];
      $('wait-text').textContent = text[1];
    }
    if (text || status !== 'connected') return panel.closeDialogs();
    document.title = `Spielleitung: ${view.title}`;
    panel.render(view);
  }

  render();
})();
