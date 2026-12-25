/*
 * Begriffe für den „Tabu-Sprint“, alle selbst zusammengestellt.
 * Eine Zeile pro Karte: Begriff | drei Wörter, die beim Erklären naheliegen und deshalb verboten sind.
 * Der Begriff selbst und seine Teile sind immer verboten und stehen deshalb nicht noch einmal dahinter.
 * Nach Änderungen ausführen: node werkzeuge/begriffe-pruefen.mjs
 */
window.TABUSPRINT_BEGRIFFE = [
  {
    id: 'haus',
    name: 'Zu Hause',
    text: `
Regenschirm | nass, Griff, aufspannen
Zahnbürste | putzen, Mund, Bad
Kühlschrank | kalt, Küche, Lebensmittel
Waschmaschine | Kleidung, schleudern, sauber
Staubsauger | Teppich, Boden, Beutel
Wecker | aufstehen, klingeln, morgens
Kopfkissen | Bett, schlafen, weich
Fernbedienung | umschalten, Knöpfe, Sofa
Schlüssel | Tür, Schloss, aufmachen
Spiegel | Bad, ansehen, Glas
Toilettenpapier | Klo, Rolle, abwischen
Badewanne | Wasser, Schaum, liegen
Treppe | Stufen, hoch, Stockwerk
Steckdose | Strom, Kabel, Wand
Kerze | Wachs, Docht, anzünden
Schere | schneiden, Papier, scharf
Besen | kehren, Stiel, Hexe
Mülleimer | Abfall, wegwerfen, Tonne
Rucksack | tragen, Schultern, packen
Brille | sehen, Gläser, Nase
Geldbeutel | Münzen, Scheine, bezahlen
Taschentuch | Nase, schnäuzen, Papier
Handtuch | abtrocknen, nass, Bad
Bügeleisen | Hemd, Falten, heiß
Föhn | Haare, trocken, Luft
Kamm | Haare, Zinken, Frisur
Teppich | Boden, weich, fliegen
Vorhang | Fenster, zuziehen, Stoff
Briefkasten | Post, einwerfen, gelb
Klingel | Tür, Knopf, Besuch
Matratze | Bett, liegen, Federn
Toaster | Brot, Scheiben, Frühstück
Topf | kochen, Herd, Deckel
Gabel | Messer, Löffel, Essen
Dosenöffner | Blech, Konserve, Deckel
Hammer | Nagel, schlagen, Werkzeug
Leiter | Sprossen, klettern, hoch
Taschenlampe | Licht, dunkel, Batterie
Gießkanne | Blumen, Wasser, Garten
Rasenmäher | Gras, kurz, Garten
Kleiderbügel | Schrank, aufhängen, Haken
Schublade | Kommode, herausziehen, Schrank
Sofa | Couch, sitzen, Wohnzimmer
Pflaster | Wunde, kleben, Blut
Thermometer | Fieber, Temperatur, Grad
Nadel | Faden, nähen, spitz
Reißverschluss | Jacke, Hose, zumachen
Knopf | Hemd, Loch, annähen
Schal | Hals, Winter, warm
Handschuhe | Finger, Winter, kalt
Socken | Füße, Schuhe, Paar
Backofen | Kuchen, heiß, Küche
Waage | Gewicht, Kilo, Bad
Zahnpasta | Tube, putzen, Minze
`
  },
  {
    id: 'natur',
    name: 'Tiere und Natur',
    text: `
Elefant | Rüssel, grau, groß
Giraffe | Hals, lang, Afrika
Pinguin | Vogel, Eis, Antarktis
Igel | Stacheln, Winterschlaf, Garten
Fledermaus | Nacht, Höhle, Vampir
Schnecke | langsam, Schleim, Haus
Schmetterling | Raupe, Flügel, bunt
Biene | Honig, Stachel, summen
Spinne | Netz, acht, Angst
Krokodil | Zähne, Nil, Reptil
Känguru | Beutel, Australien, hüpfen
Kamel | Höcker, Wüste, reiten
Eichhörnchen | Nüsse, Baum, Schwanz
Maulwurf | Hügel, blind, graben
Papagei | bunt, sprechen, Vogel
Chamäleon | Farbe, Zunge, anpassen
Delfin | Meer, klug, springen
Hai | Flosse, Zähne, gefährlich
Qualle | Strand, glibberig, brennen
Tintenfisch | Arme, Saugnäpfe, Meer
Frosch | grün, quaken, Teich
Schildkröte | Panzer, langsam, alt
Zebra | Streifen, Pferd, Afrika
Löwe | Mähne, König, brüllen
Wolf | Rudel, heulen, Rotkäppchen
Hahn | krähen, Hühner, Mist
Kuh | Milch, muh, Weide
Schaf | Wolle, Herde, blöken
Specht | klopfen, Baum, Schnabel
Eule | Nacht, Uhu, weise
Mücke | stechen, Blut, jucken
Ameise | klein, Haufen, fleißig
Marienkäfer | Punkte, rot, Glück
Dinosaurier | ausgestorben, Urzeit, Knochen
Faultier | langsam, Baum, hängen
Regenbogen | Farben, Sonne, Himmel
Gewitter | Blitz, Donner, Regen
Vulkan | Lava, ausbrechen, Berg
Erdbeben | wackeln, Stärke, Katastrophe
Wasserfall | Fluss, stürzen, hoch
Schneemann | Karotte, Winter, bauen
Nebel | grau, sehen, Herbst
Tornado | Sturm, wirbeln, USA
Wüste | Sand, heiß, trocken
Kaktus | Stacheln, Wüste, grün
Sonnenblume | gelb, Kerne, groß
Löwenzahn | Pusteblume, gelb, Wiese
Pilz | Wald, giftig, Hut
Tannenbaum | Weihnachten, Nadeln, grün
Kastanie | Herbst, braun, sammeln
Vollmond | Nacht, rund, Werwolf
Ebbe | Flut, Meer, Nordsee
Sternschnuppe | wünschen, Himmel, Nacht
`
  },
  {
    id: 'essen',
    name: 'Essen und Trinken',
    text: `
Spaghetti | Nudeln, Tomatensoße, Italien
Pizza | Italien, Käse, rund
Döner | Türkei, Fleisch, Fladenbrot
Pommes | Kartoffeln, Fett, Ketchup
Brezel | Salz, Lauge, Bäcker
Maultaschen | schwäbisch, Füllung, Brühe
Bratwurst | Grill, Senf, Brötchen
Sushi | Japan, Fisch, Reis
Pfannkuchen | Teig, flach, Eier
Spiegelei | Huhn, Pfanne, Dotter
Popcorn | Kino, Mais, süß
Zuckerwatte | Jahrmarkt, Stiel, klebrig
Wassermelone | Kerne, rot, Sommer
Banane | gelb, krumm, Affe
Zitrone | sauer, gelb, Limonade
Ananas | Stacheln, Hawaii, gelb
Erdbeere | rot, Sommer, Marmelade
Kokosnuss | Palme, Milch, hart
Zwiebel | weinen, schneiden, Schichten
Knoblauch | Vampir, stinken, Zehe
Chili | scharf, rot, Mexiko
Gurke | grün, Salat, sauer
Spinat | grün, Popeye, Eisen
Brokkoli | grün, Gemüse, Röschen
Maiskolben | gelb, Körner, Butter
Kartoffelbrei | stampfen, Milch, Beilage
Suppe | Löffel, Teller, heiß
Honig | Biene, süß, Brot
Marmelade | Brot, Früchte, Glas
Butter | Brot, streichen, Fett
Käse | Milch, Löcher, Maus
Joghurt | Becher, Milch, Löffel
Schokolade | Kakao, braun, Tafel
Gummibärchen | bunt, Tüte, Süßigkeit
Kaugummi | Blasen, Minze, spucken
Lutscher | Stiel, Zunge, süß
Eisdiele | Kugel, Waffel, Sommer
Schlagsahne | Kuchen, weiß, Milch
Geburtstagstorte | Kerzen, ausblasen, Alter
Lebkuchen | Weihnachten, Gewürze, Herz
Plätzchen | Weihnachten, backen, ausstechen
Osterei | Hase, bemalen, suchen
Müsli | Frühstück, Milch, Haferflocken
Croissant | Frankreich, Frühstück, Hörnchen
Cola | braun, Zucker, Getränk
Tee | Beutel, heiß, England
Kaffee | Koffein, wach, Bohnen
Apfelsaft | Most, pressen, Getränk
Strohhalm | trinken, Plastik, saugen
Kochlöffel | Holz, rühren, Topf
Serviette | Mund, abwischen, Papier
Trinkgeld | Kellner, Restaurant, extra
Picknick | Decke, Wiese, Korb
Speisekarte | Restaurant, bestellen, Gerichte
Fischstäbchen | Panade, Tiefkühltruhe, Kapitän
`
  },
  {
    id: 'schule',
    name: 'Schule',
    text: `
Hausaufgaben | nachmittags, vergessen, Lehrer
Pausenbrot | essen, Dose, schmieren
Zeugnis | Noten, Halbjahr, Eltern
Klassenfahrt | Bus, Jugendherberge, Woche
Tafel | Kreide, schreiben, wischen
Stundenplan | Fächer, Montag, Uhrzeit
Radiergummi | Bleistift, Fehler, weg
Füller | Tinte, Patrone, schreiben
Taschenrechner | Mathe, Tasten, Zahlen
Geodreieck | Winkel, messen, Mathe
Zirkel | Kreis, Spitze, Mathe
Lineal | gerade, Zentimeter, Strich
Spickzettel | abschreiben, schummeln, heimlich
Klassenarbeit | Note, lernen, schreiben
Nachsitzen | Strafe, länger, bleiben
Schulranzen | Rücken, Bücher, tragen
Sekretariat | Büro, krank, anrufen
Hausmeister | reparieren, Schlüssel, Werkzeug
Vertretung | krank, Lehrer, Ersatz
Sportunterricht | Halle, Turnen, Umkleide
Pausenhof | draußen, spielen, Klingel
Referat | Vortrag, Folien, Thema
Gruppenarbeit | zusammen, vier, Team
Wandertag | Ausflug, laufen, Klasse
Abitur | Abschluss, Prüfung, Studium
Klassensprecher | wählen, Stellvertreter, SMV
Ferien | frei, Sommer, sechs Wochen
Einschulung | Tüte, erste, Kind
Diktat | vorlesen, Rechtschreibung, Fehler
Vokabeln | Englisch, lernen, Wörter
Wörterbuch | nachschlagen, Übersetzung, dick
Atlas | Karten, Erdkunde, Länder
Mikroskop | vergrößern, klein, Biologie
Klassenbuch | eintragen, fehlen, Lehrer
Elternabend | Mütter, Lehrer, Versammlung
Mensa | Essen, Mittag, Tablett
Bibliothek | Bücher, ausleihen, leise
Schulbus | fahren, morgens, Haltestelle
Feueralarm | Sirene, Übung, Sammelplatz
Hitzefrei | Sommer, warm, heimgehen
Lesezeichen | Buch, Seite, Band
Textmarker | gelb, anstreichen, Stift
Locher | Blatt, Ordner, stanzen
Tintenkiller | blau, löschen, Füller
Beamer | Leinwand, Bild, Decke
Turnbeutel | Sport, Schuhe, Stoff
Schwamm | Tafel, nass, wischen
Stuhlkreis | sitzen, Mitte, rund
Aufsatz | schreiben, Deutsch, Einleitung
Schulleiter | Chef, Büro, Direktor
Nachhilfe | schlecht, Noten, üben
Praktikum | Beruf, Betrieb, Woche
Schultheater | Bühne, Rolle, Aufführung
`
  },
  {
    id: 'orte',
    name: 'Orte und Reisen',
    text: `
Eiffelturm | Paris, hoch, Frankreich
Freiheitsstatue | New York, Fackel, grün
Pyramide | Ägypten, Pharao, Dreieck
Brandenburger Tor | Berlin, Säulen, Pferde
Neuschwanstein | Schloss, König Ludwig, Bayern
Chinesische Mauer | lang, Asien, Wall
Nordpol | kalt, Eisbär, oben
Mallorca | Insel, Spanien, Strand
Venedig | Gondel, Italien, Kanäle
London | England, Big Ben, König
Kolosseum | Rom, Gladiatoren, Arena
Schwarzwald | Kuckucksuhr, Tannen, Bollenhut
Bodensee | Konstanz, Schweiz, Wasser
Alpen | Berge, Ski, Schweiz
Flughafen | Koffer, Start, Terminal
Bahnhof | Züge, Gleis, abfahren
Tankstelle | Benzin, Auto, Zapfsäule
Supermarkt | einkaufen, Kasse, Wagen
Krankenhaus | Arzt, operieren, Bett
Bauernhof | Kühe, Traktor, Stall
Freizeitpark | Achterbahn, Eintritt, Spaß
Zoo | Tiere, Käfig, Eintritt
Kino | Film, Leinwand, Popcorn
Museum | Ausstellung, alt, Kunst
Kirche | Glocken, beten, Turm
Friedhof | Grab, tot, Blumen
Gefängnis | Gitter, Verbrecher, Zelle
Leuchtturm | Meer, Schiffe, Licht
Spielplatz | Rutsche, Schaukel, Kinder
Freibad | Becken, schwimmen, Sommer
Campingplatz | Zelt, Wohnwagen, Urlaub
Hotel | übernachten, Zimmer, Urlaub
Jugendherberge | Stockbett, übernachten, Klassenfahrt
Baustelle | Kran, Helm, Bagger
Parkhaus | Auto, Stockwerke, Schranke
Autobahn | schnell, Stau, Ausfahrt
Tunnel | Berg, dunkel, durchfahren
Brücke | Fluss, überqueren, Pfeiler
Insel | Wasser, Strand, Palme
Strand | Sand, Meer, baden
Kreuzfahrt | Schiff, Meer, Kabine
Reisepass | Grenze, Ausweis, Ausland
Koffer | packen, Rollen, Urlaub
Landkarte | Weg, falten, Maßstab
Souvenir | Urlaub, Andenken, mitbringen
Postkarte | Urlaub, Briefmarke, Grüße
Stau | Autos, warten, stehen
Fahrkarte | Zug, Automat, Schaffner
U-Bahn | Tunnel, Stadt, Zug
Zebrastreifen | Straße, überqueren, Fußgänger
Ampel | rot, grün, Kreuzung
Kompass | Norden, Nadel, Richtung
Sonnenbrand | Creme, rot, Haut
Rathaus | Bürgermeister, Stadt, Amt
Aufzug | hoch, Knopf, Stockwerk
Rolltreppe | Kaufhaus, stehen, hoch
`
  },
  {
    id: 'freizeit',
    name: 'Sport und Freizeit',
    text: `
Fußball | Tor, kicken, Mannschaft
Elfmeter | Tor, schießen, Foul
Schiedsrichter | Pfeife, Karte, Spiel
Abseits | Fußball, Regel, Stürmer
Basketball | Korb, werfen, groß
Tischtennis | Schläger, Platte, klein
Volleyball | Netz, pritschen, Strand
Seepferdchen | Abzeichen, schwimmen, Kind
Marathon | laufen, lang, Kilometer
Staffellauf | Stab, übergeben, vier
Weitsprung | Sand, Anlauf, Meter
Trampolin | hüpfen, Garten, Netz
Kletterhalle | Seil, Wand, sichern
Skateboard | Rollen, Brett, Halfpipe
Schlittschuhe | Eis, Kufen, Halle
Skifahren | Schnee, Piste, Stöcke
Schlitten | Schnee, Hügel, ziehen
Reiten | Pferd, Sattel, Stall
Judo | Matte, Gürtel, Japan
Schach | König, Brett, matt
Puzzle | Teile, Bild, zusammensetzen
Joker | Karte, ersetzen, lachen
Würfel | sechs, Zahl, werfen
Versteckspiel | suchen, zählen, finden
Topfschlagen | Geburtstag, Löffel, Augen
Flaschendrehen | Kreis, Wahrheit, Pflicht
Schnitzeljagd | Hinweise, suchen, Geburtstag
Luftballon | aufblasen, platzen, bunt
Feuerwerk | Silvester, Rakete, knallen
Fasching | Kostüm, Konfetti, verkleiden
Halloween | Kürbis, Süßes, verkleiden
Adventskalender | Türchen, Dezember, Schokolade
Geburtstag | Geschenke, Kuchen, Alter
Karaoke | singen, Text, Mikrofon
Konzert | Musik, Bühne, Band
Schlagzeug | Trommel, Stöcke, laut
Gitarre | Saiten, zupfen, Instrument
Klavier | Tasten, Flügel, Instrument
Blockflöte | blasen, Löcher, Grundschule
Zaubertrick | Hase, Hut, Karten
Zirkus | Clown, Zelt, Manege
Achterbahn | schnell, Looping, Freizeitpark
Riesenrad | drehen, Jahrmarkt, Gondel
Angeln | Fisch, Haken, See
Schlafsack | Zelt, übernachten, warm
Lagerfeuer | Holz, Stockbrot, warm
Lenkdrachen | Wind, Schnur, Herbst
Selfie | Handy, Foto, selbst
Comic | Bilder, Sprechblase, Heft
Krimi | Mord, Kommissar, Täter
Tagebuch | geheim, schreiben, Erlebnisse
Flohmarkt | alt, verkaufen, Stand
Tanzkurs | Paar, Walzer, Schritte
Fitnessstudio | Muskeln, Geräte, Training
Weltmeister | Pokal, gewinnen, Titel
Olympische Spiele | Ringe, vier Jahre, Medaille
Sandburg | Strand, Schaufel, bauen
Hängematte | Bäume, schaukeln, liegen
`
  },
  {
    id: 'berufe',
    name: 'Berufe und Leute',
    text: `
Feuerwehr | löschen, brennen, Schlauch
Polizei | Blaulicht, Verbrecher, Uniform
Pilotin | Flugzeug, Cockpit, fliegen
Zahnarzt | bohren, Mund, Loch
Tierärztin | Hund, impfen, krank
Bäcker | Brot, früh, Teig
Metzgerin | Wurst, Fleisch, Theke
Friseur | Haare, schneiden, Salon
Gärtnerin | Blumen, pflanzen, Beet
Lehrer | Schule, Unterricht, Noten
Koch | Küche, Essen, Mütze
Kellnerin | Restaurant, bedienen, Tablett
Architekt | Haus, zeichnen, planen
Richterin | Urteil, Hammer, Robe
Anwalt | Gericht, verteidigen, Gesetz
Detektivin | Lupe, Fall, beobachten
Astronaut | Weltall, Rakete, schweben
Taxifahrer | Auto, gelb, bezahlen
Busfahrerin | lenken, Haltestelle, Leute
Lokführer | Zug, Schienen, Bahn
Müllabfuhr | Tonne, orange, abholen
Schornsteinfeger | Dach, schwarz, Glück
Dachdeckerin | Ziegel, oben, Haus
Maler | Farbe, Pinsel, Wand
Elektrikerin | Kabel, Strom, Licht
Klempner | Rohr, Wasser, verstopft
Tischlerin | Holz, Möbel, sägen
Automechanikerin | Werkstatt, reparieren, Motor
Schäfer | Herde, Hund, Wiese
Imker | Bienen, Honig, Schutzanzug
Försterin | Wald, Bäume, Jagd
Fischer | Netz, Boot, Meer
Kapitän | Schiff, Mütze, Steuer
Taucherin | Flasche, unter Wasser, Fische
Schauspieler | Film, Rolle, Bühne
Sängerin | Stimme, Lied, Mikrofon
Clown | Nase, Zirkus, lustig
Model | Laufsteg, Kleidung, schön
Moderatorin | Fernsehen, Sendung, ansagen
Fotograf | Kamera, Bild, Linse
Influencerin | Follower, Werbung, Internet
Autor | Buch, schreiben, Roman
Dirigentin | Orchester, Stab, Takt
Trainer | Mannschaft, Sport, Bank
Bürgermeisterin | Rathaus, Stadt, gewählt
Bundeskanzler | Regierung, Berlin, Politik
König | Krone, Thron, Schloss
Ritter | Burg, Rüstung, Schwert
Pirat | Augenklappe, Schiff, Schatz
Cowboy | Hut, Pferd, Lasso
Hexe | Besen, zaubern, Märchen
Babysitterin | Kind, aufpassen, Eltern
Hebamme | Geburt, Kind, Krankenhaus
Apotheker | Medikamente, Rezept, verkaufen
Krankenpfleger | Patient, Spritze, Station
Postbotin | Brief, Paket, austragen
Stuntman | gefährlich, Film, springen
Programmiererin | Computer, Code, Software
Dolmetscher | Sprache, übersetzen, Ausland
Zauberer | Stab, Trick, Kaninchen
`
  },
  {
    id: 'technik',
    name: 'Medien und Technik',
    text: `
Smartphone | telefonieren, Apps, Bildschirm
Tastatur | tippen, Buchstaben, Computer
Computermaus | klicken, Kabel, Zeiger
Passwort | geheim, anmelden, Zeichen
WLAN | Internet, Router, kabellos
Ladekabel | Akku, Handy, Steckdose
Kopfhörer | Ohren, Musik, leise
Emoji | lachen, Gesicht, Nachricht
Hashtag | Raute, Zeichen, Beitrag
Livestream | Video, Internet, gleichzeitig
Podcast | hören, Folge, reden
Videospiel | Konsole, Controller, zocken
Drohne | fliegen, Kamera, Propeller
Roboter | Maschine, Blech, programmieren
Künstliche Intelligenz | Computer, Chatbot, lernen
Suchmaschine | Internet, googeln, finden
QR-Code | scannen, Quadrat, Kamera
Screenshot | Bildschirm, Foto, speichern
Drucker | Papier, Patrone, Tinte
USB-Stick | speichern, Daten, klein
Akku | laden, leer, Strom
Satellit | Erde, Weltall, kreisen
Rakete | Weltall, Start, Mond
Navi | Route, abbiegen, Auto
Elektroauto | laden, Batterie, fahren
Hubschrauber | Rotor, fliegen, landen
Flugzeug | Flügel, Pilot, Luft
E-Scooter | Roller, leihen, Stadt
Fahrradhelm | Kopf, Schutz, aufsetzen
Fernseher | Programm, Sofa, gucken
Nachrichten | Sprecher, abends, Welt
Werbung | Pause, kaufen, Produkt
Wetterbericht | Regen, morgen, Vorhersage
Radio | Sender, hören, Musik
Zeitung | lesen, Papier, täglich
Schreibmaschine | tippen, alt, Papier
Armbanduhr | Zeit, Handgelenk, Zeiger
VR-Brille | aufsetzen, virtuell, Spiel
3D-Drucker | Kunststoff, Schicht, Modell
Kamera | Foto, Linse, Bild
Stativ | Kamera, drei, wackeln
Mikrofon | singen, sprechen, laut
Lautsprecher | Musik, Box, Ton
Gruppenchat | Nachricht, Klasse, schreiben
Sprachnachricht | aufnehmen, abhören, reden
Spam | Mail, Werbung, löschen
Update | neu, Version, installieren
Fake News | falsch, Lüge, Internet
Cloud | speichern, Wolke, Internet
Papierkorb | löschen, wegwerfen, Müll
Saugroboter | putzen, Boden, allein
Solaranlage | Dach, Sonne, Strom
Windrad | drehen, Strom, Flügel
Mikrowelle | aufwärmen, Küche, Essen
`
  },
  {
    id: 'knifflig',
    name: 'Knifflig',
    text: `
Neid | gönnen, eifersüchtig, haben
Langeweile | nichts, gähnen, Beschäftigung
Zufall | Glück, geplant, plötzlich
Heimweh | vermissen, zu Hause, traurig
Mut | Angst, trauen, tapfer
Geheimnis | verraten, flüstern, wissen
Freundschaft | mögen, vertrauen, beste
Lampenfieber | aufgeregt, Auftritt, Bühne
Schadenfreude | lachen, Pech, andere
Ungeduld | warten, schnell, nervös
Gerechtigkeit | fair, gleich, Gesetz
Ausrede | Entschuldigung, Lüge, Grund
Kompliment | nett, loben, sagen
Missverständnis | falsch, reden, gemeint
Pech | Glück, schwarz, verlieren
Liebeskummer | traurig, Trennung, Herz
Gerücht | erzählen, stimmen, weitersagen
Vorurteil | denken, Menschen, kennen
Kompromiss | einigen, beide, Mitte
Versprechen | halten, schwören, brechen
Traum | schlafen, Nacht, wünschen
Stille | leise, hören, Ruhe
Schatten | Sonne, dunkel, folgen
Echo | rufen, Berge, zurück
Zukunft | morgen, später, kommen
Vergangenheit | früher, gestern, vorbei
Ewigkeit | Ende, lange, immer
Ironie | Gegenteil, meinen, ernst
Muskelkater | Sport, Schmerzen, Beine
Schluckauf | hicksen, erschrecken, Luft
Gänsehaut | Arme, kalt, Haare
Ohrwurm | Lied, Kopf, Melodie
Eselsbrücke | merken, Satz, Trick
Sündenbock | schuld, andere, unschuldig
Angsthase | feige, trauen, erschrecken
Naschkatze | süß, Schokolade, essen
Bücherwurm | lesen, gern, viel
Zwickmühle | entscheiden, schwierig, beide
Frühaufsteher | morgens, wach, Wecker
Morgenmuffel | müde, Laune, früh
Besserwisser | klug, alles, nervig
Außenseiter | allein, Gruppe, ausgeschlossen
Notlüge | Wahrheit, sagen, schonen
Aberglaube | Katze, dreizehn, Unglück
Schnäppchen | billig, kaufen, Angebot
Taschengeld | Eltern, Monat, sparen
Hausarrest | Strafe, Eltern, weggehen
Katastrophe | schlimm, Unglück, Erdbeben
Überraschung | erwarten, plötzlich, Geschenk
Applaus | klatschen, Hände, Publikum
Rekord | beste, Welt, schnellste
Umweg | länger, direkt, laufen
Countdown | rückwärts, zählen, null
Feierabend | Arbeit, Schluss, heimgehen
Sprichwort | Weisheit, Satz, alt
`
  },

  // ==================== FACHBEGRIFFE ====================
  {
    id: 'chemie',
    name: 'Chemie',
    subject: true,
    text: `
Atom | klein, Kern, Teilchen
Molekül | Atome, Verbindung, zusammen
Elektron | negativ, Hülle, Ladung
Proton | positiv, Kern, Wasserstoff
Neutron | Kern, Ladung, Proton
Ion | geladen, Atom, Salz
Periodensystem | Elemente, Tabelle, Gruppen
Edelgas | Helium, Neon, reagieren
Katalysator | schneller, Auto, Reaktion
Säure | Zitrone, pH-Wert, Base
Lauge | Seife, Brezel, pH-Wert
pH-Wert | sauer, sieben, Indikator
Indikator | Farbe, Säure, anzeigen
Neutralisation | Säure, Lauge, Wasser
Salz | Natrium, Ionen, Kristall
Oxidation | Sauerstoff, Elektronen, verbrennen
Reduktion | Elektronen, aufnehmen, Sauerstoff
Elektrolyse | Strom, zerlegen, Wasser
Batterie | Zelle, Strom, leer
Rost | Eisen, braun, Wasser
Legierung | Metalle, mischen, Bronze
Destillation | Siedepunkt, trennen, Alkohol
Filtration | Papier, trennen, Trichter
Chromatografie | Farben, trennen, Papier
Emulsion | Öl, Wasser, mischen
Kristall | regelmäßig, Salz, funkeln
Bunsenbrenner | Flamme, Gas, heiß
Reagenzglas | Versuch, schütteln, Halter
Erlenmeyerkolben | Glas, schütteln, Gefäß
Pipette | Tropfen, Flüssigkeit, saugen
Schutzbrille | Augen, Labor, aufsetzen
Abzug | Gase, Scheibe, giftig
Knallgasprobe | Wasserstoff, Reagenzglas, pfeifen
Flammenfärbung | Natrium, gelb, Stäbchen
Wasserstoff | Element, leicht, Knallgas
Sauerstoff | atmen, Luft, Verbrennung
Kohlenstoffdioxid | ausatmen, Klima, Sprudel
Stickstoff | Luft, Prozent, flüssig
Aggregatzustand | fest, flüssig, gasförmig
Siedepunkt | kochen, Grad, Temperatur
Dichte | Masse, Volumen, schwimmen
Mol | Teilchen, Stoffmenge, Avogadro
Elektronegativität | anziehen, Fluor, Bindung
Wasserstoffbrücke | Molekül, zwischen, Sauerstoff
Doppelbindung | zwei, Elektronenpaar, Ethen
Alkohol | Wein, Gärung, Ethanol
Kunststoff | Plastik, Erdöl, Polymer
Erdöl | Benzin, schwarz, bohren
Ester | Duft, Säure, Alkohol
Isomere | Formel, Struktur, gleich
Titration | Bürette, tropfen, Konzentration
Exotherm | Wärme, Energie, abgeben
Aktivierungsenergie | starten, Streichholz, Katalysator
`
  },
  {
    id: 'biologie',
    name: 'Biologie',
    subject: true,
    text: `
Fotosynthese | Pflanzen, Licht, Sauerstoff
Chlorophyll | grün, Blatt, Pflanze
Zelle | klein, Kern, Baustein
Zellteilung | zwei, Mitose, Kopie
DNA | Erbgut, Doppelhelix, Gene
Chromosom | sechsundvierzig, Erbgut, Kern
Vererbung | Eltern, Gene, Mendel
Mutation | Veränderung, Gene, zufällig
Evolution | Darwin, Entwicklung, Affe
Natürliche Auslese | überleben, Darwin, angepasst
Fossil | Stein, Knochen, Urzeit
Herz | Blut, pumpen, schlagen
Lunge | atmen, Luft, zwei
Niere | Urin, zwei, filtern
Leber | Alkohol, Organ, entgiften
Magen | Essen, Säure, Bauch
Darm | Verdauung, lang, Bauch
Gehirn | denken, Kopf, Nerven
Skelett | Knochen, Gerippe, Körper
Wirbelsäule | Rücken, Knochen, Bandscheibe
Gelenk | Knie, bewegen, Knochen
Muskel | Kraft, Arm, anspannen
Haut | Körper, Organ, Pickel
Blutkreislauf | Herz, Adern, pumpen
Immunsystem | Abwehr, Krankheit, Viren
Impfung | Spritze, Arzt, schützen
Antibiotikum | Bakterien, Tablette, Penicillin
Bakterien | klein, krank, Joghurt
Virus | Grippe, klein, ansteckend
Allergie | Pollen, niesen, Nüsse
Karies | Zahn, Zucker, bohren
Vitamine | Obst, gesund, Tablette
Hormon | Botenstoff, Drüse, Blut
Insulin | Zucker, Diabetes, spritzen
Pubertät | Körper, Pickel, erwachsen
Zwillinge | zwei, gleich, Geburt
Nahrungskette | fressen, Pflanze, Raubtier
Ökosystem | Wald, Lebensraum, Gleichgewicht
Symbiose | zusammenleben, Nutzen, beide
Parasit | Zecke, Wirt, schaden
Winterschlaf | Igel, Höhle, kalt
Metamorphose | Raupe, Verwandlung, Frosch
Bestäubung | Biene, Blüte, Pollen
Wurzel | Pflanze, Boden, Wasser
Jahresringe | Baum, Alter, Stamm
Säugetier | Milch, Fell, lebend
Reptil | Echse, Schuppen, wechselwarm
Kiemen | Fisch, atmen, Wasser
Reflex | Knie, schnell, automatisch
Sinnesorgan | Auge, Ohr, wahrnehmen
Netzhaut | Auge, Bild, Stäbchen
`
  },
  {
    id: 'physik',
    name: 'Physik',
    subject: true,
    text: `
Schwerkraft | Newton, Erde, fallen
Reibung | Bremse, rutschen, rau
Hebel | Arm, Wippe, Kraft
Beschleunigung | Auto, Geschwindigkeit, Gas geben
Geschwindigkeit | schnell, Tacho, Kilometer
Trägheit | Masse, Newton, bremsen
Kraftmesser | Feder, Newton, ziehen
Flaschenzug | Rollen, Seil, heben
Magnet | Pole, anziehen, Eisen
Stromkreis | Batterie, Lampe, geschlossen
Kurzschluss | Kabel, Sicherung, Strom
Widerstand | Ohm, Strom, bremsen
Spannung | Volt, Steckdose, Strom
Sicherung | Strom, herausspringen, Kasten
Reihenschaltung | Lampen, hintereinander, Stromkreis
Transformator | Spule, Spannung, umwandeln
Generator | Strom, Dynamo, erzeugen
Kernspaltung | Atom, Uran, Kraftwerk
Radioaktivität | Strahlung, Becquerel, Atom
Halbwertszeit | Zerfall, radioaktiv, Dauer
Schallmauer | Flugzeug, Knall, durchbrechen
Schallwelle | Ton, Luft, Ohr
Frequenz | Hertz, Schwingung, Ton
Pendel | schwingen, Uhr, Faden
Lichtgeschwindigkeit | Einstein, Sekunde, schnellste
Linse | Licht, Brille, bündeln
Lichtbrechung | Wasser, Prisma, Winkel
Reflexion | Spiegel, Licht, Winkel
Prisma | Licht, Farben, Glas
Sonnenfinsternis | Mond, dunkel, Brille
Energieerhaltung | verloren, umwandeln, Summe
Wirkungsgrad | Energie, Prozent, Verlust
Leistung | Watt, Arbeit, Zeit
Luftdruck | Barometer, Wetter, Höhe
Auftrieb | Wasser, schwimmen, Archimedes
Wärmeleitung | Metall, heiß, Löffel
Isolator | Strom, Gummi, leiten
Vakuum | leer, Luft, Weltall
Schwarzes Loch | Weltall, Licht, verschlucken
Urknall | Anfang, Weltall, Explosion
Lichtjahr | Entfernung, Sterne, weit
Planet | Sonne, kreisen, Mars
Solarzelle | Sonne, Strom, Dach
Halbleiter | Silizium, Chip, Strom
Leuchtdiode | LED, Strom, Richtung
Laser | Strahl, rot, gebündelt
Röntgenstrahlung | Knochen, Arzt, Bild
Thermoskanne | warm, Tee, Vakuum
Blitzableiter | Dach, Gewitter, Stange
`
  },
  {
    id: 'mathe',
    name: 'Mathe',
    subject: true,
    text: `
Addition | plus, Summe, zusammenzählen
Subtraktion | minus, abziehen, Differenz
Multiplikation | mal, Produkt, rechnen
Division | teilen, Quotient, durch
Bruch | Zähler, Nenner, Strich
Prozent | hundert, Rabatt, Zeichen
Primzahl | teilbar, eins, sieben
Quadratzahl | mal, selbst, sechzehn
Quadratwurzel | ziehen, neun, Zeichen
Potenz | hoch, Basis, Exponent
Kreiszahl Pi | drei, Umfang, unendlich
Satz des Pythagoras | Dreieck, Hypotenuse, rechtwinklig
Hypotenuse | Dreieck, längste, Kathete
Rechter Winkel | neunzig, Ecke, Grad
Parallele | Geraden, schneiden, Abstand
Kreis | rund, Zirkel, Mittelpunkt
Radius | Kreis, Durchmesser, halb
Umfang | außen, Rand, Länge
Flächeninhalt | Länge, Breite, Quadratmeter
Volumen | Raum, Liter, Würfel
Quadrat | vier, gleich, Seiten
Rechteck | vier, Seiten, Winkel
Trapez | Viereck, parallel, Zirkus
Raute | Viereck, Karo, Hashtag
Kugel | rund, Ball, Körper
Zylinder | Hut, Dose, rund
Kegel | Eistüte, Spitze, Körper
Symmetrie | Spiegel, Achse, gleich
Koordinatensystem | Punkte, Achsen, Graph
Parabel | Bogen, quadratisch, Scheitel
Steigung | Gerade, Berg, steil
Gleichung | Unbekannte, lösen, beide Seiten
Variable | Platzhalter, Buchstabe, unbekannt
Klammer | zuerst, rechnen, Zeichen
Durchschnitt | Mittelwert, Noten, teilen
Median | Mitte, Reihenfolge, Durchschnitt
Wahrscheinlichkeit | Würfel, Zufall, Prozent
Baumdiagramm | Zufall, Pfad, Zweige
Dreisatz | proportional, Tabelle, rechnen
Runden | ungefähr, fünf, Stelle
Negative Zahl | minus, null, kleiner
Unendlich | aufhören, acht, groß
Ableitung | Steigung, Strich, Funktion
Integral | Fläche, Kurve, Stammfunktion
Logarithmus | Exponent, Taste, umkehren
Vektor | Pfeil, Richtung, Länge
Winkelhalbierende | Zirkel, Mitte, Grad
Binomische Formel | Klammer, Quadrat, auswendig
Textaufgabe | Geschichte, Frage, Antwortsatz
Zinsen | Bank, sparen, Prozent
Maßstab | Karte, verkleinern, Zentimeter
`
  },
  {
    id: 'informatik',
    name: 'Informatik',
    subject: true,
    text: `
Algorithmus | Schritte, Anweisung, Rezept
Schleife | wiederholen, for, while
Bedingung | wenn, dann, if
Bug | Fehler, Programm, Käfer
Binärsystem | null, eins, zwei
Byte | acht, Bit, Speicher
Pixel | Punkt, Bild, klein
Prozessor | Computer, Chip, rechnen
Arbeitsspeicher | RAM, kurzfristig, Computer
Festplatte | speichern, Computer, Daten
Grafikkarte | Computer, Spiele, Bild
Betriebssystem | Windows, Computer, starten
Datenbank | Tabelle, SQL, speichern
Tabellenkalkulation | Excel, Zellen, Formel
Verschlüsselung | geheim, Code, lesen
Cäsar-Chiffre | verschieben, Alphabet, geheim
Firewall | schützen, Netzwerk, Hacker
Hacker | einbrechen, Computer, Passwort
Computervirus | schädlich, Programm, schützen
Phishing | Mail, Passwort, Betrug
Backup | sichern, Kopie, verloren
Browser | Internet, Chrome, Seite
Cookie | Webseite, Keks, speichern
Server | Computer, Netzwerk, Anfrage
IP-Adresse | Netzwerk, Zahlen, Computer
Router | WLAN, Internet, Kasten
Netzwerk | verbinden, Computer, Kabel
Link | klicken, blau, Webseite
Quelltext | Code, programmieren, HTML
Compiler | übersetzen, Code, Maschine
Programmiersprache | Python, Java, Code
Open Source | frei, Quelltext, kostenlos
Endlosschleife | aufhören, wiederholen, Abbruch
Bubblesort | vertauschen, Reihenfolge, Blasen
Binäre Suche | halbieren, sortiert, finden
Flussdiagramm | Pfeile, Ablauf, Raute
Und-Gatter | Logik, beide, Eingang
Wahrheitstabelle | null, eins, Logik
Rekursion | selbst, aufrufen, Fakultät
Sensor | messen, Roboter, Daten
Chatbot | antworten, KI, schreiben
Neuronales Netz | Gehirn, KI, lernen
Trainingsdaten | KI, lernen, Beispiele
Gesichtserkennung | Kamera, entsperren, Handy
Datenschutz | persönlich, Internet, Gesetz
Urheberrecht | kopieren, erlaubt, Bilder
Barcode | Striche, Kasse, scannen
Touchscreen | Finger, Handy, berühren
Bluetooth | kabellos, Kopfhörer, verbinden
Download | herunterladen, Internet, Datei
Zip-Datei | komprimieren, packen, kleiner
Turing-Test | Mensch, Maschine, unterscheiden
`
  },
  {
    id: 'gesellschaft',
    name: 'Geschichte und Erdkunde',
    subject: true,
    text: `
Steinzeit | Höhle, Mammut, früher
Mumie | Ägypten, einwickeln, Grab
Hieroglyphen | Ägypten, Schrift, Zeichen
Akropolis | Athen, Griechenland, Tempel
Römisches Reich | Caesar, Italien, Legionen
Gladiator | Kolosseum, kämpfen, Rom
Limes | Römer, Grenze, Wall
Mittelalter | Ritter, Burg, früher
Kreuzzug | Jerusalem, Ritter, Papst
Pest | Krankheit, Ratten, schwarz
Buchdruck | Gutenberg, Lettern, Presse
Christoph Kolumbus | Amerika, entdecken, Schiff
Reformation | Luther, Kirche, Thesen
Französische Revolution | Paris, König, Guillotine
Napoleon | Frankreich, Kaiser, klein
Industrialisierung | Fabrik, Maschinen, Dampf
Dampfmaschine | Watt, Kohle, Lokomotive
Weimarer Republik | Demokratie, Inflation, Reichspräsident
Inflation | Geld, Preise, steigen
Kalter Krieg | USA, Sowjetunion, Atomwaffen
Berliner Mauer | DDR, teilen, Grenze
Wiedervereinigung | DDR, Deutschland, Mauer
Demokratie | wählen, Volk, Parteien
Grundgesetz | Verfassung, Deutschland, Würde
Bundestag | Berlin, Abgeordnete, Politik
Europäische Union | Länder, Brüssel, Flagge
Vereinte Nationen | New York, Länder, Frieden
Kontinent | Europa, sieben, Erdteil
Äquator | Erde, Mitte, heiß
Zeitzone | Uhr, Jetlag, Länder
Jahreszeiten | vier, Frühling, Wetter
Gletscher | Eis, schmelzen, Alpen
Klimawandel | Erwärmung, CO2, Wetter
Treibhauseffekt | Erwärmung, CO2, Klima
Regenwald | Amazonas, Bäume, tropisch
Monsun | Indien, Regen, Wind
Oase | Wüste, Wasser, Palmen
Wattenmeer | Nordsee, Ebbe, Schlamm
Deich | Nordsee, Schafe, Flut
Plattentektonik | Kontinente, Erdbeben, verschieben
Mount Everest | höchster, Berg, Himalaya
Nil | Fluss, Ägypten, Afrika
Globus | Erde, Kugel, drehen
Himmelsrichtung | Norden, Süden, Kompass
Erosion | abtragen, Wind, Boden
Tsunami | Welle, Erdbeben, Japan
Hauptstadt | Berlin, Regierung, Land
Globalisierung | weltweit, Handel, vernetzt
Fairer Handel | Bauern, Schokolade, gerecht
Landwirtschaft | Bauer, Feld, Ernte
Hochwasser | Fluss, überschwemmt, Regen
Bodenschätze | Gold, Erdöl, abbauen
`
  }
];
