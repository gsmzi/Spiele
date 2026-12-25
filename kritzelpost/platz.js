/*
 * Der Arbeitsplatz: Begriff aussuchen, zeichnen, raten. Auf den Handys und Tablets (team.html) und
 * auf dem Handy der Spielleitung, wenn sie mitspielt.
 *
 * show(task) zeigt die Aufgabe, task: { key, solo, kind, options, text, from, picture, ok, open }
 *   key      steht für genau diesen Schritt; bei einem neuen fängt das Blatt leer an
 *   solo     eine Person statt eines Teams, also du statt ihr
 *   picture  Zeichnung zum Raten, null: ist schon da
 *   ok       das Spiel hat den fertigen Beitrag
 *   open     Namen, die noch fehlen
 * onInput({ w: Begriff, d: Zeichnung oder Text, ok }) meldet Entwürfe und den fertigen Beitrag.
 * Entwürfe gehen zwischendurch hinaus, damit auch ein leerer Akku nicht alles verliert.
 */
window.Platz = (function () {
  'use strict';

  const { el } = Basis;
  const DRAFT_MS = { bild: 4000, text: 1200 };
  const KEEP = 'kritzelpost.entwurf';

  const UNDO = 'M9 6L3 12 9 18M4 12H15Q21 12 21 18';
  const BIN = 'M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16';
  const icon = d => Basis.svg('svg', { viewBox: '0 0 24 24', class: 'tool-icon', 'aria-hidden': 'true' }, Basis.svg('path', { d }));

  function create(root, { onInput }) {
    let task = null;
    let mode = '';                 // wahl, bild, text, fertig
    let mine = { key: '' };        // { key, term, data, ok }
    let pictures = { key: '', code: '' };
    let locked = false;            // Zeit ist um
    let draftTimer = null;
    let clock = ['', false];

    const call = el('span', { class: 'order-call' });
    const what = el('strong', { class: 'order-text' });
    const clockNode = el('span', { class: 'order-clock' });
    const body = el('div', { class: 'sheet-body' });
    const node = el('section', { class: 'sheet-desk' }, el('header', { class: 'order' }, call, clockNode, what), body);
    root.replaceChildren(node);

    const say = (many, one) => (task.solo ? one : many);

    // ==================== BEITRAG ====================
    const keep = () => Funk.session.set(KEEP, mine);

    function send(ok) {
      clearTimeout(draftTimer);
      draftTimer = null;
      mine.ok = ok;
      keep();
      onInput({ w: mine.term, d: mine.data, ok });
    }

    function changed(data) {
      mine.data = data;
      keep();
      if (!draftTimer) draftTimer = setTimeout(() => { draftTimer = null; if (!mine.ok) send(false); }, DRAFT_MS[task.kind]);
    }

    function reopen() {
      send(false);
      render();
    }

    // ==================== ZEICHNEN ====================
    const pad = Stift.createPad({
      onChange(code) {
        changed(code);
        renderTools();
      },
      onFull: () => flash(say('Das Blatt ist voll. Nehmt etwas zurück oder gebt es ab.', 'Das Blatt ist voll. Nimm etwas zurück oder gib es ab.'))
    });
    const colors = Stift.COLORS.map(([value, name], i) => el('button', {
      type: 'button', class: `ink${i === Stift.ERASER ? ' ink-eraser' : ''}`, title: name, 'aria-label': name, vars: { '--ink-color': value },
      onclick: () => { pad.setColor(i); if (i === Stift.ERASER) pad.setSize(2); renderTools(); }
    }));
    const sizeDot = el('i', {});
    const sizeButton = el('button', { type: 'button', class: 'tool', onclick: () => { pad.setSize((pad.size + 1) % Stift.SIZES.length); renderTools(); } }, sizeDot);
    const undoButton = el('button', { type: 'button', class: 'tool', title: 'Zurück', 'aria-label': 'Letzten Strich zurücknehmen', onclick: () => pad.undo() }, icon(UNDO));
    const clearButton = el('button', { type: 'button', class: 'tool', title: 'Alles löschen', 'aria-label': 'Alles löschen', onclick: () => pad.clear() }, icon(BIN));
    const doneButton = el('button', { type: 'button', class: 'btn btn-main tool-done', onclick: () => { send(true); render(); } }, 'Fertig');
    const notice = el('p', { class: 'sheet-notice', role: 'status' });
    const drawing = [
      el('div', { class: 'paper' }, pad.node, notice),
      el('div', { class: 'tools' }, el('div', { class: 'inks', role: 'group', 'aria-label': 'Farbe' }, ...colors), el('div', { class: 'tool-row' }, sizeButton, undoButton, clearButton, doneButton))
    ];

    let noticeTimer = null;
    function flash(text) {
      notice.textContent = text;
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3500);
    }

    function renderTools() {
      colors.forEach((button, i) => button.setAttribute('aria-pressed', String(i === pad.color)));
      const [width, name] = Stift.SIZES[pad.size];
      sizeDot.style.setProperty('--dot', `${Math.max(6, width * 0.5)}px`);
      sizeButton.title = `Strich: ${name}`;
      sizeButton.setAttribute('aria-label', `Strichdicke: ${name}`);
      undoButton.disabled = !pad.canUndo;
      clearButton.disabled = pad.isEmpty;
      doneButton.disabled = pad.isEmpty;
    }

    // ==================== RATEN ====================
    const input = el('input', {
      type: 'text', class: 'guess-input', maxlength: Post.MAX_TEXT, autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'send',
      placeholder: 'Euer Begriff', 'aria-label': 'Was soll das sein?',
      oninput: () => { changed(input.value); sendButton.disabled = !Post.cleanText(input.value); }
    });
    const sendButton = el('button', { class: 'btn btn-main' }, 'Abschicken');
    const form = el('form', {
      class: 'guess', onsubmit(e) {
        e.preventDefault();
        if (!Post.cleanText(input.value) || locked) return;
        mine.data = Post.cleanText(input.value);
        input.blur();
        send(true);
        render();
      }
    }, input, sendButton);

    // Die Bildschirmtastatur verdeckt auf dem Handy die halbe Seite: Das Bild macht sich dann kleiner.
    if (window.visualViewport) {
      const fit = () => root.style.setProperty('--seen', `${Math.round(visualViewport.height - Math.max(0, root.getBoundingClientRect().top))}px`);
      visualViewport.addEventListener('resize', fit);
      new ResizeObserver(fit).observe(root);
    }

    // ==================== ANZEIGE ====================
    function pickTerm(term) {
      mine.term = term;
      send(false);
      render();
    }

    function openText() {
      const { open } = task;
      if (!open.length) return 'Alle sind fertig, gleich geht es weiter!';
      if (open.length > 6) return `Es fehlen noch ${open.length} Blätter.`;
      return `Es ${open.length > 1 ? 'fehlen' : 'fehlt'} noch: ${Basis.listNames(open)}.`;
    }

    function build() {
      node.dataset.mode = mode;
      if (mode === 'wahl') {
        call.textContent = say('Das zeichnet ihr gleich:', 'Das zeichnest du gleich:');
        what.textContent = say('Sucht euch einen Begriff aus!', 'Such dir einen Begriff aus!');
        body.replaceChildren(el('div', { class: 'offers' }, ...task.options.map(term => el('button', { type: 'button', class: 'offer', onclick: () => pickTerm(term) }, term))));
      }
      if (mode === 'bild') {
        call.textContent = say('Zeichnet, ohne zu schreiben:', 'Zeichne, ohne zu schreiben:');
        what.textContent = task.options ? mine.term : task.text;
        body.replaceChildren(...drawing);
        pad.load(mine.data);
        renderTools();
      }
      if (mode === 'text') {
        const blank = !pictures.code;
        call.textContent = blank ? `Von ${task.from} kam nur ein leeres Blatt.` : `Von ${task.from} gezeichnet:`;
        what.textContent = blank ? say('Erfindet einen Begriff!', 'Erfinde einen Begriff!') : 'Was soll das sein?';
        input.value = mine.data;
        input.placeholder = say('Euer Begriff', 'Dein Begriff');
        sendButton.disabled = !Post.cleanText(mine.data);
        body.replaceChildren(form, el('div', { class: 'paper' }, Stift.picture(pictures.code)));
      }
      if (mode === 'fertig') {
        call.textContent = locked && !mine.data ? 'Die Zeit ist um.' : 'Abgegeben!';
        what.textContent = task.kind === 'text' ? `„${mine.data || '…'}“` : 'Das Blatt geht auf die Reise.';
        body.replaceChildren(
          el('p', { class: 'sheet-open', 'aria-live': 'polite' }),
          task.kind === 'bild' ? el('div', { class: 'paper is-small' }, Stift.picture(mine.data)) : null,
          el('button', { type: 'button', class: 'btn btn-big sheet-reopen', onclick: reopen }, 'Doch noch ändern'));
      }
      what.style.setProperty('--len', Math.max(...what.textContent.split(/[\s-]/).map(w => w.length)));
      what.style.setProperty('--all', what.textContent.length);
    }

    function render() {
      const next = mine.ok || locked ? 'fertig' : task.options && !mine.term ? 'wahl' : task.kind;
      const id = `${task.key} ${next}`;
      if (id !== node.dataset.id) {
        node.dataset.id = id;
        mode = next;
        build();
      }
      if (mode === 'fertig') {
        node.querySelector('.sheet-open').textContent = openText();
        node.querySelector('.sheet-reopen').hidden = locked;
      }
      clockNode.textContent = clock[0];
      clockNode.classList.toggle('is-over', clock[1]);
    }

    return {
      get mode() { return mode; },
      // arrived: Das Spiel kennt unsere letzte Änderung.
      show(next, arrived = true) {
        const fresh = !task || next.key !== task.key;
        task = next;
        if (next.kind === 'text' && next.picture !== null) pictures = { key: next.key, code: next.picture };
        if (fresh) {
          clearTimeout(draftTimer);
          draftTimer = null;
          locked = false;
          pad.setColor(0);
          pad.setSize(1);
          // Nach dem Neuladen der Seite geht es mit dem angefangenen Blatt weiter.
          const saved = Funk.session.get(KEEP);
          mine = saved && saved.key === next.key ? saved : { key: next.key, term: null, data: '', ok: false };
        }
        // Ein zweites Gerät im Team hat abgegeben oder wieder geöffnet.
        if (arrived && !locked) mine.ok = next.ok;
        render();
      },
      hasPicture: key => pictures.key === key,
      // Uhrzeit oben im Blatt; hurry: gleich ist Schluss
      setClock(text, hurry) {
        clock = [text, hurry];
        if (task) render();
      },
      // Die Zeit ist um: abschicken, was da ist
      finish() {
        if (!task || locked || mine.ok) return;
        locked = true;
        if (task.kind === 'text') mine.data = Post.cleanText(mine.data);
        send(true);
        render();
      }
    };
  }

  return { create };
})();
