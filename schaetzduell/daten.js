/*
 * Fragen für das „Schätz-Duell“.
 *
 * Themen mit "compare" liefern beides: Schätzfragen und Paare für „Mehr oder weniger?“.
 *   items: [Name auf der Karte, Text für die Lücke {} in der Frage, Zahl, Quelle, Zusatz, Prüfzahl]
 * Themen ohne "compare" haben nur einzelne Schätzfragen:
 *   items: { question, value, unit, source, note, check }
 * Zusatz (note) erscheint bei der Auflösung. Die Prüfzahl (check) ist nur nötig, wenn die
 * Zahl in der Quelle anders dasteht, z. B. 1,4 (Millionen) statt 1400000. Beide sind freiwillig.
 *
 * "source" ist der Titel des deutschen Wikipedia-Artikels, außer das Thema nennt eine eigene Quelle.
 * Nach jeder Änderung prüfen: node werkzeuge/schaetzdaten-pruefen.mjs
 */
window.SCHAETZDUELL_DATEN = [
  {
    id: 'bauwerke', name: 'Bauwerke', unit: 'm',
    question: 'Wie hoch ist {}?', compare: 'Höher oder niedriger?', more: 'Höher', less: 'Niedriger',
    items: [
      ['Eiffelturm', 'der Eiffelturm', 330, 'Eiffelturm', 'mit Antenne'],
      ['Kölner Dom', 'der Kölner Dom', 157, 'Kölner Dom'],
      ['Ulmer Münster', 'das Ulmer Münster', 161.5, 'Ulmer Münster'],
      ['Burj Khalifa', 'der Burj Khalifa in Dubai', 828, 'Burj Khalifa'],
      ['Big Ben', 'der Turm von Big Ben in London', 96, 'Elizabeth Tower'],
      ['Berliner Fernsehturm', 'der Berliner Fernsehturm', 368, 'Berliner Fernsehturm'],
      ['Stuttgarter Fernsehturm', 'der Stuttgarter Fernsehturm', 217, 'Fernsehturm Stuttgart'],
      ['Brandenburger Tor', 'das Brandenburger Tor', 26, 'Brandenburger Tor'],
      ['Kolosseum', 'das Kolosseum in Rom', 48, 'Kolosseum'],
      ['Olympiaturm München', 'der Olympiaturm in München', 291, 'Olympiaturm'],
      ['Shanghai Tower', 'der Shanghai Tower', 632, 'Shanghai Tower'],
      ['Testturm Rottweil', 'der Aufzug-Testturm in Rottweil', 246, 'TK-Elevator-Testturm'],
      ['Freiheitsstatue', 'die Freiheitsstatue mit Sockel', 93, 'Freiheitsstatue', 'mit Sockel'],
      ['Empire State Building', 'das Empire State Building bis zur Antennenspitze', 443, 'Empire State Building', 'mit Antenne'],
      ['Kochertalbrücke', 'die Kochertalbrücke', 185, 'Kochertalbrücke', 'über dem Talgrund']
    ]
  },
  {
    id: 'berge', name: 'Berge', unit: 'm',
    question: 'Wie hoch ist {}?', compare: 'Höher oder niedriger?', more: 'Höher', less: 'Niedriger',
    items: [
      ['Mount Everest', 'der Mount Everest', 8849, 'Mount Everest', 'genau 8.848,86 m'],
      ['Zugspitze', 'die Zugspitze', 2962, 'Zugspitze'],
      ['Mont Blanc', 'der Mont Blanc', 4806, 'Mont Blanc', 'Messung von 2023'],
      ['Kilimandscharo', 'der Kilimandscharo', 5895, 'Kilimandscharo'],
      ['Matterhorn', 'das Matterhorn', 4478, 'Matterhorn'],
      ['Feldberg im Schwarzwald', 'der Feldberg im Schwarzwald', 1493, 'Feldberg (Berg im Schwarzwald)'],
      ['Brocken', 'der Brocken im Harz', 1141, 'Brocken'],
      ['Fuji', 'der Fuji in Japan', 3776, 'Fuji (Vulkan)'],
      ['Großglockner', 'der Großglockner', 3798, 'Großglockner'],
      ['Vesuv', 'der Vesuv', 1281, 'Vesuv'],
      ['K2', 'der K2', 8611, 'K2'],
      ['Denali', 'der Denali in Alaska', 6190, 'Denali'],
      ['Watzmann', 'der Watzmann', 2713, 'Watzmann'],
      ['Uluru', 'der Uluru in Australien', 863, 'Uluṟu'],
      ['Teide', 'der Teide auf Teneriffa', 3715, 'Teide']
    ]
  },
  {
    id: 'fluesse', name: 'Flüsse', unit: 'km',
    question: 'Wie lang ist {}?', compare: 'Länger oder kürzer?', more: 'Länger', less: 'Kürzer',
    items: [
      ['Rhein', 'der Rhein', 1233, 'Rhein'],
      ['Donau', 'die Donau', 2857, 'Donau'],
      ['Elbe', 'die Elbe', 1094, 'Elbe'],
      ['Neckar', 'der Neckar', 362, 'Neckar'],
      ['Main', 'der Main', 527, 'Main'],
      ['Weser', 'die Weser', 451, 'Weser'],
      ['Themse', 'die Themse', 346, 'Themse'],
      ['Seine', 'die Seine', 777, 'Seine'],
      ['Wolga', 'die Wolga', 3530, 'Wolga'],
      ['Mosel', 'die Mosel', 544, 'Mosel'],
      ['Kocher', 'der Kocher', 169, 'Kocher (Fluss)'],
      ['Tiber', 'der Tiber', 405, 'Tiber'],
      ['Tauber', 'die Tauber', 129, 'Tauber']
    ]
  },
  {
    id: 'flaechen', name: 'Länder: Fläche', unit: 'km²', source: 'Weltbank, Stand 2022',
    question: 'Wie groß ist die Fläche von {}?', compare: 'Größer oder kleiner?', more: 'Größer', less: 'Kleiner',
    items: [
      ['Deutschland', 'Deutschland', 357600, 'DEU'],
      ['Österreich', 'Österreich', 83879, 'AUT'],
      ['Schweiz', 'der Schweiz', 41291, 'CHE'],
      ['Italien', 'Italien', 302070, 'ITA'],
      ['Spanien', 'Spanien', 505978, 'ESP'],
      ['Polen', 'Polen', 312720, 'POL'],
      ['Island', 'Island', 103000, 'ISL'],
      ['Norwegen', 'Norwegen', 624500, 'NOR'],
      ['Griechenland', 'Griechenland', 131960, 'GRC'],
      ['Luxemburg', 'Luxemburg', 2590, 'LUX'],
      ['Türkei', 'der Türkei', 785350, 'TUR'],
      ['Ägypten', 'Ägypten', 1001450, 'EGY'],
      ['Japan', 'Japan', 377969, 'JPN'],
      ['Indien', 'Indien', 3287260, 'IND'],
      ['Australien', 'Australien', 7741220, 'AUS'],
      ['Brasilien', 'Brasilien', 8510420, 'BRA']
    ]
  },
  {
    id: 'einwohner', name: 'Länder: Einwohner', unit: 'Mio. Menschen', source: 'Weltbank, Stand 2024',
    question: 'Wie viele Millionen Menschen leben in {}?', compare: 'Mehr oder weniger Einwohner?', more: 'Mehr', less: 'Weniger',
    items: [
      ['Deutschland', 'Deutschland', 83.5, 'DEU'],
      ['Österreich', 'Österreich', 9.2, 'AUT'],
      ['Frankreich', 'Frankreich', 68.8, 'FRA'],
      ['Italien', 'Italien', 59, 'ITA'],
      ['Spanien', 'Spanien', 48.9, 'ESP'],
      ['Polen', 'Polen', 36.6, 'POL'],
      ['Niederlande', 'den Niederlanden', 18, 'NLD'],
      ['Griechenland', 'Griechenland', 10.4, 'GRC'],
      ['Norwegen', 'Norwegen', 5.6, 'NOR'],
      ['Türkei', 'der Türkei', 85.5, 'TUR'],
      ['Ägypten', 'Ägypten', 116.5, 'EGY'],
      ['Nigeria', 'Nigeria', 232.7, 'NGA'],
      ['Indien', 'Indien', 1451, 'IND'],
      ['Japan', 'Japan', 124, 'JPN'],
      ['Australien', 'Australien', 27.2, 'AUS'],
      ['USA', 'den USA', 340, 'USA'],
      ['Kanada', 'Kanada', 41.3, 'CAN'],
      ['Brasilien', 'Brasilien', 212, 'BRA']
    ]
  },
  {
    id: 'weltall', name: 'Weltall', unit: 'km',
    question: 'Welchen Durchmesser hat {}?', compare: 'Größerer oder kleinerer Durchmesser?', more: 'Größer', less: 'Kleiner',
    items: [
      ['Mond', 'der Mond', 3475, 'Mond'],
      ['Merkur', 'der Merkur', 4880, 'Merkur (Planet)'],
      ['Venus', 'die Venus', 12104, 'Venus (Planet)'],
      ['Erde', 'die Erde am Äquator', 12756, 'Erde'],
      ['Mars', 'der Mars am Äquator', 6792, 'Mars (Planet)'],
      ['Jupiter', 'der Jupiter am Äquator', 142976, 'Jupiter (Planet)'],
      ['Saturn', 'der Saturn am Äquator', 120536, 'Saturn (Planet)'],
      ['Uranus', 'der Uranus am Äquator', 51118, 'Uranus (Planet)'],
      ['Neptun', 'der Neptun am Äquator', 49528, 'Neptun (Planet)'],
      ['Pluto', 'der Zwergplanet Pluto', 2374, 'Pluto'],
      ['Sonne', 'die Sonne', 1400000, 'Sonne', 'gerundet', 1.4]
    ]
  },
  {
    id: 'jahre', name: 'Jahreszahlen', unit: '', year: true,
    question: '{}', compare: 'Früher oder später?', more: 'Später', less: 'Früher',
    items: [
      ['Fax-Patent von Alexander Bain', 'In welchem Jahr ließ Alexander Bain den Vorläufer des Faxgeräts patentieren?', 1843, 'Alexander Bain (Uhrmacher)'],
      ['Telefon-Patent von Bell', 'In welchem Jahr bekam Alexander Graham Bell sein Patent auf das Telefon?', 1876, 'Alexander Graham Bell'],
      ['Erste Fahrt mit dem Laufrad', 'In welchem Jahr fuhr Karl Drais zum ersten Mal mit seinem Laufrad?', 1817, 'Karl Drais'],
      ['Erstes Benz-Auto', 'In welchem Jahr meldete Carl Benz sein Auto zum Patent an?', 1886, 'Benz Patent-Motorwagen Nummer 1'],
      ['Patent auf Blue Jeans', 'In welchem Jahr wurden Hosen mit Nieten, die Blue Jeans, patentiert?', 1873, 'Jeans'],
      ['Untergang der Titanic', 'In welchem Jahr ging die Titanic unter?', 1912, 'Titanic (Schiff)'],
      ['Entdeckung des Penicillins', 'In welchem Jahr entdeckte Alexander Fleming das Penicillin?', 1928, 'Alexander Fleming'],
      ['Erste Mondlandung', 'In welchem Jahr betrat der erste Mensch den Mond?', 1969, 'Apollo 11'],
      ['Fall der Berliner Mauer', 'In welchem Jahr fiel die Berliner Mauer?', 1989, 'Berliner Mauer'],
      ['Gummibärchen', 'In welchem Jahr erfand Hans Riegel den Tanzbären, den Vorläufer der Goldbären?', 1922, 'Haribo'],
      ['Patent auf den Lego-Stein', 'In welchem Jahr wurde der heutige Lego-Stein zum Patent angemeldet?', 1958, 'Lego'],
      ['Erste Barbie', 'In welchem Jahr kam die erste Barbie auf den Markt?', 1959, 'Barbie'],
      ['Tetris', 'In welchem Jahr programmierte Alexei Paschitnow das Spiel Tetris?', 1984, 'Tetris'],
      ['Erste SMS', 'In welchem Jahr wurde die erste SMS verschickt?', 1992, 'Short Message Service'],
      ['YouTube', 'In welchem Jahr wurde YouTube gegründet?', 2005, 'YouTube'],
      ['Wikipedia', 'In welchem Jahr ging die Wikipedia online?', 2001, 'Wikipedia'],
      ['Erstes iPhone', 'In welchem Jahr kam das erste iPhone heraus?', 2007, 'iPhone (1. Generation)'],
      ['Euro als Bargeld', 'In welchem Jahr gab es zum ersten Mal Euro-Münzen und Euro-Scheine?', 2002, 'Euro'],
      ['Erste E-Mail', 'In welchem Jahr verschickte Ray Tomlinson die erste E-Mail zwischen zwei Rechnern?', 1971, 'Ray Tomlinson'],
      ['WhatsApp', 'In welchem Jahr wurde WhatsApp gegründet?', 2009, 'WhatsApp'],
      ['Eröffnung des Eiffelturms', 'In welchem Jahr wurde der Eiffelturm eröffnet?', 1889, 'Eiffelturm'],
      ['Erste deutsche Eisenbahn', 'In welchem Jahr fuhr die erste deutsche Dampfeisenbahn von Nürnberg nach Fürth?', 1835, 'Ludwigseisenbahn'],
      ['Frauenwahlrecht in Deutschland', 'In welchem Jahr wurde in Deutschland das Frauenwahlrecht eingeführt?', 1918, 'Frauenwahlrecht'],
      ['Grundgesetz', 'In welchem Jahr trat das Grundgesetz in Kraft?', 1949, 'Grundgesetz für die Bundesrepublik Deutschland'],
      ['Zauberwürfel', 'In welchem Jahr erfand Ernő Rubik den Zauberwürfel?', 1974, 'Zauberwürfel'],
      ['Patent auf Dynamit', 'In welchem Jahr ließ Alfred Nobel das Dynamit patentieren?', 1867, 'Dynamit'],
      ['Periodensystem von Mendelejew', 'In welchem Jahr veröffentlichte Dmitri Mendelejew sein Periodensystem?', 1869, 'Dmitri Iwanowitsch Mendelejew'],
      ['Entdeckung der Röntgenstrahlen', 'In welchem Jahr entdeckte Wilhelm Conrad Röntgen die Röntgenstrahlen?', 1895, 'Wilhelm Conrad Röntgen'],
      ['Minecraft', 'In welchem Jahr erschien die Vollversion von Minecraft?', 2011, 'Minecraft'],
      ['Erster Motorflug der Wrights', 'In welchem Jahr gelang den Brüdern Wright der erste Motorflug?', 1903, 'Brüder Wright'],
      ['Erstes Harry-Potter-Buch', 'In welchem Jahr erschien der erste Harry-Potter-Band auf Englisch?', 1997, 'Harry Potter und der Stein der Weisen'],
      ['Erste Fußball-WM', 'In welchem Jahr fand die erste Fußball-Weltmeisterschaft statt?', 1930, 'Fußball-Weltmeisterschaft 1930'],
      ['Erste Olympische Spiele der Neuzeit', 'In welchem Jahr fanden die ersten Olympischen Spiele der Neuzeit statt?', 1896, 'Olympische Sommerspiele 1896']
    ]
  },
  {
    id: 'schmelzpunkte', name: 'Schmelzpunkte', unit: '°C',
    question: 'Bei wie viel Grad Celsius schmilzt {}?', compare: 'Höherer oder niedrigerer Schmelzpunkt?', more: 'Höher', less: 'Niedriger',
    items: [
      ['Eisen', 'Eisen', 1538, 'Eisen'],
      ['Gold', 'Gold', 1064, 'Gold'],
      ['Silber', 'Silber', 962, 'Silber'],
      ['Kupfer', 'Kupfer', 1085, 'Kupfer'],
      ['Aluminium', 'Aluminium', 660, 'Aluminium'],
      ['Blei', 'Blei', 327, 'Blei'],
      ['Zinn', 'Zinn', 232, 'Zinn'],
      ['Zink', 'Zink', 420, 'Zink'],
      ['Wolfram', 'Wolfram', 3422, 'Wolfram'],
      ['Titan', 'Titan', 1668, 'Titan (Element)'],
      ['Platin', 'Platin', 1768, 'Platin'],
      ['Magnesium', 'Magnesium', 650, 'Magnesium'],
      ['Gallium', 'Gallium', 29.8, 'Gallium'],
      ['Natrium', 'Natrium', 97.8, 'Natrium'],
      ['Kochsalz', 'Kochsalz', 801, 'Natriumchlorid']
    ]
  },
  {
    id: 'kurios', name: 'Verblüffendes',
    items: [
      { question: 'Wie viele Stufen führen im Ulmer Münster nach oben?', value: 768, unit: 'Stufen', source: 'Ulmer Münster' },
      { question: 'Wie viele Stufen führen im Kölner Dom auf den Südturm?', value: 533, unit: 'Stufen', source: 'Kölner Dom' },
      { question: 'Wie viele Stufen hat der Eiffelturm bis zur Spitze?', value: 1665, unit: 'Stufen', source: 'Eiffelturm' },
      { question: 'Wie viele chemische Elemente stehen im Periodensystem?', value: 118, unit: 'Elemente', source: 'Periodensystem' },
      { question: 'Wie tief ist der Bodensee an seiner tiefsten Stelle?', value: 251, unit: 'm', source: 'Bodensee' },
      { question: 'Wie viele Kilometer ist der Mond im Mittel von der Erde entfernt?', value: 384400, unit: 'km', source: 'Mond' },
      { question: 'Wie lang ist der Äquator?', value: 40075, unit: 'km', source: 'Äquator' },
      { question: 'Wie viele Meter groß war Robert Wadlow, der größte Mensch, der je gemessen wurde?', value: 2.72, unit: 'm', source: 'Robert Wadlow' },
      { question: 'Wie viele Jahre alt wurde Jeanne Calment, der älteste Mensch der Welt?', value: 122, unit: 'Jahre', source: 'Jeanne Calment' },
      { question: 'Wie schnell war Usain Bolt bei seinem 100-Meter-Weltrekord in der Spitze?', value: 44.7, unit: 'km/h', source: 'Usain Bolt' },
      { question: 'Wie viele Tage braucht der Merkur für eine Runde um die Sonne?', value: 88, unit: 'Tage', source: 'Merkur (Planet)' },
      { question: 'Wie viele Jahre braucht der Neptun für eine Runde um die Sonne?', value: 165, unit: 'Jahre', source: 'Neptun (Planet)' },
      { question: 'Wie viele Mitgliedstaaten haben die Vereinten Nationen?', value: 193, unit: 'Staaten', source: 'Vereinte Nationen' },
      { question: 'Wie viele Kilometer lang ist der Gotthard-Basistunnel?', value: 57, unit: 'km', source: 'Gotthard-Basistunnel' },
      { question: 'Wie lang war die Titanic?', value: 269, unit: 'm', source: 'Titanic (Schiff)' },
      { question: 'Wie viele Kilometer lang ist die Chinesische Mauer mit allen Abschnitten?', value: 21196, unit: 'km', source: 'Chinesische Mauer' },
      { question: 'Wie viele Minuten braucht die Raumstation ISS für eine Runde um die Erde?', value: 93, unit: 'Minuten', source: 'Internationale Raumstation' },
      { question: 'Wie viele Tasten hat ein normales Klavier?', value: 88, unit: 'Tasten', source: 'Klavier' },
      { question: 'Wie viele Gemeinden gibt es in Baden-Württemberg?', value: 1101, unit: 'Gemeinden', source: 'Baden-Württemberg' },
      { question: 'Wie viele Sitze hat der Deutsche Bundestag seit der Wahl 2025?', value: 630, unit: 'Sitze', source: 'Deutscher Bundestag' },
      { question: 'Wie heiß ist die Oberfläche der Sonne?', value: 5500, unit: '°C', source: 'Sonne' },
      { question: 'Wie viele Kilometer legt das Licht in einer Sekunde zurück?', value: 299792, unit: 'km', source: 'Lichtgeschwindigkeit', check: 299792458 },
      { question: 'Wie viele Meter legt der Schall in einer Sekunde zurück?', value: 343, unit: 'm', source: 'Schallgeschwindigkeit', note: 'in Luft bei 20 °C' }
    ]
  }
];
