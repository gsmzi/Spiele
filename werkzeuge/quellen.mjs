/*
 * Gemeinsames der Prüfwerkzeuge: Zahlen aus Wikipedia, Weltbank und anderen Webseiten holen.
 */
import fs from 'node:fs';
import vm from 'node:vm';

const HEADERS = { 'User-Agent': 'spiele-datencheck/1.0' };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// Datendatei eines Spiels laden; sie legt ihren Inhalt unter window[name] ab
export function loadData(path, name) {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(new URL(path, import.meta.url), 'utf8'), context);
  return context.window[name];
}

async function get(url) {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`${new URL(url).host} antwortet mit ${response.status}. Bitte etwas später noch einmal versuchen.`);
  return response;
}
const getJson = async url => (await get(url)).json();

// Text einer Webseite ohne Skripte und Auszeichnung
export async function pageText(url) {
  const html = await (await get(url)).text();
  return html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
}

// Gebündelt und nacheinander, damit Wikipedia nicht wegen zu vieler Anfragen sperrt
export async function wikitexts(titles) {
  const texts = new Map();
  for (let i = 0; i < titles.length; i += 20) {
    if (i) await pause(1000);
    const part = titles.slice(i, i + 20);
    const url = 'https://de.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1',
      format: 'json', formatversion: '2', titles: part.join('|')
    });
    const { query } = await getJson(url);
    const alias = new Map([...(query.normalized || []), ...(query.redirects || [])].map(r => [r.from, r.to]));
    const pages = new Map(query.pages.map(p => [p.title, p.revisions?.[0].slots.main.content]));
    for (const title of part) {
      let t = title;
      while (alias.has(t)) t = alias.get(t);
      texts.set(title, pages.get(t));
    }
  }
  return texts;
}

// Abfrage an Wikidata; liefert je Zeile ein Objekt mit den Werten der Variablen
export async function wikidata(query) {
  const { results } = await getJson('https://query.wikidata.org/sparql?' + new URLSearchParams({ query, format: 'json' }));
  return results.bindings.map(row => Object.fromEntries(Object.entries(row).map(([name, { value }]) => [name, value])));
}

const decimals = value => (String(value).split('.')[1] || '').length;
export const rounded = (n, value) => Number(n.toFixed(decimals(value))) === value;

// Alle Zahlen eines Textes: 1.234,5 – 1234.5 – 1 234 – 1&nbsp;234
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

// Fundstellen einer Zahl in einem Text
export const places = (text, value) => [...numbersIn(text)].filter(([n]) => rounded(n, value)).map(([, place]) => place);

export const POPULATION = 'SP.POP.TOTL';   // hier in Millionen
export const AREA = 'AG.SRF.TOTL.K2';

export async function worldBank(indicator, year, codes) {
  const url = `https://api.worldbank.org/v2/country/${codes.join(';')}/indicator/${indicator}?date=${year}&format=json&per_page=200`;
  const [, rows] = await getJson(url);
  return new Map(rows.map(r => [r.countryiso3code, indicator === POPULATION ? r.value / 1e6 : r.value]));
}
