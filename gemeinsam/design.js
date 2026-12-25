/*
 * Aussehen der Spiele zur Auswahl. Im <head> laden, damit die Seite gleich richtig erscheint.
 * <html data-design="…"> wählt in designs.css die Farben und Formen, ohne Angabe gilt das Original.
 *
 * Die Wahl gilt für alle Spiele auf diesem Gerät. Sind Fernseher und Handy verbunden, tauschen beide
 * ihre Wahl aus (fernseher.js, anzeige.js), und die neuere gilt. Handys der Teams übernehmen das
 * Aussehen nur für das laufende Spiel (teams.js).
 */
window.Design = (function () {
  'use strict';

  const KEY = 'spiele.design';
  const LIST = [['original', 'Original'], ['blau', 'Blau und Gelb'], ['team', 'Teamfarbe'], ['kreis', 'Kreis']];
  const listeners = [];
  let shown = 'original';
  let chosen = read() || { id: 'original', at: 0 };   // at: Zeitpunkt der Wahl

  function isChoice(choice) {
    return Boolean(choice) && LIST.some(([id]) => id === choice.id) && Number.isFinite(choice.at);
  }

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      return isChoice(saved) ? { id: saved.id, at: saved.at } : null;
    } catch (e) {
      return null;
    }
  }

  function show(id) {
    if (!LIST.some(([known]) => known === id)) return;
    shown = id;
    if (id === 'original') document.documentElement.removeAttribute('data-design');
    else document.documentElement.dataset.design = id;
    render();
  }

  function choose(choice) {
    chosen = { id: choice.id, at: choice.at };
    try {
      localStorage.setItem(KEY, JSON.stringify(chosen));
    } catch (e) { /* gilt dann nur, bis die Seite geschlossen wird */ }
    show(chosen.id);
  }

  function pick(id) {
    choose({ id, at: Math.max(Date.now(), chosen.at + 1) });
    listeners.forEach(listener => listener());
  }

  // Wahl des verbundenen Geräts übernehmen, wenn sie neuer ist
  function adopt(choice) {
    if (isChoice(choice) && choice.at > chosen.at) choose(choice);
  }

  // Auswahl in jedem Element mit data-design-choices
  function render() {
    document.querySelectorAll('[data-design-choices]').forEach(box => {
      if (!box.children.length) {
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', 'Aussehen');
        for (const [id, name] of LIST) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'design-choice';
          button.dataset.id = id;
          button.textContent = name;
          button.addEventListener('click', () => pick(id));
          box.append(button);
        }
      }
      box.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === shown)));
    });
  }

  show(chosen.id);
  document.addEventListener('DOMContentLoaded', render);
  // Andere Fenster und das Spiel im Fernseher-Bildschirm ziehen mit.
  window.addEventListener('storage', e => {
    const next = e.key === KEY && read();
    if (next) {
      chosen = next;
      show(next.id);
    }
  });

  return {
    show, adopt,
    onPick: listener => listeners.push(listener),
    get chosen() { return chosen; },
    get shown() { return shown; }
  };
})();
