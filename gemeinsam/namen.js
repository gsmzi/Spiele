/*
 * Fantasienamen, damit niemand den eigenen Namen eintippen oder lange einen erfinden muss:
 * „Otter“ in der Kritzelpost, „Turbo-Otter“ für die Roboter, „Wackeldackel“ für die Teams.
 */
window.Namen = (function () {
  'use strict';

  const ANIMALS = ('Otter Dachs Fuchs Igel Biber Luchs Marder Hase Reh Elch Robbe Pinguin Möwe Eule Falke Specht Storch Kranich Rabe Frosch '
    + 'Molch Hecht Krebs Qualle Biene Hummel Käfer Libelle Schnecke Kamel Lama Panda Koala Zebra Giraffe Nashorn Faultier Waschbär Hamster '
    + 'Ziege Gans Pfau Papagei Delfin Seepferd Krake Gecko Leguan Tukan Kolibri Flamingo Erdmännchen Alpaka Büffel Tiger Leopard Gepard '
    + 'Gorilla Schwan Uhu').split(' ');
  const POWERS = 'Turbo Mega Blitz Rumpel Zappel Donner Glitzer Raketen Wirbel Stahl Funken Konfetti Hyper Knatter Schrauben Neon Gummi Magnet'.split(' ');

  // Ein Wort ist aus der letzten Reihe schnell gelesen und leicht gerufen. Immer Einzahl, damit „… gewinnt!“ passt,
  // und höchstens 13 Buchstaben, damit bei sechs Teams jeder Name in eine Zeile der Punktetafel passt.
  // Nichts, worüber sich ein Team ärgern könnte.
  const TEAMS = ('Hokuspokus Simsalabim Abrakadabra Ratzfatz Ruckzuck Rambazamba Remmidemmi Halligalli Kuddelmuddel Tohuwabohu Papperlapapp '
    + 'Larifari Firlefanz Krimskrams Mumpitz Kokolores Klimbim Brimborium Tamtam Heckmeck Schabernack Potzblitz Sapperlot Manometer '
    + 'Trallala Mischmasch Wirrwarr Zickzack Donnerwetter Pustekuchen Pillepalle Wischiwaschi Tausendsassa Pfiffikus Luftikus '
    + 'Schlaumeier Naseweis Frechdachs Glückspilz Spaßvogel Partylöwe Wirbelwind Sausewind Überflieger Alleskönner Springinsfeld '
    + 'Rasselbande Wackelpudding Pumpernickel Kichererbse Radieschen Kohlrabi Gurkensalat Spiegelei Rührei Frühstücksei Knäckebrot '
    + 'Zimtschnecke Zuckerwatte Kaugummi Glückskeks Brezel Käsekuchen Apfelstrudel Popcorn Dosenravioli Butterkeks Götterspeise '
    + 'Nudelsalat Kartoffelbrei Rosenkohl Zwieback Fischstäbchen Gummibärchen Nachtisch Schlagsahne Wackeldackel Quietscheente '
    + 'Murmeltier Faultier Ameisenbär Kampfdackel Goldhamster Erdmännchen Knallfrosch Froschkönig Seepferdchen Waschbär Turboschnecke '
    + 'Grashüpfer Glühwürmchen Stubentiger Einhorn Yeti Kaulquappe Drahtesel Wühlmaus Zaunkönig Marienkäfer Steckenpferd '
    + 'Schaukelpferd Purzelbaum Gänsehaut Geistesblitz Bauchgefühl Ohrwurm Feierabend Wunderkerze Konfetti Luftschloss Schluckauf '
    + 'Hitzefrei Lachanfall Seifenblase Gummistiefel Pudelmütze Ringelsocke Kopfkino Achterbahn Eselsbrücke Geheimtipp Blitzidee '
    + 'Hängematte Volltreffer Flohzirkus Bärenhunger Löwenzahn Eselsohr Hühnerstall Poltergeist Dosenöffner Kochlöffel Schneebesen '
    + 'Nudelholz Blumentopf Kuckucksuhr Dudelsack Blockflöte Luftgitarre Discokugel Ententanz Polonaise Wundertüte Sofakissen '
    + 'Bademantel Latzhose Hausschuh Luftballon Mondlandung Raketenstart Sackhüpfen Eierlauf Topfschlagen Seemannsgarn Zungenbrecher '
    + 'Knalleffekt Paukenschlag Rückenwind Sternschnuppe Flaschenpost Zaubertrank Schnurrbart Wattebausch Flummi Dreirad Bollerwagen '
    + 'Tretboot Gummiboot Seifenkiste Rasenmäher Staubsauger Waffeleisen Teekessel Lampenfieber Wärmflasche Rappelkiste Kuscheldecke').split(' ');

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

  // Beim Weiterwürfeln kommt jeder Name nur einmal, bis alle dran waren.
  let fresh = TEAMS;
  function team(taken = []) {
    const isFree = name => !taken.includes(name);
    fresh = fresh.filter(isFree);
    if (!fresh.length) fresh = TEAMS.filter(isFree);
    const name = pick(fresh);
    fresh = fresh.filter(other => other !== name);
    return name;
  }

  return { ANIMALS, TEAMS, animal, robot, team };
})();
