/* Titel für den Zeichenroboter, verteilt von gemeinsam/preise.js. bot.sum: Werte aus Kunst.results */
window.KunstPreise = (function () {
  'use strict';

  const { number, once } = Preise;
  const meters = way => (way / 1000).toFixed(1).replace('.', ',');       // Ein Schritt ist ein Millimeter.
  const best = (field, least) => b => (b.sum[field] >= least ? b.sum[field] : null);

  const TITLES = [
    { id: 'lang', name: 'Endlosstift', value: best('way', 400), text: b => `${meters(b.sum.way)} Meter Strich in einem Bild` },
    { id: 'bunt', name: 'Farbenrausch', value: best('pens', 2), text: b => `${b.sum.pens} Farben in einem Bild` },
    { id: 'schleife', name: 'Schleifenprofi', value: b => (b.sum.depth >= 2 ? b.sum.depth * 100 + b.sum.calls : null), text: b => `Schleifen in Schleifen, ${b.sum.depth} Ebenen tief` },
    { id: 'wenig', name: 'Viel aus wenig', value: b => (b.sum.strokes >= 8 && b.size ? b.sum.strokes / b.size : null), text: b => `${number(b.sum.strokes)} Striche aus nur ${b.size} Bausteinen` },
    { id: 'bogen', name: 'Kurvenkünstler', value: best('arcs', 2), text: b => `${once(b.sum.arcs, 'ein Bogen', ' Bögen')} mit Schwung` },
    { id: 'rund', name: 'Drehwurm', value: best('turns', 2), text: b => `${number(b.sum.turns)}-mal ganz herum gedreht` },
    { id: 'mandala', name: 'Mandala-Meister', value: b => (b.sum.arms >= 3 ? b.sum.arms * 10 + Math.min(9, b.sum.strokes / 10) : null), text: b => `${b.sum.arms} Arme zeichnen gleichzeitig` },
    { id: 'zu', name: 'Punktlandung', value: b => (b.sum.closed && b.sum.strokes >= 4 ? b.sum.strokes : null), text: () => 'endet genau da, wo es begonnen hat' },
    { id: 'dick', name: 'Dicker Strich', value: best('thick', 200), text: b => `${meters(b.sum.thick)} Meter mit dickem Stift` },
    { id: 'klar', name: 'Klare Linie', value: b => (b.sum.strokes >= 3 && b.sum.strokes <= 14 ? 20 - b.sum.strokes : null), text: b => `mit nur ${b.sum.strokes} Strichen auf den Punkt gebracht` },
    { id: 'gross', name: 'Großformat', value: best('reach', 90), text: b => `ein Bild von ${number(b.sum.reach / 5)} Zentimetern Breite` },
    { id: 'bau', name: 'Baumeister', value: b => (b.size >= 8 ? b.size : null), text: b => `aus ${b.size} Bausteinen zusammengesetzt` },
    { id: 'mutig', name: 'Ideenreich', value: b => (b.changes >= 4 ? b.changes : null), text: b => `${b.changes} Einfälle ausprobiert` }
  ];

  return Preise.create({ titles: TITLES, fields: [], most: ['way', 'pens', 'depth', 'calls', 'strokes', 'arcs', 'turns', 'arms', 'closed', 'thick', 'reach'] });
})();
