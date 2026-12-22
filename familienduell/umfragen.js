/*
 * Umfrage-Werkstatt: eigene Fragen sammeln, Fragebogen drucken, Antworten auszählen.
 * Eine Umfrage: { id, question, answers: [{ text, forms: [weitere Schreibweisen], count }] }
 */
window.Umfragen = (function () {
  'use strict';

  const { store, el, play } = Basis;
  const $ = id => document.getElementById(id);

  const KEY = 'familienduell.umfragen';
  const SHOWN = 8;          // so viele Antworten passen auf die Tafel
  const MIN_ANSWERS = 3;    // darunter lohnt sich keine Runde

  let surveys = clean(store.get(KEY, []));
  let current = null;       // Kennung der geöffneten Umfrage
  let selected = null;      // Text der angeklickten Antwort (zum Zusammenlegen)
  let onClose = () => {};
  const history = Basis.createHistory(80);

  const total = survey => survey.answers.reduce((sum, a) => sum + a.count, 0);
  const formsOf = answer => [answer.text, ...answer.forms];
  const newId = () => `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  // Nur übernehmen, was die erwartete Form hat: Speicher und Dateien können alles enthalten.
  function clean(list) {
    if (!Array.isArray(list)) return [];
    const text = value => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 140) : '');
    return list.filter(s => s && text(s.question)).map(s => ({
      id: text(s.id) || newId(),
      question: text(s.question),
      answers: (Array.isArray(s.answers) ? s.answers : [])
        .filter(a => a && text(a.text) && Number.isInteger(a.count) && a.count > 0)
        .map(a => ({ text: text(a.text), forms: (Array.isArray(a.forms) ? a.forms : []).map(text).filter(Boolean), count: a.count }))
    }));
  }

  // Die Tafel zeigt die häufigsten Antworten; Einzelnennungen nur, wenn sonst zu wenig übrig bleibt.
  function onBoard(survey) {
    const ranked = [...survey.answers].sort((a, b) => b.count - a.count);
    const several = ranked.filter(a => a.count > 1);
    return (several.length >= 4 ? several : ranked).slice(0, SHOWN);
  }

  function toBoard(survey) {
    const list = onBoard(survey);
    const points = Antworten.share(list.map(a => a.count), total(survey));
    return {
      id: `eigene:${survey.id}`, topic: 'Eigene Umfrage', question: survey.question,
      source: `Eigene Umfrage mit ${total(survey)} Antworten`,
      answers: list.map((a, i) => ({ text: a.text, value: `${a.count}-mal genannt`, points: points[i], forms: formsOf(a) }))
    };
  }

  const boards = () => surveys.filter(s => onBoard(s).length >= MIN_ANSWERS).map(toBoard);

  // ==================== ÄNDERN ====================
  const survey = () => surveys.find(s => s.id === current);

  function change(update, status = '') {
    history.push({ surveys, current });
    update();
    store.set(KEY, surveys);
    selected = null;
    render(status);
  }

  function undo() {
    if (!history.size) return;
    ({ surveys, current } = history.pop());
    store.set(KEY, surveys);
    selected = null;
    render('Letzter Schritt zurückgenommen.');
  }

  function addSurvey(question) {
    const text = question.replace(/\s+/g, ' ').trim();
    if (!text) return;
    change(() => {
      const added = { id: newId(), question: text, answers: [] };
      surveys = [...surveys, added];
      current = added.id;
    });
  }

  function count(text) {
    const known = survey().answers.find(a => formsOf(a).some(form => Antworten.same(form, text)));
    if (known) known.count++;
    else survey().answers.push({ text, forms: [], count: 1 });
    return known ? `„${text}“ gezählt bei „${known.text}“ (${known.count}).` : `Neu: „${text}“.`;
  }

  function countLines(text) {
    const lines = text.split(/[\r\n]+/).map(s => s.replace(/\s+/g, ' ').trim().slice(0, 140)).filter(Boolean);
    if (!lines.length) return;
    let status = '';
    change(() => { lines.forEach(line => { status = count(line); }); });
    play('tick');
    setStatus(lines.length > 1 ? `${lines.length} Antworten gezählt.` : status);
  }

  function step(answer, delta) {
    change(() => {
      answer.count += delta;
      if (answer.count <= 0) survey().answers = survey().answers.filter(a => a !== answer);
    });
  }

  // Zwei Antworten nacheinander anklicken: Die häufigere behält ihren Namen.
  function select(answer) {
    const other = selected !== null && survey().answers.find(a => a.text === selected);
    if (!other || other === answer) {
      selected = other ? null : answer.text;
      render(selected ? `„${answer.text}“ gewählt. Jetzt die Antwort anklicken, die dasselbe meint.` : '');
      return;
    }
    const [keep, drop] = other.count >= answer.count ? [other, answer] : [answer, other];
    change(() => {
      keep.count += drop.count;
      keep.forms = [...new Set([...keep.forms, ...formsOf(drop)])];
      survey().answers = survey().answers.filter(a => a !== drop);
    }, `„${drop.text}“ zählt jetzt zu „${keep.text}“.`);
  }

  // ==================== DATEI ====================
  function saveFile() {
    const blob = new Blob([JSON.stringify({ art: 'familienduell-umfragen', umfragen: surveys }, null, 2)], { type: 'application/json' });
    const link = el('a', { href: URL.createObjectURL(blob), download: 'familienduell-umfragen.json' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setStatus('Gesichert als „familienduell-umfragen.json“ im Download-Ordner.');
  }

  async function loadFile(file) {
    let loaded = [];
    try {
      const data = JSON.parse(await file.text());
      loaded = data && data.art === 'familienduell-umfragen' ? clean(data.umfragen) : [];
    } catch (e) { /* Meldung folgt */ }
    if (!loaded.length) {
      setStatus(`In „${file.name}“ stecken keine Umfragen aus dieser Werkstatt.`);
      return;
    }
    const ids = new Set(loaded.map(s => s.id));
    const replaced = surveys.filter(s => ids.has(s.id)).length;
    change(() => {
      surveys = [...surveys.filter(s => !ids.has(s.id)), ...loaded];
      current = loaded[0].id;
    }, `${loaded.length === 1 ? '1 Umfrage' : `${loaded.length} Umfragen`} geladen${replaced ? `, davon ${replaced} durch den Stand aus der Datei ersetzt` : ''}.`);
  }

  // Bis zu sechs Fragen passen zweimal untereinander auf ein Blatt.
  function printForms() {
    const form = () => el('section', { class: 'form' },
      el('h2', {}, 'Umfrage für unser Familienduell'),
      el('p', {}, 'Schreibe zu jeder Frage die erste Antwort auf, die dir einfällt. Bitte keinen Namen eintragen.'),
      el('ol', {}, ...surveys.map(s => el('li', {}, s.question, el('div', { class: 'form-line' })))));
    $('sheet').replaceChildren(...(surveys.length <= 6 ? [form(), form()] : [form()]));
    window.print();
  }

  // ==================== ANZEIGE ====================
  const setStatus = text => { $('survey-status').textContent = text; };

  function renderList() {
    $('survey-list').replaceChildren(...surveys.map(s => el('button', {
      class: 'survey-item', 'aria-pressed': String(s.id === current),
      onclick: () => { current = s.id; selected = null; render(); }
    }, el('strong', {}, s.question),
      el('span', { class: 'hint' }, `${total(s)} Antworten${onBoard(s).length >= MIN_ANSWERS ? ', spielbar' : ''}`))));
    if (!surveys.length) $('survey-list').append(el('p', { class: 'hint' }, 'Noch keine Frage. Mit fünf oder sechs Fragen reicht ein halbes Blatt pro Person.'));
  }

  function answerRow(answer, points) {
    const forms = answer.forms.filter(form => form !== answer.text);
    return el('li', { class: 'count' + (points ? '' : ' is-out') },
      el('span', { class: 'count-tools' },
        el('button', { class: 'adjust', 'aria-label': `${answer.text}: einmal weniger`, onclick: () => step(answer, -1) }, '−'),
        el('span', { class: 'count-number' }, String(answer.count)),
        el('button', { class: 'adjust', 'aria-label': `${answer.text}: einmal mehr`, onclick: () => step(answer, 1) }, '+')),
      el('button', { class: 'count-text', 'aria-pressed': String(selected === answer.text), onclick: () => select(answer) },
        answer.text, forms.length ? el('small', {}, ` auch: ${forms.join(', ')}`) : null),
      el('span', { class: 'count-points' }, points ? (points === 1 ? '1 Punkt' : `${points} Punkte`) : 'nicht dabei'),
      el('button', { class: 'btn btn-small', 'aria-label': `${answer.text} löschen`, onclick: () => step(answer, -answer.count) }, 'Löschen'));
  }

  function renderDetail() {
    const s = survey();
    $('survey-detail').hidden = !s;
    if (!s) return;
    const board = onBoard(s);
    const points = Antworten.share(board.map(a => a.count), total(s) || 1);
    const input = el('input', { type: 'text', id: 'survey-answer', maxlength: 140, autocomplete: 'off', placeholder: 'Antwort eintippen und Enter drücken' });
    const form = el('form', { onsubmit: e => { e.preventDefault(); countLines(input.value); } }, input);
    input.addEventListener('paste', e => {
      const text = e.clipboardData.getData('text');
      if (!/[\r\n]/.test(text.trim())) return;
      e.preventDefault();
      countLines(text);
    });
    const sorted = [...s.answers].sort((a, b) => b.count - a.count);
    const info = !s.answers.length ? 'Zum Auszählen jede Antwort einzeln eintippen. Eine kopierte Spalte aus einer Tabelle lässt sich auf einmal einfügen.'
      : board.length < MIN_ANSWERS ? `Ab ${MIN_ANSWERS} verschiedenen Antworten ist die Frage spielbar.`
        : 'Zwei Antworten meinen dasselbe? Nacheinander anklicken legt sie zusammen.';
    $('survey-detail').replaceChildren(
      el('h2', { class: 'survey-detail-head' }, s.question), form,
      el('p', { class: 'hint' }, info),
      el('ul', { class: 'count-list' }, ...sorted.map(a => answerRow(a, points[board.indexOf(a)]))),
      el('button', {
        class: 'btn btn-small',
        onclick: () => change(() => {
          surveys = surveys.filter(x => x !== s);
          current = surveys.length ? surveys[0].id : null;
        }, `„${s.question}“ gelöscht. Mit „Rückgängig“ kommt sie zurück.`)
      }, 'Frage löschen'));
    input.focus({ preventScroll: true });
  }

  function render(status = '') {
    renderList();
    renderDetail();
    setStatus(status);
    $('survey-undo').disabled = history.size === 0;
    $('survey-print').disabled = $('survey-export').disabled = !surveys.length;
  }

  function suggest() {
    const taken = new Set(surveys.map(s => s.question));
    const free = FAMILIENDUELL_FRAGEN.flatMap(g => g.questions).filter(q => !taken.has(q) && q !== $('survey-question').value);
    if (free.length) $('survey-question').value = free[Math.floor(Math.random() * free.length)];
  }

  $('survey-new').addEventListener('submit', e => {
    e.preventDefault();
    addSurvey($('survey-question').value);
    $('survey-question').value = '';
    $('survey-question').focus();   // meist kommt gleich die nächste Frage
  });
  $('survey-suggest').addEventListener('click', suggest);
  $('survey-undo').addEventListener('click', undo);
  $('survey-export').addEventListener('click', saveFile);
  $('survey-import').addEventListener('click', () => $('survey-file').click());
  $('survey-file').addEventListener('change', async e => {
    const [file] = e.target.files;
    if (file) await loadFile(file);
    e.target.value = '';
  });
  $('survey-print').addEventListener('click', printForms);
  $('survey-close').addEventListener('click', () => onClose());
  document.addEventListener('keydown', e => {
    if ($('view-survey').hidden || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
    if (e.target.matches('input') && e.target.value) return;   // dort gilt Strg+Z dem Text
    e.preventDefault();
    undo();
  });

  return {
    boards,
    get size() { return surveys.length; },
    open(closed) {
      onClose = closed;
      if (!survey()) current = surveys.length ? surveys[0].id : null;
      selected = null;
      render();
    }
  };
})();
