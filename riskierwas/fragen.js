/*
 * Fragen für „Riskier was!“: Zu jeder gibt es 16 Antworten, mindestens eine richtige (+) und eine falsche (-).
 * Nach dem senkrechten Strich steht, was nach dem Aufdecken dazu erscheint. Gute Fallen klingen richtig.
 *
 * id     bleibt immer gleich, auch wenn sich der Text ändert: Daran hängen eigene Fassungen im Browser
 * age    10 leicht, 13 mittel, 16 schwer (ungefähr das Alter)
 * topic  eines der Fächer unten
 *
 * Nach Änderungen: node werkzeuge/riskier-pruefen.mjs
 */
window.RISKIERWAS_FAECHER = [
  ['geografie', 'Geografie'],
  ['geschichte', 'Geschichte und Politik'],
  ['natur', 'Natur und Tiere'],
  ['technik', 'Wissenschaft und Technik'],
  ['sprache', 'Sprache und Literatur'],
  ['kultur', 'Musik, Film und Kunst'],
  ['religion', 'Religion'],
  ['sport', 'Sport und Spiele']
];

window.RISKIERWAS_FRAGEN = [
  // ==================== GEOGRAFIE ====================
  { id: 'q041', age: 10, topic: 'geografie', source: `Welche Städte liegen in Baden-Württemberg?
- Aschaffenburg | Bayern
+ Bad Mergentheim
+ Bruchsal
+ Crailsheim
- Landau in der Pfalz | Rheinland-Pfalz
- Lindau | Bayern, am Bodensee
+ Ludwigsburg
- Ludwigshafen | Rheinland-Pfalz (nicht verwechseln mit Ludwigsburg)
+ Lörrach
- Memmingen | Bayern
+ Mosbach
- Neu-Ulm | Bayern, gegenüber von Ulm
+ Schwäbisch Hall
+ Sigmaringen
+ Tuttlingen
+ Wertheim | nördlichste Stadt Baden-Württembergs` },
  { id: 'q129', age: 10, topic: 'geografie', source: `Welche sind deutsche Bundesländer?
- Allgäu | Region in Bayern und Baden-Württemberg
+ Bremen
- Franken | Region in Bayern
+ Hamburg
+ Hessen
- Oberbayern | Regierungsbezirk in Bayern
- Ostfriesland | Region in Niedersachsen
- Pfalz | Teil von Rheinland-Pfalz
- Rheinland | Region, kein eigenes Bundesland
+ Rheinland-Pfalz
+ Saarland
+ Sachsen-Anhalt
+ Schleswig-Holstein
- Schwaben | Region in Baden-Württemberg und Bayern
+ Thüringen
- Westfalen | Teil von Nordrhein-Westfalen` },
  { id: 'q170', age: 10, topic: 'geografie', source: `Welche Länder grenzen an Deutschland?
+ Belgien | ja, bei Aachen
+ Dänemark
+ Frankreich
- Italien
- Liechtenstein | grenzt nur an die Schweiz und Österreich
- Litauen
+ Luxemburg | ja, im Westen
+ Niederlande
+ Polen
- Schweden | nur über die Ostsee benachbart
+ Schweiz
- Slowakei
- Slowenien
+ Tschechien
- Ungarn
+ Österreich` },
  { id: 'q174', age: 10, topic: 'geografie', source: `Welche Länder liegen ganz oder teilweise in Asien?
- Australien
- Griechenland
+ Indonesien
+ Iran
+ Israel
+ Japan
+ Kasachstan
- Madagaskar | gehört zu Afrika
- Marokko
- Neuseeland
+ Philippinen
+ Russland | der größte Teil liegt in Asien
+ Saudi-Arabien
+ Türkei | größtenteils in Asien
- Ukraine | liegt ganz in Europa
+ Ägypten | die Halbinsel Sinai gehört zu Asien` },
  { id: 'q181', age: 10, topic: 'geografie', source: `Welche Städte liegen am Rhein?
+ Basel
+ Bingen
+ Bonn
- Darmstadt
+ Duisburg
- Frankfurt am Main
- Freiburg | liegt etwa 20 km vom Rhein entfernt
- Heidelberg | am Neckar
+ Koblenz
+ Konstanz | am Ausfluss des Rheins aus dem Bodensee
+ Mainz
+ Speyer
+ Straßburg | in Frankreich, direkt am Rhein
- Stuttgart | am Neckar
- Trier | an der Mosel
+ Worms` },
  { id: 'q189', age: 10, topic: 'geografie', source: `Welche Flüsse fließen durch Baden-Württemberg?
+ Brenz
+ Donau | entspringt im Schwarzwald
+ Enz
- Isar | Bayern
+ Jagst
+ Kinzig
+ Kocher
- Lahn | Hessen und Rheinland-Pfalz
- Lech | Bayern
- Mosel | Rheinland-Pfalz
+ Murg
- Nahe | Rheinland-Pfalz
+ Neckar
- Saar | Saarland
+ Tauber
+ Wutach` },
  { id: 'q008', age: 13, topic: 'geografie', source: `In welchen Staatsflaggen ist die Farbe "Rot" enthalten?
+ Albanien
+ Andorra
- Argentinien | Hellblau, Weiß, gelbe Sonne
- Griechenland | Blau und Weiß
- Indien | Safran-Orange, Weiß, Grün
+ Indonesien
- Irland | Grün, Weiß, Orange
- Israel | Blau mit Stern
+ Monaco
+ Mongolei
+ Norwegen
+ Philippinen
+ Polen
+ Südkorea
+ Thailand
- Ukraine | Blau und Gelb` },
  { id: 'q015', age: 13, topic: 'geografie', source: `Welche der folgenden Städte sind Hauptstädte?
+ Abuja | Nigeria
- Almaty | früher Hauptstadt, heute Astana
+ Ankara | Türkei
+ Astana | Kasachstan
+ Bern | Schweiz
+ Canberra | Australien
- Casablanca | Hauptstadt ist Rabat
+ Dodoma | Tansania
- Istanbul | Hauptstadt ist Ankara
+ Jaunde | Kamerun
- Lagos | früher Hauptstadt, heute Abuja
+ Montevideo | Uruguay
+ Ottawa | Kanada
+ Rabat | Marokko
- Sydney | Hauptstadt ist Canberra
- Zürich | größte Stadt der Schweiz, Hauptstadt ist Bern` },
  { id: 'q022', age: 13, topic: 'geografie', source: `Welche Flüsse sind länger als der Yukon-River (3.185 km)?
+ Amazonas | ca. 6400 km
- Dnjepr | ca. 2200 km
- Donau | ca. 2850 km (< Yukon)
- Euphrat | ca. 2.800 km
- Ganges | ca. 2.500 km
+ Huang He | ca. 5.460 km (Gelber Fluss)
+ Jangtsekiang | ca. 6300 km
+ Kongo | ca. 4370 km
+ Mekong | ca. 4350 km
+ Mississippi | ca. 3.730 km (ohne Missouri)
- Murray | ca. 2.500 km
+ Niger | ca. 4.180 km
+ Nil | ca. 6650 km
- Rio Grande | ca. 3.030 km – knapp kürzer
- Sambesi | ca. 2.570 km
+ Wolga | ca. 3530 km` },
  { id: 'q037', age: 13, topic: 'geografie', source: `Welche Berge gehören zu den Alpen?
- Col du Tourmalet | Pass in den Pyrenäen
+ Dachstein
- Feldberg | Schwarzwald
- Gerlachspitze | Hohe Tatra (Karpaten)
- Grand Ballon | Vogesen
- Großer Arber | Bayerischer Wald
+ Hochkönig
+ Jungfrau
+ Marmolata
+ Matterhorn
+ Ortler
+ Piz Buin
- Schneekoppe | Riesengebirge
+ Säntis
+ Watzmann
+ Wildspitze` },
  { id: 'q057', age: 13, topic: 'geografie', source: `Was sind Nebenflüsse des Rheins?
+ Aare
+ Ahr
- Aller | mündet in die Weser
- Enz | mündet in den Neckar
+ Ill | Elsass
+ Lahn
+ Lippe
+ Main
+ Mosel
- Naab | mündet in die Donau
+ Neckar
+ Ruhr
- Saale | mündet in die Elbe
- Saar | mündet in die Mosel
- Tauber | mündet in den Main
+ Wutach` },
  { id: 'q066', age: 13, topic: 'geografie', source: `Wo ist es am 24.12. 12:00 Uhr, wenn es auch in Bruchsal 12:00 Uhr ist?
+ Algier
- Athen | 13:00 Uhr
+ Barcelona
+ Budapest
+ Hammerfest | Norwegen – trotz der Lage am Nordkap
- Kaliningrad | 13:00 Uhr – osteuropäische Zeit
- Kapstadt | 13:00 Uhr
- Kiew | 13:00 Uhr
+ Kinshasa | Westafrikanische Zeit (UTC+1)
+ Lagos | Westafrikanische Zeit (UTC+1)
- Lissabon | 11:00 Uhr
- London | 11:00 Uhr
+ Prag
+ Tirana
+ Tunis
+ Warschau` },
  { id: 'q067', age: 13, topic: 'geografie', source: `In welchen Ländern zahlt man (Stand 2026) mit dem Euro?
+ Andorra
+ Bulgarien | seit 1. Januar 2026
- Dänemark | Dänische Krone
+ Finnland
- Gibraltar | Gibraltar-Pfund
+ Irland
+ Kosovo | nutzt den Euro ohne EU-Mitgliedschaft
+ Kroatien | seit 2023
- Liechtenstein | Schweizer Franken
+ Monaco
+ Montenegro | nutzt den Euro ohne EU-Mitgliedschaft
- Polen | Złoty
+ San Marino
- Schweden | Schwedische Krone
- Tschechien | Tschechische Krone
+ Vatikanstadt` },
  { id: 'q082', age: 13, topic: 'geografie', source: `Welches sind Berliner Bauwerke?
- Bauhaus Dessau | Dessau
+ Brandenburger Tor
- Deutsches Museum | München
- Elbphilharmonie | Hamburg
+ Fernsehturm
+ Funkturm
+ Luftbrückendenkmal
+ Pergamonmuseum
+ Reichstagsgebäude
+ Rotes Rathaus
+ Schloss Charlottenburg
- Schloss Sanssouci | Potsdam
+ Siegessäule
+ Sony Center
- Völkerschlachtdenkmal | Leipzig
- Zwinger | Dresden` },
  { id: 'q083', age: 13, topic: 'geografie', source: `Welche Inseln liegen im Atlantischen Ozean?
+ Azoren
- Bornholm | Ostsee
+ Falklandinseln
+ Färöer
- Galápagos-Inseln | Pazifik
+ Hebriden
+ Island
- Kreta | Mittelmeer
+ Madeira
- Mallorca | Mittelmeer
- Malta | Mittelmeer
+ Neufundland
- Sansibar | Indischer Ozean
+ St. Helena
+ São Tomé
+ Teneriffa` },
  { id: 'q089', age: 13, topic: 'geografie', source: `Welche Städte liegen auf der Nordosthälfte der Weltkugel?
+ Aden
+ Algier
+ Barcelona | 2,2° östlich
- Bordeaux | 0,6° westlich
- Casablanca | Nordwest
- Jakarta | Südhalbkugel
+ Kairo
+ Lagos | 3,4° östlich
- Lissabon | Nordwest
- London | 0,1° westlich – ganz knapp
+ Manila
+ Oslo
+ Paris | 2,3° östlich
+ Singapur | 1,3° nördlich
+ Tunis
- Valencia | 0,4° westlich` },
  { id: 'q100', age: 13, topic: 'geografie', source: `Welche Autokennzeichen kommen aus Baden-Württemberg?
- AB | Aschaffenburg (Bayern)
+ BL | Balingen
+ CW | Calw
+ EM | Emmendingen
+ FDS | Freudenstadt
+ GP | Göppingen
- KL | Kaiserslautern (Rheinland-Pfalz)
+ KÜN | Künzelsau
+ LB | Ludwigsburg
- LI | Lindau (Bayern)
- LU | Ludwigshafen (Rheinland-Pfalz)
- NU | Neu-Ulm (Bayern)
+ SHA | Schwäbisch Hall
+ TUT | Tuttlingen
+ WN | Rems-Murr-Kreis in Waiblingen
- WÜ | Würzburg (Bayern)` },
  { id: 'q108', age: 13, topic: 'geografie', source: `Welche Bauwerke sind höher als der Kölner Dom (157 m)?
+ Berliner Fernsehturm | 368 m
- Big Ben | 96 m
+ Burj al Arab | 321 m
- Cheops-Pyramide | heute ca. 139 m
+ CN Tower Toronto | 553 m
+ Eiffelturm | 330 m
- Elbphilharmonie | 110 m
+ Empire State Building | 443 m
- Freiheitsstatue | 93 m mit Sockel
+ Golden Gate Bridge | Pylone 227 m
- Hamburger Michel | 132 m
+ Olympiaturm München | 291 m
- Petersdom | 137 m
+ Petronas Towers | 452 m
+ Stuttgarter Fernsehturm | 217 m
+ Ulmer Münster | 162 m – höchster Kirchturm der Welt` },
  { id: 'q120', age: 13, topic: 'geografie', source: `Welche Städte sind Hauptstädte von EU-Ländern?
- Antwerpen
+ Athen
- Bern | Schweiz – nicht in der EU
+ Brüssel
+ Budapest
+ Helsinki
- Krakau | bis 1596 polnische Hauptstadt
- Mailand
- Oslo | Norwegen – nicht in der EU
- Porto
+ Riga
- Salzburg
- Stettin
+ Tallinn
+ Vilnius
+ Warschau` },
  { id: 'q127', age: 13, topic: 'geografie', source: `Welche Länder liegen in Südamerika?
- Belize
+ Bolivien
- Costa Rica
+ Ecuador
- El Salvador
- Guatemala
+ Guyana
- Honduras
- Kuba
- Nicaragua
- Panama | Mittelamerika – grenzt an Kolumbien
+ Paraguay
+ Peru
+ Suriname | Nordosten Südamerikas
+ Uruguay
+ Venezuela` },
  { id: 'q130', age: 13, topic: 'geografie', source: `Welche Flüsse münden in die Nordsee?
- Dnepr
- Donau | Schwarzes Meer
+ Elbe
+ Ems
+ Maas | mündet im Rhein-Maas-Delta
- Main | mündet in den Rhein
- Oder | Ostsee
- Po
+ Rhein
- Rhône
+ Schelde
- Seine | mündet in den Ärmelkanal
+ Themse
- Tiber
- Weichsel | Ostsee
+ Weser` },
  { id: 'q131', age: 13, topic: 'geografie', source: `Welche Gebirge liegen in Deutschland?
- Anden
- Apennin
- Ardennen | Belgien, Luxemburg, Frankreich – setzen sich in Deutschland als Eifel fort
- Balkan
+ Bayerischer Wald
+ Eifel
+ Erzgebirge
+ Fichtelgebirge
+ Harz
- Himalaya
+ Hunsrück
- Karpaten | Mittel-/Osteuropa
- Pyrenäen
+ Spessart
+ Thüringer Wald
- Vogesen | Frankreich` },
  { id: 'q132', age: 13, topic: 'geografie', source: `Welche sind Inselstaaten?
+ Barbados
- Chile
- Dänemark | Jütland gehört zum Festland
- Griechenland | Festland mit vielen Inseln
+ Indonesien
+ Island
- Italien | Festland mit Inseln
+ Japan
- Kroatien
+ Madagaskar
- Malaysia | Teil liegt auf der Malaiischen Halbinsel
+ Neuseeland
- Norwegen
- Panama
+ Philippinen
+ Sri Lanka` },
  { id: 'q136', age: 13, topic: 'geografie', source: `Welche europäischen Länder sind Binnenstaaten (kein Zugang zum Meer)?
- Albanien | Adria-/Ionische Küste
+ Andorra | Pyrenäen; zwischen Spanien/Frankreich
- Belgien
- Bosnien und Herzegowina | kurzer Küstenstreifen bei Neum
- Litauen
+ Luxemburg | Westeuropa; kein Meer
+ Moldau
- Montenegro
+ Nordmazedonien | Balkan; kein Meer
+ Schweiz | Alpen; Binnenstaat
+ Serbien | Balkan; Donau statt Meer
+ Slowakei | Mitteleuropa; kein Meer
- Slowenien | kurze Adriaküste bei Koper
+ Tschechien | Mitteleuropa; kein Meer
+ Ungarn | Karpatenbecken; Balaton ≠ Meer
+ Österreich | Binnenstaat seit 1918` },
  { id: 'q140', age: 13, topic: 'geografie', source: `Welche Städte sind Hauptstädte deutscher Bundesländer?
+ Düsseldorf | Nordrhein-Westfalen
+ Erfurt | Thüringen
- Frankfurt am Main | Hessens Hauptstadt ist Wiesbaden
- Halle (Saale) | Hauptstadt ist Magdeburg
+ Hannover | Niedersachsen
+ Kiel | Schleswig-Holstein
- Koblenz | Hauptstadt ist Mainz
- Köln | NRW-Hauptstadt ist Düsseldorf
- Lübeck | Hauptstadt ist Kiel
+ Magdeburg | Sachsen-Anhalt
+ Mainz | Rheinland-Pfalz
+ Potsdam | Brandenburg
- Rostock | Hauptstadt ist Schwerin
+ Saarbrücken | Saarland
+ Schwerin | Mecklenburg-Vorpommern
+ Wiesbaden | Hessen` },
  { id: 'q142', age: 13, topic: 'geografie', source: `Welche Inseln gehören politisch zu Italien?
+ Capri | bei Neapel
- Djerba | Tunesien
+ Elba | Toskana
- Gozo | Malta
+ Ischia | Golf von Neapel
- Korfu | Griechenland
- Korsika | Frankreich
- Krk | Kroatien
+ Lampedusa | Pelagische Inseln
+ Lipari | Äolische Inseln
- Malta | eigener Staat
+ Pantelleria | näher an Tunesien als an Sizilien
+ Sardinien | Italien; zweitgrößte
+ Sizilien | Italien; größte Mittelmeerinsel
+ Stromboli | Äolische Inseln
+ Vulcano | Äolische Inseln` },
  { id: 'q149', age: 13, topic: 'geografie', source: `In die Donau münden – direkt oder über Nebenflüsse: Welche davon?
+ Inn | Nebenfluss; mündet bei Passau
+ Isar | Nebenfluss; mündet bei Deggendorf
+ Lech | Nebenfluss; mündet bei Donauwörth
+ Iller | Nebenfluss; mündet bei Ulm
+ Altmühl | Nebenfluss; mündet bei Kelheim
+ Naab | Nebenfluss; mündet bei Regensburg
+ March (Morava) | Nebenfluss; mündet bei Bratislava
+ Sava | Nebenfluss; mündet in Belgrad
+ Drau (Drava) | Nebenfluss; mündet in Kroatien
+ Theiß (Tisza) | Nebenfluss; mündet bei Titel (RS)
+ Pruth (Prut) | Nebenfluss; mündet nahe Galati
+ Alt (Olt) | Nebenfluss; mündet in Rumänien
- Rhein | Nordsee; nicht Donau
- Elbe | Nordsee; nicht Donau
- Oder | Ostsee; nicht Donau
- Po | Adria; nicht Donau` },
  { id: 'q151', age: 13, topic: 'geografie', source: `Als aktiv geltende Vulkane: Welche treffen zu?
- Aconcagua | kein Vulkan
- Arthur's Seat | erloschener Vulkan in Edinburgh
+ Eyjafjallajökull | Island; Ausbruch 2010
+ Fuego | Guatemala; aktiv
- Hohentwiel | erloschener Vulkan im Hegau
- Kilimandscharo | gilt als ruhend, letzte Ausbrüche vor rund 150.000 Jahren
+ Kīlauea | Hawaii; sehr aktiv
+ Mauna Loa | Hawaii; Ausbruch 2022
- Mount Kenya | erloschener Vulkan
+ Mount St. Helens | USA; 1980, 2004–08
+ Popocatépetl | Mexiko; aktiv
+ Sakurajima | Japan; häufige Eruptionen
+ Stromboli | Italien; daueraktiv
- Tafelberg | kein Vulkan
+ Vesuv | Italien; letzte Eruption 1944
+ Ätna | Italien; häufig aktiv` },
  { id: 'q163', age: 13, topic: 'geografie', source: `An der Ostseeküste gelegen – welche Städte trifft das zu?
- Amsterdam | Nordsee
- Bergen | Atlantik/Nordsee
+ Gdańsk (Danzig) | PL; Ostsee
- Göteborg | liegt am Kattegat
- Hamburg | Elbe/Nordsee
+ Kaliningrad | RU; Ostsee
+ Kiel | DE; Ostsee
+ Lübeck | DE; Ostsee
- Oslo | Oslofjord/Skagerrak
+ Riga | LV; Ostsee
+ Rostock | DE; Ostsee
+ Sankt Petersburg | RU; Finnischer Meerbusen
- Stettin | liegt am Oderhaff, rund 60 km von der Ostsee
+ Stralsund | DE; Ostsee
+ Tallinn | EE; Ostsee
+ Turku | FI; Ostsee` },
  { id: 'q165', age: 13, topic: 'geografie', source: `Welche Staaten zählen zu den Alpenländern (im Bereich des Alpenbogens)?
+ Österreich | Alpenstaat
+ Deutschland | Alpenanteil (Bayern)
+ Frankreich | Alpenstaat
+ Italien | Alpenstaat
+ Schweiz | Alpenstaat
+ Slowenien | Alpenstaat
+ Liechtenstein | Alpenstaat
+ Monaco | Maritime Alpen; Kleinstaat
- Spanien | Pyrenäen, nicht Alpen
- Polen | Karpaten, nicht Alpen
- Tschechien | keine Alpen
- Ungarn | keine Alpen
- Kroatien | Dinariden; nicht Alpen
- Slowakei | Karpaten; nicht Alpen
- Serbien | keine Alpen
- Belgien | keine Alpen` },
  { id: 'q003', age: 16, topic: 'geografie', source: `Welche Namen gehören zu Inselgruppen?
- Abruzzen | Region und Gebirge in Italien
- Ardennen | Mittelgebirge in Belgien, Luxemburg, Frankreich
+ Azoren | zu Portugal: 9 Inseln im Atlantik
+ Balearen | zu Spanien: 4 Inseln im Mittelmeer
- Bengalen | Landschaft in Indien
+ Hebriden | zu Schottland: ca. 500 Inseln im Atlantik
- Karawanken | Gebirge an der Grenze Österreich/Slowenien
- Kordilleren | Gebirge in Amerika (=Anden)
+ Kurilen | zu Rußland: NW von Japan im Pazifik
+ Kykladen | zu Griechenland: ca. 200 Inseln im Mittelmeer
+ Lofoten | zu Norwegen: nördlich des Polarkreises im Atlantik
+ Malediven | eigene Republik SW von Ceylon im ind. Ozean
+ Molukken | zu Indonesien
+ Seychellen | eigene Republik nördlich von Madagaskar im ind. Ozean
+ Sporaden | zu Griechenland: Inseln in der Ägäis (Mittelmeer)
- Tamilen | Volksstamm in Indien` },
  { id: 'q007', age: 16, topic: 'geografie', source: `Rein theoretisch: Welche Berge müssen zum Matterhorn (4.478 m) aufschauen?
- Dom | 4.545 m
- Dufourspitze | 4.634 m (Monte Rosa)
+ Eiger | 3.967 m
- Elbrus | 5.642 m
+ Finsteraarhorn | 4.274 m
+ Fuji | 3.776 m
+ Großglockner | 3.798 m
+ Jungfrau | 4.158 m
- Kilimandscharo | 5.895 m
- Mont Blanc | 4.806 m
+ Mount Whitney | 4.421 m – höchster Berg der USA außerhalb Alaskas
+ Ortler | 3.905 m
+ Piz Bernina | 4.049 m
- Weisshorn | 4.506 m – nur knapp höher
+ Zugspitze | 2.962 m
+ Ätna | ca. 3.400 m` },
  { id: 'q009', age: 16, topic: 'geografie', source: `Welche Städte haben weniger als 400.000 Einwohner?
+ Augsburg | rund 300.000
+ Bielefeld | rund 340.000
+ Bonn | rund 335.000
- Bremen | rund 570.000
- Dresden | rund 565.000
- Duisburg | rund 500.000
- Essen | rund 585.000
- Hannover | rund 545.000
+ Karlsruhe | rund 305.000
+ Kiel | rund 250.000
+ Mannheim | rund 315.000
+ Münster | rund 320.000
- Nürnberg | rund 530.000
+ Rostock | rund 210.000
+ Wiesbaden | rund 285.000
+ Wuppertal | rund 360.000` },
  { id: 'q010', age: 16, topic: 'geografie', source: `Welche Länder haben mehr Einwohner als Deutschland (ca. 84 Mio.)?
+ Bangladesch
+ Brasilien | 13,400 Mio.
- Frankreich | ca. 68 Mio.
- Großbritannien | ca. 68 Mio.
+ Indonesien
- Italien | ca. 59 Mio.
+ Japan | ca. 124 Mio.
+ Mexiko | ca. 130 Mio.
+ Nigeria
+ Pakistan
+ Russland | ca. 145 Mio.
- Südafrika | ca. 63 Mio.
- Tansania | ca. 67 Mio.
- Thailand | ca. 71 Mio.
+ Ägypten | ca. 110 Mio.
+ Äthiopien | ca. 125 Mio.` },
  { id: 'q014', age: 16, topic: 'geografie', source: `Welche Namen gehören zu Volksgruppen?
- Angolonen | erfunden – Angolaner
+ Esten | Estland
+ Flamen | Belgien
- Haschemiten | Herrscherdynastie, kein Volk
+ Inka | Peru
- Kasachstanier | erfunden – richtig: Kasachen
+ Khmer | Kambodscha
- Malagenen | erfunden – richtig: Madagassen
+ Mongolen | Mongolei
+ Osseten | Kaukasus (Russland/Georgien)
+ Perser | Iran
- Pyrenäer | erfunden – Bewohner der Pyrenäen sind z. B. Basken und Katalanen
+ Singhalesen | Sri Lanka
+ Sorben | slawische Minderheit in Sachsen und Brandenburg
- Thainesen | erfunden – richtig: Thai
+ Waliser | Wales` },
  { id: 'q018', age: 16, topic: 'geografie', source: `Welche Flüsse fließen in Deutschland?
+ Aa | mehrere Flüsse dieses Namens, z. B. in Westfalen
+ Aller | Niedersachsen
- Drau | Österreich, Slowenien, Kroatien
+ Eider | Schleswig-Holstein
- Etsch | Italien
+ Ill | Nebenfluss der Saar im Saarland
+ Iller | Bayern
+ Inn | Bayern
+ Kocher | Baden-Württemberg
- Maas | Frankreich, Belgien, Niederlande – berührt Deutschland nicht
- Meurthe | Frankreich
- Mur | Österreich, Slowenien, Kroatien
+ Nidda | Hessen
- Thaya | Österreich und Tschechien
+ Treene | Schleswig-Holstein
+ Warnow | Meckl.-Vorpommern` },
  { id: 'q019', age: 16, topic: 'geografie', source: `Welche Flüsse fließen in Europa?
+ Basento | Süditalien
+ Ebro | Spanien
+ Enz | Deutschland
- Flinders | Australien
+ Iijoki | Finnland
- Lena | Sibirien (Asien)
+ Naab | Bayern
- Oranje | Südafrika
- Paraná | Südamerika
+ Pruth | Grenzfluss Rumänien/Moldau/Ukraine
+ Reno | Fluss in Norditalien
+ San | Polen
- Son | Indien
- St.-Lorenz-Strom | USA/Kanada
+ Tejo | Portugal
- Yukon | Alaska` },
  { id: 'q021', age: 16, topic: 'geografie', source: `Welche Städte liegen zwischen Äquator und nördl. Wendekreis (23 Grad n.B.)?
+ Bangkok | Thailand (14 Grad n.B.)
+ Caracas | Venezuela (10° N)
+ Havanna | Kuba (23,1° N) – ganz knapp
+ Hongkong | China (22 Grad n.B.)
- Jakarta | Indonesien (6 Grad s.B.)
+ Kalkutta | Indien (22 Grad n.B.)
- Karatschi | Pakistan (25° N)
- Kinshasa | DR Kongo (4° S)
- Miami | USA (24 Grad n.B.)
+ Monrovia | Liberia (7 Grad n.B.)
- Nairobi | Kenia (2 Grad s.B.)
+ Panama-Stadt | Panama (9° N)
- Quito | Ecuador (0,2° S) – knapp südlich
- Riad | Saudi-Arabien (25 G.n.B.)
+ Singapur | Singapur (2 Grad n.B.)
- Taipeh | Taiwan (25 Grad n.B.)` },
  { id: 'q023', age: 16, topic: 'geografie', source: `Welche Alpenpässe gehen teilweise über 2.500 m ü. d. M. hinaus?
- Albulapass (Tiefencastel–La Punt) | 2.312 m
- Berninapass (Pontresina–Tirano) | 2.328 m
+ Col de l'Iseran (Seez–Bonneval-sur-Arc) | 2.764 m
+ Col de la Bonette (Jausiers–Nizza) | bis 2.802 m
+ Col du Galibier (Valloire–Briançon) | 2.642 m
- Flüelapass (Davos–Susch) | 2.383 m
- Furkapass (Gletsch–Realp) | 2.429 m
+ Gaviapass (Bormio–Ponte di Legno) | 2.621 m
- Großer St. Bernhard (Martigny–Aosta) | 2.469 m
+ Großglockner-Hochalpenstraße (Bruck–Heiligenblut) | 2.504 m am Hochtor – ganz knapp
- Julierpass (Tiefencastel–Silvaplana) | 2.284 m
- Nufenenpass (Ulrichen–Airolo) | 2.478 m
+ Stilfser Joch (Prad–Bormio) | 2.757 m
- Sustenpass (Innertkirchen–Wassen) | 2.224 m
- Timmelsjoch (Ötztal–Meran) | 2.474 m
+ Umbrailpass (Santa Maria–Bormio) | 2.501 m – ganz knapp` },
  { id: 'q030', age: 16, topic: 'geografie', source: `Wo fällt pro Jahr mehr Niederschlag als in Berlin (ca. 570 mm)?
- Athen | ca. 400 mm
+ Bergen | ca. 2.250 mm – eine der regenreichsten Städte Europas
+ Hamburg | ca. 770 mm
- Kairo | ca. 25 mm
- Las Vegas | ca. 100 mm
- Lima | unter 20 mm
+ Lissabon | ca. 730 mm
- Madrid | ca. 420 mm
+ Moskau | ca. 700 mm
+ Mumbai | ca. 2.200 mm
+ New York | ca. 1.200 mm
+ Rio de Janeiro | ca. 1.200 mm
+ Rom | ca. 800 mm
+ Singapur | ca. 2.300 mm
- Teheran | ca. 230 mm
+ Tokio | ca. 1.500 mm` },
  { id: 'q035', age: 16, topic: 'geografie', source: `Welche Länder sind kleiner als 100.000 km²?
+ Belgien | 30.519 km²
- Bulgarien | ca. 111.000 km²
+ Dänemark | 43.094 km²
- Ecuador | 283.561 km²
- Finnland | 338.145 km²
- Griechenland | 131.957 km²
- Großbritannien
+ Irland | 70.284 km²
- Island | ca. 103.000 km² – knapp größer
- Italien | 301.341 km²
+ Kroatien | 56.538 km²
+ Niederlande | 41.526 km²
+ Portugal | ca. 92.000 km²
- Rumänien | 238.391 km²
+ Ungarn | ca. 93.000 km²
+ Österreich | ca. 84.000 km²` },
  { id: 'q036', age: 16, topic: 'geografie', source: `Welche Länder haben im Währungsnamen "Dollar"?
+ Australien | austr. $
- Bahrain | Bahrain-Dinar
+ Belize | Belize-$
+ Brunei | Brunei-$
+ Ecuador | US-Dollar
+ Fidschi | Fidschi-Dollar
- Gambia | Dalasi
+ Guyana | Guyana-$
+ Kanada | kanad. $
- Kenia | Kenia-Schilling
- Kuwait | Kuwait-Dinar
+ Namibia | Namibia-Dollar
+ Singapur | Singapur-$
- Südafrika | Rand
+ Taiwan | Neuer Taiwan-$
- Zentralafrikanische Republik | CFA-Franc` },
  { id: 'q043', age: 16, topic: 'geografie', source: `Welches sind US-Bundesstaaten?
+ Arkansas
- Carolina | es gibt nur North und South Carolina
- Columbia | District of Columbia (Washington), kein Bundesstaat
+ Connecticut
- Dakota | es gibt nur North und South Dakota
+ Delaware
+ Idaho
+ Maine
- Manitoba | Kanada
+ Montana
+ Nevada
+ Oregon
- Puerto Rico | US-Außengebiet, kein Bundesstaat
+ Vermont
+ Virginia
- Yukon | Kanada` },
  { id: 'q048', age: 16, topic: 'geografie', source: `Was gehört zu Italien?
- Ajaccio | Korsika, Frankreich
- Ascona | Tessin, Schweiz
- Bellinzona | Tessin, Schweiz
+ Bozen
+ Catania
+ Comer See
+ Elba
+ Gardasee
- Lugano | Tessin, Schweiz
+ Meran
- Nizza | Frankreich (bis 1860 zu Savoyen)
+ Sanremo
+ Siena
+ Tarent
+ Triest
- Valletta | Malta` },
  { id: 'q058', age: 16, topic: 'geografie', source: `Was gehört zu Frankreich?
+ Bastia
+ Belfort
+ Biarritz
+ Cannes
+ Cevennen
- Charleroi | Belgien
- Düdelingen | Luxemburg
- Genf | Schweiz
+ Guadeloupe | Überseedépartement in der Karibik
- Guernsey | britische Kronbesitzung
+ Korsika
+ Metz
- Monaco | eigener Staat
- Montreux | Schweiz
+ Roubaix
+ Saargemünd` },
  { id: 'q068', age: 16, topic: 'geografie', source: `Was gehört zu Thüringen?
+ Arnstadt
- Coburg | Bayern (bis 1920 zu Thüringen)
+ Eisenach
+ Gotha
+ Großer Beerberg
+ Jena
- Naumburg | Sachsen-Anhalt
+ Nordhausen
+ Oberhof
- Oberwiesenthal | Sachsen
- Plauen | Sachsen
+ Saalfeld
- Sangerhausen | Sachsen-Anhalt
+ Schmalkalden
+ Suhl
- Wernigerode | Sachsen-Anhalt` },
  { id: 'q071', age: 16, topic: 'geografie', source: `Was sind Nebenflüsse der Donau?
+ Altmühl
+ Drau
- Eger | mündet in die Elbe
+ Iller
+ Inn
+ Isar
+ Lech
- Moldau | mündet in die Elbe
- Mur | mündet in die Drau
- Murg | mündet in den Rhein
+ Naab
+ Regen
- Salzach | mündet in den Inn
+ Save
- Tauber | mündet in den Main
+ Theiß` },
  { id: 'q072', age: 16, topic: 'geografie', source: `Was gehört zum Vereinigten Königreich?
+ Belfast
+ Canterbury
+ Cardiff
+ Clyde
+ Devon
+ Edinburgh
- Georgetown | Guyana
- Isle of Man | Kronbesitzung, nicht Teil des Vereinigten Königreichs
- Jersey | Kronbesitzung, nicht Teil des Vereinigten Königreichs
- Limerick | Irland
+ Llandudno
+ Loch Ness
- Port Elizabeth | Südafrika (heute Gqeberha)
+ Severn
- Shannon | Irland
+ Snowdon` },
  { id: 'q075', age: 16, topic: 'geografie', source: `Was gehört zu Schleswig - Holstein?
- Bad Doberan | Mecklenburg-Vorpommern
+ Büsum
- Cuxhaven | Niedersachsen
+ Dagebüll
+ Dithmarschen
+ Eider
+ Eutin
+ Fehmarn
+ Helgoland | gehört zum Kreis Pinneberg
- Neuwerk | Insel, gehört zu Hamburg
- Norderney | Niedersachsen
+ Plöner See
+ Schlei
+ Travemünde
- Wilhelmshaven | Niedersachsen
- Wismar | Mecklenburg-Vorpommern` },
  { id: 'q077', age: 16, topic: 'geografie', source: `Welches sind britische Territorien (abhängige Gebiete)?
+ Anguilla
- Bahamas | unabhängig seit 1973
+ Bermuda
+ Falklandinseln
+ Gibraltar
- Guam | USA
- Hongkong | seit 1997 zu China
+ Kaimaninseln
- Malta | unabhängig seit 1964
+ Montserrat
- Neukaledonien | Frankreich
+ Pitcairninseln
+ St. Helena
- St. Lucia | unabhängig seit 1979
+ Südgeorgien
+ Turks- und Caicosinseln` },
  { id: 'q081', age: 16, topic: 'geografie', source: `Welches sind afrikanische Staaten?
- Bhutan | Asien
+ Botswana
+ Dschibuti
+ Eswatini | früher Swasiland
+ Kap Verde
- Kiribati | Ozeanien
+ Komoren
+ Lesotho
+ Malawi
- Malediven | Asien
+ Mauritius
- Panama | Mittelamerika
+ Ruanda
+ Seychellen
- Suriname | Südamerika
- Vanuatu | Ozeanien` },
  { id: 'q086', age: 16, topic: 'geografie', source: `Was gehört zu Spanien?
- Andorra | eigener Staat
+ Ceuta | spanische Exklave in Nordafrika
- Cusco | Peru
+ Cádiz
+ Córdoba
- Faro | Portugal
+ Formentera
- Gibraltar | britisch
+ Lanzarote
+ León
- Madeira | Portugal
+ Melilla | spanische Exklave in Nordafrika
- Mendoza | Argentinien
+ Málaga
+ San Sebastián
+ Vigo` },
  { id: 'q093', age: 16, topic: 'geografie', source: `Welches sind Städte in Rheinland-Pfalz?
+ Bad Neuenahr-Ahrweiler
+ Bingen
+ Bitburg
+ Idar-Oberstein
+ Kaiserslautern
- Mannheim | Baden-Württemberg
- Merzig | Saarland
+ Pirmasens
- Rüdesheim | Hessen, gegenüber von Bingen
+ Saarburg
- Saarlouis | Saarland
+ Trier
- Wetzlar | Hessen
- Wiesbaden | Hessen, gegenüber von Mainz
+ Worms
+ Zweibrücken` },
  { id: 'q101', age: 16, topic: 'geografie', source: `Welche Städte liegen südlicher als Freudenstadt (48,5° N)?
+ Bratislava | 48,1° N
+ Budapest | Ungarn
- Kiew | 50,5° N
+ Lausanne | Schweiz
+ Montreal | 45,5° N
+ München | 48,1° N – knapp
+ New York
- Paris | 48,9° N
+ Peking
- Prag | Tschechoslowakei
+ Seattle | 47,6° N
- Straßburg | 48,6° N – ganz knapp nördlicher
- Stuttgart | 48,8° N
+ Tokio
- Vancouver | 49,3° N
+ Wien | 48,2° N – knapp` },
  { id: 'q106', age: 16, topic: 'geografie', source: `Welche Städte liegen in Sachsen?
- Altenburg | Thüringen
+ Bautzen
- Bitterfeld | Sachsen-Anhalt
+ Chemnitz
- Cottbus | Brandenburg
- Dessau | Sachsen-Anhalt
+ Döbeln
+ Görlitz
- Halle (Saale) | Sachsen-Anhalt – nicht weit von Leipzig
- Jena | Thüringen
+ Meißen
+ Pirna
+ Plauen
+ Riesa
+ Zittau
+ Zwickau` },
  { id: 'q115', age: 16, topic: 'geografie', source: `Welche Städte liegen in Mecklenburg-Vorpommern?
+ Anklam
+ Bad Doberan
+ Greifswald
+ Güstrow
+ Ludwigslust
+ Neubrandenburg
+ Neustrelitz
- Oranienburg | Brandenburg
+ Parchim
- Perleberg | Brandenburg (Prignitz)
- Prenzlau | Brandenburg (Uckermark)
- Ratzeburg | Schleswig-Holstein
- Stendal | Sachsen-Anhalt
- Stettin | Polen (Szczecin)
+ Stralsund
+ Wismar` },

  // ==================== GESCHICHTE UND POLITIK ====================
  { id: 'q184', age: 10, topic: 'geschichte', source: `Was gab es schon bei den alten Römern?
+ Aquädukte
+ Beton | opus caementicium
- Brillen
+ Fensterglas
+ Fußbodenheizung | Hypokaustum
- Kompass
+ Kräne | Tretradkräne
- Papier | kam erst im Mittelalter nach Europa; die Römer schrieben auf Papyrus und Wachstafeln
- Steigbügel | erst im frühen Mittelalter in Europa
+ Straßenkarten
+ Thermen
- Tomaten | kamen erst nach 1500 aus Amerika
+ Wassermühlen
- Windmühlen | erst im Mittelalter
+ Würfelspiele
+ Öffentliche Toiletten` },
  { id: 'q185', age: 10, topic: 'geschichte', source: `Was gehört zum alten Ägypten?
+ Abu Simbel
+ Anubis | Gott der Totenwelt
+ Hieroglyphen
- Ischtar-Tor | Babylon
- Karthago | Stadt der Phönizier im heutigen Tunesien
- Keilschrift | Mesopotamien
- Minotaurus | griechische Sage (Kreta)
+ Nofretete
+ Obelisk
+ Papyrus
- Petra | Felsenstadt in Jordanien
+ Ra | Sonnengott
+ Ramses
+ Sphinx
+ Tutanchamun
- Zikkurat | Tempelturm in Mesopotamien` },
  { id: 'q061', age: 13, topic: 'geschichte', source: `Bei welchen Personen handelt es sich um griechische Götter?
- Achilleus | Held, kein Gott
+ Apollon | Gott des Lichts, der Musik und der Weissagung
+ Ares | Kriegsgott
+ Artemis | Jagdgöttin
- Aurora | römische Göttin der Morgenröte
+ Demeter | Göttin des Ackerbaues
+ Dionysos | Gott des Weines
+ Hades | Gott der Unterwelt
+ Hephaistos | Gott des Feuers und der Schmiede
+ Hera | Gemahlin des Zeus
+ Hermes | Götterbote
+ Hestia | Göttin des Herdfeuers
- Odysseus | Held, kein Gott
- Osiris | ägyptischer Gott
- Venus | römische Liebesgöttin
- Vulcanus | römischer Gott des Feuers` },
  { id: 'q087', age: 13, topic: 'geschichte', source: `Welches sind nordamerikanische Indianerstämme?
- Aborigines | Australien
+ Apachen
+ Cheyenne
+ Irokesen
+ Kiowa
- Kreolen | Karibik
- Maori | Neuseeland
- Mapuche | Chile und Argentinien
- Massai | Ostafrika
+ Mohikaner
+ Navajo
+ Nez Percé
- Quechua | Andenvolk in Südamerika
+ Schoschonen
+ Seminolen
+ Sioux` },
  { id: 'q091', age: 13, topic: 'geschichte', source: `Welche Staaten haben einen Monarchen als Staatsoberhaupt?
+ Australien | König Charles III.
+ Belgien
+ Bhutan
+ Dänemark
- Finnland
- Griechenland
- Irland
- Island
+ Japan
+ Kanada | König Charles III.
+ Liechtenstein
+ Luxemburg | Großherzog
+ Monaco
- Portugal
+ Thailand
- Österreich` },
  { id: 'q095', age: 13, topic: 'geschichte', source: `Wer war/ist amerikanischer Präsident?
+ Abraham Lincoln | 1861 - 1865
- Al Gore | Vizepräsident
- Alexander Hamilton | erster Finanzminister
- Benjamin Franklin | Gründervater, nie Präsident
+ Benjamin Harrison | 1889-1893
+ Chester A. Arthur | 1881–1885
- Dick Cheney | Vizepräsident
+ George Washington | 1789-1797
+ Gerald Ford | 1974-1977
+ Harry S. Truman
- Hillary Clinton | Außenministerin, 2016 Kandidatin
+ Lyndon B. Johnson
- Martin Luther King
+ Richard Nixon | 1969-1974
+ Ronald Reagan | 1981-1989
+ Theodore Roosevelt | 1901-1909` },
  { id: 'q016', age: 16, topic: 'geschichte', source: `Was geschah vor dem Jahr 1000 n. Chr.?
+ Ausbruch des Vesuvs über Pompeji | 79
+ Bau der Hagia Sophia | 532–537
- Erster Kreuzzug | 1096
- Gang nach Canossa | 1077
- Gründung der Wartburg | der Überlieferung nach 1067
+ Gründung von Konstantinopel | 330
- Kaiserkrönung Barbarossas | 1155
+ Kaiserkrönung Karls des Großen | 800
+ Kaiserkrönung Ottos des Großen | 962
- Morgenländisches Schisma | 1054
+ Schlacht auf dem Lechfeld | 955
- Schlacht bei Hastings | 1066
+ Tod des Hunnenkönigs Attila | 453
+ Tod Mohammeds | 632
+ Untergang des Weströmischen Reichs | 476
+ Wikinger besiedeln Island | ab ca. 870` },
  { id: 'q017', age: 16, topic: 'geschichte', source: `Was fand in Deutschland zwischen 1970 und 1980 statt?
+ Ausbürgerung von Wolf Biermann | 1976
- Beginn der „Dallas“-Ausstrahlungen | 1981 in der ARD
+ Entführung der Kronzucker-Kinder | in 1980
+ Erste Direktwahl zum Europa-Parlament | 10.06.1979
- FC Bayern wird zum 7. Mal Deutscher Meister | 1981
- Gladbecker Geiseldrama | 1988
+ Karl Carstens wird Bundespräsident | 23.05.1979
+ Ludwig Erhard stirbt | 05.05.1977
- Marianne Bachmeier erschießt den Mörder ihrer Tochter | 06.03.1981
+ Produktion des letzten Käfers in der BRD | 19.01.1978 in Emden
+ Rücktritt von Bundeskanzler Willy Brandt | 07.05.1974
- Schüsse auf Rudi Dutschke | 11.04.1968
+ Tod von Walter Ulbricht | 01.08.1973
+ Verhaftung von Baader und Meinhof | 2.+15.6.72
- Wahl Gustav Heinemanns zum Bundespräsidenten | 05.03.1969
+ Zusammenbruch der Herstatt-Bank | 26.06.1974` },
  { id: 'q038', age: 16, topic: 'geschichte', source: `Welches sind bekannte Kriegsschauplätze aus dem 2.Weltkrieg?
+ Ardennen
+ Arnheim
- Beresina | Napoleons Rückzug 1812
- Dien Bien Phu | Indochinakrieg 1954
+ Dünkirchen
+ El Alamein
+ Guadalcanal
+ Midway
+ Monte Cassino
- Navarone | erfundener Schauplatz (Roman und Film)
+ Normandie
+ Pearl Harbor
- Somme | 1. Weltkrieg
+ Stalingrad
- Tannenberg | 1. Weltkrieg (und 1410)
- Verdun | 1. Weltkrieg` },
  { id: 'q045', age: 16, topic: 'geschichte', source: `Wobei handelt es sich um Nobelpreisträger?
+ Albert Einstein
+ Alexander Fleming
+ Bertha von Suttner
- Henry Ford | Autofabrikant
+ Lech Wałęsa
- Leo Tolstoi | nie ausgezeichnet
- Mahatma Gandhi | mehrfach nominiert, nie ausgezeichnet
+ Marie Curie
+ Mutter Teresa
+ Nelson Mandela
+ Otto Hahn
- Sigmund Freud | oft nominiert, nie ausgezeichnet
- Stephen Hawking | nie ausgezeichnet
- Thomas Edison | nie ausgezeichnet
+ Wilhelm Conrad Röntgen
+ Willy Brandt` },
  { id: 'q046', age: 16, topic: 'geschichte', source: `Welches sind deutsche Bundespräsidenten und -kanzler?
+ Christian Wulff
- Franz Josef Strauß | 1980 Kanzlerkandidat
+ Gustav Heinemann
- Gustav Stresemann | Reichskanzler der Weimarer Republik
- Hans-Dietrich Genscher | Außenminister
+ Heinrich Lübke
+ Horst Köhler
+ Joachim Gauck
+ Karl Carstens
+ Kurt Georg Kiesinger
+ Ludwig Erhard
- Paul von Hindenburg | Reichspräsident
+ Roman Herzog
+ Walter Scheel
- Walter Ulbricht | DDR-Staatsratsvorsitzender
- Wolfgang Schäuble | Minister und Bundestagspräsident` },
  { id: 'q055', age: 16, topic: 'geschichte', source: `Welche Personen sind Zeitgenossen von Martin Luther? (1483-1546)
+ Albrecht Dürer
- Galileo Galilei | 1564–1642
+ Götz von Berlichingen
+ Heinrich VIII. von England
- Jan Hus | ca. 1370–1415
- Jeanne d'Arc | 1412–1431
+ Johannes Calvin
- Johannes Gutenberg | ca. 1400–1468 – starb 15 Jahre vor Luthers Geburt
- Johannes Kepler | 1571–1630
+ Karl V.
+ Lucas Cranach
+ Michelangelo
+ Nikolaus Kopernikus | 1473–1543
- Peter der Große | 1672–1725
+ Philipp Melanchthon
+ Thomas Müntzer` },
  { id: 'q079', age: 16, topic: 'geschichte', source: `Welche Gebiete waren Kolonien des Deutschen Kaiserreichs?
- Angola | Portugal
- Elfenbeinküste | Frankreich
- Franz-Josef-Land | Russland
+ Kamerun
+ Kiautschou | Pachtgebiet in China
- Madagaskar | Frankreich
+ Marshallinseln
+ Namibia | Deutsch-Südwestafrika
+ Nauru
+ Palau
- Philippinen | Spanien, später USA
+ Ruanda | Teil von Deutsch-Ostafrika
+ Samoa
- Sansibar | 1890 im Tausch gegen Helgoland an Großbritannien
+ Tansania | Festlandteil, als Deutsch-Ostafrika
+ Togo` },
  { id: 'q141', age: 16, topic: 'geschichte', source: `Welche Länder waren Gründungsmitglieder der EWG (Römische Verträge 1957)?
+ Niederlande | seit 1957
- Norwegen | nie beigetreten
+ Frankreich | seit 1957
- Schweden | Beitritt 1995
- Spanien | Beitritt 1986
- Dänemark | Beitritt 1973
+ Luxemburg | seit 1957
- Griechenland | Beitritt 1981
- Polen | Beitritt 2004
- Irland | Beitritt 1973
+ Italien | seit 1957
+ Belgien | seit 1957
- Österreich | Beitritt 1995
+ Bundesrepublik Deutschland | seit 1957
- Vereinigtes Königreich | Beitritt 1973
- Portugal | Beitritt 1986` },
  { id: 'q153', age: 16, topic: 'geschichte', source: `UNESCO-Welterbe in Deutschland: Welche Stätten sind gelistet?
- Allianz Arena | kein WH-Status
+ Altstadt von Bamberg | seit 1993
+ Altstadt von Lübeck | seit 1987
- Brandenburger Tor | kein eigener WH-Eintrag
- Dresdner Elbtal | 2009 wegen der Waldschlößchenbrücke von der Liste gestrichen
- Elbphilharmonie | kein WH-Status
- Hamburger Michel | nicht gelistet (wohl aber die Speicherstadt)
- Heidelberger Schloss | nicht gelistet
+ Kölner Dom | seit 1996
+ Museumsinsel Berlin | seit 1999
+ Residenz Würzburg | seit 1981
+ Schloss Neuschwanstein | seit 2025, mit den anderen Schlössern Ludwigs II.
+ Speyerer Dom | seit 1981
+ Völklinger Hütte | seit 1994
+ Wartburg | seit 1999
+ Zeche Zollverein (Essen) | seit 2001` },
  { id: 'q157', age: 16, topic: 'geschichte', source: `Welche Ereignisse fallen in Europa in die Jahre 1989/1990?
+ Fall der Berliner Mauer | 9. Nov 1989
+ Samtene Revolution (ČSSR) | Nov/Dez 1989
+ Rumänische Revolution | Dez 1989
+ Deutsche Einheit | 3. Okt 1990
+ Zwei-plus-Vier-Vertrag | Sept 1990
+ Ungarn öffnet Grenze (Paneurop. Picknick) | Aug 1989
+ Baltischer Weg (Menschenkette) | 23. Aug 1989
+ Teilfreie Wahlen in Polen | Juni 1989
+ Václav Havel wird Präsident | Dez 1989
+ Litauen erklärt Unabhängigkeit | 11. März 1990
- Auflösung des Warschauer Pakts | 1991
- Vertrag von Maastricht | 1992
- Euro-Einführung | 1999/2002
- Beginn der Jugoslawienkriege | 1991
- Tschernobyl-Katastrophe | 1986
- Brexit-Referendum | 2016` },
  { id: 'q160', age: 16, topic: 'geschichte', source: `Hinter dem „Eisernen Vorhang“: Welche Städte lagen bis 1989 im Ostblock?
- Belgrad | Jugoslawien – sozialistisch, aber blockfrei
- Bonn | BRD (West)
+ Budapest | Ungarn
+ Bukarest | Rumänien
- Helsinki | Finnland – neutral
+ Kiew
+ Leipzig | DDR
+ Leningrad | UdSSR; heute St. Petersburg
- München | BRD (West)
+ Ost-Berlin | DDR
+ Prag | ČSSR
+ Riga | UdSSR; heute Lettland
+ Sofia | Bulgarien
+ Warschau | Polen
- West-Berlin | zum Westen gehörig, mitten in der DDR
- Wien | neutral/West` },
  { id: 'q162', age: 16, topic: 'geschichte', source: `Wer gehörte dem Warschauer Pakt an?
+ UdSSR | Mitglied ab 1955
+ Polen | Mitglied ab 1955
+ DDR | Mitglied ab 1955
+ Tschechoslowakei | Mitglied ab 1955
+ Ungarn | Mitglied ab 1955
+ Rumänien | Mitglied ab 1955
+ Bulgarien | Mitglied ab 1955
+ Albanien | 1955–1968
- Jugoslawien | kein Mitglied
- Österreich | neutral; kein Mitglied
- Finnland | kein Mitglied
- Norwegen | NATO; kein Mitglied
- Griechenland | NATO; kein Mitglied
- Türkei | NATO; kein Mitglied
- Spanien | kein Mitglied
- China (VR China) | kein Mitglied` },

  // ==================== NATUR UND TIERE ====================
  { id: 'q053', age: 10, topic: 'natur', source: `Welche Bäume sind Nadelbäume?
- Buchsbaum | immergrüner Laubbaum
+ Douglasie
+ Eibe | Nadelbaum ohne Zapfen
- Erle | Laubbaum, hat aber kleine Zapfen
- Ginkgo | hat Blätter, eine ganz eigene Baumgruppe
+ Kiefer
- Kirschlorbeer | immergrüner Laubbaum
+ Latsche
+ Lärche | Nadelbaum, wirft im Herbst die Nadeln ab
+ Mammutbaum
- Olivenbaum | immergrüner Laubbaum
+ Pinie
- Stechpalme | immergrüner Laubbaum
+ Tanne
+ Wacholder
+ Zeder` },
  { id: 'q073', age: 10, topic: 'natur', source: `Welche Tiere gehören zur Familie der Katzen?
- Erdmännchen | Manguste
- Fossa | Raubtier aus Madagaskar, keine echte Katze
+ Gepard
- Ginsterkatze | Schleichkatze, keine echte Katze
- Hyäne | eigene Familie
+ Jaguar
+ Karakal | Wüstenluchs
- Katzenbär | Kleiner Panda
+ Luchs
+ Manul | Wildkatze aus Asien
+ Nebelparder
+ Ozelot
+ Puma
+ Serval
+ Wildkatze
- Zibetkatze | Schleichkatze, keine echte Katze` },
  { id: 'q084', age: 10, topic: 'natur', source: `Welche Tiere sind Wirbeltiere?
+ Aal
+ Axolotl
+ Blindschleiche
+ Fledermaus
+ Hai | Wirbeltier, das Skelett ist aus Knorpel
- Hummer | Krebstier
- Lanzettfischchen | kein Fisch und ohne Wirbelsäule
+ Pinguin
- Qualle | Nesseltier
+ Schildkröte
+ Seekuh
+ Seepferdchen
- Seestern | Stachelhäuter
- Silberfischchen | Insekt
- Tintenfisch | Weichtier
+ Wal` },
  { id: 'q112', age: 10, topic: 'natur', source: `Welche Tiere sind Reptilien?
- Axolotl | Amphibie
+ Blindschleiche | Echse ohne Beine
- Blindwühle | Amphibie
+ Brückenechse
+ Chamäleon
- Feuersalamander | Amphibie
+ Gecko
+ Gilatier
- Gürteltier | Säugetier mit Panzer
+ Kaiman
- Kammmolch | Amphibie
+ Leguan
+ Ringelnatter
- Schuppentier | Säugetier mit Schuppen
+ Sumpfschildkröte
+ Waran` },
  { id: 'q126', age: 10, topic: 'natur', source: `Welche Tiere sind Säugetiere?
+ Ameisenigel | Säugetier, das Eier legt
+ Delfin
+ Erdmännchen
+ Fledermaus
- Flugsaurier | ausgestorbenes Reptil
+ Gürteltier
- Hai | Fisch
- Ichthyosaurier | ausgestorbenes Meeresreptil
- Lederschildkröte
- Pinguin | Vogel
+ Schnabeltier | Säugetier, das Eier legt
+ Schuppentier
+ Seekuh
+ Spitzmaus
- Strauß | Vogel
+ Walross` },
  { id: 'q166', age: 10, topic: 'natur', source: `Welche Tiere sind Insekten?
+ Ameise
- Assel | Krebstier
+ Biene
+ Floh
+ Laus
+ Libelle
+ Marienkäfer
- Milbe | Spinnentier
+ Ohrwurm | Insekt
+ Silberfischchen | Insekt, 6 Beine
- Spinne
- Tausendfüßer | Tausendfüßer, viel mehr als 6 Beine
+ Termite
+ Wasserläufer
- Weberknecht | Spinnentier, 8 Beine
- Zecke | Spinnentier, 8 Beine` },
  { id: 'q167', age: 10, topic: 'natur', source: `Welche Tiere sind Vögel?
+ Eisvogel
+ Emu
- Fledermaus
- Fliegender Fisch
- Flughund | Säugetier
- Flughörnchen
- Flugsaurier | Reptil, kein Vogel
+ Haubentaucher
+ Kasuar | Vogel, kann nicht fliegen
+ Kiwi | Vogel, kann nicht fliegen
+ Kolibri
+ Mauersegler
+ Pelikan
+ Pinguin | Vogel, kann nicht fliegen
- Schnabeltier | Säugetier, legt aber Eier
+ Strauß` },
  { id: 'q168', age: 10, topic: 'natur', source: `Welche Tiere halten einen echten Winterschlaf?
- Braunbär | hält Winterruhe
- Dachs | hält Winterruhe
- Eichhörnchen | hält Winterruhe
+ Feldhamster
+ Fledermaus
- Grasfrosch | fällt in Winterstarre
+ Haselmaus
+ Igel
- Marienkäfer | fällt in Kältestarre
- Maulwurf | ist auch im Winter aktiv
+ Murmeltier
+ Siebenschläfer
- Waschbär | hält Winterruhe
- Weinbergschnecke | fällt in Winterstarre
- Zauneidechse | fällt in Winterstarre
+ Ziesel` },
  { id: 'q169', age: 10, topic: 'natur', source: `Welche Tiere sind Amphibien (Lurche)?
+ Axolotl | Schwanzlurch aus Mexiko
+ Bergmolch
- Blindschleiche | Reptil (Echse ohne Beine)
+ Blindwühle | Lurch ohne Beine
+ Erdkröte
+ Feuersalamander
- Gecko
+ Gelbbauchunke
+ Grottenolm | Schwanzlurch, lebt in Höhlen
- Kaiman
+ Laubfrosch
- Leguan
- Lungenfisch | Fisch, der Luft atmen kann
- Ringelnatter
- Schlammspringer | Fisch, der an Land hüpfen kann
- Wasserschildkröte` },
  { id: 'q175', age: 10, topic: 'natur', source: `Welche Tiere leben in Afrika in freier Wildbahn?
+ Erdmännchen
- Faultier | Südamerika
+ Flamingo | z. B. an ostafrikanischen Seen
+ Gepard
+ Gorilla
- Jaguar | Amerika
+ Krokodil
- Lama | Südamerika
+ Leopard
+ Löwe
+ Nashorn
- Orang-Utan | Borneo und Sumatra
+ Pinguin | Brillenpinguin an der Küste Südafrikas
- Puma | Amerika
+ Schimpanse
- Tiger | Asien` },
  { id: 'q176', age: 10, topic: 'natur', source: `Was wächst unter der Erde?
- Ananas
- Artischocke
- Brokkoli
- Erdbeere | wächst trotz des Namens über der Erde
+ Erdnuss | Die Blüten bohren sich in den Boden, dort reifen die Nüsse.
+ Ingwer | ein Wurzelstock
+ Karotte
+ Kartoffel
+ Knoblauch
- Kohlrabi | Die Knolle wächst über der Erde.
+ Meerrettich
+ Pastinake
+ Radieschen
- Rhabarber
+ Süßkartoffel
+ Topinambur` },
  { id: 'q180', age: 10, topic: 'natur', source: `Was gehört zum Verdauungssystem des Menschen?
+ Bauchspeicheldrüse | bildet Verdauungssäfte
+ Dickdarm
+ Dünndarm
+ Gallenblase
- Herz
- Kehlkopf
+ Leber | bildet die Galle für die Fettverdauung
- Luftröhre | Atmung
- Lunge
+ Magen
- Milz | gehört zum Abwehrsystem
+ Mund
- Niere | reinigt das Blut (Ausscheidung)
+ Speicheldrüsen
+ Speiseröhre
+ Zähne` },
  { id: 'q182', age: 10, topic: 'natur', source: `Welche Tiere legen Eier?
+ Ameisenigel | ein Säugetier, das Eier legt
- Blindschleiche | bringt lebende Junge zur Welt
+ Erdkröte
- Feuersalamander | bringt lebende Larven zur Welt
- Fledermaus
- Guppy | lebendgebärender Fisch
+ Huhn
+ Kiwi
- Kreuzotter | bringt lebende Junge zur Welt
+ Krokodil
+ Lachs
+ Ringelnatter
+ Schildkröte
+ Schnabeltier | ein Säugetier, das Eier legt
- Waldeidechse | bringt bei uns lebende Junge zur Welt
+ Zauneidechse` },
  { id: 'q187', age: 10, topic: 'natur', source: `Welche Tiere sind reine Pflanzenfresser?
+ Biber
- Braunbär | Allesfresser
- Eichhörnchen | frisst auch Vogeleier und junge Vögel
+ Elefant
+ Giraffe
- Huhn | frisst auch Würmer und Insekten
- Igel | frisst vor allem Insekten, Würmer und Schnecken
+ Kaninchen
+ Koala
+ Kuh
- Maulwurf | frisst Regenwürmer und Insekten
+ Pferd
+ Reh
- Schwein | Allesfresser
- Stockente | frisst auch Schnecken und Insekten
+ Zebra` },
  { id: 'q190', age: 10, topic: 'natur', source: `Welche Tiere sind Fische?
+ Aal | ein Fisch
- Axolotl | Lurch, heißt auf Englisch aber „Mexican walking fish“
- Delfin | Säugetier
+ Hai
+ Hering
+ Kugelfisch
+ Muräne
+ Rochen
+ Schlammspringer | ein Fisch, der an Land hüpfen kann
- Seekuh | Säugetier
+ Seepferdchen | ein Fisch
- Seestern | Stachelhäuter
+ Steinbutt
+ Stör
- Tintenfisch | Weichtier
- Wal | Säugetier` },
  { id: 'q005', age: 13, topic: 'natur', source: `Welche Tiere sind kürzer trächtig als der Mensch (ca. 9 Monate)?
+ Braunbär | 6–8 Monate (mit Keimruhe)
- Dachs | bis zu 12 Monate dank Keimruhe
- Delfin | ca. 12 Monate
- Esel | ca. 12 Monate
+ Gorilla | ca. 8,5 Monate
+ Katze | ca. 2 Monate
- Kuh | ca. 9,5 Monate – knapp länger
+ Löwe | ca. 3,5 Monate
+ Orang-Utan | ca. 8,5 Monate
- Pferd | ca. 11 Monate
- Reh | ca. 9,5–10 Monate – das Ei ruht monatelang (Keimruhe)
+ Schaf | ca. 5 Monate
+ Schimpanse | ca. 7,5 Monate
+ Schwein | ca. 4 Monate
+ Wolf | ca. 2 Monate
+ Ziege | ca. 5 Monate` },
  { id: 'q006', age: 13, topic: 'natur', source: `Welche Nutzpflanzen stammen ursprünglich aus Amerika?
- Aubergine | Indien
+ Erdnuss
+ Gartenbohne | Mittel- und Südamerika
- Gurke | Indien
- Kaffee | Äthiopien
+ Kakao
- Karotte | Vorderasien
+ Kartoffel | Peru
+ Kürbis | Amerika
+ Mais | Amerika
+ Paprika
- Reis | Asien
+ Sonnenblume | Nordamerika
+ Tabak | Amerika
+ Tomate | Peru
- Zwiebel | Zentralasien` },
  { id: 'q025', age: 13, topic: 'natur', source: `Welches Tier ist länger trächtig als ein Wildschwein (ca. 135 Tage)?
+ Blauwal | 320-365 Tage
+ Eis-/Braunbär | 240 Tage
- Europ. Feldhase | 42-44 Tage
+ Gämse | 147-190 Tage
+ Gorilla | 251-289 Tage
- Hausmaus | 21-24 Tage
+ Indischer Elefant | 623-660 Tage
- Löwe | 108 Tage
+ Panzernashorn | 480 Tage
- Riesenkänguru | 33 Tage
- Rotfuchs | 52-55 Tage
+ Rothirsch | 280 Tage
+ Sattelrobbe | 355 Tage
+ Schimpanse | 216-261 Tage
- Tiger | 103-110 Tage
- Wildkaninchen | 28-31 Tage` },
  { id: 'q026', age: 13, topic: 'natur', source: `Welches Tier ist leichter als ein Rothirsch (230 kg)?
- Braunbär | 280 kg
+ Forelle | bis 5 kg
+ Karpfen | bis 25 kg
+ Landschildkröte | 2,5 kg
- Lederschildkröte | bis 600 kg
+ Löwe | 130 kg
- männl. Seeelefant | 4000 kg
- Nashorn | 2000 kg
- Pferd | bis 1000 kg
+ Reh | 25 kg
+ Strauß | 90 kg
- Teufelsrochen | bis 600 kg
- Thunfisch | bis 500 kg
- weibl. Seeelefant | 1500 kg
+ Wildschwein | 200 kg
+ Wolf | bis 50 kg` },
  { id: 'q027', age: 13, topic: 'natur', source: `Welche Tiere können älter als 50 Jahre werden?
+ Ara | bis ca. 60–80 Jahre
+ Brückenechse | über 100 Jahre
- Eichhörnchen | ca. 10 Jahre
+ Elefant | bis ca. 70 Jahre
+ Flussperlmuschel | über 100 Jahre
+ Grönlandhai | vermutlich über 250 Jahre
+ Grönlandwal | über 200 Jahre
- Hund | Rekord ca. 30 Jahre
+ Kakadu | bis über 80 Jahre
- Kaninchen | ca. 10 Jahre
- Katze | Rekord ca. 38 Jahre
- Löwe | ca. 15–25 Jahre
- Reh | ca. 15 Jahre
+ Riesenschildkröte | über 150 Jahre
+ Stör | über 100 Jahre
- Wolf | ca. 15 Jahre` },
  { id: 'q028', age: 13, topic: 'natur', source: `Welches Vogelei wiegt mehr als 50 g?
- Birkhuhn | 35 g
- Elster | ca. 10 g
+ Flamingo | 160 g
+ Graugans | ca. 160 g
+ Gänsegeier | 240 g
+ Habicht | ca. 60 g
+ Haushuhn | 60 g
+ Höckerschwan | 350 g
+ Kiwi | ca. 450 g – riesig im Verhältnis zum Vogel
- Lachmöwe | ca. 40 g
+ Pinguin | 100 g
- Rauchschwalbe | 1,7 g
- Saatkrähe | ca. 20 g
+ Silbermöwe | 90 g
+ Uhu | 75 g
+ Weißstorch | ca. 115 g` },
  { id: 'q029', age: 13, topic: 'natur', source: `Welche Tiere können schneller als 50 km/h laufen?
- Eisbär | ca. 40 km/h
- Elefant | ca. 40 km/h
+ Feldhase | bis ca. 70 km/h
+ Gabelbock | bis ca. 85 km/h
+ Gepard | bis ca. 100 km/h
+ Gnu | bis ca. 80 km/h
- Gorilla | ca. 40 km/h
- Krokodil | an Land ca. 15 km/h
+ Känguru | bis ca. 70 km/h
+ Löwe | bis ca. 80 km/h
- Mensch | Rekord ca. 44 km/h (Usain Bolt)
- Nilpferd | ca. 30 km/h
+ Rennpferd | bis ca. 70 km/h
+ Strauß | bis ca. 70 km/h
+ Thomson-Gazelle | bis ca. 80 km/h
+ Windhund | bis ca. 70 km/h` },
  { id: 'q052', age: 13, topic: 'natur', source: `Welche davon sind Edelsteine?
+ Amethyst
+ Aquamarin
- Bernstein | fossiles Harz
+ Diamant
- Elfenbein | Zahnmaterial
+ Granat
- Koralle | Kalkskelett von Tieren
+ Opal
- Perle | organisch, von Muscheln gebildet
- Perlmutt | Muschelschale
+ Rubin
+ Saphir
+ Smaragd
- Strass | Glas
+ Topas
+ Turmalin` },
  { id: 'q004', age: 16, topic: 'natur', source: `Welches Holz ist leichter als Rotbuche (ca. 700 kg/m³)?
+ Balsa | ca. 150 kg/m³
+ Birke | ca. 640
- Bongossi | ca. 1.000
- Buchsbaum | ca. 950
+ Douglasie | ca. 530
- Ebenholz | über 1.000 – sinkt im Wasser
+ Erle | ca. 500
+ Fichte | ca. 450
- Hainbuche | ca. 800 – trotz des Namens keine Buche
+ Kastanie | ca. 590
+ Kiefer | ca. 520
+ Linde | ca. 530
+ Pappel | ca. 450
- Pockholz | ca. 1.200 – sinkt im Wasser
- Robinie | ca. 750
+ Tanne | ca. 450` },
  { id: 'q024', age: 16, topic: 'natur', source: `Welche Bäume können in Deutschland höher als 30 m werden?
+ Bergahorn | bis 35 m
+ Bergulme | bis 40 m
+ Douglasie | über 60 m
- Eberesche | bis 15 m
- Eibe | bis 15 m
+ Eiche | bis 40 m
+ Esche | bis 40 m
- Feldahorn | bis 20 m
+ Fichte | bis 50 m
- Hainbuche | bis 25 m
+ Kiefer | bis 40 m
+ Lärche | bis 45 m
- Magnolie | bis 10 m
+ Rotbuche | bis 40 m
- Salweide | bis 10 m
+ Weißtanne | bis 50 m` },
  { id: 'q103', age: 16, topic: 'natur', source: `Welche Obstsorten sind Äpfel?
- Alexander Lucas | Birne
+ Alkmene
+ Boskoop
- Conference | Birne
+ Elstar
+ Gala
+ Golden Delicious
+ Goldparmäne
- Graf Althanns Reneklode | Pflaume
+ Granny Smith
+ Gravensteiner
- Gute Luise | Birne
+ Idared
+ Jonagold
- Roter Ellerstädter | Pfirsich
- Williams Christ | Birne` },
  { id: 'q123', age: 16, topic: 'natur', source: `Welche Bezeichnungen sind menschliche Knochen?
- Alveole
- Axon
- Bizeps | Muskel
+ Clavicula
- Deltoideus | Muskel (Deltamuskel)
- Dendrit
+ Femur
+ Mandibula
- Neuron
+ Patella
+ Radius
- Retina
- Sarkomer
+ Scapula
+ Sternum
+ Tibia` },

  // ==================== WISSENSCHAFT UND TECHNIK ====================
  { id: 'q090', age: 10, topic: 'technik', source: `Welche Marken bauen Autos (Pkw)?
+ Bugatti
+ BYD | chinesischer Hersteller
+ Cupra
+ Dacia
- Ducati | Motorräder
- Harley-Davidson | Motorräder
+ Honda | baut Autos und Motorräder
- Kawasaki | Motorräder
+ Kia
+ Lada
+ Lancia
- Scania | Lkw und Busse
+ Suzuki | baut Autos und Motorräder
- Vespa | Motorroller
- Yamaha | Motorräder
+ Škoda` },
  { id: 'q118', age: 10, topic: 'technik', source: `Welche Zahlen sind Primzahlen?
- 1 | keine Primzahl (nur ein Teiler)
+ 2 | die einzige gerade Primzahl
+ 23
+ 29
+ 31
+ 37
- 49 | 7 · 7
- 51 | 3 · 17
+ 53
- 57 | 3 · 19
+ 59
+ 67
+ 71
- 87 | 3 · 29
- 91 | 7 · 13
+ 97` },
  { id: 'q122', age: 10, topic: 'technik', source: `Welche Himmelskörper sind Monde?
- Ceres | Zwergplanet
+ Charon | Mond des Pluto
+ Deimos | Mond des Mars
+ Enceladus
- Eris | Zwergplanet
+ Europa | Mond des Jupiter
+ Ganymed
+ Io
+ Kallisto
- Merkur | Planet ohne Mond
+ Phobos | Mond des Mars
- Pluto | Zwergplanet
- Sirius | Stern
+ Titan | Mond des Saturn
+ Triton | Mond des Neptun
- Vesta | Asteroid` },
  { id: 'q128', age: 10, topic: 'technik', source: `Welche Zahlen sind Quadratzahlen?
- 1000
+ 121 | 11 · 11
- 128
+ 144 | 12 · 12
- 150
- 160
+ 169 | 13 · 13
+ 196 | 14 · 14
+ 225 | 15 · 15
- 250
+ 256 | 16 · 16
+ 289 | 17 · 17
+ 324 | 18 · 18
+ 361 | 19 · 19
+ 400 | 20 · 20
- 99` },
  { id: 'q172', age: 10, topic: 'technik', source: `Welche Zahlen sind durch 3 teilbar? (Tipp: Quersumme)
- 100
- 1001 | 7 · 11 · 13
+ 1002
+ 111
+ 123
- 133
+ 201 | 3 · 67
- 202
+ 234
+ 312
+ 405
- 413
+ 519 | 3 · 173
+ 723 | 3 · 241
+ 87 | 3 · 29
- 91 | 7 · 13` },
  { id: 'q173', age: 10, topic: 'technik', source: `Welche Rechnungen ergeben 24? (Punkt vor Strich!)
+ (2 + 4) · 4
- (30 − 2) · 3
- (4 + 4) · 4
- 10 + 2 · 6
+ 100 : 4 − 1
- 100 − 4 · 20
+ 2 + 2 · 11
- 2 + 4 · 4
+ 2 · 2 · 2 · 3
+ 3 · 3 + 15
+ 30 − 2 · 3
+ 4 + 4 · 5
- 48 : 2 · 2
+ 48 : 4 · 2
- 5 + 5 · 2
+ 6 · 6 − 12` },
  { id: 'q183', age: 10, topic: 'technik', source: `Welche Längen sind MEHR als 1 Meter?
- 0,001 km | = genau 1 m
+ 0,0011 km | = 1,1 m
+ 0,002 km | = 2 m
+ 0,01 km | = 10 m
- 0,9 m
+ 1,01 m
- 10 dm | = genau 1 m
+ 10,5 dm | = 1,05 m
- 100 cm | = genau 1 m
- 1000 mm | = genau 1 m
+ 1001 mm
+ 101 cm
+ 11 dm
+ 120 cm
+ 1200 mm
- 999 mm` },
  { id: 'q063', age: 13, topic: 'technik', source: `Welche Abkürzungen gehören zur Computerwelt?
- ABS | Antiblockiersystem
+ CPU | Prozessor
- DNA | Erbsubstanz
- EKG | Elektrokardiogramm
+ GPU | Grafikprozessor
+ HTML
+ LAN
+ PDF
- PKW
+ RAM | Arbeitsspeicher
+ SSD | Solid State Drive
- TÜV
- UNO
+ URL
+ USB | Universal Serial Bus
+ WLAN` },
  { id: 'q117', age: 13, topic: 'technik', source: `Welche davon sind Edelgase?
- Stickstoff
+ Helium
- Jod
+ Xenon
+ Argon
- Chlor
- Kohlenstoff
- Schwefel
- Wasserstoff
- Sauerstoff
+ Oganesson
+ Radon
- Fluor
+ Neon
- Brom
+ Krypton` },
  { id: 'q119', age: 13, topic: 'technik', source: `Welche sind chemische Elemente (keine Verbindungen)?
- Ammoniak
+ Argon
- Bronze | Legierung aus Kupfer und Zinn
+ Calcium
- Ethanol
+ Gold
+ Kalium
- Kalk | Calciumcarbonat
- Kohlendioxid
- Messing | Legierung aus Kupfer und Zink
- Methan
+ Neon
+ Platin
- Schwefelsäure
+ Uran
+ Zink` },
  { id: 'q124', age: 13, topic: 'technik', source: `Welche sind Alkalimetalle?
- Aluminium
- Barium | Erdalkalimetall
- Blei
- Calcium | Erdalkalimetall
- Chrom
+ Cäsium
+ Francium
+ Kalium
+ Lithium
- Magnesium | Erdalkalimetall
+ Natrium
+ Rubidium
- Silicium
- Titan
- Wasserstoff | steht in der 1. Hauptgruppe, ist aber kein Alkalimetall
- Zinn` },
  { id: 'q125', age: 13, topic: 'technik', source: `Welche sind Halogene?
- Argon | Edelgas
+ Astat
+ Brom
+ Chlor
+ Fluor
+ Iod
- Kohlenstoff
- Neon | Edelgas
- Phosphor
- Sauerstoff
- Schwefel
- Selen
- Stickstoff
+ Tenness
- Wasserstoff
- Xenon | Edelgas` },
  { id: 'q133', age: 13, topic: 'technik', source: `Welche davon sind Betriebssysteme?
- Unity
- MySQL
- Photoshop
- Node.js
+ NetBSD
- Word
+ ChromeOS
- React
+ OpenBSD
+ Windows
+ iOS
+ FreeBSD
+ Linux
- PostgreSQL
+ macOS
- Qt` },
  { id: 'q001', age: 16, topic: 'technik', source: `Welche Erfindungen kannte Otto Graf von Bismarck (gestorben 1898)?
- Aspirin | erst 1899 auf dem Markt
+ Automobil | Benz 1886
+ Dieselmotor | 1893
+ Dynamit | 1867
- Elektronenröhre | 1904
+ Glühbirne | 1879
+ Grammophon | Berliner 1887
+ Luftreifen | Dunlop 1888
- Motorflugzeug | Wright 1903
+ Motorrad | Daimler 1885
- Rundfunk | ab 1920er
+ Röntgenstrahlen | 1895
+ Segelflugzeug | Lilienthal 1891
+ Telefon | 1876
- Wankelmotor | 1957
- Zeppelin | erste Fahrt 1900` },
  { id: 'q002', age: 16, topic: 'technik', source: `Welches Material ist bei 1500°C flüssig?
+ Aluminium | 658 °C
+ Blei | 327 °C
+ Bronze | 910 °C
- Chrom | 1800 °C
- Eisen | 1530 °C
+ Glas | 700 °C
+ Gold | 1063 °C
- Graphit | 3830 °C
+ Kochsalz | 802 °C
+ Kupfer | 1083 °C
- Marmor | zersetzen sich; kein Schmelzen bei 1500 °C
+ Messing | 900 °C
+ Nickel | 1452 °C
- Platin | 1770 °C
- Quarz | Schmelzpunkt ~1710 °C (>1500 °C)
+ Stahl | 1450 °C` },
  { id: 'q064', age: 16, topic: 'technik', source: `Welche Elemente sind ausschließlich radioaktiv (kein stabiles Isotop)?
+ Astat
- Blei | stabil – Endprodukt radioaktiver Zerfallsreihen
- Cäsium | stabil; nur Cs-137 ist radioaktiv
+ Francium
- Helium | stabil – entsteht beim Alpha-Zerfall
- Iod | stabil; nur I-131 ist radioaktiv
- Kobalt | stabil; nur Co-60 ist radioaktiv
+ Plutonium
+ Polonium
+ Promethium | Ordnungszahl 61
+ Radium
+ Radon
+ Technetium | leichtestes Element ohne stabiles Isotop (Ordnungszahl 43)
+ Thorium
+ Uran
- Wolfram | stabil` },
  { id: 'q065', age: 16, topic: 'technik', source: `Was sind Stück- oder Zählmaße?
+ Dutzend | 12 Stück
- Elle | Längenmaß
+ Gros | 144 Stück (12 Dutzend)
+ Großgros | 1.728 Stück (12 Gros)
- Klafter | Längen- und Holzmaß
+ Mandel | 15 Stück
+ Mille | 1.000 Stück
- Morgen | Flächenmaß
+ Paar | 2 Stück
- Pfund | Gewichtsmaß
+ Ries | Papiermenge (heute 500 Blatt)
- Scheffel | Hohlmaß für Getreide
+ Schock | 60 Stück
- Ster | Raummaß für Holz
+ Stiege | 20 Stück
+ Zimmer | 40 Stück (Felle)` },
  { id: 'q094', age: 16, topic: 'technik', source: `Welche Marken bauen oder bauten Motorräder?
+ BMW | seit 1923
- Dacia
+ Ducati
- Ferrari
+ Harley-Davidson
+ Kawasaki
+ KTM
- Lamborghini | Autos und Traktoren, keine Motorräder
+ Moto Guzzi
+ MV Agusta
- Seat
- Tesla
+ Triumph | britische Marke
- Volvo
+ Yamaha
+ Zündapp | bis 1984` },
  { id: 'q099', age: 16, topic: 'technik', source: `Welche Autos gab es mit Wankelmotor?
- Audi A2
+ Citroën GS Birotor
- Ford Capri
+ Mazda Cosmo Sport
+ Mazda MX-30 R-EV | Wankelmotor als Stromgenerator
+ Mazda RX-7
+ Mazda RX-8
+ Mercedes-Benz C111 | Versuchsfahrzeug
- NSU Prinz | Hubkolbenmotor
+ NSU Ro 80
+ NSU Spider
- Opel Manta
- Porsche 911
- Trabant
- VW K70 | von NSU entwickelt, aber mit Hubkolbenmotor
- VW Käfer` },
  { id: 'q107', age: 16, topic: 'technik', source: `Welche Bauteile hat ein reines Elektroauto?
+ 12-Volt-Batterie | versorgt Licht und Steuergeräte
+ ABS | Anti-Blockier-System
+ Airbag
- Auspuff
+ Bremsscheiben
+ Elektromotor
- Katalysator
- Kraftstofftank
- Kupplungspedal
+ Kühlkreislauf | kühlt Batterie und Motor
+ Ladebuchse
- Lichtmaschine | ersetzt durch einen Gleichspannungswandler
+ Traktionsbatterie
+ Untersetzungsgetriebe | meist nur ein Gang
+ Wechselrichter
- Zündkerze` },
  { id: 'q109', age: 16, topic: 'technik', source: `Welche Geräte wurden vor 1769 (Wattsche Dampfmaschine) erfunden?
+ Blitzableiter | Franklin 1752
+ Buchdruck | Gutenberg um 1450
+ Dampfkochtopf | Papin 1679
- Dampfschiff | 1783
+ Fernrohr | 1608
- Heißluftballon | 1783
- Konservendose | 1810
- Laufmaschine (Draisine) | Drais 1817
- Mechanischer Webstuhl | 1785
+ Mikroskop | um 1590
- Optischer Telegraf | 1794
+ Pendeluhr | Huygens 1656
+ Quecksilberbarometer | Torricelli 1643
+ Quecksilberthermometer | Fahrenheit 1714
+ Rechenmaschine | Schickard 1623
+ Taschenuhr | Henlein um 1510` },
  { id: 'q121', age: 16, topic: 'technik', source: `Welche davon sind Programmiersprachen?
- Laravel
+ Julia
- NumPy
+ Ruby
+ C
- Unity
+ Swift
+ Java
- Django
- TensorFlow
+ Go
+ C#
- React
+ Kotlin
- Spring
- Flask` },
  { id: 'q135', age: 16, topic: 'technik', source: `Welche Größen sind SI-Basiseinheiten?
+ Kilogramm
- Newton
- Hertz
+ Mol
- Lux
- Volt
+ Sekunde
+ Ampere
+ Candela
- Joule
- Pascal
+ Meter
+ Kelvin
- Watt
- Lumen
- Ohm` },
  { id: 'q145', age: 16, topic: 'technik', source: `Welche Erfindungen stammen aus dem D-A-CH-Raum (Deutschland/Österreich/Schweiz)?
+ Plexiglas (PMMA) | 1933; Röhm (DE)
+ Velcro (Klettband) | 1941 von George de Mestral (Schweiz)
+ Kaffeefilter | 1908; Melitta Bentz (DE)
- Teflon | 1938; Plunkett (USA)
+ Dübel (Nylondübel) | 1958; Artur Fischer (DE)
+ Dieselmotor | 1897; Rudolf Diesel (DE)
- Jeans | Levi Strauss (USA)
- Laser | 1960; Maiman (USA)
- Kugelschreiber | László Bíró (AR/HU)
+ MP3-Verfahren | 1990er; Fraunhofer IIS (DE)
- Post-it | 3M (USA)
+ Aspirin | 1897; Bayer (DE)
+ Quarzarmbanduhr | 1967 Prototyp; Neuchâtel (CH)
- Dynamit | 1867; Alfred Nobel (SE)
- Glühbirne | Edison / Swan (USA / UK)
- Telefon | Bell / Meucci (USA)` },
  { id: 'q147', age: 16, topic: 'technik', source: `Welche der folgenden physikalischen Experimente wurden vor 1900 durchgeführt?
+ Michelson–Morley-Experiment | 1887
- Stern–Gerlach-Experiment | 1922
+ Cavendish-Experiment (Dichte der Erde/Gravitationskonstante) | 1797–98
- Rutherford-Streuversuch (Goldfolie) | 1909
+ Youngs Doppelspalt | 1801
- Millikans Öltröpfchen-Experiment | 1909–1911
+ Fizeau: Lichtgeschwindigkeit im Wasser | 1849
+ Foucaults Pendel | 1851
+ Faraday: elektromagnetische Induktion | 1831
+ Oersted: Magnetnadel und Strom | 1820
+ Hertz: Nachweis elektromagnetischer Wellen | 1886–88
- Davisson–Germer-Experiment | 1927
- Franck–Hertz-Experiment | 1914
+ Joules Paddelrad-Versuch (Mechanik→Wärme) | 1840er
- Michelson–Gale-Experiment | 1925
+ Galileis schiefe Ebene/Fallgesetze | ca. 1600er` },
  { id: 'q148', age: 16, topic: 'technik', source: `Diese Himmelskörper wurden erst teleskopisch entdeckt (nicht schon in der Antike bekannt) – welche?
+ Uranus | 1781; Herschel
+ Neptun | 1846; Galle/Le Verrier
+ Pluto | 1930; Tombaugh
+ Ceres | 1801; Piazzi
+ Pallas | 1802; Olbers
+ Vesta | 1807; Olbers
+ Ganymed (Jupitermond) | 1610; Galilei
+ Titan (Saturnmond) | 1655; Huygens
+ Triton (Neptunmond) | 1846; Lassell
+ Callisto (Jupitermond) | 1610; Galilei
- Merkur | seit der Antike bekannt (nackt sichtbar)
- Venus | seit der Antike bekannt (nackt sichtbar)
- Mars | seit der Antike bekannt (nackt sichtbar)
- Jupiter | seit der Antike bekannt (nackt sichtbar)
- Saturn | seit der Antike bekannt (nackt sichtbar)
- Sirius | seit der Antike bekannt (Stern)` },
  { id: 'q158', age: 16, topic: 'technik', source: `Wer gab berühmten mathematischen Sätzen seinen Namen?
+ Bayes | Satz von Bayes
+ Cantor | Cantors Satz
+ Cauchy | Sätze von Cauchy
- Darwin | Biologe
- Einstein | Physiker
+ Euler | Eulerscher Polyedersatz u. a.
- Faraday | Physiker; kein eponymes Mathe-Theorem
+ Fermat | Fermats letzter Satz
+ Gauß
+ Gödel | Unvollständigkeitssätze
- Kopernikus | Astronom
+ Lagrange | Satz von Lagrange
- Mendelejew | Chemiker
+ Noether | Noethers Theorem
- Pasteur | Chemiker/Mikrobiologe
+ Pythagoras | Satz des Pythagoras` },
  { id: 'q161', age: 16, topic: 'technik', source: `Zwischen 1600 und 1800 entwickelt oder maßgeblich eingeführt – welche Messgeräte/Instrumente?
+ Barometer | Torricelli 1643
- Bolometer | Langley 1878
- Dynamo (Generator) | 1860er
- Elektrischer Telegraf
+ Fernrohr (Teleskop) | ab 1608
- Fotografie (Daguerreotypie) | 1839
- Galvanometer | ab 1820
+ Leydener Flasche | 1745/46
+ Luftpumpe (Vakuumpumpe) | Boyle/Hooke 1650er
+ Marinechronometer | Harrison 1760er
+ Mikroskop | frühes 17. Jh.
+ Pendeluhr | Huygens 1656
+ Quecksilberthermometer | Fahrenheit 1714
+ Sextant | 1757
- Spektroskop | Kirchhoff/Bunsen 1859
+ Voltasche Säule | 1800` },

  // ==================== SPRACHE UND LITERATUR ====================
  { id: 'q150', age: 10, topic: 'sprache', source: `Aus der Sammlung der Brüder Grimm: Welche Märchen gehören dazu?
+ Brüderchen und Schwesterchen
- Das hässliche Entlein | Hans Christian Andersen
+ Das tapfere Schneiderlein
+ Der Hase und der Igel
- Der kleine Muck | Wilhelm Hauff
+ Der süße Brei
- Des Kaisers neue Kleider | Hans Christian Andersen
- Die Schneekönigin | Hans Christian Andersen
+ Die Sterntaler
+ Die zwölf Brüder
+ Jorinde und Joringel
- Kalif Storch | Wilhelm Hauff
+ Rapunzel
+ Schneeweißchen und Rosenrot
+ Tischlein deck dich
- Zwerg Nase | Wilhelm Hauff` },
  { id: 'q171', age: 10, topic: 'sprache', source: `Welche Wörter sind Adjektive (Wiewörter)?
- damit | Konjunktion/Adverb
+ dunkel
+ eisig
+ faul
- gestern | Adverb
- hier | Adverb
+ hungrig
- immer | Adverb
+ leise
+ lila
+ mutig
- oft | Adverb
+ schnell
- sehr | Adverb
- unter | Präposition
+ ängstlich` },
  { id: 'q178', age: 10, topic: 'sprache', source: `Welche Bücher hat Astrid Lindgren geschrieben?
- Das Sams | Paul Maar
+ Die Brüder Löwenherz
- Die kleine Hexe | Otfried Preußler
- Die Mumins | Tove Jansson (Finnland)
+ Ferien auf Saltkrokan
+ Kalle Blomquist
+ Karlsson vom Dach
+ Madita
+ Michel aus Lönneberga
+ Mio, mein Mio
- Nils Holgersson | Selma Lagerlöf (Schweden)
- Pettersson und Findus | Sven Nordqvist (Schweden)
+ Pippi Langstrumpf
+ Rasmus und der Landstreicher
+ Ronja Räubertochter
- Wickie und die starken Männer | Runer Jonsson (Schweden)` },
  { id: 'q186', age: 10, topic: 'sprache', source: `ß oder ss? Welche Wörter schreibt man mit ß? (_ = Lücke)
+ bei_en | beißen
- Bi_ | Biss
+ blo_ | bloß
+ drau_en | draußen
+ Flei_ | Fleiß
+ flie_en | fließen
+ Gefä_ | Gefäß
- gewi_ | gewiss
+ gie_en | gießen
+ Grü_e | Grüße
- mü_en | müssen
- Ri_ | Riss
+ schlie_lich | schließlich
- Schlü_el | Schlüssel
+ Strau_ | Strauß
- wu_te | wusste` },
  { id: 'q188', age: 10, topic: 'sprache', source: `Welche englischen Wörter sind Tiere?
+ bat | Fledermaus
- bean | Bohne
- fork | Gabel
+ fox
+ frog
- gate | Tor
- goal | Tor, Ziel
+ goat | Ziege
+ hedgehog | Igel
+ owl | Eule
- sail | Segel
+ seal | Robbe
+ snail | Schnecke
+ squirrel | Eichhörnchen
+ whale | Wal
- while | während` },
  { id: 'q134', age: 13, topic: 'sprache', source: `Welche sind romanische Sprachen?
- Albanisch | eigener indogermanischer Zweig
- Baskisch | isolierte Sprache
- Dänisch
- Englisch | germanisch – trotz vieler französischer Wörter
+ Galicisch
- Gälisch | Keltische Sprache
+ Italienisch
+ Katalanisch
- Maltesisch | semitische Sprache
- Niederländisch
+ Okzitanisch
+ Portugiesisch
+ Rumänisch
+ Rätoromanisch
+ Spanisch
- Tschechisch` },
  { id: 'q138', age: 13, topic: 'sprache', source: `Welche Wörter im Deutschen sind Lehnwörter aus dem Französischen?
+ Büro | frz. bureau → Büro
+ Chauffeur | frz. chauffeur
+ Etage | frz. étage
+ Friseur | frz. friseur
+ Garage | frz. garage
- Kartoffel | aus dem Italienischen (tartufolo)
- Kindergarten | deutsch (ins Englische entlehnt)
- Konto | aus dem Italienischen
- Mannschaft | deutsch
+ Niveau | frz. niveau
+ Parfum | frz. parfum
+ Portemonnaie | frz. porte-monnaie
+ Restaurant | frz. restaurant
- Risiko | aus dem Italienischen
+ Toilette | frz. toilette
- Wochenende | deutsch` },
  { id: 'q047', age: 16, topic: 'sprache', source: `Welches sind Werke von Friedrich von Schiller?
+ Das Lied von der Glocke
+ Der Handschuh
+ Der Ring des Polykrates
+ Der Taucher
- Der Zauberlehrling | Goethe
+ Die Bürgschaft
+ Die Räuber
- Emilia Galotti | Lessing
- Erlkönig | Goethe
- Götz von Berlichingen | Goethe
- John Maynard | Fontane
+ Kabale und Liebe
+ Maria Stuart
- Nathan der Weise | Lessing
+ Wallenstein
+ Wilhelm Tell` },
  { id: 'q050', age: 16, topic: 'sprache', source: `Welche Titel stammen von Karl May?
+ Am Rio de la Plata
- Der letzte Mohikaner | James Fenimore Cooper
+ Der Schatz im Silbersee
+ Der Schut
- Der Seewolf | Jack London
+ Der Ölprinz | Band 37
- Die Flußpiraten des Mississippi | Friedrich Gerstäcker
- Die Schatzinsel | Robert Louis Stevenson
+ Durch das Land der Skipetaren
+ Durch die Wüste
+ Im Lande des Mahdi
- Lederstrumpf | James Fenimore Cooper
- Lockruf des Goldes | Jack London
+ Old Surehand
+ Weihnacht!
+ Winnetou I` },
  { id: 'q076', age: 16, topic: 'sprache', source: `Welches sind Werke von Johann Wolfgang von Goethe?
- Der Kampf mit dem Drachen | Schiller
+ Der König in Thule
+ Der Rattenfänger
- Der Taucher | Schiller
+ Die Braut von Korinth
- Die Bürgschaft | Schiller
- Die Grenadiere | Heine
- Die Loreley | Heine
- Die Sommernacht | Klopstock
+ Egmont
+ Erlkönig
+ Hermann und Dorothea
+ Prometheus
+ Reineke Fuchs
+ Wandrers Nachtlied
+ West-östlicher Divan` },
  { id: 'q078', age: 16, topic: 'sprache', source: `Welches sind Bücher von Jules Verne?
+ 20.000 Meilen unter dem Meer
- Der Graf von Monte Christo | Alexandre Dumas
- Der Krieg der Welten | H. G. Wells
+ Der Kurier des Zaren
+ Die geheimnisvolle Insel
+ Die Kinder des Kapitän Grant
- Die Schatzinsel | Robert Louis Stevenson
- Die Zeitmaschine | H. G. Wells
+ Fünf Wochen im Ballon
- Metropolis | Thea von Harbou
- Moby Dick | Herman Melville
+ Reise um den Mond
+ Reise um die Erde in 80 Tagen
+ Reise zum Mittelpunkt der Erde
+ Von der Erde zum Mond
+ Zwei Jahre Ferien` },
  { id: 'q139', age: 16, topic: 'sprache', source: `Welche Literaturwerke sind Dramen (keine Romane/Novellen)?
- Buddenbrooks | Thomas Mann; Roman
+ Der Besuch der alten Dame | Dürrenmatt; Drama
- Der Process | Kafka; Roman
- Der Steppenwolf | Hesse; Roman
+ Der zerbrochne Krug | Kleist; Drama
- Die Leiden des jungen Werthers
+ Die Physiker | Dürrenmatt; Drama
- Die Verwandlung | Kafka; Novelle
- Effi Briest | Fontane; Roman
+ Faust | Goethe; Drama
+ Iphigenie auf Tauris | Goethe; Drama
- Kassandra | Christa Wolf; Erzählung
+ Maria Stuart | Schiller; Drama
- Michael Kohlhaas | Kleist; Novelle
+ Nathan der Weise | Lessing; Drama
+ Woyzeck | Büchner; Drama` },
  { id: 'q144', age: 16, topic: 'sprache', source: `Welche Autor:innen erhielten den Literaturnobelpreis?
+ Albert Camus | 1957
- Bertolt Brecht | nie ausgezeichnet
+ Bob Dylan | 2016
- Franz Kafka | nie ausgezeichnet
+ Günter Grass | 1999
+ Heinrich Böll | 1972
+ Hermann Hesse | 1946
+ Herta Müller | 2009
- James Joyce | nie ausgezeichnet
- Jorge Luis Borges | nie ausgezeichnet
- Leo Tolstoi | nie ausgezeichnet
+ Orhan Pamuk | 2006
+ Pablo Neruda | 1971
+ Samuel Beckett | 1969
+ Thomas Mann | 1929
- Virginia Woolf | nie ausgezeichnet` },
  { id: 'q146', age: 16, topic: 'sprache', source: `Wer von diesen Personen nutzte ein Pseudonym?
+ Mark Twain | Samuel Langhorne Clemens
- Thomas Mann | eigener Name
+ Voltaire | François-Marie Arouet
+ George Orwell | Eric Arthur Blair
- Ernest Hemingway | eigener Name
+ Ringelnatz | Hans Bötticher
- Alexandre Dumas | eigener Name
+ Novalis | Georg Philipp Friedrich von Hardenberg
+ Lewis Carroll | Charles Lutwidge Dodgson
- Virginia Woolf | eigener Name
+ Molière | Jean-Baptiste Poquelin
- Leo Tolstoi | eigener Name
+ Saki | Hector Hugh Munro
- Friedrich Schiller | eigener Name
+ Stan Lee | Stanley Martin Lieber
- Arthur Conan Doyle | eigener Name` },
  { id: 'q155', age: 16, topic: 'sprache', source: `Aus der Antike stammende Philosophiebegriffe: Welche gehören dazu?
+ Stoizismus | antik (Stoa)
+ Skepsis (Pyrrhonismus) | antik
+ Eudaimonia | antik (Aristoteles)
+ Arete (Tugend) | antik
+ Logos | antik (Heraklit, Stoa)
+ Dialektik | antik (Platon)
+ Atomismus | antik (Demokrit/Epikur)
+ Katharsis | antik (Aristoteles)
+ Eidos/Idee (Form) | antik (Platon)
+ Hedonismus | antik (Epikur)
- Kategorischer Imperativ | Kant; Neuzeit
- Utilitarismus | Bentham/Mill; Neuzeit
- Existentialismus | 20. Jh.
- Phänomenologie | Husserl; 20. Jh.
- Dialektischer Materialismus | 19.–20. Jh.
- Positivismus | Comte; 19. Jh.` },
  { id: 'q156', age: 16, topic: 'sprache', source: `Zählen diese Sprachen zur indogermanischen Sprachfamilie?
+ Deutsch | IE: germanisch
- Finnisch | nicht IE: uralisch
- Türkisch | nicht IE: turksprachig
+ Englisch | IE: germanisch
+ Russisch | IE: slawisch
- Arabisch | nicht IE: afroasiatisch
+ Polnisch | IE: slawisch
- Ungarisch | nicht IE: uralisch
+ Griechisch | IE: eigene Gruppe
+ Persisch (Farsi) | IE: iranisch
+ Hindi | IE: indoarisch
+ Bengalisch | IE: indoarisch
+ Armenisch | IE: eigene Gruppe
+ Albanisch | IE: eigene Gruppe
+ Walisisch | IE: keltisch
- Baskisch | nicht IE: isolat` },
  { id: 'q164', age: 16, topic: 'sprache', source: `Von Shakespeare – welche Titel sind tatsächlich seine Stücke?
+ Hamlet | Tragödie
+ Macbeth | Tragödie
+ Othello | Tragödie
+ König Lear | Tragödie
+ Romeo und Julia | Tragödie
+ Der Sturm (The Tempest) | Romanze/Spätwerk
+ Ein Sommernachtstraum | Komödie
+ Viel Lärm um Nichts | Komödie
+ Was ihr wollt (Twelfth Night) | Komödie
+ Julius Cäsar | Tragödie
- Faust | Goethe
- Der eingebildete Kranke | Molière
- Warten auf Godot | Beckett
- Drei Schwestern | Tschechow
- Die Physiker | Dürrenmatt
- Die Zauberflöte | Mozart (Oper)` },

  // ==================== MUSIK, FILM UND KUNST ====================
  { id: 'q051', age: 10, topic: 'kultur', source: `Welche Figuren stammen von Disney?
+ Balu | aus „Das Dschungelbuch“
- Biene Maja | Waldemar Bonsels
- Bugs Bunny | Warner Bros.
+ Dagobert Duck
+ Daniel Düsentrieb
- Garfield | Jim Davis
+ Goofy
+ Kater Karlo
- Minions | Illumination
+ Olaf | aus „Die Eiskönigin“
+ Pumbaa
- Pumuckl | Ellis Kaut
- Shrek | DreamWorks
+ Simba
+ Stitch
- Tom und Jerry | MGM` },
  { id: 'q177', age: 10, topic: 'kultur', source: `Welche Musikinstrumente haben Saiten?
- Akkordeon | Metallzungen, keine Saiten
+ Banjo
+ Bratsche
+ Cembalo | Saiten werden angezupft
+ Geige
- Glockenspiel
+ Hackbrett | Saiten werden mit Klöppeln angeschlagen
+ Harfe
+ Klavier | Hämmerchen schlagen auf Saiten
+ Kontrabass
+ Laute
- Mundharmonika
- Orgel | Pfeifen, keine Saiten
- Panflöte
- Xylophon
+ Zither` },
  { id: 'q069', age: 13, topic: 'kultur', source: `Welches sind berühmte Maler?
+ Albrecht Dürer
- Antoni Gaudí | Architekt
- Auguste Rodin | Bildhauer
- Balthasar Neumann | Baumeister
+ Caspar David Friedrich
+ Claude Monet
+ El Greco
+ Emil Nolde
+ Franz Marc
- Ludwig Mies van der Rohe | Architekt
- Max Frisch | Schriftsteller
+ Paul Cézanne
+ Paul Klee
+ Paula Modersohn-Becker
- Tilman Riemenschneider | Bildhauer
+ Tizian` },
  { id: 'q092', age: 13, topic: 'kultur', source: `Welches sind Blasinstrumente?
- Celesta | Tasteninstrument mit Metallplatten
- Cello | Saiteninstrument
- Cembalo
+ Didgeridoo
+ Dudelsack | Sackpfeife, aerophones Blasinstrument
+ Fagott
- Hackbrett | Saiteninstrument
+ Klarinette
+ Kornett
+ Oboe
+ Okarina
+ Piccoloflöte
+ Saxophon | aus Metall, zählt aber zu den Holzblasinstrumenten
- Spinett | Tasteninstrument
+ Tuba
- Xylophon` },
  { id: 'q020', age: 16, topic: 'kultur', source: `Welche Titel gehören zu Krimiserien?
+ Columbo
- Das Traumschiff | Urlaubsserie
+ Der Alte | ZDF
- Der Bergdoktor | Arztserie
+ Der Bulle von Tölz
+ Derrick | ZDF
- Die Fallers | Familienserie aus dem Schwarzwald
+ Die Rosenheim-Cops
- In aller Freundschaft | Krankenhausserie
- Lindenstraße | Seifenoper
+ Mord mit Aussicht
+ Polizeiruf 110
+ Sherlock
+ SOKO Leipzig
+ Tatort | ARD
- Um Himmels Willen | Komödie im Kloster` },
  { id: 'q031', age: 16, topic: 'kultur', source: `Welche Komponisten gehören zur Romantik (1820-1910)?
+ Carl Maria von Weber | 1786-1826
- Carl Philipp Emanuel Bach | 1714-1788
- Claude Debussy | 1862–1918, Impressionismus
+ Felix Mendelssohn Bartholdy | 1809–1847
+ Franz Liszt | 1811–1886
+ Franz Schubert | 1797-1828
+ Frédéric Chopin | 1810–1849
+ Gustav Mahler | 1860-1911
+ Johannes Brahms | 1833-1897
- Joseph Haydn | 1732-1809
- Ludwig van Beethoven | 1770–1827, Wegbereiter, aber Wiener Klassik
- Maurice Ravel | 1875–1937, Impressionismus
+ Richard Strauss | 1864-1949
+ Richard Wagner | 1813-1883
+ Robert Schumann | 1810-1849
- Wolfgang Amadeus Mozart | 1756–1791` },
  { id: 'q032', age: 16, topic: 'kultur', source: `Welche deutschen Filme seit 1985 hatten mehr als 4 Mio. Kinobesucher?
+ (T)Raumschiff Surprise | ca. 9,2 Mio.
- Das Leben der Anderen | ca. 2,3 Mio. – trotz Oscar
+ Das Parfum | ca. 5,5 Mio.
+ Der bewegte Mann | ca. 6,5 Mio.
+ Der Schuh des Manitu | ca. 11,7 Mio.
+ Der Untergang | ca. 4,6 Mio.
- Die Welle | ca. 2,6 Mio.
+ Fack ju Göhte | ca. 7,4 Mio.
+ Good Bye, Lenin! | ca. 6,4 Mio.
- Im Westen nichts Neues (2022) | Netflix-Film, kaum im Kino – trotz 4 Oscars
+ Keinohrhasen | ca. 6,3 Mio.
- Knockin' on Heaven's Door | ca. 3,6 Mio.
- Lola rennt | ca. 2,2 Mio.
+ Otto – Der Film | ca. 8,8 Mio. (1985)
- Toni Erdmann | unter 1 Mio.
+ Werner – Beinhart! | ca. 4,9 Mio.` },
  { id: 'q033', age: 16, topic: 'kultur', source: `Wer gewann zwischen 1980 und 1999 den Oscar als bester Hauptdarsteller?
+ Al Pacino | für „Der Duft der Frauen“
+ Anthony Hopkins | für „Das Schweigen der Lämmer“
- Brad Pitt | 2020 als Nebendarsteller
+ Daniel Day-Lewis | 1989
- Gene Hackman | Hauptdarsteller 1972, 1993 nur Nebendarsteller
- Jack Lemmon | 1973
+ Jack Nicholson | 1997
+ Kevin Spacey | 1999
+ Michael Douglas | 1987
- Morgan Freeman | 2005 als Nebendarsteller
+ Nicolas Cage | 1995
- Peter Finch | 1976
- Richard Dreyfuss | 1977
+ Robert Duvall | 1983
- Tom Cruise | nie
+ Tom Hanks | 1993, 1994` },
  { id: 'q034', age: 16, topic: 'kultur', source: `Wer gewann zwischen 1980 und 1999 den Oscar als beste Hauptdarstellerin?
- Diane Keaton | 1977
+ Emma Thompson | 1992
- Goldie Hawn | 1970 als Nebendarstellerin
+ Helen Hunt | 1997
+ Hilary Swank
- Isabella Rossellini | nie
- Jane Fonda | 1971, 1978
+ Jodie Foster | 1988,1991
- Julia Roberts | erst 2001 für „Erin Brockovich“
+ Katharine Hepburn
- Liza Minnelli
- Meg Ryan | nie
+ Meryl Streep | 1982
- Reese Witherspoon | 2006
- Sandra Bullock | 2010
+ Shirley MacLaine | 1983` },
  { id: 'q039', age: 16, topic: 'kultur', source: `Wobei handelt es sich um James Bond Filme?
+ Der Hauch des Todes
- Der Hexer | Edgar Wallace
+ Der Morgen stirbt nie
- Der Schakal | nach Frederick Forsyth
- Der Spion, der aus der Kälte kam | nach John le Carré
- Der unsichtbare Dritte | Hitchcock
+ Diamantenfieber
- Die drei Tage des Condor | Robert Redford
+ Feuerball
+ GoldenEye
+ Goldfinger
+ Leben und sterben lassen
+ Man lebt nur zweimal
- Mission: Impossible | Tom Cruise
+ Octopussy
+ Skyfall` },
  { id: 'q040', age: 16, topic: 'kultur', source: `Welche Lieder erschienen in den 1960er-Jahren?
- Bridge over Troubled Water | 1970 – knapp
- Griechischer Wein | 1974
- In the Summertime | 1970 – knapp
+ Junge, komm bald wieder
+ Liebeskummer lohnt sich nicht
- Love Me Tender | 1956
+ Marmor, Stein und Eisen bricht
+ Mit 17 hat man noch Träume
+ Puppet on a String
- Rock Around the Clock | 1954
+ Rote Lippen soll man küssen
+ Satisfaction
+ Schuld war nur der Bossa Nova
- We Will Rock You | 1977
+ Yesterday
+ Zwei kleine Italiener` },
  { id: 'q054', age: 16, topic: 'kultur', source: `Wobei handelt es sich um Lieder aus Musicals?
+ Aquarius | Hair
+ Der ewige Kreis | Der König der Löwen
+ Die Musik der Nacht | Das Phantom der Oper
+ Don't Cry for Me Argentina | Evita
+ Es grünt so grün | My Fair Lady
- Habanera | Oper „Carmen“
+ Ich gehör nur mir | Elisabeth
- Königin der Nacht | Arie aus der Oper „Die Zauberflöte“
- Lili Marleen | Soldatenlied
+ Maria | West Side Story
+ Memory | Cats
- Nessun dorma | Oper „Turandot“
- Time to Say Goodbye | Popsong (Bocelli/Brightman)
- Was kann der Sigismund dafür | Operette „Im weißen Rößl“
+ Wenn ich einmal reich wär | Anatevka
+ Willkommen | Cabaret` },
  { id: 'q059', age: 16, topic: 'kultur', source: `Wobei handelt es sich um Kompositionen von W.A. Mozart?
+ Ave verum corpus
+ Bastien und Bastienne
+ Così fan tutte
+ Das Veilchen
- Der Freischütz | Carl Maria von Weber
+ Die Entführung aus dem Serail
- Die Forelle | Schubert
+ Die Hochzeit des Figaro
- Die Schöpfung | Joseph Haydn
+ Die Zauberflöte
+ Don Giovanni
- Don Juan | Tondichtung von Richard Strauss
+ Eine kleine Nachtmusik
- Fidelio | Beethoven
+ Komm, lieber Mai
- Nabucco | Verdi` },
  { id: 'q085', age: 16, topic: 'kultur', source: `Welches sind Opern?
+ Aida
- Anatevka | Musical
+ Carmen
- Carmina Burana | szenische Kantate
+ Der Freischütz
- Der Messias | Oratorium (Händel)
+ Der Rosenkavalier
- Die Fledermaus | Operette
+ Die Zauberflöte
- Feuerwerk | musikalische Komödie
+ Fidelio
+ Hänsel und Gretel
+ Lohengrin
+ Madama Butterfly
- Pariser Leben | Operette
+ Porgy and Bess` },
  { id: 'q098', age: 16, topic: 'kultur', source: `Welches Lied ist von den Beatles?
- (I Can't Get No) Satisfaction | The Rolling Stones
+ A Hard Day's Night
+ Get Back
+ Help!
- Imagine | John Lennon solo
+ Lady Madonna
+ Let It Be
- Live and Let Die | Paul McCartney & Wings
- My Generation | The Who
- My Sweet Lord | George Harrison solo
+ Nowhere Man
+ Ob-La-Di, Ob-La-Da
+ Penny Lane
+ She Loves You
- Waterloo Sunset | The Kinks
+ Yellow Submarine` },
  { id: 'q110', age: 16, topic: 'kultur', source: `Wer hat den Eurovision Song Contest gewonnen?
+ ABBA
- Al Bano & Romina Power
- Cliff Richard | zweimal knapp Zweiter/Dritter
+ Céline Dion | 1988 für die Schweiz
- Guildo Horn | 1998 Platz 7
+ Johnny Logan
- Karel Gott
+ Lena
+ Loreen
- Michael Schulte | 2018 Platz 4
+ Måneskin
+ Nicole
+ Sandie Shaw
- Stefan Raab | 2000 Platz 5 als Sänger
+ Udo Jürgens
+ Vicky Leandros | 1972 für Luxemburg` },
  { id: 'q111', age: 16, topic: 'kultur', source: `Bei welchen Filmen führte Alfred Hitchcock Regie?
+ Bei Anruf Mord
- Charade | Stanley Donen – oft für einen Hitchcock gehalten
+ Das Fenster zum Hof
- Der dritte Mann | Carol Reed
- Der Hexer | Edgar-Wallace-Verfilmung
+ Der unsichtbare Dritte
+ Die 39 Stufen
- Die Teuflischen | Henri-Georges Clouzot
+ Die Vögel
+ Frenzy
+ Marnie
+ Psycho
- Tote schlafen fest | Howard Hawks
+ Vertigo
- Warte, bis es dunkel ist | Terence Young
+ Über den Dächern von Nizza` },
  { id: 'q137', age: 16, topic: 'kultur', source: `Welche Komponisten waren Zeitgenossen von Mozart (1756–1791)?
+ Antonio Salieri | 1750–1825
+ Carl Ditters von Dittersdorf | 1739–1799
+ Carl Philipp Emanuel Bach | 1714–1788
+ Christoph Willibald Gluck | 1714–1787
- Franz Schubert | 1797–1828 (nach Mozart)
- Frédéric Chopin | 1810–1849 (Romantik)
+ Giovanni Paisiello | 1740–1816
- Gustav Mahler | 1860–1911 (spätromantisch)
+ Johann Nepomuk Hummel | 1778–1837
- Johann Sebastian Bach | 1685–1750 – starb sechs Jahre vor Mozarts Geburt
- Johannes Brahms | 1833–1897 (spätromantisch)
+ Joseph Haydn | 1732–1809
+ Ludwig van Beethoven | 1770–1827
+ Michael Haydn | 1737–1806
+ Muzio Clementi | 1752–1832
- Richard Wagner | 1813–1883 (später)` },
  { id: 'q143', age: 16, topic: 'kultur', source: `Welche Gemälde/Werke gehören zum Barock?
+ Allegorie der Malerei (Vermeer) | ca. 1666–68; Barock
+ Berufung des hl. Matthäus (Caravaggio) | 1599–1600; Barock
- Campbell's Soup Cans (Warhol)
- Das Abendmahl (Leonardo) | 1495–1498; Renaissance
- Der Schrei (Munch) | 1893; Expressionismus
+ Die Anatomie des Dr. Tulp (Rembrandt) | 1632; Barock
- Die Geburt der Venus (Botticelli) | 1480er; Renaissance
- Die große Welle vor Kanagawa (Hokusai)
+ Die Nachtwache (Rembrandt) | 1642; Barock/Niederländ. Goldenes Zeitalter
- Die Schule von Athen (Raffael) | 1510/11; Hochrenaissance
+ Die Verzückung der hl. Teresa (Bernini)
- Guernica (Picasso) | 1937; Kubismus
- Impression, Sonnenaufgang (Monet) | 1872; Impressionismus
+ Judith enthauptet Holofernes (Caravaggio) | ca. 1599; Frühbarock
+ Las Meninas (Velázquez) | 1656; spanischer Barock
+ Mädchen mit dem Perlenohrring (Vermeer) | ca. 1665; Barock` },
  { id: 'q152', age: 16, topic: 'kultur', source: `Wer komponierte im Zwölftonstil (Dodekaphonie)?
+ Arnold Schönberg | Begründer; 1920er
+ Anton Webern | Zweite Wiener Schule
+ Alban Berg | Zweite Wiener Schule
+ Ernst Krenek | ab späten 1920ern
+ Luigi Dallapiccola | ital. Dodekaphonie
+ Milton Babbitt | US-Serialismus
+ Igor Strawinsky | späte Phase seriell
+ Pierre Boulez | Serialismus
- Johann Sebastian Bach | Barock; nicht dodekaphon
- Giuseppe Verdi | Oper des 19. Jh.
- Richard Strauss | Spätromantik; nicht dodekaphon
- Sergei Rachmaninow | Spätromantik
- Pjotr Iljitsch Tschaikowski | Romantik
- Edward Elgar | Spätromantik
- Claude Debussy | Impressionismus
- Jean Sibelius | Spätromantik/Moderne` },
  { id: 'q159', age: 16, topic: 'kultur', source: `Aus Giuseppe Verdis Feder – welche Operntitel gehören dazu?
+ Aida | 1871
- Carmen | Bizet
- Der Barbier von Sevilla | Rossini
- Die Zauberflöte | Mozart
+ Don Carlos | 1867
+ Falstaff | 1893
+ Il Trovatore | 1853
- La Bohème | Puccini
+ La Traviata | 1853
+ Macbeth | 1847/65
+ Nabucco | 1842
- Norma | Bellini
+ Otello | 1887
+ Rigoletto | 1851
- Tosca | Puccini
+ Un ballo in maschera | 1859` },

  // ==================== RELIGION ====================
  { id: 'q049', age: 10, topic: 'religion', source: `Welche dieser Personen kommen im Alten Testament vor?
- Barnabas | Neues Testament
+ Batseba
+ Daniel
+ Debora
+ Ester
+ Gideon
+ Jona
+ Josef | Sohn Jakobs (der Josef im Neuen Testament ist ein anderer)
- Lydia | Neues Testament
+ Mirjam | Schwester von Mose
- Nikodemus | Neues Testament
+ Rahel
+ Simson
- Stephanus | Neues Testament
- Timotheus | Neues Testament
- Zachäus | Neues Testament` },
  { id: 'q104', age: 10, topic: 'religion', source: `Wer gehört zu den zwölf Jüngern (Aposteln) Jesu?
+ Andreas
- Barnabas | Begleiter des Paulus
+ Bartholomäus
+ Jakobus
+ Johannes
+ Judas Iskariot
+ Judas Thaddäus
- Lukas | Evangelist
- Markus | Evangelist
+ Matthäus
- Paulus | Apostel, aber nicht einer der Zwölf
+ Petrus
+ Philippus
+ Simon Zelotes
- Stephanus | erster Märtyrer
+ Thomas` },
  { id: 'q191', age: 10, topic: 'religion', source: `Welche Tiere kommen in der Bibel vor?
+ Bär | David verteidigte seine Schafe gegen Löwe und Bär (1. Samuel 17,34)
- Eichhörnchen | kommt in der Bibel nicht vor
+ Esel | Bileams Eselin spricht (4. Mose 22); Jesus reitet auf einem Esel nach Jerusalem
+ Frosch | eine der Plagen in Ägypten (2. Mose 8)
+ Hahn | Bevor der Hahn kräht, wird Petrus Jesus dreimal verleugnen (Matthäus 26,34)
+ Hase | als unreines Tier genannt (3. Mose 11,6)
+ Heuschrecke | Johannes der Täufer aß Heuschrecken und wilden Honig (Matthäus 3,4)
+ Kamel | „Eher geht ein Kamel durch ein Nadelöhr …“ (Matthäus 19,24)
- Känguru | lebt in Australien
+ Löwe | Daniel in der Löwengrube (Daniel 6)
- Papagei | kommt in der Bibel nicht vor
- Pinguin | lebt auf der Südhalbkugel
+ Rabe | Raben versorgen Elia mit Brot und Fleisch (1. Könige 17,6)
+ Schwein | der verlorene Sohn muss Schweine hüten (Lukas 15,15)
- Tiger | kommt in der Bibel nicht vor
- Zebra | kommt in der Bibel nicht vor` },
  { id: 'q192', age: 10, topic: 'religion', source: `Was kommt in der Weihnachtsgeschichte der Bibel wirklich vor?
- drei Könige | Matthäus nennt weder Könige noch ihre Zahl; auf drei kam man wegen der drei Geschenke
+ Engel | verkünden den Hirten die Geburt (Lukas 2,9–14)
+ Flucht nach Ägypten | Josef flieht mit Maria und Jesus vor Herodes (Matthäus 2,13–15)
+ Hirten | auf dem Feld bei Bethlehem (Lukas 2,8)
+ Kaiser Augustus | befiehlt die Volkszählung (Lukas 2,1)
+ Krippe | „… und legte ihn in eine Krippe“ (Lukas 2,7)
+ König Herodes | lässt die Kinder in Bethlehem töten (Matthäus 2,16)
+ Myrrhe | Geschenk neben Gold und Weihrauch (Matthäus 2,11)
- Ochse und Esel | stehen nicht in der Weihnachtsgeschichte, sondern kommen aus Jesaja 1,3 und späteren Legenden
- Schnee | kommt in der Weihnachtsgeschichte nicht vor
- Stall | die Bibel nennt nur eine Krippe (Futtertrog), keinen Stall
+ Stern | führt die Sterndeuter (Matthäus 2,2)
+ Sterndeuter | „Weise aus dem Morgenland“, in neueren Übersetzungen „Sterndeuter“ (Matthäus 2,1)
- Tannenbaum | Brauch aus viel späterer Zeit
+ Windeln | „… und wickelte ihn in Windeln“ (Lukas 2,7)
- Wirt | „kein Raum in der Herberge“ – ein Wirt wird nicht erwähnt` },
  { id: 'q193', age: 10, topic: 'religion', source: `Wer war in der Bibel ein König?
+ Ahab | König von Israel, Gegenspieler Elias
+ Darius | ließ Daniel in die Löwengrube werfen (Daniel 6)
+ David | zweiter König Israels
- Elia | Prophet
- Goliat | Krieger der Philister
+ Herodes | König von Judäa zur Zeit von Jesu Geburt
+ Hiskia | König von Juda
- Josef | Verwalter über ganz Ägypten, der Zweite nach dem Pharao (1. Mose 41,40)
+ Josia | König von Juda, wurde schon mit acht Jahren König (2. Könige 22,1)
+ Melchisedek | König von Salem, segnete Abraham (1. Mose 14,18)
- Mose | Anführer beim Auszug aus Ägypten, aber kein König
+ Nebukadnezar | König von Babylon
- Pilatus | römischer Statthalter, kein König
+ Salomo | Sohn Davids, baute den Tempel
- Samuel | Prophet und Richter, salbte die Könige Saul und David
+ Saul | erster König Israels` },
  { id: 'q194', age: 13, topic: 'religion', source: `Welche Zahlenangaben stimmen mit der Bibel überein?
+ 10 Plagen trafen Ägypten | 2. Mose 7–12
+ 12 Stämme hatte Israel | nach den zwölf Söhnen Jakobs
- 12 Söhne hatte Abraham | zwölf Söhne hatte Jakob; Abraham hatte acht
+ 153 Fische fingen die Jünger nach Ostern | Johannes 21,11
+ 3 Tage und Nächte war Jona im Fisch | Jona 2,1
- 3 Weise kamen zur Krippe | ihre Zahl wird nicht genannt; auf drei kam man wegen der drei Geschenke
+ 30 Silberstücke bekam Judas | Matthäus 26,15
+ 40 Jahre dauerte die Wüstenwanderung | 4. Mose 14,33
+ 40 Tage regnete es bei der Sintflut | 1. Mose 7,12
- 40 Tage war Jona im Fisch | drei Tage und drei Nächte; 40 Tage gab Jona Ninive Zeit zur Umkehr
+ 5 Brote und 2 Fische für 5000 Männer | Speisung der Fünftausend (Markus 6,38–44)
- 7 Brote für 5000 Männer | mit sieben Broten wurden 4000 satt (Markus 8,1–9)
+ 7-mal zog Israel am letzten Tag um Jericho | am siebten Tag siebenmal (Josua 6,15)
+ 969 Jahre wurde Metuschelach alt | der älteste Mensch der Bibel (1. Mose 5,27)
- Am 6. Tag ruhte Gott | am siebten Tag (1. Mose 2,2)
- Mit 12 Jahren wurde Josia König | mit acht Jahren (2. Könige 22,1)` },
  { id: 'q195', age: 13, topic: 'religion', source: `Welche biblischen Ereignisse spielen auf einem Berg?
+ Abraham soll Isaak opfern | auf einem Berg im Land Morija (1. Mose 22,2)
- Das Pfingstwunder | in einem Haus in Jerusalem
- Der Turmbau zu Babel | in einer Ebene im Land Schinar (1. Mose 11,2)
- Der Zug durchs Schilfmeer | durch das Meer
+ Die Arche setzt auf | auf dem Gebirge Ararat (1. Mose 8,4)
+ Die Bergpredigt | Matthäus 5,1
+ Die Himmelfahrt Jesu | vom Ölberg aus (Apostelgeschichte 1,12)
- Die Hochzeit zu Kana | in einem Dorf in Galiläa
- Die Taufe Jesu | im Jordan
+ Die Verklärung Jesu | auf einem hohen Berg (Matthäus 17,1)
+ Elia besiegt die Baalspropheten | auf dem Berg Karmel (1. Könige 18,19–40)
+ Gott gibt die Zehn Gebote | auf dem Berg Sinai (2. Mose 19–20)
- Jakobs Traum von der Himmelsleiter | in Bet-El, den Kopf auf einem Stein (1. Mose 28)
+ Jesus betet in Getsemane | am Ölberg (Lukas 22,39)
+ Jesus wird versucht | der Teufel führt ihn auf einen sehr hohen Berg (Matthäus 4,8)
+ Mose stirbt | „Stirb auf dem Berge“ – auf dem Nebo, mit Blick ins verheißene Land (5. Mose 32,49–50; 34,1–5)` },
  { id: 'q196', age: 13, topic: 'religion', source: `„Ich bin …“ – Was sagt Jesus in der Bibel über sich selbst?
+ … das A und das O | Offenbarung 22,13
+ … das Brot des Lebens | Johannes 6,35
- … das Lamm Gottes | so nennt ihn Johannes der Täufer: „Siehe, das ist Gottes Lamm“ (Johannes 1,29)
+ … das Licht der Welt | Johannes 8,12
- … das Salz der Erde | „Ihr seid das Salz der Erde“ – sagt Jesus zu den Jüngern (Matthäus 5,13)
- … das Wasser des Lebens | Jesus verspricht lebendiges Wasser (Johannes 4,10), sagt aber nicht „Ich bin“
- … der Fels | „Du bist Petrus …“ (Matthäus 16,18); Paulus nennt Christus den Fels (1. Korinther 10,4)
+ … der gute Hirte | Johannes 10,11
+ … der helle Morgenstern | Offenbarung 22,16
+ … der wahre Weinstock | Johannes 15,1
+ … der Weg, die Wahrheit und das Leben | Johannes 14,6
- … der Weinberg | Bild für Israel (Jesaja 5); Jesus nennt sich den Weinstock
+ … die Auferstehung und das Leben | Johannes 11,25
+ … die Tür | Johannes 10,9
- … eine Stimme, die in der Wüste ruft | sagt Johannes der Täufer über sich (Johannes 1,23, nach Jesaja 40,3)
+ … sanftmütig und von Herzen demütig | Matthäus 11,29` },
  { id: 'q197', age: 13, topic: 'religion', source: `Welche Bücher gehören zum Neuen Testament?
+ 2. Johannesbrief | nur 13 Verse
+ Apostelgeschichte | geschrieben von Lukas, Fortsetzung seines Evangeliums
- Barnabasbrief | frühchristliche Schrift, nicht in der Bibel
- Esra | Altes Testament
+ Hebräerbrief | Verfasser unbekannt
+ Jakobusbrief | Luther nannte ihn eine „stroherne Epistel“
- Jesus Sirach | Weisheitsbuch des Alten Testaments (bei Luther Apokryphen)
+ Judasbrief | vorletztes Buch der Bibel; stammt nicht vom Verräter Judas
- Judit | Spätschrift des Alten Testaments (bei Luther Apokryphen)
- Maleachi | letztes Buch des Alten Testaments in christlichen Bibeln
+ Offenbarung | letztes Buch der Bibel
+ Philemonbrief | kürzester Paulusbrief, nur ein Kapitel
+ Philipperbrief
+ Römerbrief
- Thomasevangelium | Spruchsammlung aus dem 2. Jahrhundert, nicht in der Bibel
+ Titusbrief` },
  { id: 'q011', age: 16, topic: 'religion', source: `Wer lebte zur Zeit von Mose (persönlicher Kontakt)?
+ Aaron | Bruder
+ Amram | Vater
+ Bileam | Prophet
- Jakob | Erzvater, lebte Generationen früher
+ Jitro | Schwiegervater
- Josef | Sohn Jakobs, lebte vor Mose
+ Josua | Nachfolger
+ Kaleb | Kundschafter
+ Korach | Aufrührer
- Levi | Stammvater, lebte vor Mose
- Michal | Frau Davids
+ Mirjam | Schwester
+ Nadab | Sohn Aarons, Priester
- Rut | lebte zur Richterzeit
- Samuel | lebte Jahrhunderte später
+ Zippora | Frau` },
  { id: 'q012', age: 16, topic: 'religion', source: `Welche Frauen kommen im Neuen Testament vor?
- Batseba | Altes Testament
- Debora | Altes Testament
+ Elisabeth
+ Eunike | Mutter von Timotheus
+ Hanna | Prophetin im Tempel (Lk 2)
+ Herodias
+ Lydia | Purpurverkäuferin
+ Maria Magdalena
+ Marta
+ Priszilla | Aquilas Frau
- Rahel | Altes Testament
- Rebekka | Altes Testament
- Rut | Altes Testament
+ Salome | Mutter des Jakobus
- Sara | Altes Testament
+ Tabita` },
  { id: 'q013', age: 16, topic: 'religion', source: `Welche der folgenden Bücher des AT kündigen den Messias an?
+ 1. Mose | 1. Mose 3,15
+ 4. Mose | 4. Mose 24,17
+ 5. Mose | 5. Mose 18,15
- Esra
- Ester
+ Jeremia | Kap. 23,5
+ Jesaja 53 | bekanntestes Kapitel
+ Jesaja 61 | Lukas 4 (Geist d. Herrn)
+ Maleachi | Mal. 3,1
+ Micha | Micha 5,1
- Nahum
- Nehemia
- Psalm 117 | kürzester Psalm der Bibel
+ Psalm 22 | Leiden Jesus am Kreuz
+ Sacharja | z. B. 9,9
- Sprüche` },
  { id: 'q102', age: 16, topic: 'religion', source: `Welche Gleichnisse gibt es im Lukas-Evangelium?
- Arbeiter im Weinberg | Mt 20, 1-6
+ Barmherziger Samariter | Lk 10, 30-37
- Die zehn Jungfrauen | Mt 25,1–13
+ Hausbau auf Sand/Fels | Lk 6, 47-49
+ Reicher Kornbauer | Lk 12, 16-21
+ Reicher Mann und armer Lazarus | Lk 16, 19-31
+ Sauerteig | Lk 13, 20f
- Schalksknecht | Mt 18, 23-35
- Schatz im Acker | Mt 13,44
- Selbstwachsende Saat | Mk 4, 26-29
+ Senfkorn | Lk 13, 18f
+ Sämann | Lk 8, 5-8
+ Unehrlicher Verwalter | Lk 16, 1-8
- Unkraut unter dem Weizen | Mt 13, 24-30
+ Verlorener Sohn | Lk 15, 11-32
+ Verlorenes Schaf | Lk 15, 4-7` },
  { id: 'q105', age: 16, topic: 'religion', source: `Wer wird in der Bibel als Prophet bezeichnet?
+ Ahija | 1. Könige 11, 29
+ Bileam | 4. Mose 22,5
- Boas | Ehemann Ruts
- Datan | Aufrührer gegen Mose
+ Elia | 1. Könige 18,36
+ Gad | 1. Samuel 22,5
+ Hosea | Hosea 1,1
- Jakob | Erzvater
- Joab | Heerführer Davids
+ Johannes der Täufer | Lukas 7,28
+ Micha | Jeremia 26, 18
- Nehemia | Statthalter in Jerusalem
- Omri | König Israels
+ Sacharja | Sacharja 1,1
+ Samuel | 1. Samuel 3,20
+ Zefanja | Zefanja 1,1` },
  { id: 'q198', age: 16, topic: 'religion', source: `Wer bekam in der Bibel einen neuen Namen?
+ Abram | → Abraham (1. Mose 17,5)
+ Daniel | → Beltschazar, am Hof in Babylon (Daniel 1,7)
- David | kein neuer Name
- Elia | kein neuer Name
+ Eljakim | → Jojakim, vom Pharao Necho (2. Könige 23,34)
+ Gideon | → Jerubbaal, „Baal streite mit ihm“ (Richter 6,32)
+ Hoschea, Sohn Nuns | → Josua, von Mose umbenannt (4. Mose 13,16)
+ Jakob | → Israel (1. Mose 32,29)
- Johannes der Täufer | der Name wurde gegen den Familienbrauch gewählt (Lukas 1,59–63), aber nicht geändert
+ Josef (Sohn Jakobs) | → Zafenat-Paneach, vom Pharao (1. Mose 41,45)
- Maria | kein neuer Name
+ Mattanja | → Zedekia, von Nebukadnezar (2. Könige 24,17)
- Mose | den Namen gab ihm die Tochter des Pharao (2. Mose 2,10), er wurde aber nicht umbenannt
- Noah | kein neuer Name
+ Sarai | → Sara (1. Mose 17,15)
+ Simon (Jünger) | → Kephas, übersetzt „Fels“ (Johannes 1,42; Matthäus 16,18)` },
  { id: 'q199', age: 16, topic: 'religion', source: `Welcher Beruf passt zur biblischen Person?
- Abel – Ackerbauer | Abel war Schäfer, Kain Ackerbauer (1. Mose 4,2)
+ Amos – Hirte | „… ein Rinderhirt, der Maulbeerfeigen ritzt“ (Amos 7,14)
- David – Schmied | David war Hirte
- Johannes (Jünger) – Zöllner | Fischer wie sein Bruder Jakobus
- Josef (Sohn Jakobs) – Zimmermann | Verwalter in Ägypten; Zimmermann war Josef, der Mann Marias
+ Kain – Ackerbauer | 1. Mose 4,2
+ Lukas – Arzt | „Lukas, der Arzt, der Geliebte“ (Kolosser 4,14)
+ Lydia – Purpurhändlerin | aus der Stadt Thyatira; sie ließ sich in Philippi taufen (Apostelgeschichte 16,14–15)
+ Matthäus – Zöllner | Matthäus 10,3
+ Mose – Hirte | hütete die Schafe seines Schwiegervaters Jitro (2. Mose 3,1)
+ Nehemia – Mundschenk | Mundschenk des persischen Königs (Nehemia 1,11)
- Noah – Fischer | Noah war Ackermann und pflanzte einen Weinberg (1. Mose 9,20)
+ Paulus – Zeltmacher | Apostelgeschichte 18,3
+ Petrus – Fischer
+ Simon in Joppe – Gerber | bei ihm wohnte Petrus (Apostelgeschichte 9,43)
- Zachäus – Fischer | Oberzöllner in Jericho (Lukas 19,2)` },
  { id: 'q200', age: 16, topic: 'religion', source: `Welche biblischen Personen sind Frauen?
+ Abigajil | klug, später Frau Davids (1. Samuel 25)
+ Debora | Richterin und Prophetin (Richter 4)
- Elisa | Prophet, Nachfolger Elias
- Esra | Priester und Schriftgelehrter
- Hosea | Prophet
+ Hulda | Prophetin zur Zeit König Josias (2. Könige 22,14)
+ Jaël | tötete den Feldherrn Sisera (Richter 4,21)
- Joel | Prophet
- Jona | Prophet
+ Junia | „berühmt unter den Aposteln“ (Römer 16,7); lange als Mann „Junias“ gelesen
- Micha | Prophet
+ Mirjam | Schwester des Mose, Prophetin (2. Mose 15,20)
+ Noomi | Schwiegermutter Ruts
+ Phöbe | versah den Dienst an der Gemeinde in Kenchreä (Römer 16,1)
+ Tabita | von Petrus auferweckt (Apostelgeschichte 9,36–41)
+ Zippora | Frau des Mose` },

  // ==================== SPORT UND SPIELE ====================
  { id: 'q056', age: 10, topic: 'sport', source: `Welche Sportarten waren bei den Olympischen Sommerspielen 2024 in Paris dabei?
+ Badminton
- Baseball | nicht 2024, wieder 2028
+ BMX
+ Breaking | Breakdance, 2024 zum ersten Mal
- Cricket | erst wieder 2028
- Flag Football | erst 2028
+ Handball
- Karate | nur 2021 in Tokio
+ Moderner Fünfkampf
- Schach
+ Skateboarding
+ Sportklettern
- Squash | erst 2028
+ Surfen | Wettkämpfe auf Tahiti
+ Tischtennis
+ Trampolin` },
  { id: 'q060', age: 10, topic: 'sport', source: `Welche dieser Spiele sind Kartenspiele?
+ Bridge
+ Canasta
- Domino | mit Spielsteinen
+ Doppelkopf
- Halma | Brettspiel
- Kniffel | Würfelspiel
- Mahjong | mit Spielsteinen
+ Mau-Mau
- Mikado | mit Holzstäbchen
- Mühle | Brettspiel
+ Phase 10
+ Quartett
+ Rommé
+ Schafkopf
+ Schwarzer Peter
+ Skip-Bo` },
  { id: 'q074', age: 10, topic: 'sport', source: `Welche Straßen gibt es im klassischen deutschen Monopoly?
+ Badstraße
+ Bahnhofstraße
- Bergstraße
- Bismarckstraße
+ Chausseestraße
+ Hafenstraße
- Kaiserstraße
- Lindenstraße
- Marktplatz
+ Münchener Straße
+ Neue Straße
+ Opernplatz
+ Rathausplatz
- Rathausstraße | Es heißt Rathausplatz.
+ Schillerstraße
+ Theaterstraße` },
  { id: 'q179', age: 10, topic: 'sport', source: `Welche Sportarten spielt man mit einem Ball?
+ Baseball
+ Cricket
- Curling | gespielt wird mit Steinen
- Darts
- Eishockey | gespielt wird mit einem Puck
+ Faustball
- Fechten
+ Floorball | auch Unihockey genannt
+ Golf
+ Lacrosse
+ Polo | zu Pferd mit Schläger und Ball
- Ringtennis | gespielt wird mit einem Gummiring
+ Rugby
+ Squash
- Ultimate Frisbee
+ Wasserball` },
  { id: 'q062', age: 13, topic: 'sport', source: `Welche Staaten waren schon Gastgeber einer Fußball-Weltmeisterschaft der Männer?
+ Argentinien | 1978
- Australien
+ Chile | 1962
+ England | 1966
+ Italien | 1934 und 1990
+ Katar | 2022
- Kolumbien | sollte 1986 ausrichten, gab aber ab
- Niederlande
- Portugal | erst 2030 (mit Spanien und Marokko)
+ Schweden | 1958
+ Schweiz | 1954
+ Südafrika | 2010
+ Südkorea | 2002 mit Japan
- Ungarn
+ Uruguay | 1930
- Österreich | nur die EM 2008` },
  { id: 'q114', age: 13, topic: 'sport', source: `In welchen Städten fanden Olympische Sommerspiele statt?
+ Amsterdam
+ Antwerpen | 1920
+ Barcelona
- Buenos Aires
+ Helsinki
- Istanbul | mehrfach beworben, nie Gastgeber
- Kopenhagen
- Madrid | mehrfach beworben, nie Gastgeber
+ Melbourne
+ Mexiko-Stadt
+ Montreal
- New York
+ Paris | 1900, 1924 und 2024
+ St. Louis | 1904
+ Stockholm
- Wien` },
  { id: 'q042', age: 16, topic: 'sport', source: `Welche Vereine gewannen den Europapokal der Landesmeister bzw. die Champions League?
- Arsenal London | 2006 im Finale verloren
+ Aston Villa | 1982
- Atlético Madrid | dreimal im Finale verloren
- Bayer 04 Leverkusen | 2002 im Finale verloren
+ Borussia Dortmund | 1997
+ FC Barcelona
+ FC Porto
- FC Valencia | zweimal im Finale verloren
+ Feyenoord Rotterdam
- Glasgow Rangers
+ Hamburger SV | 1983
+ Nottingham Forest | 1979/1980
+ Olympique Marseille
+ Roter Stern Belgrad
+ Steaua Bukarest
- Werder Bremen` },
  { id: 'q044', age: 16, topic: 'sport', source: `Wobei handelt es sich um deutsche Olympiasieger?
+ Armin Hary
- Bernhard Langer | Golfprofi
+ Birgit Fischer
+ Boris Becker | 1992 im Doppel mit Michael Stich
+ Claudia Pechstein
+ Dieter Baumann
- Dirk Nowitzki | keine Olympiamedaille
- Franziska van Almsick | viele Medaillen, aber nie Gold
+ Heide Rosendahl
+ Jan Ullrich
- Jürgen Klinsmann | 1988 nur Bronze
+ Magdalena Neuner
+ Rosi Mittermaier
- Rudi Altig | Radweltmeister, kein Olympiasieger
+ Steffi Graf
- Toni Sailer | Österreicher` },
  { id: 'q070', age: 16, topic: 'sport', source: `Welche Vereine waren bisher schon einmal Dt. Fußballmeister?
- Arminia Bielefeld
+ Bayer 04 Leverkusen | 2024
+ Eintracht Frankfurt
- FC St. Pauli
+ Fortuna Düsseldorf
+ Hannover 96 | 1938 und 1954
+ Holstein Kiel | 1912
+ Karlsruher FV | 1910
- Kickers Offenbach
- MSV Duisburg
+ Rapid Wien | 1941, während Österreich zum Deutschen Reich gehörte
+ Rot-Weiss Essen
- SC Freiburg
+ SpVgg Fürth
+ TSV 1860 München
- VfL Bochum` },
  { id: 'q080', age: 16, topic: 'sport', source: `Welche dieser deutschen Fußballspieler war Weltmeister?
+ Bernd Hölzenbein
+ Berti Vogts
- Harald Schumacher | zweimal Vizeweltmeister
+ Horst Eckel
+ Klaus Augenthaler
- Klaus Fischer
+ Mario Götze
- Matthias Sammer | Europameister 1996
- Michael Ballack | Vizeweltmeister 2002
- Oliver Kahn | Vizeweltmeister 2002
+ Philipp Lahm
+ Rainer Bonhof
+ Rudi Völler
+ Sepp Maier
+ Thomas Häßler
- Uwe Seeler | Vizeweltmeister 1966` },
  { id: 'q088', age: 16, topic: 'sport', source: `Welches sind Gesamtsieger der Tour de France?
+ Bernard Hinault
+ Chris Froome
+ Eddy Merckx
- Erik Zabel | sechsmal Grünes Trikot
+ Fausto Coppi
+ Greg LeMond
+ Jacques Anquetil
+ Jan Ullrich
+ Jonas Vingegaard
- Lance Armstrong | seine 7 Siege (1999–2005) wurden wegen Dopings aberkannt
- Mark Cavendish | Rekord an Etappensiegen
+ Miguel Induráin
- Peter Sagan | siebenmal Grünes Trikot
- Raymond Poulidor | achtmal auf dem Podium, nie Gesamtsieger
- Richard Virenque | siebenmal Bergwertung
+ Tadej Pogačar` },
  { id: 'q096', age: 16, topic: 'sport', source: `Wer wurde genau einmal Formel-1-Weltmeister?
+ Alan Jones
+ Damon Hill | 1996 – sein Vater Graham wurde zweimal Weltmeister
- Emerson Fittipaldi | 1972 und 1974
- Fernando Alonso | 2005 und 2006
- Graham Hill | 1962 und 1968
+ Jacques Villeneuve
+ James Hunt
- Jim Clark | 1963 und 1965
+ Jochen Rindt
+ Jody Scheckter
+ Keke Rosberg
+ Kimi Räikkönen | 2007
- Mika Häkkinen | 1998 und 1999
- Nelson Piquet | 1981, 1983 und 1987
+ Nico Rosberg | 2016
+ Phil Hill | Formel-1-Weltmeister 1961` },
  { id: 'q097', age: 16, topic: 'sport', source: `Wer hat mehr Länderspiele als Andreas Brehme (86)?
+ Bastian Schweinsteiger | 121
+ Franz Beckenbauer | 103
- Gerd Müller | 62
- Jérôme Boateng | 76
+ Jürgen Klinsmann | 108
+ Lothar Matthäus | 150
+ Lukas Podolski | 130
+ Manuel Neuer | 124
- Mario Götze | 63
- Mats Hummels | 78
+ Miroslav Klose | 137
- Oliver Kahn | 86 – genau gleich viele
+ Per Mertesacker | 104
+ Philipp Lahm | 113
+ Thomas Müller | 131
- Uwe Seeler | 72` },
  { id: 'q113', age: 16, topic: 'sport', source: `Welche Vereine waren bereits DFB-Pokalsieger?
- 1. FC Union Berlin | 2001 im Finale verloren
- Arminia Bielefeld | 2025 im Finale verloren
+ Bayer 04 Leverkusen
+ Dresdner SC | 1940, 1941
+ Fortuna Düsseldorf | 1979, 1980
+ Hannover 96
- Hertha BSC | nie – 1993 verloren die Hertha-Amateure das Finale
+ Karlsruher SC
+ KFC Uerdingen | 1985
+ Kickers Offenbach | 1970
- MSV Duisburg | viermal im Finale verloren
+ Rapid Wien | 1938 (Tschammerpokal)
+ Schwarz-Weiß Essen
- SV Waldhof Mannheim
+ TSV 1860 München
- VfL Bochum | zweimal im Finale verloren` },
  { id: 'q116', age: 16, topic: 'sport', source: `In welchen Orten fanden Olympische Winterspiele statt?
- Berchtesgaden
+ Calgary
+ Chamonix
+ Cortina d'Ampezzo | 1956 und 2026 (mit Mailand)
- Davos | nie Olympia
- Denver | erhielt die Spiele 1976, gab sie aber zurück
+ Grenoble
- Grindelwald
- Kitzbühel | nie Olympia
- Lahti | oft Weltmeisterschaften, nie Olympia
+ Lillehammer
+ Nagano
+ Oslo
+ Sapporo
+ Sarajevo
+ Squaw Valley` },
  { id: 'q154', age: 16, topic: 'sport', source: `Athen 1896: Welche Sportarten waren im Programm der ersten modernen Olympischen Spiele?
+ Leichtathletik | 1896
+ Radsport | 1896
+ Fechten | 1896
+ Turnen | 1896
+ Schießen | 1896
+ Schwimmen | 1896
+ Tennis | 1896
+ Gewichtheben | 1896
+ Ringen (griechisch-römisch) | 1896
- Fußball | nicht 1896
- Boxen | erst 1904
- Rugby | erst 1900
- Basketball | erst 1936
- Eishockey | Winterspiele; nicht 1896
- Rudern | 1896 abgesagt (Wetter)
- Segeln | 1896 abgesagt` }
];
