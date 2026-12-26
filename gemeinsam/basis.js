/*
 * Gemeinsame Bausteine aller Spiele: Speicher, Töne, Teams, Punktetafel,
 * Dialog, Stoppuhr, Vollbild und zweites Fenster für die Spielleitung.
 *
 * Bewusst ein klassisches Skript ohne Module: So laufen die Spiele auch per
 * Doppelklick auf die Datei, ohne Server und ohne Internet.
 */
window.Basis = (function () {
  'use strict';

  // ==================== SPEICHER ====================
  const PREFIX = 'spiele.';

  const store = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
      } catch (e) { /* Ohne Speicher läuft das Spiel trotzdem */ }
    },
    remove(key) {
      try {
        localStorage.removeItem(PREFIX + key);
      } catch (e) { /* siehe oben */ }
    }
  };

  // ==================== DOM ====================
  // Texte landen immer als Textknoten im Dokument, nie als HTML.
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'vars') {
        for (const [name, v] of Object.entries(value)) node.style.setProperty(name, v);
      } else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    node.append(...children.filter(c => c !== null && c !== undefined && c !== false));
    return node;
  }

  // Dasselbe für Zeichnungen
  function svg(tag, attrs = {}, ...children) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  }

  // ==================== TÖNE ====================
  // Alle Töne entstehen im Browser, es gibt keine Audiodateien.
  let audioCtx = null;
  let noiseBuffer = null;
  let soundOn = store.get('ton', true);
  let route = () => false;   // siehe routeSound

  function audio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  // out: anderer Ausgang als die Lautsprecher, damit sich Musik als Ganzes anhalten lässt
  function tone(ctx, { freq, at = 0, dur = 0.2, type = 'triangle', vol = 0.18, to = null, out = ctx.destination }) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Rauschen durch einen Tiefpass, dessen Grenze von from nach to wandert
  function noise(ctx, { at = 0, dur = 0.1, vol = 0.2, from = 1400, to = from, out = ctx.destination }) {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.3), ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = noiseBuffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, t);
    if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(out);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  const drumHit = (ctx, at, vol) => noise(ctx, { at, dur: 0.09, vol });

  const SOUNDS = {
    tick: ctx => tone(ctx, { freq: 1250, dur: 0.03, type: 'square', vol: 0.025 }),
    weiter: ctx => tone(ctx, { freq: 520, dur: 0.09, type: 'sine', vol: 0.09 }),
    blip: ctx => tone(ctx, { freq: 880, dur: 0.07, type: 'sine', vol: 0.045 }),
    // „plopp:0.4“ klingt höher als „plopp:0.1“, so ist der Fortschritt zu hören
    plopp: (ctx, share = 0) => tone(ctx, { freq: 520 + share * 360, dur: 0.09, vol: 0.12, to: 760 + share * 420 }),
    rums: ctx => {
      noise(ctx, { dur: 0.45, vol: 0.5, from: 900, to: 90 });
      tone(ctx, { freq: 92, dur: 0.35, type: 'sawtooth', vol: 0.12, to: 42 });
    },
    sprung: ctx => {
      noise(ctx, { dur: 1.1, vol: 0.16, from: 260, to: 5200 });
      tone(ctx, { freq: 170, dur: 1, type: 'sine', vol: 0.08, to: 920 });
    },
    motor: ctx => tone(ctx, { freq: 96, dur: 0.17, type: 'sawtooth', vol: 0.07, to: 128 }),
    servo: ctx => tone(ctx, { freq: 340, dur: 0.14, type: 'square', vol: 0.025, to: 470 }),
    tock: ctx => noise(ctx, { dur: 0.08, vol: 0.3, from: 480 }),
    sturz: ctx => {
      tone(ctx, { freq: 980, dur: 0.6, type: 'sine', vol: 0.13, to: 130 });
      noise(ctx, { at: 0.58, dur: 0.3, vol: 0.34, from: 520, to: 80 });
    },
    alarm: ctx => [0, 0.36].forEach(at => {
      tone(ctx, { freq: 620, at, dur: 0.17, type: 'square', vol: 0.05 });
      tone(ctx, { freq: 465, at: at + 0.18, dur: 0.17, type: 'square', vol: 0.05 });
    }),
    trommel: ctx => {
      const hits = 36;
      for (let i = 0; i < hits; i++) drumHit(ctx, i * 0.04, 0.05 + 0.3 * (i / hits));
    },
    volltreffer: ctx => [523, 659, 784, 1047].forEach((freq, i) =>
      tone(ctx, { freq, at: i * 0.12, dur: i === 3 ? 0.8 : 0.18 })),
    gut: ctx => {
      tone(ctx, { freq: 660, dur: 0.16 });
      tone(ctx, { freq: 880, at: 0.13, dur: 0.32 });
    },
    daneben: ctx => {
      tone(ctx, { freq: 233, dur: 0.28, type: 'sawtooth', vol: 0.1, to: 208 });
      tone(ctx, { freq: 196, at: 0.3, dur: 0.6, type: 'sawtooth', vol: 0.1, to: 131 });
    },
    aufdecken: ctx => {
      tone(ctx, { freq: 988, dur: 0.12, type: 'sine', vol: 0.2 });
      tone(ctx, { freq: 1319, at: 0.09, dur: 0.6, type: 'sine', vol: 0.2 });
    },
    falsch: ctx => [98, 104, 147].forEach(freq => tone(ctx, { freq, dur: 0.75, type: 'sawtooth', vol: 0.13 })),
    zeit: ctx => [0, 0.22, 0.44].forEach(at => tone(ctx, { freq: 740, at, dur: 0.16, type: 'square', vol: 0.09 })),
    ende: ctx => [523, 523, 523, 698, 880, 1047].forEach((freq, i) =>
      tone(ctx, { freq, at: [0, 0.13, 0.26, 0.4, 0.58, 0.76][i], dur: i === 5 ? 1 : 0.17 }))
  };

  // Mit always spielt der Ton auch, wenn er auf diesem Gerät ausgeschaltet ist.
  // Hinter Doppelpunkten dürfen Zahlen stehen, zum Beispiel „disko:12.5:104“ (siehe musik.js).
  function play(name, always = false) {
    const [key, ...values] = name.split(':');
    if (!(soundOn || always) || !SOUNDS[key] || route(name)) return;
    try {
      const ctx = audio();
      if (ctx) SOUNDS[key](ctx, ...values.map(Number));
    } catch (e) { /* Ton ist nicht wichtig */ }
  }

  // Weitere Töne: make({ ctx, tone, noise }, …Zahlen)
  function addSound(name, make) {
    SOUNDS[name] = (ctx, ...values) => make({ ctx, tone, noise }, ...values);
  }

  // Leitet Töne um: Liefert send(name) true, bleibt dieses Gerät still (siehe fernseher.js).
  function routeSound(send) {
    route = send;
  }

  // ==================== WERKZEUGLEISTE (Ton, Vollbild, Punkte ändern) ====================
  // Das Ereignis „ton“ meldet den neuen Stand, damit laufende Musik mitgeht.
  function toggleSound() {
    if (soundOn) play('stille');
    soundOn = !soundOn;
    store.set('ton', soundOn);
    updateTools();
    play('weiter');
    window.dispatchEvent(new CustomEvent('ton', { detail: soundOn }));
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  // Die Punkte zählt das Spiel selbst. Plus und Minus zum Korrigieren erscheinen deshalb erst auf Wunsch.
  let editingScores = false;
  function toggleScoreEditing() {
    editingScores = !editingScores;
    document.documentElement.classList.toggle('is-editing-scores', editingScores);
    updateTools();
  }

  function updateTools() {
    document.querySelectorAll('[data-tool="punkte"]').forEach(b => {
      b.textContent = editingScores ? 'Fertig' : 'Punkte ändern';
      b.classList.toggle('btn-main', editingScores);
    });
    document.querySelectorAll('[data-tool="ton"]').forEach(b => {
      b.textContent = soundOn ? 'Ton an' : 'Ton aus';
      b.setAttribute('aria-pressed', String(soundOn));
    });
    document.querySelectorAll('[data-tool="vollbild"]').forEach(b => {
      b.textContent = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild';
    });
  }

  function bindTools() {
    document.querySelectorAll('[data-tool="ton"]').forEach(b => b.addEventListener('click', toggleSound));
    document.querySelectorAll('[data-tool="vollbild"]').forEach(b => b.addEventListener('click', toggleFullscreen));
    document.querySelectorAll('.bar-tools [data-tool="punkte"]').forEach(b => b.addEventListener('click', toggleScoreEditing));
    document.addEventListener('fullscreenchange', updateTools);
    // Nach einem Mausklick den Fokus lösen, sonst löst die Leertaste den Knopf erneut aus.
    document.addEventListener('click', e => {
      const button = e.target.closest && e.target.closest('button');
      if (button && e.detail > 0) button.blur();
    });
    updateTools();
  }

  // ==================== DIALOG ====================
  function confirmDialog({ title, text, ok = 'OK', cancel = 'Abbrechen' }) {
    return new Promise(resolve => {
      const dialog = el('dialog', { class: 'dialog' },
        el('h2', {}, title),
        el('p', {}, text),
        el('div', { class: 'dialog-actions' },
          el('button', { class: 'btn', onclick: () => dialog.close('nein') }, cancel),
          el('button', { class: 'btn btn-main', autofocus: true, onclick: () => dialog.close('ja') }, ok)));
      dialog.addEventListener('close', () => {
        dialog.remove();
        resolve(dialog.returnValue === 'ja');
      });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  function dialogOpen() {
    return Boolean(document.querySelector('dialog[open]'));
  }

  // ==================== TEAMS ====================
  const TEAM_COLORS = ['#ff9068', '#6fcfff', '#ffd658', '#93e283', '#d8a6ff', '#ffa8cf'];

  const IDEAS_MS = 8 * 3600 * 1000;   // später spielt wohl eine andere Gruppe, dann gibt es neue Vorschläge

  // Fünf Augen eines Würfels, die Fläche dahinter ist der Knopf in der Teamfarbe
  const dicePips = () => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    ...[[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]].map(([cx, cy]) => svg('circle', { cx, cy, r: 2.4 })));

  /*
   * Eingabe von Teamzahl und Namen, beides gilt für alle Spiele gemeinsam. Jedes Team hat
   * schon einen Vorschlag aus namen.js: überschreiben, neu würfeln oder einfach behalten.
   */
  function createTeamSetup(container, { min = 2, max = TEAM_COLORS.length } = {}) {
    const saved = store.get('teams', {}) || {};
    const read = list => Array.from({ length: max }, (_, i) => String((list || [])[i] || ''));
    const names = read(saved.names);   // eingetippt, sonst leer
    const ideas = read(Date.now() - saved.at < IDEAS_MS ? saved.ideas : []);
    let count = Math.min(max, Math.max(min, Number(saved.count) || min));

    const save = () => store.set('teams', { count, names, ideas, at: Date.now() });
    const nameOf = i => names[i].trim() || ideas[i] || `Team ${i + 1}`;
    function suggest(i) {
      const taken = names.map((name, j) => name.trim() || ideas[j]).filter(Boolean);
      ideas[i] = window.Namen && Namen.team ? Namen.team(taken) : '';
    }
    ideas.forEach((idea, i) => { if (!idea) suggest(i); });
    save();

    function render() {
      const counts = [];
      for (let n = min; n <= max; n++) {
        counts.push(el('button', {
          class: 'choice', type: 'button', 'aria-pressed': String(n === count),
          onclick: () => { count = n; save(); render(); }
        }, String(n)));
      }
      const inputs = names.slice(0, count).map((_, i) => {
        const input = el('input', {
          type: 'text', maxlength: 24, autocomplete: 'off', 'aria-label': `Name von Team ${i + 1}`,
          oninput: () => { names[i] = input.value; save(); },
          onchange: () => { input.value = nameOf(i); },              // leer gelassen: Vorschlag gilt wieder
          // Vorschlag ganz markieren, dann überschreibt ihn der erste Buchstabe (select() wirkt nicht in jedem Browser)
          onfocus: () => { if (!names[i]) input.setSelectionRange(0, input.value.length); }
        });
        const dice = el('button', {
          class: 'dice', type: 'button', title: 'Anderer Name', 'aria-label': `Anderer Name für Team ${i + 1}`,
          onclick: () => { names[i] = ''; suggest(i); save(); input.value = nameOf(i); }
        }, dicePips());
        input.value = nameOf(i);
        return el('div', { class: 'team-input', vars: { '--team': TEAM_COLORS[i] } }, dice, input);
      });
      container.replaceChildren(
        el('div', { class: 'choices', role: 'group', 'aria-label': 'Anzahl der Teams' }, ...counts),
        el('div', { class: 'team-inputs' }, ...inputs));
    }

    render();
    return {
      getTeams: () => names.slice(0, count).map((_, i) => ({ name: nameOf(i), color: TEAM_COLORS[i], score: 0 }))
    };
  }

  /*
   * Punktetafel. shown(i) liefert die anzuzeigende Punktzahl, delta(i) den
   * Zuwachs dieser Runde (oder null), extra(i) zusätzliche Bedienelemente.
   * step: so viele Punkte ändern Plus und Minus auf einmal.
   * turn: Team, das jetzt dran ist (-1: alle); damit färben die Designs den Bildschirm.
   * „Punkte ändern“ steht am Beamer in der Werkzeugleiste, auf dem Handy unter der Tafel.
   */
  function renderScoreboard(container, teams, { active = -1, turn = active, shown, delta = () => null, extra = () => null, step = 1, onAdjust }) {
    const amount = step === 1 ? 'Punkt' : `${step} Punkte`;
    document.documentElement.classList.toggle('has-turn', turn >= 0);
    document.documentElement.style.setProperty('--turn', turn >= 0 ? teams[turn].color : 'transparent');
    container.style.setProperty('--teams', teams.length);
    container.replaceChildren(...teams.map((team, i) => {
      const gain = delta(i);
      const name = el('div', { class: 'team-name' });
      fitName(name, team.name);
      return el('div', { class: 'team' + (i === active ? ' is-active' : ''), vars: { '--team': team.color } },
        name,
        el('div', { class: 'team-score' },
          el('button', { class: 'adjust', title: `${amount} abziehen`, 'aria-label': `${team.name}: ${amount} abziehen`, onclick: () => onAdjust(i, -step) }, '−'),
          el('span', { class: 'score' }, String(shown ? shown(i) : team.score)),
          el('button', { class: 'adjust', title: `${amount} dazugeben`, 'aria-label': `${team.name}: ${amount} dazugeben`, onclick: () => onAdjust(i, step) }, '+'),
          gain === null ? null : el('span', { class: 'gain' + (gain > 0 ? ' is-plus' : '') }, gain > 0 ? `+${gain}` : '0')),
        extra(i));
    }), el('button', { class: 'btn btn-small score-edit', 'data-tool': 'punkte', onclick: toggleScoreEditing }));
    updateTools();
  }

  // "A", "A und B", "A, B und C"
  function listNames(names) {
    return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
  }

  // Ungefähre Breite eines Textes in Zeichen: schmale Buchstaben zählen weniger, breite mehr
  function textWidth(text) {
    let sum = 0;
    for (const letter of text) {
      sum += /[ijlI.,!|' ]/.test(letter) ? 0.5 : /[frt()\-/]/.test(letter) ? 0.7
        : letter === 'W' ? 2 : /[mwM]/.test(letter) ? 1.5 : /[A-ZÄÖÜ]/.test(letter) ? 1.15 : 1;
    }
    return sum;
  }

  /*
   * Schreibt einen Namen und dazu, wie breit er ist: --one in einer Zeile, --two die längere von zweien.
   * Daraus macht das Stylesheet die größte Schrift, die passt: Platz × --fit (je Schriftart) / Breite.
   */
  function fitName(node, name) {
    if (node.title === name) return;
    const one = textWidth(name);
    const cuts = [...name.matchAll(/[\s-]/g)].map(({ index }) =>
      Math.max(textWidth(name.slice(0, index + 1).trim()), textWidth(name.slice(index + 1))));
    node.textContent = node.title = name;
    node.style.setProperty('--one', one.toFixed(1));
    node.style.setProperty('--two', Math.min(one, ...cuts).toFixed(1));
  }

  /*
   * Größte Schrift in Pixeln, mit der content noch in seinen Kasten box passt, ohne dass ein Wort herausragt.
   * Der Kasten muss seine Größe von außen bekommen, darf also nicht mit der Schrift wachsen.
   */
  function fitSize(box, content, min, max) {
    const style = getComputedStyle(box);
    const width = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const fits = size => {
      box.style.fontSize = `${size}px`;
      return content.scrollWidth <= Math.ceil(width) && content.offsetHeight <= height;
    };
    if (fits(max) || max <= min) return max;
    let [low, high] = [min, max];
    while (high - low > 0.5) {
      const middle = (low + high) / 2;
      if (fits(middle)) low = middle;
      else high = middle;
    }
    box.style.fontSize = `${low}px`;
    return low;
  }

  // Für Überschriften: Mehr als zwei Namen wären dort zu lang, dann steht nur die Anzahl da.
  const headlineNames = (names, what) => (names.length > 2 ? `${names.length} ${what}` : listNames(names));

  // Rangliste mit geteilten Plätzen bei Gleichstand (1, 1, 3 …)
  function ranking(teams) {
    const sorted = [...teams].sort((a, b) => b.score - a.score);
    return sorted.map(team => ({ ...team, rank: sorted.findIndex(t => t.score === team.score) + 1 }));
  }

  // Siegerehrung: Überschrift und Liste mit Balken im Verhältnis zum ersten Platz
  function renderRanking(title, list, teams) {
    const rows = ranking(teams);
    const winners = rows.filter(t => t.rank === 1).map(t => t.name);
    title.textContent = winners.length === 1 ? `Sieg für ${winners[0]}!` : `Gleichstand: ${headlineNames(winners, 'Teams auf Platz 1')}`;
    const top = Math.max(1, ...rows.map(t => t.score));
    list.replaceChildren(...rows.map(team =>
      el('li', { class: 'end-row' + (team.rank === 1 ? ' is-first' : ''), vars: { '--team': team.color, '--share': Math.max(0, team.score) / top } },
        el('span', { class: 'end-rank' }, `${team.rank}.`),
        el('span', { class: 'end-name' }, team.name),
        el('span', { class: 'end-score' }, team.score === 1 ? '1 Punkt' : `${team.score} Punkte`))));
  }

  // ==================== SPIELABLAUF ====================
  // Auswahlknöpfe im Startmenü; options: [[Wert, Beschriftung], …]
  function renderChoices(container, options, isOn, onPick) {
    container.replaceChildren(...options.map(([value, label]) => el('button', {
      class: 'choice', type: 'button', 'aria-pressed': String(isOn(value)), onclick: () => onPick(value)
    }, String(label))));
  }

  // Große Auswahl zwischen Spielarten; modes: [[Wert, Titel, Beschreibung], …]
  function renderModes(container, modes, current, onPick) {
    container.replaceChildren(...modes.map(([value, title, text]) => el('button', {
      class: 'mode', type: 'button', 'aria-pressed': String(value === current), onclick: () => onPick(value)
    }, el('strong', {}, title), el('span', {}, text))));
  }

  // Von einem Tippfeld (.tip-input) zum Feld des nächsten Teams; false beim letzten
  function nextTipField(field) {
    const fields = [...document.querySelectorAll('.tip-input')];
    const next = fields[fields.indexOf(field) + 1];
    if (next) next.focus();
    return Boolean(next);
  }

  function confirmNewGame() {
    return confirmDialog({
      title: 'Neues Spiel starten?',
      text: 'Das laufende Spiel und seine Punkte gehen dabei verloren.',
      ok: 'Neu starten'
    });
  }

  // Schritte zum Zurücknehmen: ganze Spielstände als Text
  function createHistory(max = 40) {
    let steps = [];
    return {
      push(state) {
        steps.push(JSON.stringify(state));
        if (steps.length > max) steps.shift();
      },
      pop: () => JSON.parse(steps.pop()),
      clear() { steps = []; },
      get size() { return steps.length; }
    };
  }

  // Zeitlich gestaffelte Schritte einer Auflösung; run([[Millisekunden, Funktion], …])
  function createSequence() {
    let handles = [];
    const cancel = () => {
      handles.forEach(clearTimeout);
      handles = [];
    };
    return {
      cancel,
      run(steps) {
        cancel();
        handles = steps.map(([ms, step]) => setTimeout(step, ms));
      }
    };
  }

  /*
   * Zieht zufällig etwas, das noch nicht dran war. Bereits Gespieltes merkt sich der
   * Browser unter key; es kommt erst wieder, wenn alles aus pool durch ist.
   */
  function drawUnused(pool, idOf, key, currentId = null) {
    const used = new Set(store.get(key, []));
    let fresh = pool.filter(x => !used.has(idOf(x)));
    if (!fresh.length) {
      pool.forEach(x => used.delete(idOf(x)));
      fresh = pool.filter(x => idOf(x) !== currentId);
      if (!fresh.length) fresh = pool;
    }
    const pick = fresh[Math.floor(Math.random() * fresh.length)];
    used.add(idOf(pick));
    store.set(key, [...used]);
    return pick;
  }

  /*
   * Tastatur und Presenter während des Spiels. onKey(e) kommt zuerst dran und
   * meldet mit true, dass die Taste erledigt ist.
   */
  function bindGameKeys({ active, primary, undo, onKey = () => false }) {
    document.addEventListener('keydown', e => {
      if (!active() || dialogOpen()) return;
      if (e.target.closest('input, textarea')) {
        if (e.key === 'Escape') e.target.blur();
        else if (e.key === 'Enter' && !onKey(e)) e.target.blur();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (onKey(e)) {
        e.preventDefault();
        return;
      }
      const onButton = e.target.closest('button, a, summary');
      if (((e.key === ' ' || e.key === 'Enter') && !onButton) || e.key === 'PageDown') {
        e.preventDefault();
        if (!e.repeat) primary();
        return;
      }
      if (e.repeat) return;
      if (e.key.toLowerCase() === 'f') toggleFullscreen();
      if (e.key.toLowerCase() === 'm') toggleSound();
    });
  }

  // ==================== STOPPUHR ====================
  // onSwitch meldet nur Start, Stopp und neue Zeiten, onChange auch jeden Zwischenstand
  // Der Rest der Zeit steht als --time (0 bis 1) am Dokument, damit Designs ihn zeichnen können.
  function createTimer(changed, onEnd, onSwitch = () => {}) {
    let left = 0;      // Millisekunden
    let total = 0;
    let endAt = 0;
    let handle = null;

    function onChange() {
      document.documentElement.style.setProperty('--time', total ? (left / total).toFixed(3) : '0');
      changed();
    }
    function halt() {
      clearInterval(handle);
      handle = null;
    }
    function tick() {
      left = Math.max(0, endAt - performance.now());
      if (left === 0) {
        halt();
        onChange();
        onSwitch();
        onEnd();
      } else onChange();
    }
    function run() {
      endAt = performance.now() + left;
      handle = setInterval(tick, 200);
    }
    return {
      reset(seconds) { halt(); left = total = seconds * 1000; onChange(); onSwitch(); },
      toggle() {
        if (handle) {
          left = Math.max(0, endAt - performance.now());
          halt();
        } else if (left > 0) run();
        onChange();
        onSwitch();
      },
      // Stand für ein zweites Gerät, dort mit load() übernehmen
      save: () => ({ running: handle !== null, total, left: Math.round(handle ? Math.max(0, endAt - performance.now()) : left) }),
      load(saved) {
        halt();
        left = saved.left;
        total = saved.total;
        if (saved.running && left > 0) run();
        onChange();
      },
      get running() { return handle !== null; },
      get seconds() { return Math.ceil(left / 1000); }
    };
  }

  function clockText(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  // Knopf, der die Stoppuhr anzeigt und schaltet
  function renderTimerButton(button, timer) {
    if (!button) return;
    const s = timer.seconds;
    button.textContent = s === 0 ? 'Zeit ist um' : timer.running ? clockText(s) : `${clockText(s)} starten`;
    button.classList.toggle('is-running', timer.running);
    button.classList.toggle('is-over', s === 0);
    button.disabled = s === 0;
  }

  // ==================== ZWEITES FENSTER ====================
  /*
   * Das Spielfenster (Beamer) schickt seinen Stand an ein Fenster, das es selbst
   * geöffnet hat (Laptop). postMessage klappt auch bei lokal geöffneten Dateien,
   * bei denen direkte Zugriffe zwischen Fenstern gesperrt sind. Das zweite Fenster
   * meldet sich jede Sekunde; so findet es nach einem Neuladen wieder Anschluss.
   * Mit send(action) kann es Knopfdrücke an das Spiel schicken (dort: onAction).
   */
  const HELLO_MS = 1000;
  const LOST_MS = 3500;

  function createHostLink(channel, getState, onConnection, onAction = () => {}) {
    let client = null;
    let lastHello = 0;
    let connected = false;

    function setConnected(value) {
      if (connected === value) return;
      connected = value;
      onConnection(value);
    }
    function push() {
      if (client && !client.closed) client.postMessage({ channel, kind: 'state', state: getState() }, '*');
    }
    window.addEventListener('message', e => {
      if (!e.data || e.data.channel !== channel) return;
      if (!e.source || e.source.opener !== window) return; // nur selbst geöffnete Fenster
      if (e.data.kind === 'action' && e.source === client) onAction(e.data.action || {});
      if (e.data.kind !== 'hello') return;
      client = e.source;
      lastHello = Date.now();
      push();
      setConnected(true);
    });
    setInterval(() => {
      if (connected && (client.closed || Date.now() - lastHello > LOST_MS)) setConnected(false);
    }, 500);

    return {
      push,
      open(url, features) {
        const win = window.open(url, channel, features);
        if (win) win.focus();
        return Boolean(win);
      },
      get connected() { return connected; }
    };
  }

  function createClientLink(channel, onState, onConnection) {
    let lastState = 0;
    const post = message => {
      if (window.opener && !window.opener.closed) window.opener.postMessage({ channel, ...message }, '*');
    };
    const hello = () => {
      post({ kind: 'hello' });
      onConnection(Date.now() - lastState < LOST_MS);
    };
    window.addEventListener('message', e => {
      if (e.source !== window.opener || !e.data || e.data.channel !== channel || e.data.kind !== 'state') return;
      lastState = Date.now();
      onState(e.data.state);
      onConnection(true);
    });
    setInterval(hello, HELLO_MS);
    hello();
    return { send: action => post({ kind: 'action', action }) };
  }

  return {
    store, el, svg, play, addSound, routeSound, bindTools, confirmDialog, confirmNewGame,
    createTeamSetup, renderScoreboard, renderRanking, listNames, headlineNames, textWidth, fitName, fitSize, renderChoices, renderModes,
    createHistory, createSequence, drawUnused, bindGameKeys, nextTipField,
    createTimer, clockText, renderTimerButton,
    createHostLink, createClientLink
  };
})();
