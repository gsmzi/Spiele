/*
 * Prüft die Zahlen des Schätz-Duells gegen ihre Quellen (Internet nötig):
 * - Weltbank-Themen gegen die Weltbank-Schnittstelle,
 * - alles andere gegen den genannten Artikel der deutschen Wikipedia.
 *
 * Aufruf:  node werkzeuge/schaetzdaten-pruefen.mjs [Themen-Kennung] [--alle]
 * Gezeigt werden nur Auffälligkeiten, mit --alle auch die Fundstellen der übrigen Zahlen.
 * Ein Treffer heißt nur: Die Zahl steht im Artikel. Den Zusammenhang bitte selbst lesen.
 */
import fs from 'node:fs';
import vm from 'node:vm';

const args = process.argv.slice(2);
const showAll = args.includes('--alle');
const only = args.find(a => !a.startsWith('--'));
const HEADERS = { 'User-Agent': 'spiele-datencheck/1.0' };

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../schaetzduell/daten.js', import.meta.url), 'utf8'), context);
const topics = context.window.SCHAETZDUELL_DATEN.filter(t => !only || t.id === only);

const normalize = item => Array.isArray(item)
  ? { name: item[0], value: item[5] ?? item[2], source: item[3] }
  : { name: item.question, value: item.check ?? item.value, source: item.source };

const decimals = value => (String(value).split('.')[1] || '').length;
const rounded = (n, value) => Number(n.toFixed(decimals(value))) === value;

async function getJson(url) {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`${new URL(url).host} antwortet mit ${response.status}. Bitte etwas später noch einmal versuchen.`);
  return response.json();
}

// Gebündelt und nacheinander, damit Wikipedia nicht wegen zu vieler Anfragen sperrt
async function wikitexts(titles) {
  const texts = new Map();
  for (let i = 0; i < titles.length; i += 20) {
    if (i) await new Promise(resolve => setTimeout(resolve, 1000));
    const url = 'https://de.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1',
      format: 'json', formatversion: '2', titles: titles.slice(i, i + 20).join('|')
    });
    const { query } = await getJson(url);
    const alias = new Map([...(query.normalized || []), ...(query.redirects || [])].map(r => [r.from, r.to]));
    const pages = new Map(query.pages.map(p => [p.title, p.revisions?.[0].slots.main.content]));
    for (const title of titles.slice(i, i + 20)) {
      let t = title;
      while (alias.has(t)) t = alias.get(t);
      texts.set(title, pages.get(t));
    }
  }
  return texts;
}

// Alle Zahlen eines Wikitextes: 1.234,5 – 1234.5 – 1 234 – 1&nbsp;234
function* numbersIn(text) {
  const clean = text.replace(/&nbsp;|&thinsp;|&#8239;|\u00a0|\u202f|\u2009/g, ' ');
  for (const m of clean.matchAll(/\d{1,3}(?:[. ]\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?/g)) {
    const raw = m[0];
    const n = /^\d{1,3}(?:[. ]\d{3})+(?:,\d+)?$/.test(raw)
      ? Number(raw.replace(/[. ]/g, '').replace(',', '.'))
      : Number(raw.replace(',', '.'));
    yield [n, clean.slice(Math.max(0, m.index - 70), m.index + raw.length + 25).replace(/\s+/g, ' ')];
  }
}

function checkWikipedia(topic, items, texts) {
  let bad = 0;
  for (const item of items) {
    const text = texts.get(item.source);
    if (!text) {
      bad++;
      console.log(`✗ ${topic.name} / ${item.name}: Artikel „${item.source}“ nicht gefunden`);
      continue;
    }
    const hits = [...numbersIn(text)].filter(([n]) => rounded(n, item.value));
    if (!hits.length) {
      bad++;
      console.log(`✗ ${topic.name} / ${item.name}: ${item.value} steht nicht im Artikel „${item.source}“`);
    } else if (showAll) {
      console.log(`✓ ${item.name}: ${item.value} (${hits.length}×)\n    … ${hits[0][1]}`);
    }
  }
  return bad;
}

async function checkWorldBank(topic, items) {
  const year = topic.source.match(/\d{4}/)[0];
  const population = topic.id === 'einwohner';
  const indicator = population ? 'SP.POP.TOTL' : 'AG.SRF.TOTL.K2';
  const codes = items.map(i => i.source).join(';');
  const url = `https://api.worldbank.org/v2/country/${codes}/indicator/${indicator}?date=${year}&format=json&per_page=200`;
  const [, rows] = await getJson(url);
  const values = new Map(rows.map(r => [r.countryiso3code, population ? r.value / 1e6 : r.value]));
  let bad = 0;
  for (const item of items) {
    const n = values.get(item.source);
    if (n !== undefined && rounded(n, item.value)) continue;
    bad++;
    console.log(`✗ ${topic.name} / ${item.name}: hier ${item.value}, Weltbank ${n}`);
  }
  return bad;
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
