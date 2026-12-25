/*
 * Prüft die Karten des Tabu-Sprints (ohne Internet): Hat jede Karte drei verschiedene verbotene
 * Wörter, passt alles groß genug auf den Beamer, und kommt kein Begriff doppelt vor?
 * Steckt ein verbotenes Wort im Begriff (oder umgekehrt), ist es überflüssig: Teile des Begriffs
 * sind ohnehin verboten.
 *
 * Aufruf:  node werkzeuge/begriffe-pruefen.mjs
 */
import { loadData } from './quellen.mjs';

const MAX_TERM = 24;    // Zeichen
const MAX_TABOO = 18;
const packs = loadData('../tabusprint/begriffe.js', 'TABUSPRINT_BEGRIFFE');
const { parse } = loadData('../tabusprint/karten.js', 'TabuKarten');

// Umlaute angleichen, damit auch „Zahn“ in „Zähne“ auffällt
const plain = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
const stem = s => plain(s).replace(/(en|er|e|n|s)$/, '');

let count = 0;
let bad = 0;
const seen = new Map();
const report = (pack, term, text) => { bad++; console.log(`✗ ${pack.name}, ${term}: ${text}`); };

for (const pack of packs) {
  const rows = pack.text.split('\n').filter(line => line.trim());
  const { cards, invalid } = parse(pack.text);
  if (invalid || cards.length !== rows.length) report(pack, 'Zeilen', `${rows.length} Zeilen, aber ${cards.length} Karten`);
  for (const { term, taboo } of cards) {
    count++;
    const key = plain(term);
    if (seen.has(key)) report(pack, term, `steht schon bei ${seen.get(key)}`);
    seen.set(key, pack.name);
    if (term.length > MAX_TERM) report(pack, term, `${term.length} Zeichen, höchstens ${MAX_TERM}`);
    if (taboo.length !== 3 || new Set(taboo.map(plain)).size !== 3) report(pack, term, `nicht drei verschiedene Wörter: ${taboo.join(', ')}`);
    for (const word of taboo) {
      if (word.length > MAX_TABOO) report(pack, term, `„${word}“ hat ${word.length} Zeichen, höchstens ${MAX_TABOO}`);
      const [a, b] = [stem(term), stem(word)];
      if ((b.length > 3 && a.includes(b)) || (a.length > 3 && b.includes(a))) report(pack, term, `„${word}“ steckt schon im Begriff`);
    }
  }
}

console.log(`${count} Karten in ${packs.length} Themen geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
