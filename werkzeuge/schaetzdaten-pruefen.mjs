/*
 * Prüft die Zahlen des Schätz-Duells gegen ihre Quellen (Internet nötig):
 * - Weltbank-Themen gegen die Weltbank-Schnittstelle,
 * - alles andere gegen den genannten Artikel der deutschen Wikipedia.
 *
 * Aufruf:  node werkzeuge/schaetzdaten-pruefen.mjs [Themen-Kennung] [--alle]
 * Gezeigt werden nur Auffälligkeiten, mit --alle auch die Fundstellen der übrigen Zahlen.
 * Ein Treffer heißt nur: Die Zahl steht im Artikel. Den Zusammenhang bitte selbst lesen.
 */
import { loadData, wikitexts, places, rounded, worldBank, POPULATION, AREA } from './quellen.mjs';

const args = process.argv.slice(2);
const showAll = args.includes('--alle');
const only = args.find(a => !a.startsWith('--'));
const topics = loadData('../schaetzduell/daten.js', 'SCHAETZDUELL_DATEN').filter(t => !only || t.id === only);

const normalize = item => Array.isArray(item)
  ? { name: item[0], value: item[5] ?? item[2], source: item[3] }
  : { name: item.question, value: item.check ?? item.value, source: item.source };

function checkWikipedia(topic, items, texts) {
  let bad = 0;
  for (const item of items) {
    const text = texts.get(item.source);
    const hits = text ? places(text, item.value) : [];
    if (!hits.length) {
      bad++;
      console.log(`✗ ${topic.name} / ${item.name}: ` + (text
        ? `${item.value} steht nicht im Artikel „${item.source}“` : `Artikel „${item.source}“ nicht gefunden`));
    } else if (showAll) {
      console.log(`✓ ${item.name}: ${item.value} (${hits.length}×)\n    … ${hits[0]}`);
    }
  }
  return bad;
}

async function checkWorldBank(topic, items) {
  const year = topic.source.match(/\d{4}/)[0];
  const values = await worldBank(topic.id === 'einwohner' ? POPULATION : AREA, year, items.map(i => i.source));
  const wrong = items.filter(i => !values.has(i.source) || !rounded(values.get(i.source), i.value));
  wrong.forEach(i => console.log(`✗ ${topic.name} / ${i.name}: hier ${i.value}, Weltbank ${values.get(i.source)}`));
  return wrong.length;
}

const wikiTopics = topics.filter(t => !t.source);
const texts = await wikitexts([...new Set(wikiTopics.flatMap(t => t.items.map(i => normalize(i).source)))]);

let count = 0;
let bad = 0;
for (const topic of topics) {
  const items = topic.items.map(normalize);
  count += items.length;
  bad += topic.source ? await checkWorldBank(topic, items) : checkWikipedia(topic, items, texts);
}
console.log(`${count} Zahlen geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
