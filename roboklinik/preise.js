/* Titel für die Roboter-Klinik, verteilt von gemeinsam/preise.js. bot.stars: geheilte Patienten mit Sternen */
window.KlinikPreise = (function () {
  'use strict';

  const healed = ({ stars = {} }, ward) => Patienten.PATIENTS.filter(p => (!ward || p.ward === ward) && stars[p.id]).length;
  const doctor = (id, name, ward, what) => ({ id, name, value: b => healed(b, ward) || null, text: b => `${healed(b, ward) === 1 ? what[0] : `${healed(b, ward)} ${what[1]}`} geheilt` });
  const gentle = ({ stars = {} }) => Object.values(stars).filter(n => n === 3).length;

  const TITLES = [
    { id: 'auge', name: 'Adlerauge', value: b => b.sum.right || null, text: b => (b.sum.right === 1 ? 'im Konsil den kranken Baustein erkannt' : `im Konsil ${b.sum.right} kranke Bausteine erkannt`) },
    { id: 'denker', name: 'Guter Ratgeber', value: b => (b.sum.asked && b.sum.voted === b.sum.asked ? 1 : null), text: () => 'bei jedem schweren Fall mitgedacht' },
    { id: 'schicht', name: 'Nachtschicht', value: b => (healed(b) >= 2 ? healed(b) : null), text: b => `schon ${healed(b)} Patienten geheilt` },
    { id: 'sanft', name: 'Sanfte Hände', value: b => gentle(b) || null, text: b => `${gentle(b) === 1 ? 'einen Patienten' : `${gentle(b)} Patienten`} mit dem kleinsten Eingriff geheilt` },
    doctor('kunst', 'Zeichendoktor', 'kunst', ['einen Zeichenroboter', 'Zeichenroboter']),
    doctor('tanz', 'Tanzdoktor', 'disko', ['einen Tanzroboter', 'Tanzroboter']),
    doctor('linie', 'Liniendoktor', 'linie', ['einen Linienflitzer', 'Linienflitzer']),
    doctor('sumo', 'Sumodoktor', 'sumo', ['einen Sumoroboter', 'Sumoroboter']),
    { id: 'hilfe', name: 'Erste Hilfe', value: b => b.sum.swapped || null, text: () => 'beim Tausch einen fremden Patienten geheilt' },
    { id: 'labor', name: 'Virenlabor', value: b => (b.size ? b.size : null), text: () => 'einen eigenen Patienten für die Klinik gebaut' },
    { id: 'mutig', name: 'Forschergeist', value: b => (b.changes >= 3 ? b.changes : null), text: b => `${b.changes} Behandlungen ausprobiert` }
  ];

  return Preise.create({ titles: TITLES, fields: ['asked', 'voted', 'right', 'swapped'] });
})();
