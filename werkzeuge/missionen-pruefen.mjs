/*
 * Prüft „Raumschiff Wackelkontakt“ ohne Internet:
 *   1. die Missionen: keine doppelten Namen, eindeutige Antworten, alles kurz genug für die Tasten
 *   2. die Regeln: viele Flüge mit gedachten Besatzungen, die zuhören, trödeln, sich vertun und aussteigen
 *
 * Aufruf:  node werkzeuge/missionen-pruefen.mjs           alles prüfen
 *          node werkzeuge/missionen-pruefen.mjs dauer     zusätzlich zeigen, wie lange Flüge dauern
 *          node werkzeuge/missionen-pruefen.mjs quellen   Hauptstädte, Elemente und Formeln mit Wikidata vergleichen
 */
import { loadData, wikidata } from './quellen.mjs';

const Missionen = loadData('../raumschiff/missionen.js', 'Missionen');
const Flug = loadData('../raumschiff/flug.js', 'Flug');

let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };

// ==================== MISSIONEN ====================
const MAX_SWITCH = 19;    // Zeichen auf einer schmalen Taste
const MAX_ORDER = 34;
const MAX_ANSWER = 16;
const repeated = list => list.filter((x, i) => list.indexOf(x) !== i);

for (const { id, name, gadgets, pairs } of Missionen.LIST) {
  if (gadgets) {
    const list = gadgets();
    repeated(list.map(g => g.name.toLowerCase())).forEach(x => report(name, `„${x}“ kommt doppelt vor`));
    for (const g of list) {
      const orders = g.kind === 'stufe' ? [0, g.max] : g.kind === 'zustand' ? g.states.map((_, i) => i) : [null];
      orders.map(v => Missionen.say(g, v)).forEach(text => {
        if (/undefined|null|\{\}/.test(text)) report(name, `„${g.name}“: Befehl unvollständig (${text})`);
        if (text.length > MAX_ORDER) report(name, `„${text}“ ist mit ${text.length} Zeichen zu lang`);
      });
      if (g.name.length > MAX_SWITCH) report(name, `„${g.name}“ ist mit ${g.name.length} Zeichen zu lang`);
    }
    const wide = list.filter(g => g.kind === 'stufe' || (g.states && g.states.length > 2)).length;
    console.log(`${name}: ${list.length} Geräte, davon ${wide} breite`);
  } else {
    const list = pairs();
    repeated(list.map(p => p.q)).forEach(q => report(name, `Frage „${q}“ kommt doppelt vor`));
    list.filter(p => p.a.length > MAX_ANSWER).forEach(p => report(name, `Antwort „${p.a}“ ist zu lang`));
    const answers = new Set(list.map(p => p.a)).size;
    // Dieselbe Antwort zu mehreren Fragen ist nur beim Rechnen gewollt.
    if (!['einmaleins', 'plusminus', 'prozent'].includes(id)) repeated(list.map(p => p.a)).forEach(a => report(name, `Antwort „${a}“ passt zu mehreren Fragen`));
    if (answers < Missionen.MIN_ANSWERS) report(name, 'zu wenige Antworten');
    console.log(`${name}: ${list.length} Paare, ${answers} verschiedene Antworten`);
  }
}

// ==================== REGELN ====================
function randomFrom(seed) {      // damit sich ein Fehler wiederholen lässt
  let z = seed * 48271 % 2147483647;
  return () => (z = z * 48271 % 2147483647) / 2147483647;
}

/*
 * Eine gedachte Besatzung: Jeder Befehl wird nach einer Weile gerufen und gehört, dann sucht das
 * andere Gerät den Schalter. slow streckt alles, slips ist der Anteil falscher Griffe.
 */
