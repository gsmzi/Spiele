/*
 * Seite auf dem Handy eines Teams: Team wählen, Tipp abgeben, Ergebnis sehen.
 * Das Spiel läuft auf dem Gerät der Spielleitung und schickt nur, was Teams sehen dürfen
 * (teamView in spiel.js). Aufbau und Ablauf sind für alle Spiele gleich, die team.html eines
 * Spiels ruft TeamHandy.start mit dem auf, was dort anders ist:
 *   page              diese Seite, z. B. 'familienduell/team.html'
 *   open              Phasen, in denen das Team tippen darf
 *   input             Eigenschaften des Eingabefelds (inputmode, maxlength, aria-label)
 *   placeholder(view) Text im leeren Feld
 *   read(text, view)  { valid, preview }: gilt die Eingabe, und wie wird sie verstanden?
 *   describe(tip, view)       abgeschickter Tipp für „Angekommen: …“
 *   renderExtra(box, view, { isNew, tip, send })   Zusätzliches unter der Frage; true ersetzt das Eingabefeld
 *   result(view.result, team) { title, headline, note, text, gain }
 */
window.TeamHandy = (function () {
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
  const points = n => (n === 1 ? '1 Punkt' : `${n} Punkte`);

  function build(input) {
    const section = (id, ...children) => el('section', { id, hidden: true }, ...children);
    document.body.prepend(
      el('div', { id: 'strip', class: 'tv-strip', role: 'status' },
        el('span', { id: 'status', class: 'tv-status' }),
        el('button', { id: 'btn-team', class: 'btn btn-small', hidden: true }, 'Team wechseln')),
      el('main', { class: 'phone' },
        el('header', { id: 'seat', class: 'seat', hidden: true }, el('strong', { id: 'seat-name' }), el('span', { id: 'seat-score' })),
        section('pick', el('h1', {}, 'Welches Team seid ihr?'), el('div', { id: 'pick-list', class: 'pick-list' })),
        section('wait', el('h1', { id: 'wait-title' }), el('p', { id: 'wait-text' })),
        section('ask',
          el('p', { id: 'ask-info', class: 'hint' }),
          el('h1', { id: 'ask-title' }),
          el('div', { id: 'ask-extra', class: 'ask-extra' }),
          el('p', { id: 'ask-clock', class: 'ask-clock' }),
          el('form', { id: 'tip-form', autocomplete: 'off' },
            el('input', { id: 'tip-input', type: 'text', enterkeyhint: 'send', ...input }),
            el('p', { id: 'tip-preview', 'aria-live': 'polite' }),
            el('button', { id: 'tip-send', class: 'btn btn-main btn-big' })),
          el('p', { id: 'ask-status', class: 'ask-status', 'aria-live': 'polite' })),
        section('result',
          el('p', { id: 'result-title' }),
          el('h1', { id: 'result-headline' }),
          el('p', { id: 'result-note', class: 'hint' }),
          el('p', { id: 'result-text' }),
          el('p', { id: 'result-gain', class: 'result-gain' }))));
  }

  function start({ page, open, input, placeholder, read, describe, renderExtra = () => false, result }) {
    let view = null;
    let arrived = false;
    let status = 'connecting';
    let picking = false;      // „Team wechseln“ ist offen
    let asked = null;         // Frage, zu der die Eingabe gehört

    build(input);
    const timer = Basis.createTimer(renderClock, () => {});
    const phone = TeamHandys.createPhone({
      page,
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
      const mine = (view && view.teams[phone.team]) || null;
      document.documentElement.style.setProperty('--team', mine ? mine.color : 'var(--main)');
      $('btn-team').hidden = !mine || picking;
      $('seat').hidden = !mine || picking;
      if (mine) {
        $('seat-name').textContent = mine.name;
        $('seat-score').textContent = points(mine.score);
      }

      if (status === 'fehlt') return wait('QR-Code scannen', 'Der Code für euer Team steht auf dem großen Bildschirm.');
      if (!view) return wait('Einen Augenblick …', 'Die Verbindung wird aufgebaut.');
      if (view.phase === 'aus') return wait('Diesmal ohne Handy', 'Dieses Spiel läuft ohne eure Handys.');
      if (view.teams.length && (!mine || picking)) return renderPick();
      if (view.phase === 'verbinden') return wait('Ihr seid dabei!', 'Gleich kommt die erste Frage.');
      if (view.phase === 'pause') return wait('Kurze Pause', 'Gleich geht es weiter.');
      if (view.phase === 'ende') return renderEnd(mine);
      if (open.includes(view.phase)) return renderAsk();
      if (view.result) return renderResult();
      wait('Schaut nach vorne!', 'Jetzt kommt die Auflösung.');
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
    function send(tip) {
      phone.sendTip(asked, tip);
      arrived = false;
      render();
    }

    function renderAsk() {
      const isNew = asked !== view.key;
      show('ask');
      if (isNew) {      // Eingabe leeren, einen schon abgeschickten Tipp behalten
        asked = view.key;
        $('tip-input').value = phone.tipFor(asked) || '';
        window.scrollTo(0, 0);
      }
      const sent = phone.tipFor(asked);
      $('ask-info').textContent = `Runde ${view.round} von ${view.rounds} · ${view.topic}`;
      $('ask-title').textContent = view.title;
      $('tip-form').hidden = renderExtra($('ask-extra'), view, { isNew, tip: sent, send });
      $('tip-input').placeholder = placeholder(view);
      renderInput();
      renderClock();

      $('ask-status').classList.toggle('is-sent', Boolean(sent && arrived));
      $('ask-status').textContent = sent
        ? (arrived ? `Angekommen: ${describe(sent, view)}. Ändern geht bis zur Auflösung.` : 'Wird abgeschickt …')
        : view.given[phone.team] ? 'Von eurem Team ist schon etwas da. Neu abschicken ersetzt es.' : '';
    }

    // Unter dem Feld steht sofort, wie die Eingabe verstanden wird.
    function renderInput() {
      const text = $('tip-input').value.trim();
      const { valid, preview = '' } = text ? read(text, view) : { valid: false };
      const sent = phone.tipFor(asked);
      $('tip-preview').textContent = preview;
      $('tip-input').classList.toggle('is-invalid', Boolean(text) && !valid);
      $('tip-send').disabled = !valid || text === sent;
      $('tip-send').textContent = !sent ? 'Abschicken' : text === sent ? 'Abgeschickt' : 'Ändern';
    }

    function renderClock() {
      const visible = Boolean(view && view.seconds && view.phase === 'frage');
      $('ask-clock').textContent = !visible ? '' : timer.seconds ? Basis.clockText(timer.seconds) : 'Zeit ist um';
    }

    $('tip-input').addEventListener('input', renderInput);
    $('tip-form').addEventListener('submit', e => {
      e.preventDefault();
      if ($('tip-send').disabled) return;
      $('tip-input').blur();   // Bildschirmtastatur schließen
      send($('tip-input').value.trim());
    });
    $('btn-team').addEventListener('click', () => { picking = true; render(); });

    // ==================== ERGEBNIS ====================
    function renderResult() {
      const { title, headline, note = '', text, gain } = result(view.result, phone.team);
      show('result');
      $('result-title').textContent = title;
      $('result-headline').textContent = headline;
      $('result-note').textContent = note;
      $('result-text').textContent = text;
      $('result-gain').textContent = gain ? `+${points(gain)}` : 'Diesmal keine Punkte';
    }

    function renderEnd(mine) {
      const rank = view.teams.filter(t => t.score > mine.score).length + 1;
      wait(rank === 1 ? 'Gewonnen!' : `Platz ${rank}`, `${mine.name} hat ${points(mine.score)}.`);
    }

    Basis.bindTools();
    render();
  }

  return { start };
})();
