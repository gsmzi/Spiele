/*
 * Baukasten zum Programmieren mit dem Finger, für alle Roboter-Spiele gleich.
 *
 * Oben steht das Programm aus Regeln („wenn … dann …“), unten die Werkbank: Regel antippen, Befehl
 * antippen, fertig. Wer einen Baustein antippt, stellt ihn dort ein, verschiebt oder löscht ihn.
 * Ziehen mit dem Finger gibt es bewusst nicht, das klappt auf kleinen Geräten und mit der Maus schlecht.
 *
 *   when, todo   Bausteine wie Arena.WHEN und Arena.DO: { id, name, stage, sensor, arg | args, first }
 *                title ersetzt „wenn …“, once: nur einmal im Programm; since: ab dieser Etappe lässt sich
 *                der Wert einstellen, plain: übliche Werte, die auf dem Baustein nicht eigens stehen
 *                Ein Befehl mit derselben id wie eine Regel ruft sie auf: Beim Einsetzen entsteht sie mit.
 *   icons        { id: [Pfad, …] } im Feld 24 × 24
 *   maxRules, maxSteps
 *   words        andere Texte, siehe WORDS
 *   onChange(program)  nach jeder Änderung
 */
window.Baukasten = (function () {
  'use strict';

  const { el, svg } = Basis;
  const UNDO = 40;
  const WORDS = {
    sensors: 'Worauf soll dein Roboter achten?', rule: '+ Neue Regel', always: 'Was tut er die ganze Zeit?', when: name => `Was tut er, wenn ${name}?`,
    empty: 'unten einen Befehl antippen', full: 'Diese Regel ist voll.', up: 'wichtiger', remove: 'Regel löschen'
  };

  const drawing = paths => svg('svg', { viewBox: '0 0 24 24', class: 'kit-icon', 'aria-hidden': 'true' }, ...paths.map(d => svg('path', { d })));

  // Überschrift einer Regel; title ersetzt das übliche „wenn …“
  const titleOf = ({ id, name, title }) => title || (id === 'sonst' ? 'sonst' : `wenn ${name}`);

  function create(root, { when, todo, icons, maxRules, maxSteps, words = {}, onChange }) {
    let program = [{ when: 'sonst', todo: [] }];
    let stage = 1;
    let rule = 0;            // ausgewählte Regel
    let step = -1;           // ausgewählter Baustein darin, -1: keiner
    let adding = false;      // Werkbank zeigt die Sensoren für eine neue Regel
    let past = [];
    let fresh = null;        // gerade hinzugefügt, kurz hervorheben
    let active = [-1, -1];   // läuft gerade

    const list = el('ol', { class: 'kit-rules' });
    const bench = el('div', { class: 'kit-bench' });
    root.classList.add('kit');
    root.replaceChildren(list, bench);

    const whenOf = id => when.find(w => w.id === id);
    const todoOf = id => todo.find(t => t.id === id);
    const labelOf = (options, value) => (options.find(([v]) => v === value) || ['', ''])[1];
    const icon = id => drawing(icons[id] || []);
    const text = { ...WORDS, ...words };

    // ==================== ÄNDERN ====================
    function change(update) {
      past.push(JSON.stringify([program, rule]));
      if (past.length > UNDO) past.shift();
      update();
      render();
      onChange(program);
    }

    function undo() {
      if (!past.length) return;
      [program, rule] = JSON.parse(past.pop());
      step = -1;
      adding = false;
      render();
      onChange(program);
    }

    function addRule(id) {
      const { arg } = whenOf(id);
      change(() => {
        // Neue Regeln kommen über „sonst“, aber unter die schon vorhandenen.
        program.splice(program.length - 1, 0, { when: id, ...(arg ? { arg: arg[0][0] } : {}), todo: [] });
        rule = program.length - 2;
        step = -1;
        adding = false;
        fresh = [rule, -1];
      });
    }

    function addStep(id) {
      if (program[rule].todo.length >= maxSteps) return;
      change(() => {
        // Neues kommt hinter den ausgewählten Baustein, sonst ans Ende.
        step = step >= 0 ? step + 1 : program[rule].todo.length;
        program[rule].todo.splice(step, 0, [id, ...(todoOf(id).first || [])]);
        if (whenOf(id) && !program.some(r => r.when === id)) {
          program.unshift({ when: id, todo: [] });
          rule++;
        }
        fresh = [rule, step];
      });
    }

    function moveRule(by) {
      const to = rule + by;
      if (to < 0 || to > program.length - 2) return;
      change(() => {
        [program[rule], program[to]] = [program[to], program[rule]];
        rule = to;
      });
    }

    function moveStep(by) {
      const { todo: steps } = program[rule];
      const to = step + by;
      if (to < 0 || to >= steps.length) return;
      change(() => {
        [steps[step], steps[to]] = [steps[to], steps[step]];
        step = to;
      });
    }

    function remove() {
      change(() => {
        if (step >= 0) {
          program[rule].todo.splice(step, 1);
          step = Math.min(step, program[rule].todo.length - 1);
        } else {
          const [{ when: gone }] = program.splice(rule, 1);
          program.forEach(r => { r.todo = r.todo.filter(([id]) => id !== gone); });
          rule = Math.min(rule, program.length - 1);
        }
      });
    }

    function select(nextRule, nextStep = -1) {
      rule = nextRule;
      step = nextStep;
      adding = false;
      render();
    }

    // ==================== PROGRAMM ====================
    const stepText = ([id, ...values]) => {
      const { name, args = [], plain } = todoOf(id);
      return [name, args.map((options, i) => (plain && plain[i] === values[i] ? '' : labelOf(options, values[i]))).filter(Boolean).join(' ')];
    };

    function stepNode(data, r, s) {
      const [name, detail] = stepText(data);
      return el('button', {
        type: 'button', class: `kit-step kit-${todoOf(data[0]).kind || 'tun'}`, 'aria-pressed': String(r === rule && s === step && !adding),
        'data-at': `${r}.${s}`, onclick: () => select(r, s)
      }, icon(data[0]), el('span', {}, name), detail ? el('small', {}, detail) : null);
    }

    function ruleNode({ when: id, arg, todo: steps }, r) {
      const { name, arg: options, sensor } = whenOf(id);
      const last = id === 'sonst';
      return el('li', { class: `kit-rule${last ? ' is-last' : ''}${r === rule && !adding ? ' is-open' : ''}`, 'data-rule': r },
        el('button', { type: 'button', class: 'kit-when', onclick: () => select(r) },
          icon(id), el('strong', {}, titleOf(whenOf(id))), el('small', {}, options ? labelOf(options, arg) : sensor || '')),
        el('div', { class: 'kit-steps' }, ...steps.map((data, s) => stepNode(data, r, s)),
          steps.length ? null : el('button', { type: 'button', class: 'kit-empty', onclick: () => select(r) }, r === rule ? text.empty : 'noch leer')));
    }

    // ==================== WERKBANK ====================
    const part = ({ id, name, stage: from = 1, kind }, onclick, blocked = false) => {
      const locked = from > stage;
      return el('button', { type: 'button', class: `kit-part kit-${kind || 'tun'}`, disabled: locked || blocked, title: locked ? `ab Etappe ${from}` : name, onclick },
        icon(id), el('span', {}, name), locked ? el('small', {}, `ab Etappe ${from}`) : null);
    };
    const options = (values, current, onPick) => el('div', { class: 'kit-options', role: 'group' }, ...values.map(([value, label]) =>
      el('button', { type: 'button', class: 'kit-option', 'aria-pressed': String(value === current), onclick: () => onPick(value) }, label)));
    const tool = (label, onclick, disabled = false, extra = '') => el('button', { type: 'button', class: `kit-tool ${extra}`, disabled, onclick }, ...[label].flat());

    const newRule = () => tool(text.rule, () => { adding = true; render(); }, program.length >= maxRules || !when.some(w => w.id !== 'sonst' && (w.stage || 1) <= stage), 'is-main');

    function benchNodes() {
      const here = program[rule];
      const usable = t => t.id !== here.when;      // Ein Teil kann sich nicht selbst aufrufen.
      if (adding) {
        return [el('p', { class: 'kit-title' }, text.sensors),
          el('div', { class: 'kit-parts' }, ...when.filter(w => w.id !== 'sonst' && !(w.once && program.some(r => r.when === w.id))).map(w => part({ ...w, kind: 'wenn' }, () => addRule(w.id)))),
          el('div', { class: 'kit-tools' }, tool('Abbrechen', () => { adding = false; render(); }))];
      }
      if (step >= 0 && here.todo[step]) {
        const data = here.todo[step];
        const { name, args = [], since = [] } = todoOf(data[0]);
        return [
          el('div', { class: 'kit-tools' }, el('p', { class: 'kit-title' }, name), tool('◀', () => moveStep(-1), step === 0), tool('▶', () => moveStep(1), step === here.todo.length - 1), tool('Löschen', remove, false, 'is-danger')),
          ...args.map((values, i) => (since[i] || 1) <= stage && options(values, data[i + 1], value => change(() => { data[i + 1] = value; }))),
          el('div', { class: 'kit-parts is-small' }, ...todo.filter(t => (t.stage || 1) <= stage && usable(t)).map(t => part(t, () => addStep(t.id), here.todo.length >= maxSteps))),
          el('div', { class: 'kit-tools' }, newRule(), tool('Zurück', undo, !past.length))
        ];
      }
      const info = whenOf(here.when);
      const full = here.todo.length >= maxSteps;
      return [
        info.arg ? options(info.arg, here.arg, value => change(() => { here.arg = value; })) : null,
        el('p', { class: 'kit-title' }, full ? text.full : here.when === 'sonst' ? text.always : text.when(info.name)),
        el('div', { class: 'kit-parts' }, ...todo.filter(usable).map(t => part(t, () => addStep(t.id), full))),
        el('div', { class: 'kit-tools' }, newRule(),
          here.when === 'sonst' ? null : tool(['▲', el('span', { class: 'kit-wide' }, ` ${text.up}`)], () => moveRule(-1), rule === 0),
          here.when === 'sonst' ? null : tool('▼', () => moveRule(1), rule >= program.length - 2),
          here.when === 'sonst' ? null : tool(text.remove, remove, false, 'is-danger'),
          tool('Zurück', undo, !past.length))
      ];
    }

    function render() {
      list.replaceChildren(...program.map(ruleNode));
      bench.replaceChildren(...benchNodes().filter(Boolean));
      if (fresh) {
        const node = list.querySelector(fresh[1] < 0 ? `[data-rule="${fresh[0]}"]` : `[data-at="${fresh.join('.')}"]`);
        if (node) {
          node.classList.add('is-fresh');
          node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        fresh = null;
      }
      paintActive();
    }

    // Zeigt beim Fahren, welche Regel und welcher Befehl gerade läuft
    function paintActive() {
      list.querySelectorAll('.is-active').forEach(node => node.classList.remove('is-active'));
      const [r, s] = active;
      const node = r >= 0 && list.children[r];
      if (!node) return;
      node.classList.add('is-active');
      const chip = node.querySelector(`[data-at="${r}.${s}"]`);
      if (chip) chip.classList.add('is-active');
    }

    render();
    return {
      get program() { return program; },
      load(next) {
        program = JSON.parse(JSON.stringify(next));
        rule = Math.min(rule, program.length - 1);
        step = -1;
        adding = false;
        past = [];
        render();
      },
      // Wie laden, lässt sich aber zurücknehmen
      replace(next) { change(() => { program = JSON.parse(JSON.stringify(next)); rule = program.length - 1; step = -1; }); },
      setStage(n) {
        if (n === stage) return;
        stage = n;
        render();
      },
      setActive(r, s) {
        if (active[0] === r && active[1] === s) return;
        active = [r, s];
        paintActive();
      }
    };
  }

  // Programm nur zum Anschauen, zum Beispiel als Beispiel am Beamer
  function preview(program, { when, todo, icons }) {
    const label = (options, value) => (options.find(([v]) => v === value) || ['', ''])[1];
    return el('ol', { class: 'kit-rules is-preview' }, ...program.map(({ when: id, arg, todo: steps }, r) => {
      const info = when.find(w => w.id === id);
      return el('li', { class: `kit-rule${id === 'sonst' ? ' is-last' : ''}`, 'data-rule': r },
        el('div', { class: 'kit-when' }, drawing(icons[id] || []), el('strong', {}, titleOf(info)), info.arg ? el('small', {}, label(info.arg, arg)) : null),
        el('div', { class: 'kit-steps' }, ...steps.map(([key, ...values], s) => {
          const t = todo.find(x => x.id === key);
          const detail = (t.args || []).map((options, i) => (t.plain && t.plain[i] === values[i] ? '' : label(options, values[i]))).filter(Boolean).join(' ');
          return el('span', { class: `kit-step kit-${t.kind || 'tun'}`, 'data-at': `${r}.${s}` }, drawing(icons[key] || []), el('span', {}, t.name), detail ? el('small', {}, detail) : null);
        })));
    }));
  }

  return { create, preview };
})();
