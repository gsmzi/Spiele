/*
 * Kritzelpost: die Regeln, ohne Anzeige und ohne Verbindung.
 *
 * Es gibt so viele Blätter wie Plätze (Teams oder einzelne Geräte). Jeder Platz zeichnet zuerst einen
 * Begriff auf sein eigenes Blatt, dann wandern alle Blätter gleichzeitig einen Platz weiter: Der nächste
 * rät, der übernächste zeichnet das Geratene und so fort. Am Ende steht immer ein geratener Begriff.
 *
 * Blatt (sheet): { options, term, cards: [{ by, kind: 'bild' | 'text', data }], votes: { Platz: Karte }, ok }
 *   data   Zeichnung als Text (siehe stift.js) oder geratener Begriff, '' heißt: nichts angekommen
 *   votes  Herzen für einzelne Karten
 *   ok     Der Begriff ist heil angekommen. null: nach Vergleich, sonst von Hand entschieden
 */
window.Post = (function () {
  'use strict';

  const MAX_TEXT = 40;
  const OFFERS = 3;

  const kindOf = step => (step % 2 ? 'text' : 'bild');

  // Jedes Blatt soll jeden Platz höchstens einmal sehen und mit einem geratenen Begriff enden.
  const stationsFor = (wish, places) => Math.max(2, Math.min(wish, places - places % 2));

  // Wer arbeitet in diesem Schritt an welchem Blatt?
  const placeAt = (sheet, step, places) => (sheet + step) % places;
  const sheetAt = (place, step, places) => (((place - step) % places) + places) % places;

  /*
   * Für jeden Platz ein Blatt mit ein paar Begriffen zur Wahl. pool ist schon gemischt.
   * Reichen die Begriffe nicht für alle, kommen sie mehrmals vor, aber nie doppelt auf demselben Blatt.
   */
  function createSheets(places, pool) {
    const offers = Math.min(OFFERS, pool.length, Math.max(1, Math.floor(pool.length / places) || OFFERS));
    return Array.from({ length: places }, (_, i) => {
      const options = Array.from({ length: offers }, (_, k) => pool[(i * offers + k) % pool.length]);
      return { options, term: options[0], cards: [], votes: {}, ok: null };
    });
  }

  const lastText = sheet => [sheet.term, ...sheet.cards.filter(c => c.kind === 'text').map(c => c.data)].filter(Boolean).pop();

  /*
   * Aufgabe eines Platzes: { sheet, kind, … }
   *   erster Schritt     options: einen Begriff aussuchen und zeichnen
   *   kind 'text'        picture: das soll geraten werden, '' heißt: leeres Blatt, also etwas erfinden
   *   kind 'bild'        text: das soll gezeichnet werden
   *   from               Platz, von dem es kommt
   */
  function taskOf(sheets, step, place) {
    const index = sheetAt(place, step, sheets.length);
    const sheet = sheets[index];
    if (step === 0) return { sheet: index, kind: 'bild', options: sheet.options };
    const before = sheet.cards[step - 1];
    if (kindOf(step) === 'text') return { sheet: index, kind: 'text', picture: before.data, from: before.by };
    return { sheet: index, kind: 'bild', text: lastText(sheet), from: before.by };
  }

  // Schritt abschließen: entries[Platz] = { term, data } oder null, wenn von dort nichts kam
  function closeStep(sheets, step, entries) {
    sheets.forEach((sheet, i) => {
      const by = placeAt(i, step, sheets.length);
      const entry = entries[by];
      if (step === 0 && entry && sheet.options.includes(entry.term)) sheet.term = entry.term;
      sheet.cards.push({ by, kind: kindOf(step), data: entry && entry.data ? entry.data : '' });
    });
  }

  // Großschreibung, Artikel, Bindestriche und Umlaute sollen nicht stören.
  const plain = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss')
    .replace(/\b(der|die|das|den|dem|des|ein|eine|einen|einem|einer)\b/g, ' ').replace(/[^a-z0-9]/g, '');

  function hasArrived(sheet) {
    if (sheet.ok !== null) return sheet.ok;
    const last = sheet.cards[sheet.cards.length - 1];
    return Boolean(last && last.kind === 'text' && last.data && plain(last.data) && plain(last.data) === plain(sheet.term));
  }

  // Ein Herz pro Platz und Blatt, nicht für die eigene Karte
  const mayVote = (sheet, place, card) => Boolean(sheet.cards[card] && sheet.cards[card].data) && sheet.cards[card].by !== place;
  const heartsOf = (sheet, card) => Object.values(sheet.votes).filter(v => v === card).length;

  // Punkte aus allen gezeigten Blättern: ein Punkt pro Herz, einer für alle am Blatt, wenn der Begriff ankam
  function scores(sheets, places) {
    const points = Array(places).fill(0);
    sheets.forEach(sheet => {
      sheet.cards.forEach((card, i) => { points[card.by] += heartsOf(sheet, i); });
      if (hasArrived(sheet)) sheet.cards.forEach(card => { points[card.by]++; });
    });
    return points;
  }

  // Ein Begriff pro Zeile; steht nach einem Strich oder Tabulator noch etwas, zählt nur der Anfang.
  function parseTerms(text) {
    const lines = String(text).split('\n').map(line => line.split(/[|\t]/)[0].trim()).filter(Boolean);
    const terms = [...new Set(lines)];
    return { terms: terms.filter(t => t.length <= MAX_TEXT), tooLong: terms.filter(t => t.length > MAX_TEXT).length };
  }

  const cleanText = text => String(text).replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);

  return { MAX_TEXT, kindOf, stationsFor, placeAt, sheetAt, createSheets, taskOf, closeStep, hasArrived, mayVote, heartsOf, scores, parseTerms, cleanText };
})();
