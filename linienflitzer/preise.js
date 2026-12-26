/* Titel für den Linienflitzer, verteilt von gemeinsam/preise.js. bot.sum: Werte aus Flitzer.results */
window.FlitzerPreise = (function () {
  'use strict';

  const { number, once } = Preise;

  const TITLES = [
    { id: 'runde', name: 'Blitzrunde', value: b => (b.sum.pace > 0 ? b.sum.pace : null), text: b => `eine Runde mit ${number(b.sum.pace)} Zentimetern in der Sekunde` },
    { id: 'weit', name: 'Kilometerfresser', value: b => (b.sum.meters >= 20 ? b.sum.meters : null), text: b => `${number(b.sum.meters)} Meter gefahren` },
    { id: 'treu', name: 'Linientreu', value: b => (b.sum.meters >= 15 ? -b.sum.away / b.sum.time : null), text: b => `im Schnitt nur ${(b.sum.away / b.sum.time).toFixed(1).replace('.', ',')} Zentimeter neben der Mitte` },
    { id: 'ruhig', name: 'Ruhige Hand', value: b => (b.sum.meters >= 15 ? -b.sum.turns / b.sum.meters : null), text: b => `${number(b.sum.meters)} Meter und nur ${once(b.sum.turns, 'einmal', '-mal')} umgelenkt` },
    { id: 'zickzack', name: 'Zickzack-Künstler', value: b => (b.sum.turns >= 40 ? b.sum.turns : null), text: b => `${b.sum.turns}-mal zwischen links und rechts gewechselt` },
    { id: 'nase', name: 'Spürnase', value: b => (b.sum.found >= 2 ? b.sum.found : null), text: b => `${once(b.sum.found, 'einmal', '-mal')} die Linie verloren und selbst wiedergefunden` },
    { id: 'spitze', name: 'Raketenantrieb', value: b => (b.sum.top >= 60 ? b.sum.top : null), text: b => `Spitze: ${number(b.sum.top)} Zentimeter in der Sekunde` },
    { id: 'sicher', name: 'Sicher unterwegs', value: b => (b.sum.tows === 0 && b.sum.laps >= 1 ? b.sum.meters : null), text: b => `${number(b.sum.meters)} Meter ganz ohne Abschleppwagen` },
    { id: 'besser', name: 'Im Aufwind', value: b => (b.last && b.last.pace && b.sum.pace > b.last.pace * 1.04 ? b.sum.pace / b.last.pace : null), text: b => `${number((b.sum.pace / b.last.pace - 1) * 100)} Prozent schneller als beim letzten Rennen` },
    { id: 'kurz', name: 'Kurz und gut', value: b => (b.sum.laps >= 1 && b.size <= 9 ? 1 / b.size : null), text: b => `mit nur ${b.size} Bausteinen durchs Rennen` },
    { id: 'mutig', name: 'Schraubertalent', value: b => (b.changes >= 4 ? b.changes : null), text: b => `${b.changes} Einstellungen ausprobiert` }
  ];

  return Preise.create({ titles: TITLES, fields: ['meters', 'laps', 'away', 'time', 'turns', 'found', 'tows'], most: ['pace', 'top'] });
})();
