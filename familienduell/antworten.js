/*
 * Erkennt, ob zwei Antworten dasselbe meinen, und rechnet Punkte aus.
 * "Die Katzen", "katze" und "Kazte" gelten als gleich, "Iran" und "Irak" nicht.
 */
window.Antworten = (function () {
  'use strict';

  const FILLERS = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|meinen|dein|deine|sein|seine|ihr|ihre|zum|zur|im|am|ins|in|auf|mit)$/;

  // Kleinschreibung ohne Umlaute, Satzzeichen und Artikel; Endungen für Mehrzahl und Fälle fallen weg
  function words(text) {
    const all = String(text).toLowerCase()
      .replace(/ß/g, 'ss').replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
    const meaningful = all.filter(w => !FILLERS.test(w));
    return (meaningful.length ? meaningful : all).map(w => (w.length > 4 ? w.replace(/(en|er|es|e|n|s)$/, '') : w.length === 4 ? w.replace(/e$/, '') : w));
  }

  // Zahl der Tippfehler: ersetzte, fehlende, zusätzliche und vertauschte Buchstaben
  function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  const exact = (a, b) => words(a).join('') === words(b).join('');

  function same(a, b) {
    const x = words(a).join('');
    const y = words(b).join('');
    if (!x || !y) return false;
    if (x === y) return true;
    if (/\d/.test(x + y)) return false;              // "FC 04" und "FC 05" sind nicht dasselbe
    const length = Math.min(x.length, y.length);
    const typos = distance(x, y);
    const letters = word => [...word].sort().join('');
    // Bei kurzen Wörtern gilt nur ein Buchstabendreher: "Kazte" ja, "Esche" für "Eiche" nein
    if (length === 4) return typos === 1 && letters(x) === letters(y);
    return typos <= (length >= 9 ? 2 : length >= 5 ? 1 : 0);
  }

  // Alle Wörter von part stehen in whole
  const contains = (whole, part) => part.length > 0 && part.every(w => whole.includes(w));

  /*
   * Sucht die passende Antwort; forms: für jede Antwort alle Schreibweisen, die gelten.
   * Erst zählt die genaue Übereinstimmung, dann Tippfehler, dann Teile
   * ("ein kleiner Hund" für "Hund", "Gemini" für "Google Gemini").
   * Ergebnis: Nummer der Antwort, NONE oder UNCLEAR ("Mailand" für zwei Vereine).
   * traps: ähnlich geschriebene, aber andere Dinge ("Kalium" ist kein Tippfehler für "Kalzium").
   */
  const NONE = -1;
  const UNCLEAR = -2;

  function find(text, forms, traps = []) {
    const typed = words(text);
    if (!typed.length) return NONE;
    if (traps.some(trap => exact(text, trap))) return NONE;
    const search = test => forms.reduce((hits, list, i) => (list.some(test) ? [...hits, i] : hits), []);
    for (const test of [form => exact(text, form), form => same(text, form)]) {
      const hits = search(test);
      if (hits.length) return hits[0];
    }
    const long = list => list.join('').length >= 3;
    for (const test of [form => long(words(form)) && contains(typed, words(form)), form => long(typed) && contains(words(form), typed)]) {
      const hits = search(test);
      if (hits.length) return hits.length === 1 ? hits[0] : UNCLEAR;
    }
    return NONE;
  }

  // 100 Punkte im Verhältnis der Zahlen verteilen, mindestens 1 je Antwort
  function share(values, total = values.reduce((sum, v) => sum + v, 0)) {
    return values.map(v => Math.max(1, Math.round(v / total * 100)));
  }

  return { same, find, share, NONE, UNCLEAR };
})();
