/*
 * Karten für den „Tabu-Sprint“: Zeilen einlesen (mitgelieferte und eigene Begriffe), lange Begriffe
 * auf zwei Zeilen verteilen und ihre Breite schätzen, damit sie möglichst groß auf die Karte passen.
 */
window.TabuKarten = (function () {
  'use strict';

  const MAX_TABOO = 5;
  const ONE_LINE = 12;   // bis zu so vielen Zeichen bleibt ein Begriff aus mehreren Teilen in einer Zeile

  /*
   * "Begriff | Wort, Wort, Wort", eine Zeile pro Karte. Die verbotenen Wörter dürfen fehlen.
   * Aus einer Tabelle eingefügte Zeilen (Spalten durch Tabulator getrennt) gehen auch.
   */
  function parse(text) {
    const cards = new Map();
    let invalid = 0;
    for (const line of String(text).split('\n')) {
      if (!line.trim()) continue;
      const [first, ...rest] = line.split(/[|\t]/);
      const term = first.trim();
      if (!term) {
        invalid++;
        continue;
      }
      cards.set(term, { term, taboo: rest.join(',').split(/[,;]/).map(s => s.trim()).filter(Boolean).slice(0, MAX_TABOO) });
    }
    return { cards: [...cards.values()], invalid };
  }

  // Zeilen eines Begriffs: getrennt wird an Leerzeichen und nach Bindestrichen, möglichst gleich lang
  function lines(term) {
    const parts = term.match(/[^\s-]+-*\s*|-+\s*/g) || [term];
    if (term.length <= ONE_LINE || parts.length < 2) return [term];
    let best = null;
    for (let i = 1; i < parts.length; i++) {
      const pair = [parts.slice(0, i).join('').trim(), parts.slice(i).join('').trim()];
      const longest = Math.max(...pair.map(s => s.length));
      if (!best || longest < best.longest) best = { pair, longest };
    }
    return best.pair;
  }

  // Ungefähre Breite eines Textes in Zeichen: schmale Buchstaben zählen weniger, breite mehr
  function width(text) {
    let sum = 0;
    for (const letter of text) {
      sum += /[ijlI.,!|' ]/.test(letter) ? 0.5 : /[frt()\-/]/.test(letter) ? 0.7
        : letter === 'W' ? 2 : /[mwM]/.test(letter) ? 1.5 : /[A-ZÄÖÜ]/.test(letter) ? 1.15 : 1;
    }
    return sum;
  }

  return { parse, lines, width };
})();
