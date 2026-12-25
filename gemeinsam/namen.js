/*
 * Fantasienamen für einzelne Geräte, damit niemand seinen eigenen Namen eintippen muss:
 * „Otter“ in der Kritzelpost, „Turbo-Otter“ für die Roboter.
 */
window.Namen = (function () {
  'use strict';

  const ANIMALS = ('Otter Dachs Fuchs Igel Biber Luchs Marder Hase Reh Elch Robbe Pinguin Möwe Eule Falke Specht Storch Kranich Rabe Frosch '
    + 'Molch Hecht Krebs Qualle Biene Hummel Käfer Libelle Schnecke Kamel Lama Panda Koala Zebra Giraffe Nashorn Faultier Waschbär Hamster '
    + 'Ziege Gans Pfau Papagei Delfin Seepferd Krake Gecko Leguan Tukan Kolibri Flamingo Erdmännchen Alpaka Büffel Tiger Leopard Gepard '
    + 'Gorilla Schwan Uhu').split(' ');
  const POWERS = 'Turbo Mega Blitz Rumpel Zappel Donner Glitzer Raketen Wirbel Stahl Funken Konfetti Hyper Knatter Schrauben Neon Gummi Magnet'.split(' ');

  const pick = list => list[Math.floor(Math.random() * list.length)];

  // Ein Tier, das noch nicht vergeben ist
  function animal(taken = []) {
    const free = ANIMALS.filter(name => !taken.includes(name));
    return pick(free.length ? free : ANIMALS);
  }

  // Jedes Tier nur einmal, solange es reicht: „Turbo-Otter“ und „Mega-Otter“ wären leicht zu verwechseln.
  function robot(taken = []) {
    const animals = taken.map(name => name.split('-').pop());
    return `${pick(POWERS)}-${animal(animals)}`;
  }

  return { ANIMALS, animal, robot };
})();