function fly({ seed, mission, crews, together = false, sectors = 5, pace = 'normal', slow = 1, slips = 0.06, dropouts = false }) {
  const random = randomFrom(seed);
  const quiz = Boolean(mission.pairs);
  const data = quiz ? { quiz, pairs: mission.pairs() } : { quiz, gadgets: mission.gadgets(), say: Missionen.say };
  const teams = crews.map((_, i) => i);
  let present = teams.map(i => Array.from({ length: crews[i] }, (_, k) => `g${i}-${k}`));
  const flight = Flug.create({ no: seed, teams, crewOf: team => present[team], together, mission: data, sectors, pace, random });
  const pads = new Map();     // Kennung → eigener Stand des Pults, wie auf dem Handy
  const plans = [];           // [Zeit, Handlung]
  const known = new Set();    // schon gehörte Befehle
  const errors = [];
  const seen = { zwischenfall: 0, panne: 0, wrack: 0, ziel: 0, klemmt: 0, beule: 0, ok: 0 };
  let t = 0;

  const pad = id => pads.get(id) || pads.set(id, { v: new Map(), h: 0 }).get(id);
  const send = id => flight.input(id, { v: [...pad(id).v], h: pad(id).h }, t);

  function look(id) {
    const view = flight.view(id, t);
    const mine = pad(id);
    if (view.phase === 'flug') {
      const next = new Map(view.panel.map(c => [c.id, mine.v.has(c.id) ? mine.v.get(c.id) : c.value]));
      mine.v = next;
      if (view.panel.length !== new Set(view.panel.map(c => c.name)).size) errors.push(`${id}: Schalter doppelt auf einem Pult`);
    }
    if (['alarm', 'panne'].includes(view.phase) && mine.h !== view.event) {
      const event = view.event;
      if (!known.has(`${id}:${event}`)) {
        known.add(`${id}:${event}`);
        plans.push([t + slow * (900 + random() * 3500), () => { pad(id).h = event; send(id); }]);
      }
    } else if (!['alarm', 'panne'].includes(view.phase)) mine.h = 0;
    return view;
  }

  const order = (ship, s) => ({ ship, s, ...s.order });
  while (!flight.over && t < 3600000) {
    t += 100;
    flight.tick(t);
    for (const e of flight.changes().events) if (e.type in seen) seen[e.type]++;
    const due = plans.filter(([at]) => at <= t);
    plans.splice(0, plans.length, ...plans.filter(([at]) => at > t));
    due.forEach(([, act]) => act());
    present.flat().forEach(look);

    for (const ship of flight.ships) {
      const alive = ship.crew.filter(s => !s.gone);
      const open = alive.filter(s => s.order).map(s => order(ship, s));
      if (ship.phase !== 'flug') continue;
      const targets = open.map(o => (quiz ? o.answer : o.control));
      if (new Set(targets).size !== targets.length) errors.push('Zwei Befehle verlangen denselben Schalter');
      for (const o of open) {
        const holder = alive.find(s => s.panel.some(c => (quiz ? c.name === o.answer : c.id === o.control)));
        if (!holder) { errors.push(`Befehl „${o.text}“ hat keinen Schalter`); continue; }
        if (known.has(o.n)) continue;
        known.add(o.n);
        if (alive.length > 1 && o.target === o.s.id) errors.push('Der Schalter sitzt auf dem eigenen Pult');
        const c = holder.panel.find(x => (quiz ? x.name === o.answer : x.id === o.control));
        if (!quiz && o.value !== null && c.value === o.value) errors.push(`„${o.text}“ war schon erfüllt`);
        // Rufen, hören, suchen, drücken; bei vielen Stimmen dauert es länger
        const delay = slow * (1900 + random() * 3200 + 350 * alive.length + (quiz ? 1200 : 0)) * (random() < 0.12 ? 2.2 : 1);
        const act = () => {
          const mine = pad(holder.id);
          if (!mine.v.has(c.id) || o.s.order?.n !== o.n) return;
          if (ship.phase !== 'flug') { plans.push([t + 400, act]); return; }   // Ansage auf dem Bildschirm
          if (random() < slips) {
            const [other] = [...mine.v.keys()].filter(x => x !== c.id).sort(() => random() - 0.5);
            const wrong = holder.panel.find(x => x.id === other);
            if (wrong) mine.v.set(other, wrong.kind === 'stufe' ? Math.floor(random() * (wrong.max + 1)) : wrong.kind === 'zustand' ? Math.floor(random() * wrong.states.length) : mine.v.get(other) + 1);
            send(holder.id);
          }
          mine.v.set(c.id, o.value === null || quiz ? mine.v.get(c.id) + 1 : o.value);
          send(holder.id);
          plans.push([t + 2500, act]);       // Kam es nicht an, noch einmal
        };
        plans.push([t + delay, act]);
      }
    }
    if (dropouts && random() < 0.004) {
      const team = Math.floor(random() * present.length);
      const all = Array.from({ length: crews[team] }, (_, k) => `g${team}-${k}`);
      present = present.map((ids, i) => (i !== team ? ids : ids.length < all.length ? all : all.filter(() => random() < 0.6)));
      flight.presence(present.flat(), t);
    }
  }
  if (!flight.over) errors.push('Der Flug endet nicht');
  const result = flight.result();
  if (!together && new Set(result.crews.map(c => c.team)).size !== crews.length) errors.push('Ein Team fehlt in der Auswertung');
  if (!together && result.crews.some(c => !c.place)) errors.push('Ein Team hat keinen Platz');
  return { t, errors, seen, result, hulls: flight.ships.map(s => s.hull) };
}

