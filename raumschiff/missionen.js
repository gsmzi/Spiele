/*
 * Missionen für „Raumschiff Wackelkontakt“.
 *
 * Schalter (Quatsch-Missionen), eine Zeile je Schalter:
 *   Keksantrieb | 0-4                 Stufen, Befehl: „Keksantrieb auf 3!“
 *   Anker | hoch, runter              Zustände, Befehl: „Anker hoch!“
 *   Alien | füttern!                  Taste, Befehl: „Alien füttern!“
 *   Knopf | = Großen Knopf drücken!   Taste, Befehl steht ganz da
 *   anchor | up, down | Pull the anchor {}!   eigener Wortlaut, {} ist der Zustand
 *
 * Paare (Wissens-Missionen), eine Zeile je Paar: Frage | Antwort
 * Die Frage steht als Befehl auf dem einen Handy, die Antwort als Taste auf einem anderen.
 * Jede Frage darf nur eine richtige Antwort haben, dieselbe Antwort darf zu mehreren Fragen passen.
 *
 * Nach Änderungen: node werkzeuge/missionen-pruefen.mjs
 */
(function () {
  'use strict';

  const SCHALTER = `
Keksantrieb | 0-4
Quantenbesen | 0-4
Sternenstaubsauger | 0-3
Gurkenpresse | 0-4
Wurmlochbohrer | 0-3
Kometenbremse | 0-4
Nebelmaschine | 0-3
Mondkäsehobel | 0-4
Turboföhn | 0-4
Krümelfilter | 0-3
Planetenschleuder | 0-4
Schwerkraftregler | 0-4
Pfannkuchenwender | 0-3
Raketenrülpser | 0-4
Sockenkatapult | 0-3
Galaxienmixer | 0-4
Plasmapudding | 0-3
Kaugummikanone | 0-4
Suppenkompass | 0-3
Blubberdüse | 0-4
Schnarchsensor | 0-3
Glitzerwerfer | 0-4
Hyperhupe | 0-3
Meteoritenwaage | 0-4
Kartoffelreaktor | 0-4
Nudelgenerator | 0-3
Seifenblasenofen | 0-4
Kometenkitzler | 0-3
Quarkverdichter | 0-4
Lichtjahrlupe | 0-3
Marsmelkmaschine | 0-4
Wackelpuddingradar | 0-3
Zeitzwirbler | 0-4
Popcornpumpe | 0-4
Fahrstuhl | Keller, Mitte, Dach
Ampel | rot, gelb, grün
Pizza | klein, mittel, riesig
Nudeln | roh, bissfest, matschig
Schiebetür | auf, halb, zu
Weltraumwetter | Sonne, Regen, Hagel
Schleimpumpe | aus, an
Tarnkappe | aus, an
Discokugel | aus, an
Weltraumradio | aus, an
Roboterkatze | aus, an
Geisterlicht | aus, an
Warnblinker | aus, an
Autopilot | aus, an
Kuschelmodus | aus, an
Heizkissen | aus, an
Ersatzmond | aus, an
Sockenalarm | aus, an
Echo | aus, an
Mikrowelle | aus, an
Springbrunnen | aus, an
Zahnradorchester | aus, an
Milchschäumer | aus, an
Regenbogen | aus, an
Kuckucksuhr | aus, an
Anker | hoch, runter
Mondfenster | auf, zu
Toaster | kalt, heiß
Sofakissen | weich, hart
Luftschleuse | auf, zu
Fahrwerk | rein, raus
Antenne | links, rechts
Bordkatze | rein, raus
Rolltreppe | hoch, runter
Kühlschrank | auf, zu
Bordmusik | laut, leise
Suppe | süß, salzig
Sitzlehne | vor, zurück
Tee | grün, schwarz
Lichterkette | rot, blau
Vorhang | auf, zu
Blinker | links, rechts
Zeitzone | gestern, morgen
Schwerkraft | oben, unten
Kapitänsmütze | auf, ab
Zugbrücke | hoch, runter
Hängematte | voll, leer
Notfall-Konfetti | zünden!
Alle Hupen | drücken!
Marmelade | nachfüllen!
Klospülung | ziehen!
Kapitän | wecken!
Alien | füttern!
Raumhamster | streicheln!
Schrauben | festziehen!
Sternschnuppe | einfangen!
Kaktus | gießen!
Funkgerät | schütteln!
Großer Knopf | = Großen Knopf drücken!
Ersatzpilot | = Ersatzpiloten aufblasen!
Scheiben | putzen!
Pinguin | begrüßen!
Kühlwasser | umrühren!
Sauerstoff | nachbestellen!
Schatzkarte | umdrehen!
Bordkuh | melken!
Wurmloch | stopfen!
Gong | schlagen!
Mond | anheulen!
Triebwerk | loben!
Luftmatratze | aufpumpen!
Teekanne | entkalken!
Logbuch | abstauben!
Satellit | = Satelliten grüßen!
Handtuch | auswringen!
Käsebrot | belegen!
Schneckenpost | abschicken!
Staubwolke | wegpusten!
Schuhkarton | öffnen!
`;

  const GADGETS = `
cookie engine | 0-4
quantum broom | 0-4
space vacuum | 0-3
cucumber press | 0-4
wormhole drill | 0-3
comet brake | 0-4
fog machine | 0-3
moon cheese slicer | 0-4
turbo dryer | 0-4
crumb filter | 0-3
planet launcher | 0-4
pancake flipper | 0-3
rocket burper | 0-4
sock catapult | 0-3
galaxy mixer | 0-4
bubble gum cannon | 0-4
soup compass | 0-3
snore sensor | 0-3
glitter thrower | 0-4
hyper horn | 0-3
potato reactor | 0-4
noodle generator | 0-3
bubble oven | 0-4
comet tickler | 0-3
gravity wheel | 0-4
jelly radar | 0-3
popcorn pump | 0-4
time twister | 0-4
elevator | up, down | Send the elevator {}!
traffic light | red, yellow, green | Turn the traffic light {}!
pizza | small, large, huge | Make the pizza {}!
sliding door | open, shut | Slide the door {}!
slime pump | off, on
invisible cloak | off, on
disco ball | off, on
space radio | off, on
robot cat | off, on
ghost light | off, on
autopilot | off, on
cuddle mode | off, on
spare moon | off, on
sock alarm | off, on
echo | off, on
microwave | off, on
fountain | off, on
rainbow | off, on
milk frother | off, on
anchor | up, down | Pull the anchor {}!
moon window | open, shut | Push the moon window {}!
toaster | cold, hot | Make the toaster {}!
cushions | soft, hard | Make the cushions {}!
antenna | left, right | Turn the antenna {}!
ship's cat | in, out | Let the ship's cat {}!
music | loud, quiet | Make the music {}!
soup | sweet, salty | Make the soup {}!
curtain | open, shut | Pull the curtain {}!
hammock | full, empty | Make the hammock {}!
gravity | up, down | Turn the gravity {}!
drawbridge | up, down | Pull the drawbridge {}!
emergency confetti | = Fire the emergency confetti!
all horns | = Press all horns!
jam | = Fill up the jam!
captain | = Wake up the captain!
alien | = Feed the alien!
space hamster | = Stroke the space hamster!
screws | = Tighten the screws!
shooting star | = Catch the shooting star!
cactus | = Water the cactus!
big button | = Push the big button!
spare pilot | = Blow up the spare pilot!
windows | = Clean the windows!
penguin | = Greet the penguin!
cooling water | = Stir the cooling water!
treasure map | = Flip the treasure map!
space cow | = Milk the space cow!
gong | = Hit the gong!
moon | = Howl at the moon!
engine | = Praise the engine!
air bed | = Pump up the air bed!
teapot | = Polish the teapot!
logbook | = Dust off the logbook!
satellite | = Wave at the satellite!
towel | = Wring out the towel!
sandwich | = Eat the sandwich!
snail mail | = Send the snail mail!
dust cloud | = Blow away the dust cloud!
shoebox | = Open the shoebox!
`;

  const ENGLISCH = `
Hund | dog
Katze | cat
Pferd | horse
Kuh | cow
Schwein | pig
Schaf | sheep
Huhn | chicken
Ente | duck
Maus | mouse
Vogel | bird
Fisch | fish
Schmetterling | butterfly
Biene | bee
Spinne | spider
Frosch | frog
Schlange | snake
Eichhörnchen | squirrel
Igel | hedgehog
Apfel | apple
Birne | pear
Erdbeere | strawberry
Kirsche | cherry
Zitrone | lemon
Kartoffel | potato
Zwiebel | onion
Gurke | cucumber
Möhre | carrot
Brot | bread
Käse | cheese
Ei | egg
Wasser | water
Salz | salt
Zucker | sugar
Haus | house
Dach | roof
Wand | wall
Fenster | window
Tür | door
Treppe | stairs
Küche | kitchen
Schlafzimmer | bedroom
Stuhl | chair
Tisch | table
Bett | bed
Spiegel | mirror
Schlüssel | key
Löffel | spoon
Gabel | fork
Messer | knife
Teller | plate
Tasse | cup
Schere | scissors
Regenschirm | umbrella
Koffer | suitcase
Schule | school
Bleistift | pencil
Brücke | bridge
Kirche | church
Krankenhaus | hospital
Flughafen | airport
Flugzeug | plane
Schiff | ship
Fahrrad | bicycle
Zug | train
Baum | tree
Blume | flower
Blatt | leaf
Fluss | river
Berg | mountain
Wüste | desert
Insel | island
Himmel | sky
Sonne | sun
Mond | moon
Stern | star
Wolke | cloud
Regen | rain
Schnee | snow
Blitz | lightning
Kopf | head
Auge | eye
Ohr | ear
Nase | nose
Mund | mouth
Zahn | tooth
Knie | knee
Fuß | foot
Herz | heart
Schulter | shoulder
gestern | yesterday
heute | today
morgen | tomorrow
immer | always
nie | never
manchmal | sometimes
oft | often
teuer | expensive
billig | cheap
schwierig | difficult
langsam | slow
laut | loud
leise | quiet
müde | tired
hungrig | hungry
traurig | sad
glücklich | happy
gefährlich | dangerous
schön | beautiful
hässlich | ugly
schmutzig | dirty
sauber | clean
kaufen | buy
verkaufen | sell
schwimmen | swim
fliegen | fly
schlafen | sleep
vergessen | forget
verstehen | understand
lernen | learn
schreiben | write
lesen | read
singen | sing
lachen | laugh
träumen | dream
`;

  const ELEMENTE = `
Wasserstoff | H
Helium | He
Lithium | Li
Beryllium | Be
Bor | B
Kohlenstoff | C
Stickstoff | N
Sauerstoff | O
Fluor | F
Neon | Ne
Natrium | Na
Magnesium | Mg
Aluminium | Al
Silicium | Si
Phosphor | P
Schwefel | S
Chlor | Cl
Argon | Ar
Kalium | K
Calcium | Ca
Titan | Ti
Chrom | Cr
Mangan | Mn
Eisen | Fe
Cobalt | Co
Nickel | Ni
Kupfer | Cu
Zink | Zn
Arsen | As
Brom | Br
Krypton | Kr
Silber | Ag
Cadmium | Cd
Zinn | Sn
Iod | I
Xenon | Xe
Barium | Ba
Wolfram | W
Platin | Pt
Gold | Au
Quecksilber | Hg
Blei | Pb
Radium | Ra
Uran | U
Plutonium | Pu
`;

  const FORMELN = `
Wasser | H₂O
Kohlenstoffdioxid | CO₂
Kohlenstoffmonoxid | CO
Ammoniak | NH₃
Methan | CH₄
Ethan | C₂H₆
Propan | C₃H₈
Butan | C₄H₁₀
Ethen | C₂H₄
Methanol | CH₃OH
Ethanol | C₂H₅OH
Essigsäure | CH₃COOH
Glucose | C₆H₁₂O₆
Natriumchlorid | NaCl
Chlorwasserstoff | HCl
Schwefelsäure | H₂SO₄
Salpetersäure | HNO₃
Phosphorsäure | H₃PO₄
Kohlensäure | H₂CO₃
Natriumhydroxid | NaOH
Kaliumhydroxid | KOH
Calciumhydroxid | Ca(OH)₂
Calciumcarbonat | CaCO₃
Calciumoxid | CaO
Magnesiumoxid | MgO
Eisen(III)-oxid | Fe₂O₃
Schwefeldioxid | SO₂
Stickstoffdioxid | NO₂
Wasserstoffperoxid | H₂O₂
Ozon | O₃
Kupfer(II)-sulfat | CuSO₄
Silbernitrat | AgNO₃
Natriumhydrogencarbonat | NaHCO₃
Ammoniumchlorid | NH₄Cl
`;

  const HAUPTSTAEDTE = `
Albanien | Tirana
Belarus | Minsk
Belgien | Brüssel
Bosnien und Herzegowina | Sarajevo
Bulgarien | Sofia
Dänemark | Kopenhagen
Deutschland | Berlin
Estland | Tallinn
Finnland | Helsinki
Frankreich | Paris
Griechenland | Athen
Irland | Dublin
Island | Reykjavík
Italien | Rom
Kroatien | Zagreb
Lettland | Riga
Liechtenstein | Vaduz
Litauen | Vilnius
Malta | Valletta
Montenegro | Podgorica
Niederlande | Amsterdam
Nordmazedonien | Skopje
Norwegen | Oslo
Österreich | Wien
Polen | Warschau
Portugal | Lissabon
Rumänien | Bukarest
Russland | Moskau
Schweden | Stockholm
Schweiz | Bern
Serbien | Belgrad
Slowakei | Bratislava
Slowenien | Ljubljana
Spanien | Madrid
Tschechien | Prag
Türkei | Ankara
Ungarn | Budapest
Vereinigtes Königreich | London
Zypern | Nikosia
`;

  const BUNDESLAENDER = `
Baden-Württemberg | Stuttgart
Bayern | München
Brandenburg | Potsdam
Hessen | Wiesbaden
Mecklenburg-Vorpommern | Schwerin
Niedersachsen | Hannover
Nordrhein-Westfalen | Düsseldorf
Rheinland-Pfalz | Mainz
Saarland | Saarbrücken
Sachsen | Dresden
Sachsen-Anhalt | Magdeburg
Schleswig-Holstein | Kiel
Thüringen | Erfurt
`;

  const GEGENTEILE = `
heiß | kalt
groß | klein
hell | dunkel
laut | leise
schnell | langsam
alt | neu
voll | leer
nass | trocken
oben | unten
links | rechts
vorne | hinten
innen | außen
Tag | Nacht
Sommer | Winter
Anfang | Ende
gewinnen | verlieren
lachen | weinen
fragen | antworten
kaufen | verkaufen
öffnen | schließen
geben | nehmen
kommen | gehen
schwer | leicht
hart | weich
dick | dünn
lang | kurz
breit | schmal
stark | schwach
gesund | krank
reich | arm
mutig | feige
süß | sauer
sauber | schmutzig
früh | spät
immer | nie
alles | nichts
Freund | Feind
Himmel | Erde
richtig | falsch
wach | müde
`;

  // ==================== EINLESEN ====================
  const rows = text => String(text).split('\n').map(line => line.trim()).filter(Boolean);

  function parseGadget(line, english) {
    const [name, spec, pattern] = line.split('|').map(s => s.trim());
    const label = english ? name[0].toUpperCase() + name.slice(1) : name;
    const levels = spec.match(/^0-(\d)$/);
    if (levels) return { kind: 'stufe', name: label, max: Number(levels[1]), text: english ? `Set the ${name} to {}!` : `${name} auf {}!` };
    if (spec.includes(',')) {
      return { kind: 'zustand', name: label, states: spec.split(',').map(s => s.trim()), text: pattern || (english ? `Turn the ${name} {}!` : `${name} {}!`) };
    }
    return { kind: 'taste', name: label, text: spec.startsWith('=') ? spec.slice(1).trim() : `${name} ${spec}` };
  }

  // Wortlaut des Befehls, einen Schalter auf value zu stellen
  const say = (gadget, value) => gadget.text.replace('{}', gadget.kind === 'zustand' ? gadget.states[value] : value);

  /*
   * "Frage | Antwort", eine Zeile pro Paar; aus einer Tabelle eingefügte Zeilen (Tabulator) gehen auch.
   */
  function parsePairs(text) {
    const pairs = [];
    let invalid = 0;
    for (const line of rows(text)) {
      const parts = line.split(/[|\t]/).map(s => s.trim());
      if (parts.length === 2 && parts[0] && parts[1]) pairs.push({ q: parts[0], a: parts[1] });
      else invalid++;
    }
    return { pairs, invalid, answers: new Set(pairs.map(p => p.a)).size };
  }

  // ==================== GERECHNET ====================
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

  const einmaleins = () => range(2, 9).flatMap(a => range(2, 10).map(b => ({ q: `${a} · ${b}`, a: String(a * b) })));

  function plusMinus() {
    const pairs = new Map();
    while (pairs.size < 160) {
      const a = 11 + Math.floor(Math.random() * 79);
      const b = 3 + Math.floor(Math.random() * 60);
      if (a + b <= 100) pairs.set(`${a} + ${b}`, a + b);
      if (a - b >= 2) pairs.set(`${a} − ${b}`, a - b);
    }
    return [...pairs].map(([q, a]) => ({ q, a: String(a) }));
  }

  const binaer = () => range(2, 31).map(n => ({ q: String(n), a: n.toString(2) }));

  function prozent() {
    const parts = [[2, [1]], [4, [1, 3]], [5, [1, 2, 3, 4]], [8, [1, 3, 5, 7]], [10, [1, 3, 7, 9]], [20, [1, 3]], [25, [1, 2]], [50, [1, 3]], [100, [1]]];
    return parts.flatMap(([d, tops]) => tops.map(n => ({ q: `${n}/${d}`, a: `${String(100 * n / d).replace('.', ',')} %` })));
  }

  // ==================== LISTE ====================
  const gadgets = (text, english) => rows(text).map(line => parseGadget(line, english));
  const pairs = text => parsePairs(text).pairs;

  // group: Überschrift im Startmenü
  const LIST = [
    { id: 'quatsch', group: 'Spaß', name: 'Weltraumquatsch', info: 'Keksantrieb, Quantenbesen und über 100 andere Geräte.', gadgets: () => gadgets(SCHALTER) },
    { id: 'english', group: 'Spaß', name: 'Quatsch auf Englisch', info: 'Englische Befehle laut vorlesen und verstehen.', gadgets: () => gadgets(GADGETS, true) },
    { id: 'einmaleins', group: 'Mathe', name: 'Einmaleins', info: '„7 · 8!“ Wer hat die 56?', pairs: einmaleins },
    { id: 'plusminus', group: 'Mathe', name: 'Plus und minus', info: 'Kopfrechnen bis 100.', pairs: plusMinus },
    { id: 'prozent', group: 'Mathe', name: 'Brüche in Prozent', info: '„3/4!“ Wer hat 75 %?', pairs: prozent },
    { id: 'englisch', group: 'Sprachen', name: 'Englische Wörter', info: '„Schmetterling!“ Wer hat butterfly?', pairs: () => pairs(ENGLISCH) },
    { id: 'gegenteile', group: 'Sprachen', name: 'Gegenteile', info: '„Heiß!“ Wer hat kalt? Gut für Jüngere.', pairs: () => pairs(GEGENTEILE) },
    { id: 'elemente', group: 'Chemie', name: 'Elemente', info: '„Natrium!“ Wer hat Na?', pairs: () => pairs(ELEMENTE) },
    { id: 'formeln', group: 'Chemie', name: 'Formeln', info: '„Schwefelsäure!“ Wer hat H₂SO₄?', pairs: () => pairs(FORMELN) },
    { id: 'binaer', group: 'Informatik', name: 'Binärzahlen', info: '„13!“ Wer hat 1101?', pairs: binaer },
    { id: 'hauptstaedte', group: 'Erdkunde', name: 'Hauptstädte', info: 'Länder in und um Europa.', pairs: () => pairs(HAUPTSTAEDTE) },
    { id: 'bundeslaender', group: 'Erdkunde', name: 'Bundesländer', info: 'Die 13 Flächenländer und ihre Hauptstädte.', pairs: () => pairs(BUNDESLAENDER) }
  ];

  const SEKTOREN = [
    'Krümelgürtel', 'Bananennebel', 'Kreisverkehr am Saturn', 'Milchstraße, linke Spur', 'Schwarzes Loch, bitte nicht anfassen',
    'Sternenstau', 'Galaxie im Umbau', 'Kometenkreuzung', 'Mondwinkel', 'Letzte Tankstelle vor der Erde', 'Stiller Winkel des Alls', 'Planet der Socken'
  ];

  const LOGBUCH = [
    'Der Toaster hat das Kommando übernommen. Niemand hat es gemerkt.',
    'Das Funkgerät empfängt nur noch Kochsendungen.',
    'Jemand hat den Rückwärtsgang gestreichelt.',
    'Die Bordkatze sitzt auf dem Schleudersitz.',
    'Wir haben die Bedienungsanleitung gefunden. Sie ist auf Marsianisch.',
    'Der Autopilot möchte bitte abgeholt werden.',
    'Die Küche meldet: Der Pudding antwortet jetzt.',
    'Links war gar nicht links. Kurs trotzdem beibehalten.',
    'Im Frachtraum riecht es nach Abenteuer. Oder nach Käse.',
    'Der Kapitän hat seine Mütze wieder. Sie war auf dem Kaktus.',
    'Ein Komet hat uns überholt und gewinkt.',
    'Die Kaffeemaschine ist jetzt offiziell der schnellste Computer an Bord.',
    'Alle Socken sind sicher verstaut. Alle linken jedenfalls.',
    'Das Navigationsgerät sagt: Bitte wenden. Seit vier Tagen.',
    'Wir sind an der Erde vorbei. Es war aber nur ein Foto.',
    'Der Raumhamster hat Überstunden angemeldet.',
    'Die Schwerkraft macht kurz Pause.',
    'Jemand hat alle Schalter umbenannt. Schon wieder.',
    'Funkspruch vom Mond: Ruhe da oben!',
    'Das Ersatzrad ist rund. Endlich eine gute Nachricht.',
    'Die Sterne wurden frisch geputzt.',
    'Der Reaktor schnurrt. Das soll er eigentlich nicht.',
    'Ein Alien hat nach dem Weg gefragt. Wir haben auch keine Ahnung.',
    'Die Notrutsche ist sehr beliebt.'
  ];

  window.Missionen = { LIST, SEKTOREN, LOGBUCH, MIN_ANSWERS: 4, say, parsePairs };
})();
