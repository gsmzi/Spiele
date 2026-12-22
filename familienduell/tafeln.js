/*
 * Mitgelieferte Tafeln für das Familienduell: Ranglisten aus echten Umfragen und Statistiken.
 *
 *   answers: [Antwort, Zahl laut Quelle, [andere Namen, die auch gelten], Prüfzahl]
 *
 * Die Punkte rechnet das Spiel aus: 100 Punkte, verteilt nach den Zahlen.
 * "wiki" ist der Titel des deutschen Wikipedia-Artikels, "source" mit "url" eine andere Quelle.
 * "bank" ist die Kennzahl der Weltbank; dort steht statt der anderen Namen zuerst der Ländercode.
 * "traps" sind falsche Antworten, die einer richtigen zum Verwechseln ähnlich sehen.
 * Die Prüfzahl ist nur nötig, wenn die Zahl in der Quelle anders dasteht (auch als Liste, die
 * zusammengezählt wurde). Nach Änderungen: node werkzeuge/tafeln-pruefen.mjs
 */
window.FAMILIENDUELL_TAFELN = [
  {
    id: 'jugend', name: 'Umfragen & Alltag',
    boards: [
      {
        question: 'Nenne eine App, die Jugendlichen besonders wichtig ist.', unit: '%',
        note: '1.135 Jugendliche ab 12 Jahren, bis zu drei Nennungen', source: 'JIM-Studie 2025, Seite 26',
        url: 'https://mpfs.de/app/uploads/2025/11/JIM_2025_PDF_barrierearm.pdf',
        answers: [
          ['WhatsApp', 84, ['Whats App']], ['Instagram', 33, ['Insta']], ['Snapchat', 24, ['Snap']],
          ['TikTok', 23, ['Tik Tok']], ['YouTube', 20, ['You Tube']], ['Spotify', 12], ['Google', 8]
        ]
      },
      {
        question: 'Nenne ein Lieblingsspiel von Jugendlichen am Handy, Computer oder an der Konsole.', unit: '%',
        note: '1.135 Jugendliche ab 12 Jahren, bis zu drei Nennungen; Minecraft „rund ein Viertel“', source: 'JIM-Studie 2025, Seite 53',
        url: 'https://mpfs.de/app/uploads/2025/11/JIM_2025_PDF_barrierearm.pdf',
        answers: [
          ['Minecraft', 25], ['Fortnite', 14], ['Roblox', 12], ['Block Blast', 9], ['Mario Kart', 8, ['Super Mario Kart']],
          ['FIFA', 8, ['EA FC', 'EA Sports FC', 'EAFC']], ['Brawl Stars', 8], ['Clash Royale', 8]
        ]
      },
      {
        question: 'Was machen Jugendliche regelmäßig in ihrer Freizeit, wenn das Handy aus ist?', unit: '%',
        note: '1.200 Jugendliche, mehrmals pro Woche', source: 'JIM-Studie 2025, Seite 10 f.',
        url: 'https://mpfs.de/app/uploads/2025/11/JIM_2025_PDF_barrierearm.pdf',
        answers: [
          ['Sport machen', 69, ['Sport', 'Sport treiben', 'Training', 'Fußball', 'Fußball spielen']],
          ['Freunde treffen', 64, ['Freunde', 'mit Freunden treffen', 'Leute treffen', 'sich treffen', 'Freundinnen treffen']],
          ['Etwas mit der Familie machen', 38, ['Familie', 'Familienausflug', 'Zeit mit der Familie', 'Ausflüge mit der Familie']],
          ['Musik machen', 22, ['Instrument spielen', 'Musizieren', 'Singen', 'Instrument üben']],
          ['Basteln und Handarbeiten', 15, ['Basteln', 'Handarbeiten', 'Handarbeit', 'Malen', 'Werken', 'Nähen', 'Stricken', 'Häkeln']],
          ['Sportveranstaltungen besuchen', 13, ['Sportveranstaltung', 'Fußballspiel anschauen', 'ins Stadion gehen', 'Stadion']],
          ['Ehrenamtlich arbeiten', 7, ['Ehrenamt', 'Freiwillige Feuerwehr', 'Jugendfeuerwehr', 'Verein helfen']]
        ]
      },
      {
        question: 'Nenne ein KI-Programm, das Jugendliche schon benutzt haben.', unit: '%',
        note: '1.200 Jugendliche', source: 'JIM-Studie 2025, Seite 61 f.',
        url: 'https://mpfs.de/app/uploads/2025/11/JIM_2025_PDF_barrierearm.pdf',
        answers: [
          ['ChatGPT', 84, ['Chat GPT', 'GPT']], ['Google Gemini', 33, ['Gemini', 'Google KI']], ['Meta AI', 31, ['Meta', 'WhatsApp KI', 'Meta KI']],
          ['DeepL', 19, ['Deep L']], ['Microsoft Copilot', 19, ['Copilot', 'Bing']], ['My AI von Snapchat', 19, ['My AI', 'Snapchat', 'Snapchat KI']],
          ['DALL-E', 6, ['Dall E', 'Dalle']]
        ]
      },
      {
        question: 'Nenne eine beliebte Eissorte.', unit: '%',
        note: '33.012 Befragte im Sommer 2024', source: 'YouGov 2024',
        url: 'https://yougov.com/de-de/artikel/50367-kugeleis-manner-sind-die-grosseren-schleckermauler',
        answers: [
          ['Schokolade', 16, ['Schoko', 'Schokoladeneis']], ['Stracciatella', 15, ['Straciatella', 'Stratiatella']], ['Vanille', 13, ['Vanilleeis']],
          ['Haselnuss', 10, ['Nuss', 'Nusseis']], ['Joghurt', 10, ['Jogurt']], ['Erdbeere', 8, ['Erdbeereis']], ['Malaga', 7]
        ]
      },
      {
        question: 'Welches Haustier lebt in vielen Haushalten in Deutschland?', unit: '% der Haushalte',
        note: 'Stand 2025', source: 'ZZF und IVH, Heimtiermarkt 2025',
        url: 'https://www.zzf.de/fileadmin/ZZF/Pressemeldungen/2026/2026_04_27_Marktdaten_der_Heimtierbranche/IVH_ZZF_PM_Der_Deutsche_Heimtiermarkt_2025.pdf',
        answers: [
          ['Katze', 24, ['Kater', 'Kätzchen']], ['Hund', 20], ['Kleintiere wie Hamster', 5, ['Hamster', 'Kaninchen', 'Hase', 'Meerschweinchen', 'Maus', 'Ratte', 'Nager', 'Nagetier', 'Kleintier']],
          ['Fische im Aquarium', 4, ['Fisch', 'Aquarium', 'Goldfisch', 'Zierfisch']], ['Vogel', 3, ['Wellensittich', 'Papagei', 'Kanarienvogel', 'Ziervogel']],
          ['Fische im Gartenteich', 2, ['Gartenteich', 'Teich', 'Teichfisch', 'Koi']], ['Terrarientiere', 1, ['Schlange', 'Schildkröte', 'Echse', 'Reptil', 'Spinne', 'Gecko', 'Terrarium', 'Bartagame']]
        ]
      },
      {
        question: 'Nenne einen Ausbildungsberuf, für den es viele neue Verträge gibt.', unit: 'Verträge',
        note: 'neu abgeschlossen im Jahr 2025', source: 'BIBB, Rangliste 2025',
        url: 'https://www.bibb.de/dokumente/pdf/naa309/naa309_2025_tab067_0bund.pdf',
        answers: [
          ['Kfz-Mechatroniker', 24531, ['Kfz', 'Automechaniker', 'Kraftfahrzeugmechatroniker', 'Mechatroniker', 'Mechaniker', 'KFZ Mechaniker']],
          ['Kaufleute für Büromanagement', 21732, ['Bürokaufmann', 'Bürokauffrau', 'Büromanagement', 'Büro', 'Kaufmann für Büromanagement', 'Kauffrau für Büromanagement']],
          ['Verkäufer', 21585, ['Verkäuferin']], ['Medizinische Fachangestellte', 17829, ['MFA', 'Arzthelferin', 'Arzthelfer', 'Medizinischer Fachangestellter']],
          ['Zahnmedizinische Fachangestellte', 17274, ['ZFA', 'Zahnarzthelferin', 'Zahnarzthelfer', 'Zahnmedizinischer Fachangestellter']],
          ['Fachinformatiker', 15072, ['Informatiker', 'Fachinformatikerin', 'Programmierer', 'IT']],
          ['Kaufleute im Einzelhandel', 14658, ['Einzelhandelskaufmann', 'Einzelhandelskauffrau', 'Einzelhandel', 'Kaufmann im Einzelhandel', 'Kauffrau im Einzelhandel']],
          ['Elektroniker', 14550, ['Elektriker', 'Elektronikerin', 'Elektrikerin']]
        ]
      },
      {
        question: 'Welches Instrument lernen viele an der Musikschule?', unit: 'Schülerinnen und Schüler',
        note: 'öffentliche Musikschulen im Jahr 2024', source: 'Deutsches Musikinformationszentrum',
        url: 'https://miz.org/de/statistiken/schuelerzahlen-der-instrumental-und-vokalfaecher-an-oeffentlichen-musikschulen',
        answers: [
          ['Klavier', 170544, ['Piano', 'Keyboard']], ['Gitarre', 117986], ['Geige', 68608, ['Violine']], ['Schlagzeug', 53855, ['Drums', 'Trommel', 'Percussion']],
          ['Blockflöte', 50460, ['Flöte']], ['Querflöte', 34421], ['Trompete', 26930], ['Cello', 25596, ['Violoncello']]
        ]
      },
      {
        question: 'Nenne eines der meistverkauften Computerspiele der Welt.', unit: 'Mio. Stück',
        wiki: 'Liste der erfolgreichsten Computerspiele', traps: ['GTA 4', 'GTA 6', 'Mario Kart Wii'],
        answers: [
          ['Minecraft', 350], ['GTA 5', 235, ['GTA', 'GTA V', 'Grand Theft Auto', 'Grand Theft Auto 5']], ['Tetris', 100],
          ['Red Dead Redemption 2', 89, ['Red Dead Redemption', 'Red Dead', 'RDR 2', 'RDR']], ['Wii Sports', 85], ['Mario Kart 8', 75.81, ['Mario Kart']],
          ['PUBG', 75, ['Playerunknowns Battlegrounds', 'Battlegrounds']], ['The Witcher 3', 65, ['Witcher', 'The Witcher', 'Witcher 3']]
        ]
      },
      {
        question: 'Welcher Buchstabe kommt in deutschen Texten besonders oft vor?', unit: '%',
        wiki: 'Buchstabenhäufigkeit',
        answers: [['E', 17.4], ['N', 9.78], ['I', 7.55], ['S', 7.27], ['R', 7], ['A', 6.51], ['T', 6.15], ['D', 5.08]]
      }
    ]
  },
  {
    id: 'sport', name: 'Sport',
    boards: [
      {
        question: 'Welcher Sport hat in Deutschland besonders viele Vereinsmitglieder?', unit: 'Mitglieder',
        note: 'Sportverbände 2025', source: 'DOSB-Bestandserhebung 2025',
        url: 'https://www.basketball-bund.de/wp-content/uploads/sites/2/2025/11/spitzenverbaendezahlen2025.pdf',
        answers: [
          ['Fußball', 8005050], ['Turnen', 5246046, ['Geräteturnen', 'Gymnastik']], ['Tennis', 1518566],
          ['Bergsteigen und Klettern', 1517087, ['Klettern', 'Bergsteigen', 'Wandern', 'Alpenverein', 'Bouldern']], ['Schießen', 1349758, ['Schützenverein', 'Schützen', 'Sportschießen', 'Bogenschießen']],
          ['Leichtathletik', 804129, ['Laufen', 'Joggen']], ['Handball', 793149], ['Golf', 686708]
        ]
      },
      {
        question: 'Welches Land war schon Fußball-Weltmeister der Männer?', unit: 'Titel', note: 'bis einschließlich 2026',
        wiki: 'Fußball-Weltmeisterschaft',
        answers: [
          ['Brasilien', 5], ['Deutschland', 4], ['Italien', 4], ['Argentinien', 3], ['Frankreich', 2], ['Uruguay', 2], ['Spanien', 2], ['England', 1]
        ]
      },
      {
        question: 'Welcher Verein hat besonders oft die Champions League oder den Landesmeisterpokal gewonnen?', unit: 'Titel', note: 'Männer, bis einschließlich 2026',
        wiki: 'UEFA Champions League',
        answers: [
          ['Real Madrid', 15, ['Real', 'Madrid']], ['AC Mailand', 7, ['Milan', 'AC Milan']], ['Bayern München', 6, ['Bayern', 'FC Bayern', 'FCB']],
          ['FC Liverpool', 6, ['Liverpool']], ['FC Barcelona', 5, ['Barcelona', 'Barca']], ['Ajax Amsterdam', 4, ['Ajax', 'Amsterdam']],
          ['Inter Mailand', 3, ['Inter']], ['Manchester United', 3, ['Man United', 'Man U']]
        ]
      },
      {
        question: 'Welcher Verein war besonders oft Deutscher Fußballmeister der Männer?', unit: 'Titel', note: 'ohne DDR-Oberliga, bis einschließlich 2026',
        wiki: 'Liste der deutschen Fußballmeister',
        answers: [
          ['Bayern München', 35, ['Bayern', 'FC Bayern', 'FCB']], ['1. FC Nürnberg', 9, ['Nürnberg', 'FC Nürnberg', 'Club']], ['Borussia Dortmund', 8, ['Dortmund', 'BVB']],
          ['Schalke 04', 7, ['Schalke', 'FC Schalke']], ['Hamburger SV', 6, ['HSV', 'Hamburg']], ['VfB Stuttgart', 5, ['Stuttgart', 'VfB']],
          ['Borussia Mönchengladbach', 5, ['Mönchengladbach', 'Gladbach']]
        ]
      },
      {
        question: 'In welcher Stadt steht eines der größten Fußballstadien Deutschlands?', unit: 'Plätze',
        wiki: 'Liste der größten Fußballstadien in Deutschland',
        answers: [
          ['Dortmund', 81365], ['München', 75024], ['Berlin', 73856], ['Gelsenkirchen', 62271, ['Schalke']], ['Frankfurt', 60100, ['Frankfurt am Main']],
          ['Stuttgart', 60058], ['Hamburg', 57000], ['Mönchengladbach', 54942, ['Gladbach']]
        ]
      }
    ]
  },
  {
    id: 'erdkunde', name: 'Länder & Städte',
    boards: [
      {
        question: 'Nenne eine der größten Städte Deutschlands.', unit: 'Einwohner',
        wiki: 'Liste der Großstädte in Deutschland',
        answers: [
          ['Berlin', 3700577], ['Hamburg', 1869473], ['München', 1505036], ['Köln', 1025523], ['Frankfurt am Main', 760656, ['Frankfurt']],
          ['Düsseldorf', 619444], ['Leipzig', 615932], ['Stuttgart', 609365]
        ]
      },
      {
        question: 'Nenne eine der größten Städte in Baden-Württemberg.', unit: 'Einwohner',
        wiki: 'Liste der Großstädte in Deutschland',
        answers: [
          ['Stuttgart', 609365], ['Mannheim', 319536], ['Karlsruhe', 309247], ['Freiburg', 238299, ['Freiburg im Breisgau']],
          ['Heidelberg', 156092], ['Pforzheim', 134422], ['Heilbronn', 132516], ['Ulm', 130288]
        ]
      },
      {
        question: 'In welchem Bundesland leben besonders viele Menschen?', unit: 'Mio. Menschen',
        wiki: 'Land (Deutschland)', traps: ['Sachsen-Anhalt'],
        answers: [
          ['Nordrhein-Westfalen', 18.139, ['NRW']], ['Bayern', 13.369], ['Baden-Württemberg', 11.28, ['BW']], ['Niedersachsen', 8.14],
          ['Hessen', 6.391], ['Rheinland-Pfalz', 4.159, ['RLP']], ['Sachsen', 4.086], ['Berlin', 3.755]
        ]
      },
      {
        question: 'Nenne eines der größten Länder der Erde nach Fläche.', unit: 'km²', bank: 'AG.SRF.TOTL.K2', bankYear: 2022,
        source: 'Weltbank, Stand 2022',
        answers: [
          ['Russland', 17125190, ['RUS']], ['Kanada', 15634410, ['CAN']], ['USA', 9831510, ['USA', 'Amerika', 'Vereinigte Staaten']], ['China', 9562910, ['CHN']],
          ['Brasilien', 8510420, ['BRA']], ['Australien', 7741220, ['AUS']], ['Indien', 3287260, ['IND']], ['Argentinien', 2780400, ['ARG']]
        ]
      },
      {
        question: 'In welchem Land leben besonders viele Menschen?', unit: 'Mio. Menschen', bank: 'SP.POP.TOTL', bankYear: 2024,
        source: 'Weltbank, Stand 2024',
        answers: [
          ['Indien', 1450.9, ['IND']], ['China', 1409, ['CHN']], ['USA', 340.0, ['USA', 'Amerika', 'Vereinigte Staaten']], ['Indonesien', 283.5, ['IDN']],
          ['Pakistan', 251.3, ['PAK']], ['Nigeria', 232.7, ['NGA']], ['Brasilien', 212, ['BRA']], ['Bangladesch', 173.6, ['BGD']]
        ]
      },
      {
        question: 'Nenne eine Sprache, die weltweit besonders viele Menschen sprechen.', unit: 'Mio. Menschen', note: 'mit Zweitsprache, Stand 2022',
        wiki: 'Liste der meistgesprochenen Sprachen',
        answers: [
          ['Englisch', 1453], ['Chinesisch', 1118, ['Mandarin']], ['Hindi', 610, ['Indisch']], ['Arabisch', 587], ['Spanisch', 559],
          ['Französisch', 274], ['Bengalisch', 273]
        ]
      },
      {
        question: 'In welchem Land gibt es besonders viele UNESCO-Welterbestätten?', unit: 'Stätten',
        wiki: 'UNESCO-Welterbe',
        answers: [
          ['Italien', 62], ['China', 61], ['Frankreich', 56], ['Deutschland', 55], ['Spanien', 50], ['Indien', 45], ['Mexiko', 36],
          ['Großbritannien', 35, ['England', 'Vereinigtes Königreich', 'UK']]
        ]
      },
      {
        question: 'Nenne einen Kontinent.', unit: 'Mio. km²', note: 'Punkte nach Fläche',
        wiki: 'Kontinent',
        answers: [
          ['Asien', 44.4], ['Afrika', 30.3], ['Nordamerika', 24.9], ['Südamerika', 17.8], ['Antarktika', 13.2, ['Antarktis', 'Südpol']],
          ['Europa', 10.5], ['Australien und Ozeanien', 8.5, ['Australien', 'Ozeanien']]
        ]
      },
      {
        question: 'Welcher Fluss fließt besonders weit durch Deutschland?', unit: 'km', note: 'nur die Strecke in Deutschland, mit dem längsten Quellfluss',
        wiki: 'Liste von Flüssen in Deutschland',
        answers: [
          ['Rhein', 865], ['Weser', 750, ['Werra']], ['Elbe', 727], ['Donau', 647], ['Main', 569], ['Havel', 560], ['Saale', 413], ['Neckar', 384]
        ]
      },
      {
        question: 'Nenne eine der größten deutschen Inseln.', unit: 'km²',
        wiki: 'Liste deutscher Inseln',
        answers: [
          ['Rügen', 930], ['Usedom', 373], ['Fehmarn', 185.4], ['Sylt', 99.2], ['Föhr', 82.9], ['Pellworm', 37.4], ['Poel', 34.3], ['Borkum', 30.7]
        ]
      }
    ]
  },
  {
    id: 'natur', name: 'Natur & Technik',
    boards: [
      {
        question: 'Welcher Baum wächst besonders oft in deutschen Wäldern?', unit: '% der Waldfläche', note: 'Bundeswaldinventur 2022',
        wiki: 'Wald in Deutschland',
        answers: [
          ['Kiefer', 21.8], ['Fichte', 20.9], ['Buche', 16.6, ['Rotbuche']], ['Eiche', 11.5], ['Birke', 4.7], ['Ahorn', 3], ['Lärche', 2.9], ['Erle', 2.6]
        ]
      },
      {
        question: 'Welcher Vogel ist in deutschen Gärten besonders oft zu sehen?', unit: 'gezählte Vögel', note: 'Stunde der Gartenvögel 2016',
        wiki: 'Stunde der Gartenvögel',
        answers: [
          ['Haussperling', 130633, ['Spatz', 'Sperling']], ['Amsel', 99825], ['Kohlmeise', 85103, ['Meise']], ['Star', 72243], ['Blaumeise', 68010],
          ['Feldsperling', 65988, ['Feldspatz']], ['Elster', 46651], ['Grünfink', 34087, ['Fink', 'Grünling']]
        ]
      },
      {
        question: 'Aus welchem chemischen Element besteht der menschliche Körper?', unit: 'g', note: 'bei 70 kg Körpergewicht',
        wiki: 'Liste der Häufigkeiten chemischer Elemente',
        answers: [
          ['Sauerstoff', 43000, ['O']], ['Kohlenstoff', 16000, ['C']], ['Wasserstoff', 7000, ['H']], ['Stickstoff', 1800, ['N']],
          ['Calcium', 1200, ['Ca', 'Kalzium']], ['Phosphor', 780, ['P']], ['Schwefel', 140, ['S']], ['Kalium', 125, ['K']]
        ]
      },
      {
        question: 'Nenne ein häufiges chemisches Element der Erdkruste.', unit: '% der Masse',
        wiki: 'Erdkruste', traps: ['Kalium'],
        answers: [
          ['Sauerstoff', 46, ['O']], ['Silicium', 28, ['Si', 'Silizium']], ['Aluminium', 8, ['Al', 'Alu']], ['Eisen', 6, ['Fe']], ['Magnesium', 4, ['Mg']],
          ['Calcium', 2.4, ['Ca', 'Kalzium', 'Kalk']]
        ]
      },
      {
        question: 'Nenne einen Planeten unseres Sonnensystems.', unit: 'km Durchmesser', note: 'Punkte nach Größe',
        source: 'Wikipedia, Artikel der Planeten', wikiEach: ['Jupiter (Planet)', 'Saturn (Planet)', 'Uranus (Planet)', 'Neptun (Planet)', 'Erde', 'Venus (Planet)', 'Mars (Planet)', 'Merkur (Planet)'],
        answers: [
          ['Jupiter', 142976], ['Saturn', 120536], ['Uranus', 51118], ['Neptun', 49528], ['Erde', 12756], ['Venus', 12104], ['Mars', 6792], ['Merkur', 4880]
        ]
      },
      {
        question: 'Woraus wird in Deutschland Strom gemacht?', unit: 'TWh', note: 'Jahr 2025',
        wiki: 'Stromerzeugung in Deutschland',
        answers: [
          ['Wind', 133.7, ['Windkraft', 'Windenergie', 'Windräder'], [107.2, 26.5]], ['Sonne', 91.6, ['Solar', 'Photovoltaik', 'Sonnenenergie', 'Solarenergie', 'Solarzellen']],
          ['Erdgas', 86.3, ['Gas']], ['Braunkohle', 74.2, ['Kohle']], ['Biomasse', 42.4, ['Biogas', 'Holz', 'Mais']], ['Steinkohle', 29.5],
          ['Wasser', 16.9, ['Wasserkraft']], ['Müll', 5.4, ['Hausmüll', 'Abfall']]
        ]
      }
    ]
  }
];
