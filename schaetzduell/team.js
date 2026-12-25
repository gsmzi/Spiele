/*
 * Schätz-Duell auf dem Handy eines Teams: Team wählen, Tipp abgeben, Ergebnis sehen.
 * Das Spiel läuft auf dem Gerät der Spielleitung und schickt nur, was Teams sehen dürfen
 * (teamView in spiel.js).
 */
(function () {
  'use strict';

  const { el } = Basis;
  const $ = id => document.getElementById(id);

  const SECTIONS = ['pick', 'wait', 'ask', 'result'];
  const STATUS_TEXT = {
    fehlt: 'Nicht verbunden',
    connecting: 'Verbindung zum Spiel wird aufgebaut …',
    connected: 'Mit dem Spiel verbunden',
    lost: 'Das Spiel antwortet nicht …'
  };

  let view = null;
  let arrived = false;
  let status = 'connecting';
  let picking = false;      // „Team wechseln“ ist offen
  let asked = null;         // Frage, zu der die Eingabe gehört

  const timer = Basis.createTimer(renderClock, () => {});
  const phone = TeamHandys.createPhone({
    onView(next, info) {
      view = next;
      arrived = info.arrived;
      if (view.timer) timer.load(view.timer);
      render();
    },
    onStatus(next) {
      status = next;
      render();
    }
  });

  const team = () => (view && view.teams[phone.team]) || null;
  const isOpen = () => view.phase === 'raten' || view.phase === 'frage' || view.phase === 'tipps';
  const points = n => (n === 1 ? '1 Punkt' : `${n} Punkte`);

  function show(section) {
    SECTIONS.forEach(id => { $(id).hidden = id !== section; });
  }

  function wait(title, text) {
    show('wait');
    $('wait-title').textContent = title;
    $('wait-text').textContent = text;
  }

  function render() {
    $('strip').dataset.status = status === 'fehlt' ? 'lost' : status;
    $('status').textContent = STATUS_TEXT[status];
    const mine = team();
    document.documentElement.style.setProperty('--team', mine ? mine.color : 'var(--main)');
    $('btn-team').hidden = !mine || picking;
    $('seat').hidden = !mine || picking;
    if (mine) {
      $('seat-name').textContent = mine.name;
      $('seat-score').textContent = points(mine.score);
    }

    if (status === 'fehlt') return wait('QR-Code scannen', 'Der Code für euer Team steht auf dem großen Bildschirm.');
    if (!view) return wait('Einen Augenblick …', 'Die Verbindung wird aufgebaut.');
    if (view.phase === 'aus') return wait('Diesmal ohne Handy', 'In diesem Spiel trägt die Spielleitung die Tipps ein.');
    if (view.teams.length && (!mine || picking)) return renderPick();
    if (view.phase === 'verbinden') return wait('Ihr seid dabei!', 'Gleich kommt die erste Frage.');
    if (view.phase === 'pause') return wait('Kurze Pause', 'Gleich geht es weiter.');
    if (view.phase === 'ende') return renderEnd(mine);
    if (isOpen()) return renderAsk();
    if (view.result) return renderResult();
    wait('Schaut nach vorne!', 'Die Tipps sind abgegeben, jetzt kommt die Auflösung.');
  }

  function renderPick() {
    show('pick');
    $('pick-list').replaceChildren(...view.teams.map((t, i) => {
      const others = t.phones - (i === phone.team ? 1 : 0);
      return el('button', {
        class: 'pick', vars: { '--team': t.color },
        onclick: () => { picking = false; asked = null; phone.pickTeam(i); render(); }
      }, t.name, others > 0 ? el('small', {}, 'schon verbunden') : null);
    }));
  }

  // ==================== TIPPEN ====================
  function renderAsk() {
    const compare = view.mode === 'vergleich';
    show('ask');
    if (asked !== view.key) {      // neue Frage: Eingabe leeren, einen schon abgeschickten Tipp behalten
      asked = view.key;
      $('tip-input').value = (!compare && phone.tipFor(asked)) || '';
      $('bets').replaceChildren(...(compare ? ['less', 'more'] : []).map(side => el('button', {
        class: 'big-bet', 'data-side': side, onclick: () => { phone.sendTip(asked, side); arrived = false; render(); }
      }, view.compare[side])));
      window.scrollTo(0, 0);
    }
    $('ask-info').textContent = `Runde ${view.round} von ${view.rounds} · ${view.topic}`;
    $('ask-title').textContent = view.title;
    $('ask-left').textContent = view.left ? `Zum Vergleich: ${view.left}` : '';
    $('tip-form').hidden = compare;
    $('tip-input').placeholder = view.question.year ? 'Jahr' : view.question.unit || 'Zahl';
    $('bets').querySelectorAll('.big-bet').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.side === phone.tipFor(asked))));
    renderInput();
    renderClock();

    const sent = phone.tipFor(asked);
    $('ask-status').classList.toggle('is-sent', Boolean(sent && arrived));
    $('ask-status').textContent = sent
      ? (arrived ? `Angekommen: ${compare ? view.compare[sent] : Zahlen.format(Zahlen.parse(sent, view.question), view.question)}. Ändern geht bis zur Auflösung.` : 'Wird abgeschickt …')
      : view.given[phone.team] ? 'Für euer Team ist schon ein Tipp da. Ein neuer ersetzt ihn.' : '';
  }

  // Unter dem Feld steht sofort, wie die Eingabe verstanden wird.
  function renderInput() {
    const text = $('tip-input').value.trim();
    const n = text ? Zahlen.parse(text, view.question) : null;
    const sent = phone.tipFor(asked);
    $('tip-preview').textContent = !text ? '\u00a0' : n === null ? 'Keine Zahl' : Zahlen.format(n, view.question);
    $('tip-input').classList.toggle('is-invalid', Boolean(text) && n === null);
    $('tip-send').disabled = n === null || text === sent;
    $('tip-send').textContent = sent && text !== sent ? 'Tipp ändern' : sent ? 'Tipp abgegeben' : 'Tipp abgeben';
  }

  function renderClock() {
    const visible = Boolean(view && view.seconds && view.phase === 'frage');
    $('ask-clock').textContent = !visible ? '' : timer.seconds ? Basis.clockText(timer.seconds) : 'Zeit ist um';
  }

  $('tip-input').addEventListener('input', renderInput);
  $('tip-form').addEventListener('submit', e => {
    e.preventDefault();
    if ($('tip-send').disabled) return;
    phone.sendTip(asked, $('tip-input').value.trim());
    arrived = false;
    $('tip-input').blur();   // Bildschirmtastatur schließen
    render();
  });
  $('btn-team').addEventListener('click', () => { picking = true; render(); });

  // ==================== ERGEBNIS ====================
  function renderResult() {
    const { solution, note, title, tips, gains } = view.result;
    const tip = tips[phone.team];
    const gain = gains[phone.team];
    show('result');
    $('result-title').textContent = title;
    $('result-solution').textContent = solution;
    $('result-note').textContent = note;
    $('result-tip').textContent = tip ? `Euer Tipp: ${tip}` : 'Von euch kam kein Tipp.';
    $('result-gain').textContent = gain ? `+${points(gain)}` : 'Diesmal keine Punkte';
  }

  function renderEnd(mine) {
    const rank = view.teams.filter(t => t.score > mine.score).length + 1;
    wait(rank === 1 ? 'Gewonnen!' : `Platz ${rank}`, `${mine.name} hat ${points(mine.score)}.`);
  }

  Basis.bindTools();
  render();
})();
