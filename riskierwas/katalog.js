/*
 * Alle Fragen von „Riskier was!“: die mitgelieferten aus fragen.js und dazu, was in diesem Browser
 * gespeichert ist. Mitgelieferte Fragen bleiben unangetastet, damit Verbesserungen von selbst ankommen:
 *   changed  { id: Text } eigene Fassungen mitgelieferter Fragen
 *   own      [{ id, source }] eigene Fragen
 *   off      [id] ausgeschaltete Fragen
 * Die Schreibweise der Fragen steht in fragetext.js.
 */
window.Katalog = (function () {
  'use strict';

  const { store } = Basis;
  const KEY = 'riskierwas.fragen';
  const OWN = 'eigene';                       // Fach der eigenen Fragen
  const FILE_TYPE = 'riskierwas-fragen';
  const MAX_SOURCE = 6000;

  const originals = new Map(RISKIERWAS_FRAGEN.map(q => [q.id, q]));
  const newId = () => `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  // Nur übernehmen, was die erwartete Form hat: Speicher und Dateien können alles enthalten.
  function clean(data) {
    const { changed, own, off } = data || {};
    const isSource = value => typeof value === 'string' && value.length <= MAX_SOURCE;
    return {
      changed: Object.fromEntries(Object.entries(changed || {}).filter(([id, source]) => originals.has(id) && isSource(source))),
      own: (Array.isArray(own) ? own : []).filter(q => q && isSource(q.source))
        .map(q => ({ id: /^e\w{4,20}$/.test(q.id) ? q.id : newId(), source: q.source })),
      off: (Array.isArray(off) ? off : []).filter(id => typeof id === 'string')
    };
  }

  let saved = clean(store.get(KEY));

  function save(next) {
    saved = next;
    store.set(KEY, saved);
  }

  // ==================== LESEN ====================
  const parsed = new Map();
  function parse(source) {
    if (!parsed.has(source)) parsed.set(source, Fragetext.parse(source));
    return parsed.get(source);
  }

  function describe({ id, age = null, topic = OWN, source }) {
    const { text, answers } = parse(source);
    return { id, age, topic, source, text, answers, own: topic === OWN, changed: id in saved.changed, off: saved.off.includes(id) };
  }

  // Eigene zuerst, damit sie in der Werkstatt gleich zu sehen sind
  const all = () => [
    ...saved.own.map(describe),
    ...RISKIERWAS_FRAGEN.map(q => describe({ ...q, source: saved.changed[q.id] ?? q.source }))
  ];

  const playable = () => all().filter(q => !q.off && Fragetext.isPlayable(q));

  // Eigene Fragen haben keine Schwierigkeit, für sie zählt nur, ob „Eigene“ ausgewählt ist.
  const questionsFor = (ages, topics) =>
    playable().filter(q => topics.includes(q.topic) && (q.own || ages.includes(q.age)));

  // ==================== ÄNDERN ====================
  function edit(id, source) {
    if (originals.has(id)) {
      const { [id]: _, ...changed } = saved.changed;
      if (source.trim() !== originals.get(id).source) changed[id] = source;
      save({ ...saved, changed });
    } else save({ ...saved, own: saved.own.map(q => (q.id === id ? { id, source } : q)) });
  }

  // Liefert die Kennung der ersten neuen Frage
  function add(sources) {
    const added = sources.map(source => ({ id: newId(), source }));
    save({ ...saved, own: [...added, ...saved.own] });
    return added[0].id;
  }

  function remove(id) {
    save({ ...saved, own: saved.own.filter(q => q.id !== id), off: saved.off.filter(other => other !== id) });
  }

  function switchOff(ids, off) {
    const others = saved.off.filter(id => !ids.includes(id));
    save({ ...saved, off: off ? [...others, ...ids] : others });
  }

  const restore = id => edit(id, originals.get(id).source);

  // ==================== DATEIEN ====================
  const toFile = () => ({ art: FILE_TYPE, ...saved });

  // Liest eine gesicherte Datei und die Fragendateien der früheren Fassung. Liefert, was dazugekommen ist.
  async function fromFile(data) {
    if (Array.isArray(data)) return adopt(data);
    if (!data || data.art !== FILE_TYPE) return null;
    const next = clean(data);
    const known = new Set(saved.own.map(q => q.source));
    const added = next.own.filter(q => !known.has(q.source));
    const taken = new Set(saved.own.map(q => q.id));
    save({
      changed: { ...saved.changed, ...next.changed },
      own: [...added.map(q => (taken.has(q.id) ? { ...q, id: newId() } : q)), ...saved.own],
      off: [...new Set([...saved.off, ...next.off])]
    });
    return { own: added.length, changed: Object.keys(next.changed).length };
  }

  /*
   * Frühere Fassung („RiskierWas“): Dort lagen alle Fragen am Stück im Speicher oder in einer Datei, als
   * { Id, Text, Answers: [{ Text, Correct, Comment }] }. Übernommen werden nur eigene und selbst geänderte,
   * alte Fassungen der mitgelieferten Fragen erkennt alte-fassungen.js am Fingerabdruck.
   */
  const LEGACY_KEY = 'riskierwas_questions';

  function pick(object, key) {
    const name = Object.keys(object || {}).find(k => k.toLowerCase() === key);
    return name === undefined ? undefined : object[name];
  }

  function fromLegacy(q) {
    const string = (object, key) => String(pick(object, key) ?? '').trim();
    const answers = pick(q, 'answers');
    return {
      id: string(q, 'id'), text: string(q, 'text'),
      answers: (Array.isArray(answers) ? answers : [])
        .map(a => ({ text: string(a, 'text'), right: pick(a, 'correct') === true, note: string(a, 'comment') }))
    };
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      document.head.append(Basis.el('script', { src, onload: resolve, onerror: reject }));
    });
  }

  async function adopt(list) {
    if (!window.AlteFassungen) await loadScript('alte-fassungen.js');
    const known = new Set([...originals.values()].map(q => q.source));
    const changed = {};
    const own = [];
    for (const q of list.map(fromLegacy)) {
      const source = Fragetext.write(q);
      if (!q.text || known.has(source) || AlteFassungen.has(q)) continue;
      known.add(source);
      if (originals.has(q.id)) changed[q.id] = source;
      else if (!saved.own.some(other => other.source === source)) own.push({ id: newId(), source });
    }
    save({ ...saved, changed: { ...saved.changed, ...changed }, own: [...own, ...saved.own] });
    return { own: own.length, changed: Object.keys(changed).length };
  }

  // Die frühere Fassung lief unter derselben Adresse, ihr Speicher ist deshalb hier lesbar.
  async function takeOver() {
    if (store.get(`${KEY}-uebernommen`, false)) return null;
    let list = null;
    try {
      list = JSON.parse(localStorage.getItem(LEGACY_KEY));
    } catch (e) { /* kein Speicher oder unlesbar: nichts zu übernehmen */ }
    if (!Array.isArray(list)) return null;
    const result = await adopt(list);
    store.set(`${KEY}-uebernommen`, true);
    return result;
  }

  return {
    OWN, all, questionsFor, edit, add, remove, switchOff, restore, toFile, fromFile, takeOver,
    get hasOwn() { return saved.own.some(q => Fragetext.isPlayable(parse(q.source))); },
    // Ganze Stände zum Zurücknehmen
    get saved() { return saved; },
    set saved(state) { save(state); }
  };
})();