let flights = 0;
const minutes = [];
const check = options => {
  const run = fly(options);
  flights++;
  [...new Set(run.errors)].forEach(text => report(`Flug ${options.seed} (${options.mission.id}, ${options.crews.join('+')})`, text));
  return run;
};
Missionen.LIST.forEach((mission, m) => {
  for (let i = 0; i < 12; i++) {
    const crews = [[2, 2], [3, 3, 3], [4, 4], [2, 5, 3, 4], [7, 7, 7, 7], [12, 3]][i % 6];
    check({ seed: 1000 * m + i + 1, mission, crews, dropouts: i % 3 === 2, slow: i % 4 === 3 ? 1.8 : 1, sectors: [3, 5, 7][i % 3] });
    check({ seed: 1000 * m + i + 501, mission, crews: [2 + i % 6], together: true, slow: i % 2 ? 1.6 : 1 });
  }
});
// Kleine eigene Listen: vier Antworten, viele Fragen je Antwort
const own = { id: 'eigene', pairs: () => Missionen.parsePairs('Löwe | Säugetier\nWal | Säugetier\nAdler | Vogel\nPinguin | Vogel\nHai | Fisch\nForelle | Fisch\nKrokodil | Reptil\nSchlange | Reptil').pairs };
[[2, 2], [5, 5], [8, 3]].forEach((crews, i) => check({ seed: 90000 + i, mission: own, crews }));

// ==================== QUELLEN ====================
// Atome einer Summenformel zählen, die Reihenfolge ist je nach Quelle verschieden: Ca(OH)₂ und CaH₂O₂
function atoms(formula) {
  const plain = formula.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d));
  const count = {};
  const add = (text, times) => { for (const [, symbol, n] of text.matchAll(/([A-Z][a-z]?)(\d*)/g)) count[symbol] = (count[symbol] || 0) + times * (n || 1); };
  add(plain.replace(/\(([^)]*)\)(\d*)/g, (_, inner, n) => { add(inner, Number(n || 1)); return ''; }), 1);
  return Object.entries(count).sort().join();
}

if (process.argv[2] === 'quellen') {
  const pairsOf = id => Missionen.LIST.find(m => m.id === id).pairs();
  const labels = list => list.map(p => `"${p.q}"@de`).join(' ');
  const compare = async (id, where, same = (a, b) => a === b) => {
    const list = pairsOf(id);
    const rows = await wikidata(`SELECT DISTINCT ?q ?a WHERE { VALUES ?q { ${labels(list)} } ?s (rdfs:label|skos:altLabel) ?q . ${where} }`);
    let hits = 0;
    for (const { q, a } of list) {
      const found = rows.filter(r => r.q === q).map(r => r.a);
      if (!found.length) console.log(`? ${q}: keine Angabe bei Wikidata, bitte von Hand prüfen (${a})`);
      else if (found.some(x => same(x, a))) hits++;
      else report(q, `hier „${a}“, bei Wikidata „${[...new Set(found)].join(', ')}“`);
    }
    console.log(`${id}: ${hits} von ${list.length} bestätigt`);
  };
  const capital = '?s wdt:P36 ?c . ?c rdfs:label ?a . FILTER(lang(?a) = "de")';
  await compare('hauptstaedte', `?s wdt:P31 wd:Q3624078 . ${capital}`);
  await compare('bundeslaender', `?s wdt:P31 wd:Q1221156 . ${capital}`);
  await compare('elemente', '?s wdt:P31 wd:Q11344 ; wdt:P246 ?a .');
  await compare('formeln', '?s wdt:P274 ?a .', (x, y) => atoms(x) === atoms(y));
}

if (process.argv[2] === 'dauer') {
  for (const [who, slow, slips] of [['geübt', 0.8, 0.03], ['normal', 1, 0.06], ['zögerlich', 1.5, 0.1], ['sehr langsam', 2.1, 0.12]]) {
    for (const pace of ['ruhig', 'normal', 'hektisch']) {
      const runs = Array.from({ length: 24 }, (_, i) => fly({ seed: 5000 + i, mission: Missionen.LIST[0], crews: [[3, 3], [4, 4], [5, 5]][i % 3], pace, slow, slips }));
      const solo = Array.from({ length: 24 }, (_, i) => fly({ seed: 7000 + i, mission: Missionen.LIST[0], crews: [3 + i % 3], together: true, pace, slow, slips }));
      const mean = (list, f) => list.reduce((sum, x) => sum + f(x), 0) / list.length;
      minutes.push(`${who.padEnd(12)} ${pace.padEnd(8)} Wettflug ${mean(runs, r => r.t / 60000).toFixed(1)} min, je Schiff ${mean(runs, r => r.seen.beule / 2).toFixed(1)} Beulen und ${mean(runs, r => r.seen.panne / 2).toFixed(1)} Pannen | gemeinsam ${mean(solo, r => r.t / 60000).toFixed(1)} min, zu Hause ${Math.round(100 * mean(solo, r => r.seen.ziel))} %`);
    }
  }
  console.log(minutes.join('\n'));
}

console.log(`${flights} Flüge gespielt, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
