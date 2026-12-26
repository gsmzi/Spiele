/* Titel für „Robo-Sumo“, verteilt von gemeinsam/preise.js */
window.SumoPreise = (function () {
  'use strict';

  const { number, once } = Preise;

  // bot.sum: Werte aus allen Kämpfen, bot.last: vom vorigen Mal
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

  return Preise.create({ titles: TITLES, fields: ['inside', 'pushes', 'falls', 'way', 'spin', 'bumps', 'hits'], most: ['best'], always: ['aufsteiger', 'schieber'] });
})();
