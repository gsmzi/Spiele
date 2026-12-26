/*
 * Fragen-Werkstatt: mitgelieferte Fragen ansehen, ausschalten und ändern, eigene schreiben oder einfügen.
 * Eine Frage ist überall derselbe Text (siehe fragetext.js), gespeichert wird sie schon beim Tippen (katalog.js).
 */
window.Fragenwerkstatt = (function () {
  'use strict';

  const { el } = Basis;
  const $ = id => document.getElementById(id);

  const FILTERS = [
    ['alle', 'Alle', () => true],
    ['eigene', 'Eigene', q => q.own],
    ['geaendert', 'Geändert', q => q.changed],
    ['aus', 'Ausgeschaltet', q => q.off]
  ];
  const LEVEL = { 10: 'leicht', 13: 'mittel', 16: 'schwer' };
  const TOPIC = Object.fromEntries(RISKIERWAS_FAECHER);
  const FILE_NAME = 'riskierwas-fragen.json';
  const SAMPLE = 'Welche Tiere legen Eier?\n+ Schnabeltier | obwohl es ein Säugetier ist\n+ Krokodil\n- Fledermaus\n- Delfin | …';

  let current = null;       // Kennung der geöffneten Frage
  let filter = 'alle';
  let onClose = () => {};
  const history = Basis.createHistory(80);

  const plural = n => (n === 1 ? '1 Frage' : `${n} Fragen`);
  const setStatus = text => { $('pool-status').textContent = text; };

  // ==================== ÄNDERN ====================
  function change(update, status = '') {
    history.push({ saved: Katalog.saved, current });
    update();
    render(status);
  }

  function undo() {
    if (!history.size) return;
    const before = history.pop();
    Katalog.saved = before.saved;
    current = before.current;
    render('Letzter Schritt zurückgenommen.');
  }

  function addQuestion() {
    filter = 'alle';
    $('pool-search').value = '';
    change(() => { current = Katalog.add(['']); }, 'Tippe die Frage ein oder füge gleich mehrere ein.');
    $('pool-source').focus();
  }

  function splitUp(question, sources) {
    change(() => {
      if (question.own) Katalog.remove(question.id);
      else Katalog.restore(question.id);
      current = Katalog.add(sources);
    }, `${plural(sources.length)} angelegt.`);
  }

  // ==================== DATEI ====================
  function saveFile() {
    const blob = new Blob([JSON.stringify(Katalog.toFile(), null, 2)], { type: 'application/json' });
    const link = el('a', { href: URL.createObjectURL(blob), download: FILE_NAME });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setStatus(`Gesichert als „${FILE_NAME}“ im Download-Ordner.`);
  }

  function describeAdded({ own, changed }) {
    const parts = [own && (own === 1 ? '1 eigene Frage' : `${own} eigene Fragen`), changed && (changed === 1 ? '1 geänderte' : `${changed} geänderte`)];
    return Basis.listNames(parts.filter(Boolean)) || 'nichts Neues';
  }

  async function loadFile(file) {
    const before = { saved: Katalog.saved, current };
    let added = null;
    try {
      added = await Katalog.fromFile(JSON.parse(await file.text()));
    } catch (e) { /* Meldung folgt */ }
    if (added) history.push(before);
    render(added ? `Übernommen aus „${file.name}“: ${describeAdded(added)}.` : `In „${file.name}“ stecken keine Fragen für dieses Spiel.`);
  }

  // ==================== ANZEIGE ====================
  function open(id) {
    current = id;
    render();
    // Auf dem Handy steht die Frage unter der Liste.
    if (matchMedia('(max-width: 720px)').matches) $('pool-detail').scrollIntoView({ behavior: 'smooth' });
  }

  function visible(questions) {
    const search = $('pool-search').value.trim().toLowerCase();
    const [, , fits] = FILTERS.find(([id]) => id === filter);
    return questions.filter(q => fits(q) && (!search || q.source.toLowerCase().includes(search)));
  }

  function row(q) {
    const facts = [q.own ? 'eigene Frage' : `${TOPIC[q.topic]}, ${LEVEL[q.age]}`, q.changed && 'geändert', !Fragetext.isPlayable(q) && 'noch nicht spielbar'];
    return el('div', { class: 'pool-row' + (q.off ? ' is-off' : ''), 'data-id': q.id },
      el('button', {
        class: 'pool-switch', role: 'switch', 'aria-checked': String(!q.off), 'aria-label': `${q.text || 'Neue Frage'}: kommt im Spiel vor`,
        title: q.off ? 'Einschalten' : 'Ausschalten', onclick: () => change(() => Katalog.switchOff([q.id], !q.off))
      }),
      el('button', { class: 'pool-item', 'aria-pressed': String(q.id === current), onclick: () => open(q.id) },
        el('strong', {}, q.text || 'Neue Frage'), el('span', { class: 'hint' }, facts.filter(Boolean).join(', '))));
  }

  function renderList() {
    const questions = Katalog.all();
    const shown = visible(questions);
    const ids = shown.map(q => q.id);
    Basis.renderChoices($('pool-filters'), FILTERS.map(([id, name, fits]) => [id, `${name} ${questions.filter(fits).length}`]),
      id => id === filter, id => { filter = id; renderList(); });
    const all = (label, off) => el('button', { class: 'btn btn-small', onclick: () => change(() => Katalog.switchOff(ids, off)) }, label);
    $('pool-list').replaceChildren(
      el('div', { class: 'pool-row pool-all' }, el('span', { class: 'hint' }, plural(shown.length)),
        ids.length > 0 && all('Alle ein', false), ids.length > 0 && all('Alle aus', true)),
      ...shown.map(row));
  }

  // Beim Tippen bleibt das Feld stehen, nur Hinweise und Zeile ändern sich.
  function typed(source) {
    Katalog.edit(current, source);
    const q = Katalog.all().find(other => other.id === current);
    renderFacts(q);
    const old = document.querySelector(`.pool-row[data-id="${current}"]`);
    if (old) old.replaceWith(row(q));
  }

  function renderFacts(q) {
    const right = q.answers.filter(a => a.right).length;
    const sources = Fragetext.split(q.source);
    const notes = q.source.trim() ? Fragetext.problems(Fragetext.parse(q.source)) : [];
    $('pool-facts').replaceChildren(
      el('p', {}, el('strong', {}, `${right} richtige, ${q.answers.length - right} falsche`)),
      ...(sources.length > 1 ? [] : notes.map(text => el('p', { class: 'pool-problem' }, text))),
      el('div', { class: 'pool-tools' },
        sources.length > 1 && el('button', { class: 'btn btn-main btn-small', onclick: () => splitUp(q, sources) }, `Als ${sources.length} Fragen speichern`),
        q.changed && el('button', { class: 'btn btn-small', onclick: () => change(() => Katalog.restore(q.id), 'Das Original ist wieder da.') }, 'Original wiederherstellen'),
        q.own && el('button', {
          class: 'btn btn-small',
          onclick: () => change(() => { Katalog.remove(q.id); current = null; }, 'Gelöscht. Mit „Rückgängig“ kommt die Frage zurück.')
        }, 'Frage löschen')));
  }

  function renderDetail() {
    const q = Katalog.all().find(other => other.id === current);
    $('pool-detail').hidden = !q;
    if (!q) return;
    const field = el('textarea', { id: 'pool-source', rows: 18, spellcheck: 'true', placeholder: SAMPLE, oninput: () => typed(field.value) });
    field.value = q.source;
    $('pool-detail').replaceChildren(
      el('label', { class: 'hint', for: 'pool-source' }, 'Oben steht die Frage, darunter je Zeile eine Antwort: richtige mit +, falsche mit -. Nach einem senkrechten Strich steht, was erst nach dem Aufdecken erscheint. Am schönsten sind 16 Antworten.'),
      field, el('div', { id: 'pool-facts', class: 'pool-facts' }));
    renderFacts(q);
  }

  function render(status = '') {
    renderList();
    renderDetail();
    setStatus(status);
    $('pool-undo').disabled = history.size === 0;
  }

  // Angefangene Fragen ohne ein einziges Zeichen verschwinden beim Verlassen.
  function close() {
    Katalog.all().filter(q => q.own && !q.source.trim()).forEach(q => Katalog.remove(q.id));
    onClose();
  }

  $('pool-new').addEventListener('click', addQuestion);
  $('pool-search').addEventListener('input', renderList);
  $('pool-undo').addEventListener('click', undo);
  $('pool-export').addEventListener('click', saveFile);
  $('pool-import').addEventListener('click', () => $('pool-file').click());
  $('pool-file').addEventListener('change', async e => {
    const [file] = e.target.files;
    if (file) await loadFile(file);
    e.target.value = '';
  });
  $('pool-close').addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if ($('view-pool').hidden || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
    if (e.target.matches('input, textarea')) return;   // dort gilt Strg+Z dem Text
    e.preventDefault();
    undo();
  });

  return {
    describeAdded,
    open(closed) {
      onClose = closed;
      history.clear();
      if (!Katalog.all().some(q => q.id === current)) current = null;
      if (!current) current = Katalog.all()[0].id;
      render();
    }
  };
})();
