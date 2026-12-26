/* Titel für die Roboter-Disko, verteilt von gemeinsam/preise.js. bot.sum: Werte aus Tanz.tally */
window.DiskoPreise = (function () {
  'use strict';

  const { once } = Preise;
  const best = (field, least) => bot => (bot.sum[field] >= least ? bot.sum[field] : null);

  const TITLES = [
    { id: 'wirbel', name: 'Wirbelwind', value: best('moves', 40), text: b => `${b.sum.moves} Schritte getanzt` },
    { id: 'bunt', name: 'Alleskönner', value: best('kinds', 5), text: b => `${b.sum.kinds} verschiedene Schritte gezeigt` },
    { id: 'feder', name: 'Sprungfeder', value: best('jumps', 3), text: b => `${once(b.sum.jumps, 'einmal', '-mal')} abgehoben` },
    { id: 'takt', name: 'Taktgefühl', value: best('onBeat', 3), text: b => `${once(b.sum.onBeat, 'einmal', '-mal')} genau auf die Vier geklatscht` },
    { id: 'applaus', name: 'Applausmaschine', value: best('claps', 4), text: b => `${once(b.sum.claps, 'einmal', '-mal')} geklatscht` },
    { id: 'kreisel', name: 'Pirouette', value: best('turns', 3), text: b => `${once(b.sum.turns, 'eine', '')} Drehungen, ohne dass ihm schwindlig wurde` },
    { id: 'wandern', name: 'Tanzbodenwanderer', value: best('steps', 8), text: b => `${b.sum.steps} Schritte zur Seite` },
    { id: 'arme', name: 'Armakrobat', value: best('arms', 4), text: b => `${b.sum.arms}-mal die Arme geschwungen` },
    { id: 'knie', name: 'Hüftschwung', value: best('low', 4), text: b => `${b.sum.low}-mal gewackelt oder in die Knie gegangen` },
    { id: 'blitz', name: 'Doppeltes Tempo', value: best('fast', 8), text: b => `${b.sum.fast} blitzschnelle Schritte` },
    { id: 'figur', name: 'Choreografie', value: best('figures', 4), text: b => `${b.sum.figures}-mal eine eigene Figur getanzt` },
    { id: 'kurz', name: 'Kurz und gut', value: b => (b.size > 1 && b.sum.kinds >= 3 ? b.sum.kinds / b.size : null), text: b => `ein ganzer Tanz aus nur ${b.size} Bausteinen` },
    { id: 'mutig', name: 'Neugierig', value: b => (b.changes >= 4 ? b.changes : null), text: b => `${b.changes} Ideen am Tanz ausprobiert` }
  ];

  return Preise.create({ titles: TITLES, fields: ['moves', 'jumps', 'claps', 'turns', 'steps', 'arms', 'low', 'onBeat', 'fast', 'figures'], most: ['kinds'] });
})();
