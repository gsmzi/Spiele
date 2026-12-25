/*
 * Auszeichnungen nach den Kämpfen von „Robo-Sumo“. Es gibt keine Rangliste, sondern Titel für ganz
 * verschiedene Stärken. Wer schon Titel hat, lässt anderen den Vortritt: So kommt im Lauf einer
 * Doppelstunde möglichst jedes Kind einmal nach vorn.
 */
window.Preise = (function () {
  'use strict';

  const number = n => String(Math.round(n));
  const once = (n, one, many) => (n === 1 ? one : `${number(n)}${many}`);

  /*
   * value(bot) liefert die Stärke, null heißt: kommt nicht infrage. Je größer, desto besser.
   * bot: { sum: Werte aus allen Kämpfen, last: Werte vom vorigen Mal oder null, size: Bausteine }
   */
  const TITLES = [
    { id: 'schieber', name: 'Rausschmeißer', value: b => b.sum.pushes || null, text: b => `${once(b.sum.pushes, 'einmal', '-mal')} jemanden hinausgeschoben` },
    { id: 'fels', name: 'Fels in der Brandung', value: b => (b.sum.best >= 8 ? b.sum.best : null), text: b => `${number(b.sum.best)} Sekunden am Stück im Ring` },
    { id: 'aufsteiger', name: 'Aufsteiger', value: b => (b.last && b.sum.inside - b.last.inside >= 5 ? b.sum.inside - b.last.inside : null), text: b => `${number(b.sum.inside - b.last.inside)} Sekunden länger im Ring als beim letzten Mal` },
    { id: 'dauer', name: 'Dauerläufer', value: b => (b.sum.way >= 60 ? b.sum.way : null), text: b => `${number(b.sum.way)} Roboterlängen gefahren` },
    { id: 'rempler', name: 'Autoscooter', value: b => (b.sum.bumps >= 5 ? b.sum.bumps : null), text: b => `${number(b.sum.bumps)}-mal gerummst` },
    { id: 'kreisel', name: 'Pirouette', value: b => (b.sum.spin >= 3600 ? b.sum.spin : null), text: b => `${number(b.sum.spin / 360)} volle Drehungen` },
    { id: 'schlau', name: 'Kurz und gut', value: b => (b.size > 1 && b.sum.inside >= 30 ? b.sum.inside / b.size : null), text: b => `mit nur ${b.size} Bausteinen ${number(b.sum.inside)} Sekunden im Ring` },
    { id: 'slalom', name: 'Slalomkünstler', value: b => (b.sum.bumps && b.sum.way >= 60 ? b.sum.way / b.sum.bumps : null), text: b => `weit gefahren und nur ${once(b.sum.bumps, 'einmal', '-mal')} angeeckt` },
    { id: 'comeback', name: 'Stehaufmännchen', value: b => (b.sum.falls >= 3 && b.sum.inside >= 40 ? b.sum.inside : null), text: () => 'immer wieder aufgestanden und weitergemacht' },
    { id: 'treffer', name: 'Kolossknacker', value: b => b.sum.hits || null, text: b => `${once(b.sum.hits, 'ein Treffer', ' Treffer')} am Koloss` },
    { id: 'mutig', name: 'Neugierig', value: b => (b.changes >= 3 ? b.changes : null), text: b => `${number(b.changes)} Änderungen am Programm ausprobiert` }
  ];

  const FIELDS = ['inside', 'pushes', 'falls', 'way', 'spin', 'bumps', 'hits'];

  // Werte mehrerer Kämpfe zusammenzählen, die längste Zeit am Stück bleibt die längste
  function total(rounds) {
    const sum = Object.fromEntries(FIELDS.map(f => [f, rounds.reduce((n, r) => n + r[f], 0)]));
    sum.best = Math.max(0, ...rounds.map(r => r.best));
    return sum;
  }

  /*
   * bots: [{ key, sum, last, size, changes, titles: so viele hat er schon, had: Kennungen davon }]
   * Liefert höchstens count Titel für verschiedene Roboter: [{ id, name, text, key }]
   */
  function award(bots, count = 6, random = Math.random) {
    const result = [];
    const given = new Set();
    const list = TITLES.map(title => ({ title, roll: random() })).sort((a, b) => a.roll - b.roll).map(x => x.title);
    // Der Aufsteiger und der Rausschmeißer sind immer dabei, wenn es einen gibt.
    list.sort((a, b) => ['aufsteiger', 'schieber'].includes(b.id) - ['aufsteiger', 'schieber'].includes(a.id));
    for (const title of list) {
      if (result.length >= count) break;
      const able = bots.map(bot => ({ bot, value: title.value(bot) })).filter(x => x.value !== null && !given.has(x.bot.key) && !(x.bot.had || []).includes(title.id)).sort((a, b) => b.value - a.value);
      if (!able.length) continue;
      // Unter den Besten bekommt ihn, wer bisher am wenigsten Titel hat.
      const top = able.slice(0, Math.max(3, Math.ceil(able.length * 0.4)));
      const fewest = Math.min(...top.map(x => x.bot.titles));
      const { bot } = top.find(x => x.bot.titles === fewest);
      given.add(bot.key);
      result.push({ id: title.id, name: title.name, text: title.text(bot), key: bot.key });
    }
    return result;
  }

  return { TITLES, total, award };
})();
