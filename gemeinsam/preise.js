/*
 * Auszeichnungen für die Roboter-Spiele. Es gibt keine Rangliste, sondern Titel für ganz verschiedene
 * Stärken. Wer schon Titel hat, lässt anderen den Vortritt: So kommt im Lauf einer Doppelstunde
 * möglichst jedes Kind einmal nach vorn.
 *
 *   titles  [{ id, name, value(bot), text(bot) }]
 *           value liefert die Stärke, null heißt: kommt nicht infrage. Je größer, desto besser.
 *   fields  Werte, die über mehrere Durchgänge zusammengezählt werden; most: von diesen zählt der größte
 *   always  Kennungen, die immer vergeben werden, wenn jemand infrage kommt
 */
window.Preise = (function () {
  'use strict';

  const number = n => String(Math.round(n));
  const once = (n, one, many) => (n === 1 ? one : `${number(n)}${many}`);

  function create({ titles, fields, most = [], always = [] }) {
    function total(rounds) {
      const sum = Object.fromEntries(fields.map(f => [f, rounds.reduce((n, r) => n + r[f], 0)]));
      most.forEach(f => { sum[f] = Math.max(0, ...rounds.map(r => r[f])); });
      return sum;
    }

    /*
     * bots: [{ key, sum, last: Werte vom vorigen Mal oder null, size: Bausteine, changes, titles: so viele
     *          hat er schon, had: Kennungen davon }]
     * Liefert höchstens count Titel für verschiedene Roboter: [{ id, name, text, key }]
     */
    function award(bots, count = 6, random = Math.random) {
      const pairs = titles.flatMap(title => {
        const able = bots.map(bot => ({ bot, value: title.value(bot) })).filter(x => x.value !== null);
        return able.filter(({ bot }) => !(bot.had || []).includes(title.id)).map(({ bot, value }) => ({
          title, bot,
          // Jeder frühere Titel zählt mehr als der Rang (0: der Beste, fast 1: der Letzte); bei Gleichstand entscheidet der Zufall.
          score: bot.titles + able.filter(x => x.value > value).length / able.length + random() * 0.05 - (always.includes(title.id) ? 1000 : 0)
        }));
      }).sort((a, b) => a.score - b.score);
      const result = [];
      while (pairs.length && result.length < count) {
        const { title, bot } = pairs[0];
        result.push({ id: title.id, name: title.name, text: title.text(bot), key: bot.key });
        for (let i = pairs.length - 1; i >= 0; i--) if (pairs[i].title === title || pairs[i].bot === bot) pairs.splice(i, 1);
      }
      // Hat noch niemand etwas vorzuweisen, zum Beispiel nach einem frühen Sprung ins Finale, gibt es für alle dasselbe.
      if (!result.length) return bots.slice(0, count).map(({ key }) => ({ id: 'dabei', name: 'Gut dabei', text: 'hat mitgemacht und Neues ausprobiert', key }));
      // Die Reihenfolge am Beamer soll nichts über die Stärke verraten.
      return result.map(prize => ({ prize, roll: random() })).sort((a, b) => a.roll - b.roll).map(x => x.prize);
    }

    return { total, award };
  }

  return { create, number, once };
})();
