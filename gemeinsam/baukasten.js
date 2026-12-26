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
 *                Statt einer Auswahl kann ein Wert ein Schieberegler sein, siehe programm.js.
 *                Hat eine Auswahl swatch(Wert), zeigen Knöpfe und Bausteine diese Farbe.
 *                max: 1 bei einer Regel heißt, sie hat genau einen Befehl, ein neuer ersetzt den alten;
 *                only: Regeln, in denen ein Befehl vorkommen darf
 *   icons        { id: [Pfad, …] } im Feld 24 × 24
 *   maxRules, maxSteps
 *   words        andere Texte, siehe WORDS
 *   resetTo()    liefert das Programm für „Von vorn“ oder null, dann fehlt der Knopf
 *   onChange(program, dragging)  nach jeder Änderung; dragging: Der Regler wird noch gezogen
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

  const labelOf = (options, value) => (options.slider ? options.text(value) : (options.find(([v]) => v === value) || ['', ''])[1]);

  // Was auf einem Baustein klein unter dem Namen steht: nur Werte, die es in dieser Etappe schon gibt
  const detailOf = ({ args = [], since = [], plain }, values, stage) => args
    .map((options, i) => ((since[i] || 1) > stage || (plain && plain[i] === values[i]) ? '' : labelOf(options, values[i]))).filter(Boolean).join(' · ');

  // Farbpunkt vor dem Wert
  const dotOf = ({ args = [] }, values) => {
    const i = args.findIndex(options => options.swatch);
    return i < 0 ? null : el('i', { class: 'kit-dot', vars: { '--dot': args[i].swatch(values[i]) } });
  };

  // Überschrift einer Regel; title ersetzt das übliche „wenn …“
  const titleOf = ({ id, name, title }) => title || (id === 'sonst' ? 'sonst' : `wenn ${name}`);

  function create(root, { when, todo, icons, maxRules, maxSteps, words = {}, resetTo = () => null, onChange }) {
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
    const icon = id => drawing(icons[id] || []);
    const text = { ...WORDS, ...words };

    // ==================== ÄNDERN ====================
    function remember() {
      past.push(JSON.stringify([program, rule]));
      if (past.length > UNDO) past.shift();
    }

    function change(update) {
      remember();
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

    const roomIn = ({ when: id, todo: steps }) => steps.length < (whenOf(id).max || maxSteps);

    function addStep(id) {
      const steps = program[rule].todo;
      if (whenOf(program[rule].when).max === 1 && steps.length) {
        if (steps[0][0] === id) return;
        // Nur ein Befehl: Der neue ersetzt den alten, gleichartige Werte bleiben stehen.
        const { args = [], first = [] } = todoOf(id);
        const { args: before = [] } = todoOf(steps[0][0]);
        const same = args.length === before.length && args.every((options, i) => options === before[i]);
        return change(() => {
          steps[0] = [id, ...(same ? steps[0].slice(1) : first)];
          step = 0;
          fresh = [rule, 0];
        });
      }
      if (!roomIn(program[rule])) return;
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
    function stepNode(data, r, s) {
      const [id, ...values] = data;
      const { name } = todoOf(id);
      const detail = detailOf(todoOf(id), values, stage);
      return el('button', {
        type: 'button', class: `kit-step kit-${todoOf(id).kind || 'tun'}`, 'aria-pressed': String(r === rule && s === step && !adding),
        'data-at': `${r}.${s}`, onclick: () => select(r, s)
      }, icon(id), el('span', {}, name), detail ? el('small', {}, dotOf(todoOf(id), values), detail) : null);
    }

    function ruleNode({ when: id, arg, todo: steps }, r) {
      const { name, arg: options, sensor } = whenOf(id);
      const last = id === 'sonst';
      return el('li', { class: `kit-rule${last ? ' is-last' : ''}${whenOf(id).max === 1 ? ' is-single' : ''}${r === rule && !adding ? ' is-open' : ''}`, 'data-rule': r, 'data-when': id },
        el('button', { type: 'button', class: 'kit-when', onclick: () => select(r) },
          icon(id), el('strong', {}, titleOf(whenOf(id))), el('small', {}, options ? labelOf(options, arg) : sensor || '')),
        el('div', { class: 'kit-steps' }, ...steps.map((data, s) => stepNode(data, r, s)),
          steps.length ? null : el('button', { type: 'button', class: 'kit-empty', onclick: () => select(r) }, r === rule ? text.empty : 'noch leer')));
    }

    // ==================== WERKBANK ====================
    const part = ({ id, name, stage: from = 1, kind }, onclick, blocked = false, chosen = false) => {
      const locked = from > stage;
      return el('button', { type: 'button', class: `kit-part kit-${kind || 'tun'}${chosen ? ' is-chosen' : ''}`, disabled: locked || blocked, title: locked ? `ab Etappe ${from}` : name, onclick },
        icon(id), el('span', {}, name), locked ? el('small', {}, `ab Etappe ${from}`) : null);
    };
    const options = (values, current, onPick) => el('div', { class: 'kit-options', role: 'group' }, ...values.map(([value, label]) =>
      el('button', { type: 'button', class: `kit-option${values.swatch ? ' is-swatch' : ''}`, title: label, 'aria-pressed': String(value === current), vars: values.swatch ? { '--dot': values.swatch(value) } : {}, onclick: () => onPick(value) }, values.swatch ? '' : label)));
    const tool = (label, onclick, disabled = false, extra = '') => el('button', { type: 'button', class: `kit-tool ${extra}`, disabled, onclick }, ...[label].flat());

    // Schieberegler mit Plus und Minus. Beim Ziehen bleibt die Werkbank stehen, nur der Baustein ändert sich.
    function slider(field, data, i) {
      const [min, max, by] = field.slider;
      const valueText = value => `${value}${field.unit || ''}`;
      const out = el('output', {}, valueText(data[i]));
      const input = el('input', { type: 'range', min, max, step: by, value: data[i], 'aria-label': field.name });
      let dragging = false;
      function set(value, done) {
        if (!dragging) {
          if (value === data[i]) return;
          remember();
        }
        dragging = !done;
        data[i] = value;
        input.value = value;
        out.textContent = valueText(value);
        const chip = list.querySelector(`[data-at="${rule}.${step}"]`);
        if (chip) chip.replaceWith(stepNode(program[rule].todo[step], rule, step));
        const back = bench.querySelector('.kit-undo');
        if (back) back.disabled = false;
        paintActive();
        onChange(program, dragging);
      }
      input.addEventListener('input', () => set(Number(input.value), false));
      input.addEventListener('change', () => set(Number(input.value), true));
      return el('div', { class: 'kit-slider' }, el('span', {}, field.name), tool('−', () => set(Math.max(min, data[i] - by), true)), input, tool('+', () => set(Math.min(max, data[i] + by), true)), out);
    }

    const replace = next => change(() => { program = JSON.parse(JSON.stringify(next)); rule = program.length - 1; step = -1; });
    const back = () => [tool('Zurück', undo, !past.length, 'kit-undo'), resetTo() ? tool('Von vorn', () => replace(resetTo())) : null].filter(Boolean);
    const orderTools = () => [tool(['▲', el('span', { class: 'kit-wide' }, ` ${text.up}`)], () => moveRule(-1), rule === 0), tool('▼', () => moveRule(1), rule >= program.length - 2)];
    const newRule = () => tool(text.rule, () => { adding = true; render(); }, program.length >= maxRules || !when.some(w => w.id !== 'sonst' && (w.stage || 1) <= stage), 'is-main');

    function benchNodes() {
      const here = program[rule];
      // Ein Teil kann sich nicht selbst aufrufen, und manche Befehle passen nur zu manchen Regeln.
      const usable = t => t.id !== here.when && (!t.only || t.only.includes(here.when));
      const single = whenOf(here.when).max === 1;
      if (adding) {
        return [el('p', { class: 'kit-title' }, text.sensors),
          el('div', { class: 'kit-parts' }, ...when.filter(w => w.id !== 'sonst' && !(w.once && program.some(r => r.when === w.id))).map(w => part({ ...w, kind: 'wenn' }, () => addRule(w.id)))),
          el('div', { class: 'kit-tools' }, tool('Abbrechen', () => { adding = false; render(); }))];
      }
      if (step >= 0 && here.todo[step]) {
        const data = here.todo[step];
        const { name, args = [], since = [] } = todoOf(data[0]);
        const removeRule = () => { step = -1; remove(); };
        const tools = !single ? [tool('◀', () => moveStep(-1), step === 0), tool('▶', () => moveStep(1), step === here.todo.length - 1), tool('Löschen', remove, false, 'is-danger')]
          : here.when === 'sonst' ? [tool('Löschen', remove, false, 'is-danger')] : [...(program.length > 2 ? orderTools() : []), tool(text.remove, removeRule, false, 'is-danger')];
        return [
          el('div', { class: 'kit-tools' }, el('p', { class: 'kit-title' }, single ? `${titleOf(whenOf(here.when))}: ${name}` : name), ...tools),
          ...args.map((values, i) => (since[i] || 1) <= stage && (values.slider ? slider(values, data, i + 1) : options(values, data[i + 1], value => change(() => { data[i + 1] = value; })))),
          el('div', { class: 'kit-parts is-small' }, ...todo.filter(t => (t.stage || 1) <= stage && usable(t)).map(t => part(t, () => addStep(t.id), !single && !roomIn(here), single && t.id === data[0]))),
          el('div', { class: 'kit-tools' }, newRule(), ...back())
        ];
      }
      const info = whenOf(here.when);
      const full = !roomIn(here);
      return [
        info.arg ? options(info.arg, here.arg, value => change(() => { here.arg = value; })) : null,
        el('p', { class: 'kit-title' }, full ? text.full : here.when === 'sonst' ? text.always : text.when(info.name)),
        el('div', { class: 'kit-parts' }, ...todo.filter(usable).map(t => part(t, () => addStep(t.id), full))),
        el('div', { class: 'kit-tools' }, newRule(),
          ...(here.when === 'sonst' ? [] : [...orderTools(), tool(text.remove, remove, false, 'is-danger')]), ...back())
      ];
    }

    function render() {
      // Regeln mit nur einem Befehl zeigen gleich seine Einstellungen.
      if (step < 0 && whenOf(program[rule].when).max === 1 && program[rule].todo.length) step = 0;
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
      replace,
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
  function preview(program, { when, todo, icons }, stage = Infinity) {
    return el('ol', { class: 'kit-rules is-preview' }, ...program.map(({ when: id, arg, todo: steps }, r) => {
      const info = when.find(w => w.id === id);
      return el('li', { class: `kit-rule${id === 'sonst' ? ' is-last' : ''}${info.max === 1 ? ' is-single' : ''}`, 'data-rule': r, 'data-when': id },
        el('div', { class: 'kit-when' }, drawing(icons[id] || []), el('strong', {}, titleOf(info)), info.arg ? el('small', {}, labelOf(info.arg, arg)) : null),
        el('div', { class: 'kit-steps' }, ...steps.map(([key, ...values], s) => {
          const t = todo.find(x => x.id === key);
          const detail = detailOf(t, values, stage);
          return el('span', { class: `kit-step kit-${t.kind || 'tun'}`, 'data-at': `${r}.${s}` }, drawing(icons[key] || []), el('span', {}, t.name), detail ? el('small', {}, dotOf(t, values), detail) : null);
        })));
    }));
  }

  return { create, preview };
})();
