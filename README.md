# Spiele

Spiele für Klassen und Gruppen: ein Beamer, ein Rechner, mehrere Teams. Bei den meisten braucht niemand ein eigenes Gerät. Raumschiff, Kritzelpost und die Roboter-Spiele laufen auf den Handys, Tablets oder Computern der Gruppe. Auf Wunsch zeigt ein Fernseher das Spiel, und ein Handy steuert es.

**Online:** <https://gsmzi.github.io/Spiele/>, auch für Fernseher und Handy.

**Ohne Internet:** Doppelklick auf [`index.html`](index.html). Es gibt nichts zu installieren.

| Spiel | Ordner | Stand |
|---|---|---|
| Riskier was! (mit Fragen-Werkstatt) | [`riskierwas/`](riskierwas/) | spielbar |
| Dalli Klick | [`dalliklick/`](dalliklick/) | spielbar |
| Wellenlänge | [`wellenlaenge/`](wellenlaenge/) | spielbar |
| Schätz-Duell (mit „Mehr oder weniger?“) | [`schaetzduell/`](schaetzduell/) | spielbar |
| Familienduell (mit „Herdentrieb“ und Umfrage-Werkstatt) | [`familienduell/`](familienduell/) | spielbar |
| Tabu-Sprint | [`tabusprint/`](tabusprint/) | spielbar |
| Raumschiff Wackelkontakt | [`raumschiff/`](raumschiff/) | spielbar |
| Blechschaden | [`blechschaden/`](blechschaden/) | spielbar |
| Kritzelpost | [`kritzelpost/`](kritzelpost/) | spielbar |
| Robo-Sumo | [`robosumo/`](robosumo/) | spielbar |
| Roboter-Disko | [`robodisko/`](robodisko/) | spielbar |
| Linienflitzer | [`linienflitzer/`](linienflitzer/) | spielbar |
| Zeichenroboter | [`zeichenroboter/`](zeichenroboter/) | spielbar |
| Roboter-Klinik | [`roboklinik/`](roboklinik/) | spielbar |

Die Startseite ist in drei Bereiche gegliedert: Quiz und Raten, Mit Handys und Tablets, Roboter programmieren. Mit `#quiz`, `#geraete` oder `#roboter` hinter der Adresse öffnet sich gleich der passende.

Die Punkte zählt jedes Spiel selbst. Wer etwas korrigieren will, tippt auf „Punkte ändern“: Dann erscheinen Plus und Minus bei jedem Team, „Fertig“ versteckt sie wieder.

**Teamnamen:** Jedes Team bekommt von selbst einen Namen wie „Wackeldackel“ oder „Pustekuchen“. Der Würfel in der Teamfarbe macht einen anderen Vorschlag, einen eigenen Namen tippt man einfach darüber. Die Namen gelten für alle Spiele auf dem Gerät. Nach acht Stunden Pause gibt es neue Vorschläge, eingetippte Namen bleiben. Die Liste steht in [`gemeinsam/namen.js`](gemeinsam/namen.js).

**Design:** Auf der Startseite und in jedem Startmenü stehen vier Designs zur Wahl: Original, Blau und Gelb, Teamfarbe (der Bildschirm nimmt die Farbe des Teams an, das dran ist) und Kreis (der große Kreis ist zugleich die Uhr). Die Wahl gilt für alle Spiele auf dem Gerät. Fernseher, Handy und die Handys der Teams zeigen von selbst dasselbe. Die Schriften der drei neuen Designs (Barlow Semi Condensed, Roboto Slab, Cabin) sind frei und liegen mit ihren Lizenzen in [`gemeinsam/schriften/`](gemeinsam/schriften/).

## Mit Fernseher und Handy

Alle Spiele lassen sich auf dem Fernseher (oder Beamer) zeigen und mit einem Handy steuern, ohne App und ohne Anmeldung. Der Fernseher braucht einen Internet-Browser, sonst geht auch ein PC am Fernseher.

1. Am Fernseher <https://gsmzi.github.io/Spiele/> öffnen. Samsung, LG und Fire TV zeigen gleich die Auswahl für den Fernseher, an anderen Geräten „Fernseher und Handy“ anklicken oder `?tv` an die Adresse hängen.
2. Ein Spiel aussuchen. Das schaltet Vollbild und Ton ein und zeigt den QR-Code.
3. Den QR-Code mit der Handykamera scannen, auf dem Handy die Zahl der Teams wählen und das Spiel starten.

- **Nur auf dem Handy zu sehen:** die Lösung bei Dalli Klick, die Zielzone bei Wellenlänge (das Handy geht an die Person mit dem Hinweis) und die Antworten beim Familienduell. Wer selbst mitraten will, tippt bei Dalli Klick auf die Lösung und beim Familienduell auf „Antworten verdecken“.
- **Spiel wechseln:** auf dem Handy „Menü“ und „Alle Spiele“, der Fernseher zieht mit. Umgekehrt geht es am Fernseher mit der Zurück-Taste.
- **Verbindung weg:** Das Handy verbindet sich von selbst neu, sonst zeigt der Fernseher wieder den QR-Code. Nach „Trennen“ läuft das Spiel auf dem Handy weiter. Es steuert immer das Handy, das zuletzt gescannt hat.
- **Nur online:** Das Handy muss die Seite öffnen können. Per Doppelklick geöffnet läuft nur „Ein Rechner für alles“.
- **Veröffentlichen:** GitHub Pages übernimmt jeden Push auf `main` nach etwa einer Minute.
- **Roboter-Spiele:** In großen Gruppen ist die [Leitung auf dem Handy](#leitung-auf-dem-handy) die bessere Wahl, dort hängt das Spiel nicht am Handy.
- **Technik:** Zwischen den Geräten vermitteln zwei öffentliche MQTT-Dienste gleichzeitig (HiveMQ und EMQX, Liste in [`gemeinsam/funk.js`](gemeinsam/funk.js)). Alles ist Ende-zu-Ende verschlüsselt, der Schlüssel steht nur im QR-Code. Beide Dienste sind für Tests gedacht und garantieren keine Verfügbarkeit. Gebraucht werden Internet und die Ports 8884 oder 8084, die in Schul- und Firmennetzen gesperrt sein können.

## Riskier was!

Zu jeder Frage gehören 16 Antworten, richtige und falsche durcheinander. Das Team, das dran ist, deckt eine nach der anderen auf: Die erste richtige bringt 50 Punkte, jede weitere 50 mehr als die davor. Bei einer falschen sind alle Punkte aus diesem Zug weg. Wer rechtzeitig sichert, behält sie, und das nächste Team spielt um den höheren Wert.

- **Ende einer Frage:** Sind nur noch richtige oder nur noch falsche Antworten übrig, deckt das Spiel den Rest auf. Was gerade auf dem Spiel steht, zählt. „Auflösen“ beendet eine Frage früher.
- **Fragen:** 200 in acht Fächern und drei Schwierigkeiten (leicht etwa ab 10 Jahren, mittel ab 13, schwer ab 16). Zu vielen Antworten erscheint nach dem Aufdecken eine Anmerkung. Sie stehen in [`riskierwas/fragen.js`](riskierwas/fragen.js). Nach Änderungen `node werkzeuge/riskier-pruefen.mjs` ausführen.
- **Fragen-Werkstatt:** Im Startmenü lassen sich alle Fragen ansehen, durchsuchen, ausschalten und ändern. Eigene Fragen tippt oder fügt man als Text ein, auch mehrere auf einmal: oben die Frage, darunter je Zeile eine Antwort, richtige mit `+`, falsche mit `-`. Nach einem senkrechten Strich steht die Anmerkung, z. B. `+ Schnabeltier | obwohl es ein Säugetier ist`. Am schönsten sind 16 Antworten, vier reichen. Alles bleibt in diesem Browser gespeichert; mit „In Datei sichern“ und „Aus Datei laden“ kommt es auf einen anderen Rechner.
- **Erst markieren:** Der erste Klick markiert eine Antwort nur, erst der zweite deckt sie auf. Gut für die Spannung und gegen Fehlklicks.
- **Punkteverfall:** Auf Wunsch sinkt der Wert der nächsten richtigen Antwort alle paar Sekunden um ein Zehntel.
- **Frühere Fassung:** Eigene und geänderte Fragen aus dem Repository „RiskierWas“ übernimmt das Spiel beim ersten Öffnen von selbst, wenn sie im selben Browser gespeichert sind. Dort gesicherte Dateien lassen sich in der Werkstatt laden.
- **Danke** an Thommes Volz: Das Spiel geht auf seine Excel-Vorlage mit vielen der Fragen zurück.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | Punkte sichern oder weitergeben, am Ende nächste Frage; ist eine Antwort markiert: aufdecken |
| → | Auflösen, dann nächste Frage |
| ← / Rücktaste / Strg+Z | letzten Schritt zurücknehmen |
| Esc | Markierung aufheben |
| T oder P | Punkteverfall anhalten oder weiterlaufen lassen |
| F / M | Vollbild / Ton |

## Dalli Klick

Ein Bild kommt Schritt für Schritt zum Vorschein, und alle Teams rufen, was sie erkennen. Wer zuerst richtig liegt, bekommt die Punkte: 20 am Anfang, mit jedem Schritt weniger, für das ganze Bild noch 1.

- **Punkte geben:** auf „+14“ beim Team klicken oder die Zahl davor drücken. Dann erscheinen Bild und Lösung. War es doch falsch, deckt `Strg+Z` das Bild wieder zu.
- **Lösung:** steht im Laptop-Fenster, im Spiel oben rechts. Das Fenster auf dem Laptop lassen, das Spiel auf den Beamer ziehen (Windows+P → „Erweitern“). Dort lassen sich auch alle Lösungen des Spiels ausdrucken. Mit Fernseher und Handy steht die Lösung auf dem Handy.
- **Aufdeckarten:** Kacheln, Spirale, Tortenstücke, Herauszoomen, Unschärfe. Sind mehrere ausgewählt, wird für jedes Bild eine ausgelost.
- **Von selbst aufdecken:** alle zwei bis acht Sekunden ein Schritt, „Anhalten“ macht eine Pause.
- **Bilder:** 120 in sechs Themen. Unter „Bilder ansehen und abwählen“ lassen sich einzelne ausschließen. Im selben Spiel kommt kein Bild zweimal, und auch danach kommen erst alle anderen dran.
- **Eigene Bilder:** im Startmenü auswählen und die Lösung dazuschreiben. Sie bleiben in diesem Browser und werden nirgends hochgeladen. Steuert ein Handy den Fernseher, schickt es ihm das gerade gespielte Bild verschlüsselt.
- **Handy auf den Fernseher spiegeln:** geht auch ohne QR-Code. Das Spiel auf dem Handy öffnen, den Bildschirm spiegeln und das Handy quer halten. Ein Tipp aufs Bild deckt auf.
- **Neue Bilder für alle:** quadratisch und als WebP nach [`dalliklick/bilder/`](dalliklick/bilder/) legen, eine Zeile in [`dalliklick/bilder.js`](dalliklick/bilder.js) ergänzen und `node werkzeuge/bilder-pruefen.mjs` ausführen.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | aufdecken, nach der Lösung nächstes Bild |
| 1 bis 6 | Punkte an dieses Team (auch im Laptop-Fenster) |
| L | auflösen, ohne Punkte zu vergeben |
| N | nächstes Bild |
| R | dieses Bild neu zudecken |
| T oder P | Aufdecken von selbst anhalten oder weiterlaufen lassen |
| ← / Rücktaste / Strg+Z | letzten Schritt zurücknehmen |
| F / M | Vollbild / Ton |

## Wellenlänge

Eine Person sieht geheim, wo auf der Skala die Zielzone liegt, und sagt als Hinweis einen einzigen Begriff, der genau dorthin passt. Ihr Team berät und dreht den Zeiger. Die anderen Teams tippen, ob die Mitte der Zielzone links oder rechts vom Zeiger liegt. Bei jedem Schritt steht groß dabei, wer jetzt was tut.

- **Punkte:** 4, 3 oder 2 für das Team am Zeiger, je nach Abstand zur Mitte. Je 1 Punkt für jedes andere Team mit richtigem Tipp; bei einem Volltreffer (4 Punkte) zählen diese Tipps nicht.
- **Ziel geheim zeigen, ein Bildschirm:** Alle drehen sich um, die Person mit dem Hinweis hält den Knopf (oder die Leertaste) gedrückt. Beim Loslassen ist das Ziel sofort wieder verdeckt. „Nochmal ansehen“ führt vor dem Hinweis noch einmal dorthin zurück.
- **Ziel geheim zeigen, zwei Bildschirme:** „Geheimfenster“ öffnen und auf dem Laptop lassen, das Spiel auf den Beamer ziehen (Windows+P → „Erweitern“).
- **Zeiger auf dem Handy:** mit dem Finger ziehen oder auf „Nach links“ und „Nach rechts“ tippen. Gedrückt halten dreht weiter.
- **Begriffe:** Die mitgelieferten Paare stehen in [`wellenlaenge/paare.js`](wellenlaenge/paare.js). Eigene Paare lassen sich im Startmenü eintippen, z. B. `Schwache Säure | Starke Säure`; sie bleiben in diesem Browser gespeichert.
- **Unterbrechen:** Der Spielstand wird laufend im Browser gesichert, „Runde … weiterspielen“ im Startmenü setzt ihn fort.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | weiter |
| Leertaste halten | Ziel zeigen (nur beim geheimen Blick) |
| ← / → | Zeiger drehen, mit Umschalttaste schneller |
| T | Beratungszeit starten oder anhalten |
| Strg+Z | letzten Schritt zurücknehmen |
| F / M | Vollbild / Ton |

## Schätz-Duell

Zwei Spielarten mit denselben Daten, wählbar im Startmenü:

- **Schätzen am Maßband:** Alle Teams schreiben ihre Zahl geheim auf und halten die Zettel gleichzeitig hoch. Die Spielleitung tippt die Zahlen ein, dann erscheinen die Tipps auf dem Maßband und zuletzt die Lösung. 3 Punkte für den besten Tipp, 1 für den zweitbesten (ab drei Tipps), 2 zusätzlich für jede Punktlandung (höchstens 5 % daneben, bei Jahreszahlen höchstens 2 Jahre).
- **Mehr oder weniger?:** Links steht etwas mit seiner Zahl, rechts fehlt sie. Entweder tippen die Teams (1 Punkt je richtigem Tipp), oder die ganze Klasse steht auf, und wer falsch liegt, setzt sich.

Die letzte Runde zählt auf Wunsch doppelt.

- **Eigene Handys der Teams:** Im Startmenü bei „Tipps abgeben“ auf „Teams am eigenen Handy“ stellen (nur in der Online-Fassung). Vor der ersten Frage erscheint ein QR-Code: Ein Handy pro Team scannt ihn, tippt das eigene Team an und schickt ab dann die Tipps selbst. Am großen Bildschirm steht bis zur Auflösung nur, wer schon getippt hat. Das geht am Beamer genauso wie mit Fernseher und Handy; dort gibt es also zwei QR-Codes, erst den für die Spielleitung, dann den für die Teams.
- **Später dazukommen:** „QR-Code für Teams“ blendet den Code jederzeit wieder ein. Für Teams ohne Handy trägt die Spielleitung den Tipp ein. Beim Wechsel zu einem anderen Spiel mit Team-Handys bleiben alle verbunden, neu scannen muss niemand.
- **Zahlen eintippen:** `1.234,5`, `1,5 Mio` und `ca. 300 km` werden verstanden. Unter dem Feld steht sofort, wie die Eingabe gelesen wurde.
- **Fragen:** stehen in [`schaetzduell/daten.js`](schaetzduell/daten.js), jede mit Quelle. Nach Änderungen `node werkzeuge/schaetzdaten-pruefen.mjs` ausführen: Das vergleicht die Zahlen mit Wikipedia und Weltbank.
- **Eigene Fragen:** im Startmenü eintippen, z. B. `Wie viele Fenster hat unsere Schule? | 412 | Fenster`. Bei Jahreszahlen als Einheit `Jahr` schreiben.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | weiter |
| Enter im Tippfeld | zum nächsten Team |
| T | Beratungszeit starten oder anhalten |
| Strg+Z | letzten Schritt zurücknehmen |
| F / M | Vollbild / Ton |

## Familienduell

Zwei Spielarten, wählbar im Startmenü:

- **Familienduell:** Auf der Tafel sind die häufigsten Antworten auf eine Frage verdeckt. Reihum spielt ein Team; jeder Treffer wird aufgedeckt, jede andere Antwort gibt ein X. Nach dem dritten X dürfen die anderen Teams klauen, der Reihe nach mit je einem Tipp. In jeder Tafel stecken 100 Punkte, verteilt nach Häufigkeit. Wer klaut, bekommt alle aufgedeckten Punkte, sonst behält sie das spielende Team.
- **Herdentrieb** (ab drei Teams): Alle Teams schreiben geheim eine Antwort auf. Punkte gibt es für Einigkeit: Jedes Team bekommt so viele Punkte, wie Teams dieselbe Antwort haben. Wer allein dasteht, geht leer aus.

Der letzte Durchgang zählt auf Wunsch doppelt.

- **Eigene Handys der Teams (Herdentrieb):** Im Startmenü bei „Antworten abgeben“ auf „Teams am eigenen Handy“ stellen. Alles Weitere geht wie beim [Schätz-Duell](#schätz-duell): QR-Code scannen, Team antippen, Antwort abschicken. Sind alle Antworten da, geht es direkt zum Vergleichen. Dass „Fahrrad“ und „Rad“ dasselbe meinen, entscheidet weiter die Spielleitung.
- **Antworten prüfen:** Genannte Antwort eintippen und Enter drücken. Tippfehler, Mehrzahl und gängige andere Namen („Spatz“ für „Haussperling“) erkennt das Spiel. Hat es sich geirrt: `Strg+Z` und das richtige Feld anklicken.
- **Laptop-Fenster:** Zeigt der Spielleitung alle Antworten zum Anklicken, dann muss niemand tippen. Das Fenster auf dem Laptop lassen, das Spiel auf den Beamer ziehen (Windows+P → „Erweitern“).
- **Buzzer-Duell:** Vor der ersten Antwort auf „spielt“ bei dem Team klicken, das schneller war.
- **Tafeln:** stehen in [`familienduell/tafeln.js`](familienduell/tafeln.js), jede mit echten Zahlen und Quelle. Nach Änderungen `node werkzeuge/tafeln-pruefen.mjs` ausführen.
- **Eigene Umfrage:** Die Umfrage-Werkstatt im Startmenü druckt einen Fragebogen ohne Namen, zählt die eingetippten Antworten und macht daraus Tafeln. Die Punkte entsprechen den Prozenten. Die Ergebnisse liegen nur in diesem Browser; mit „In Datei sichern“ und „Aus Datei laden“ kommen sie auf einen anderen Rechner.
- **Fragen für Herdentrieb und Umfragen:** stehen in [`familienduell/fragen.js`](familienduell/fragen.js), eigene lassen sich im Startmenü eintippen.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | weiter |
| Enter im Antwortfeld | Antwort prüfen; `x` steht für einen Fehler, `1` bis `8` deckt das Feld auf |
| Esc | Antwortfeld verlassen, dann gelten die Tasten direkt |
| 1 bis 8 / X | Feld aufdecken / Fehler (auch im Laptop-Fenster) |
| T | Beratungszeit starten oder anhalten (Herdentrieb) |
| Strg+Z | letzten Schritt zurücknehmen |
| F / M | Vollbild / Ton |

## Tabu-Sprint

Eine Person sitzt auf dem heißen Stuhl, mit dem Rücken zum Bild. Alle anderen sehen den Begriff, und ihr Team erklärt ihn, bis sie ihn errät. Wie viele schafft sie, bevor die Zeit um ist?

- **Punkte:** 1 für jeden erratenen Begriff. Jedes „Tabu!“ kostet 1 Punkt, Passen kostet nur Zeit. Unter 0 fällt ein Sprint nie.
- **Verboten:** der Begriff selbst, Teile davon und die drei Wörter darunter. Die drei Wörter lassen sich im Startmenü abschalten, gut für jüngere Klassen.
- **Während des Sprints:** Die Spielleitung drückt nur Leertaste (richtig) oder Rücktaste (passen). Die anderen Teams passen auf verbotene Wörter auf, dann `X`. In der Pause ist der Begriff verdeckt.
- **Nach dem Sprint:** Alle Begriffe stehen noch einmal da. Falsch Gedrücktes durch Antippen ändern, auch den letzten Begriff, falls er gerade noch erraten war. „Sprint wiederholen“ gibt demselben Team neue Begriffe.
- **Mit Fernseher und Handy:** Das Handy hat große Knöpfe für „Richtig“, „Passen“ und „Tabu!“. Es zeigt den Begriff auch, also nicht zum heißen Stuhl halten.
- **Begriffe:** über 800 in neun allgemeinen Themen und sechs Fächern (Chemie, Biologie, Physik, Mathe, Informatik, Geschichte und Erdkunde). Sie stehen in [`tabusprint/begriffe.js`](tabusprint/begriffe.js). Nach Änderungen `node werkzeuge/begriffe-pruefen.mjs` ausführen.
- **Eigene Begriffe:** im Startmenü eintippen, z. B. `Gleichgewichtsreaktion | Pfeil, hin und zurück, Konzentration`. Die verbotenen Wörter dürfen fehlen, und Zeilen aus einer Tabelle lassen sich direkt einfügen.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | weiter, im Sprint: richtig |
| Rücktaste, Bild↑ | passen |
| X | Tabu! |
| T | Sprint anhalten oder fortsetzen |
| Strg+Z | letzten Schritt zurücknehmen, im Sprint läuft die Uhr dabei weiter |
| F / M | Vollbild / Ton |

## Raumschiff Wackelkontakt

Die Kabel im Schiff sind vertauscht: Der Befehl steht auf dem einen Gerät, der Schalter dazu sitzt auf einem anderen. Also laut rufen („Keksantrieb auf 3!“), hinhören und schnell drücken.

- **Geräte:** Jedes Schiff braucht mindestens zwei Handys oder Tablets, am besten drei bis fünf. In einer Tablet-Klasse bekommt jede Person ihr eigenes Pult, zum Beispiel sechs Schiffe mit je vier bis fünf Tablets. Alle scannen denselben QR-Code und wählen ihr Schiff; „Link kopieren“ hilft, wenn das Scannen nicht geht.
- **Wettflug:** Jedes Team fliegt sein eigenes Schiff. Der Fortschritt zählt pro Gerät, ein Schiff mit mehr Geräten ist also nicht im Vorteil. Verpasste Befehle geben Beulen, nach der fünften steht das Schiff, bis alle gleichzeitig festhalten. Danach bekommt es etwas mehr Zeit für jeden Befehl, damit auch langsame Teams ankommen.
- **Ein Schiff für alle:** für kleine Gruppen. Fünf Beulen sind eine Bruchlandung, zwischen den Sektoren wird eine repariert.
- **Zwischenfälle** ab dem zweiten Sektor: Asteroiden (alle gleichzeitig festhalten), Weltraumstaub (Pult freiwischen), Kurzschluss (Schalter wandern auf andere Geräte), Funkstille (nur Zeichensprache).
- **Missionen:** Weltraumquatsch auf Deutsch oder Englisch oder Lernstoff, bei dem der Befehl zur Frage wird: Einmaleins, Kopfrechnen, Brüche, englische Wörter, Gegenteile, Elemente, Formeln, Binärzahlen, Hauptstädte. Eine falsche Taste klemmt kurz, wildes Drücken hilft also nicht. Nach dem Flug stehen die Paare da, die am schwersten waren.
- **Eigene Paare:** im Startmenü eintippen, z. B. `Schlacht bei Issos | 333 v. Chr.`, mindestens vier verschiedene Antworten. Mehrere Fragen dürfen dieselbe Antwort haben (`Wal | Säugetier`), und Zeilen aus einer Tabelle lassen sich direkt einfügen.
- **Selbst mitfliegen:** Steuert die Spielleitung mit dem Handy, kann sie am Startplatz ein Schiff wählen. Ohne Fernseher reichen mehrere Handys.
- **Nur online:** Die Geräte verbinden sich über das Internet, auch wenn alle im selben Raum sind. Im Schul-WLAN sind die Ports 8884 und 8084 manchmal gesperrt, dann steht das nach ein paar Sekunden am Startplatz.
- **Prüfen:** Die Regeln stehen in [`raumschiff/flug.js`](raumschiff/flug.js), Schalter und Paare in [`raumschiff/missionen.js`](raumschiff/missionen.js). Nach Änderungen `node werkzeuge/missionen-pruefen.mjs` ausführen: Das spielt Hunderte Flüge mit gedachten Besatzungen durch. Mit `quellen` dahinter vergleicht es Hauptstädte, Elemente und Formeln mit Wikidata.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter | Abflug, in der Pause weiterfliegen |
| P | Pause |
| F / M | Vollbild / Ton |

## Blechschaden

Jedes Team gibt seinem Roboter heimlich fünf Befehle. Dann laufen alle Programme Schritt für Schritt, und die Roboter schieben sich gegenseitig vom Kurs. Wer zuerst alle Fahnen in der richtigen Reihenfolge überfahren hat, gewinnt.

- **Ohne Handys:** Jedes Team schreibt fünf Zeichen auf einen Zettel, zum Beispiel `1 R 2 L 3`. Was sie bedeuten, steht neben dem Spielfeld. Die Spielleitung tippt die Zettel der Reihe nach ein, nach fünf Zeichen kommt von selbst das nächste Team.
- **Mit Handys der Teams** (nur in der Online-Fassung): Pro Team reicht ein Handy oder Tablet. Haben mehrere im Team ein Gerät, zeigen alle dasselbe Programm und jeder kann es ändern. Auf Wunsch zeichnet das Handy, wohin das Programm führt. Sind alle fertig oder ist die Zeit um, fahren die Roboter von selbst los. Für Teams ohne Handy tippt die Spielleitung ein.
- **Reihenfolge:** In jedem Schritt fahren die Roboter nacheinander. Wer anfängt, wechselt jede Runde.
- **Spielfelder** erfindet das Spiel jedes Mal neu und achtet darauf, dass der Weg zur ersten Fahne für alle etwa gleich lang ist. „Anderes Feld“ würfelt in der ersten Runde noch einmal. Leicht: Löcher und Mauern, mittel: dazu Förderbänder, schwer: dazu Drehscheiben.
- **Für den Unterricht:** Schon die Grundbefehle üben genaues Planen und den Wechsel der Blickrichtung. „Mit Schleife und Bedingung“ kommen `S` (solange frei: vor) und `F` (falls frei: 2 vor, sonst rechts) dazu. Ohne Vorschau auf dem Handy muss das Team sein Programm im Kopf durchspielen.
- **Wenn etwas schiefgeht:** „Rückgängig“ geht auch mitten in der Fahrt. Die Programme sind dann noch da und lassen sich verbessern.
- **Prüfen:** Die Regeln stehen in [`blechschaden/rennen.js`](blechschaden/rennen.js). Nach Änderungen `node werkzeuge/rennen-pruefen.mjs` ausführen: Das prüft jede Regel einzeln und fährt 180 Rennen auf erfundenen Feldern.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | weiter, beim Fahren schneller |
| 1 2 3 Z L R K W (S F) | Befehl eintippen |
| Rücktaste | letzten Befehl löschen |
| Pfeiltasten | anderes Team beim Eintippen |
| T | Planungszeit anhalten oder weiterlaufen lassen |
| Strg+Z | letzten Schritt zurücknehmen |
| F / M | Vollbild / Ton (F nicht beim Eintippen mit Schleife und Bedingung) |

## Kritzelpost

Stille Post mit Bildern: Alle zeichnen gleichzeitig einen Begriff, dann wandern die Blätter ein Gerät weiter. Dort wird geraten, danach das Geratene neu gezeichnet. Am Ende zeigt der große Bildschirm den Weg jedes Blatts, Karte für Karte.

- **Teams:** ein Handy oder Tablet pro Team, am schönsten ab vier Teams. **Alle einzeln:** Jedes Gerät zeichnet für sich, geprüft mit 30 Geräten. Statt echter Namen vergibt das Spiel Tiernamen, so muss sich niemand für ein Bild rechtfertigen.
- **Weg jedes Blatts:** zwei, vier oder sechs Stationen, höchstens so viele, wie Geräte da sind. Der letzte Beitrag ist immer ein geratener Begriff.
- **Herzen:** Nach jedem Blatt gibt jedes Gerät ein Herz für die lustigste Karte, nicht für die eigene. Ein Herz ist ein Punkt. Kommt der Begriff heil an, bekommen alle, die daran gearbeitet haben, einen Punkt. Groß- und Kleinschreibung, Artikel und Bindestriche zählen nicht. Bei fast richtigen Wörtern entscheidet die Spielleitung mit „Zählt als angekommen“.
- **Viele Blätter:** Mit 30 Geräten dauert das Anschauen aller Blätter etwa eine Viertelstunde. „Zur Siegerehrung“ beendet es nach jedem Blatt.
- **Zeichnen:** acht Farben, drei Strichdicken, Radierer, Zurück. Wer mit einem Stift zeichnet, kann die Hand auflegen. Ist die Zeit um, zählt, was auf dem Blatt ist.
- **Selbst mitspielen:** Steuert die Spielleitung mit dem Handy, kann sie im Startraum mitmachen. Ohne Fernseher und Beamer kommen die Karten auf alle Geräte.
- **Herausgefallen?** „QR-Code“ blendet den Code wieder ein. Wer neu scannt, übernimmt den frei gewordenen Platz.
- **Begriffe:** stehen in [`kritzelpost/begriffe.js`](kritzelpost/begriffe.js). Eigene lassen sich im Startmenü eintippen, einer pro Zeile.
- **Nur online**, wie das Raumschiff: Die Geräte verbinden sich über das Internet und brauchen Port 8884 oder 8084.
- **Prüfen:** Die Regeln stehen in [`kritzelpost/post.js`](kritzelpost/post.js). Nach Änderungen `node werkzeuge/kritzelpost-pruefen.mjs` ausführen.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | weiter, beim Zeigen die nächste Karte |
| T | Uhr anhalten oder weiterlaufen lassen |
| Strg+Z | letzten Schritt zurücknehmen |
| F / M | Vollbild / Ton |

## Roboter-Werkstatt: Überblick

Fünf Spiele für eine Robotik-AG oder den Informatikunterricht ab Klasse 5, jedes füllt eine Doppelstunde. Alle laufen gleich ab: ein Gerät pro Person, fünf Etappen aus Erklären, Programmieren, gemeinsamem Auftritt am Beamer und Auszeichnungen, dazu ein Finale. Alle haben einen eigenen Roboter, der Stand bleibt für die nächste Woche gespeichert.

| Spiel | Darum geht es beim Programmieren | Passt zu |
|---|---|---|
| Robo-Sumo | Wenn-dann-Regeln, Sensoren, was wichtiger ist | Fahrrobotern mit Farb- und Abstandssensor |
| Roboter-Disko | Abläufe, Wiederholungen, eigene Figuren, auf Ereignisse reagieren | tanzenden und humanoiden Robotern |
| Linienflitzer | Werte einstellen, messen, verbessern | Fahrrobotern, die einer Linie folgen |
| Zeichenroboter | Winkel, Schleifen in Schleifen, wachsende Werte | Plottern und Robotern mit Stift |
| Roboter-Klinik | Fehler suchen und mit kleinen Eingriffen beheben | allen vieren zuvor |

Die Reihenfolge ist frei, nur die Klinik kommt am besten zuletzt: Ihre Patienten stammen aus den anderen Spielen. In keinem Spiel schadet ein Fehler anderen, und der Beamer nennt nur, wem etwas gelungen ist.

### Leitung auf dem Handy

Das Spiel läuft auf dem Rechner am Beamer, das eigene Handy steuert mit. Schläft es ein, geht am Rechner trotzdem alles weiter.

1. Ein Roboter-Spiel am Rechner öffnen und im Startmenü auf „Leitung aufs Handy“ klicken.
2. Den QR-Code mit dem Handy scannen, am besten bevor die anderen ihre Geräte holen. Er gilt nur für das erste Handy.

- **Ablauf:** weiter, Pause, Uhr anhalten, zwei Minuten mehr, Rückgängig und für Nachzügler den QR-Code am Beamer zeigen.
- **Alle herschauen:** Alle Geräte zeigen nur noch „Schau nach vorn!“, und die Uhr wartet. Die Sperre bleibt auch beim Wechsel in die nächste Etappe bestehen, so lässt sich der neue Baustein in Ruhe erklären. Aufheben geht am Handy und mit „Geräte freigeben“ am Rechner.
- **Etappe wählen:** in jede Etappe, gleich ins Finale oder zum Abschluss springen, wenn die Zeit knapp wird. „Rückgängig“ führt zurück.
- **Überblick:** Bei jedem Roboter steht, welche Aufgabe gerade dran ist und wie viele in dieser Etappe schon gelöst sind. Oben stehen alle, die vielleicht Hilfe brauchen, nach sechs Versuchen ohne Erfolg oder drei Minuten ohne Änderung. Das sieht nur die Leitung, der Beamer zeigt es nie.
- **Einen Roboter antippen:** Sein Gerät winkt, damit es im Raum zu finden ist. Oder dort lässt sich ein anderer Roboter aussuchen. Oder er wird gelöscht, zum Beispiel wenn sich jemand zweimal angemeldet hat. Gelöschte lassen sich unten in der Liste zurückholen.
- **Mit Fernseher und Handy:** Führt das Handy das Spiel selbst, steht derselbe Überblick dort unter dem Spielfeld. Dann darf es aber nicht einschlafen.

## Roboter-Werkstatt: Robo-Sumo

Für eine Robotik-AG oder den Informatikunterricht ab Klasse 5. Alle programmieren am iPad, Handy oder Computer ihren eigenen Roboter mit Wenn-dann-Regeln, und nach jeder Etappe geht es zusammen in den Ring. Geprüft mit 30 Geräten.

- **Doppelstunde:** Fünf Etappen und das Finale dauern zusammen etwa 90 Minuten, wenn die Werkstatt je Etappe zehn Minuten offen ist. Die Zeit lässt sich im Startmenü ändern und unterwegs um zwei Minuten verlängern.
- **Etappen:** losfahren (Befehle, Schleife), den Rand erkennen (Farbsensor), den Gegner sehen (Näherungssensor), fühlen und suchen (Taster, Uhr, Zufall), stark oder schnell (Getriebe). Am Beamer läuft jeweils ein Beispiel mit dem neuen Baustein.
- **Training:** drei Aufgaben je Etappe mit je drei Sternen: gelöst, schnell gelöst, mit wenigen Bausteinen gelöst. Nach drei Fehlversuchen kommt ein Tipp. Dazu freies Training gegen Kisten und andere Roboter.
- **Regeln und ihre Reihenfolge:** Die oberste Regel, die gerade zutrifft, fängt an und läuft bis zum Ende. Nur eine wichtigere Regel weiter oben darf sie unterbrechen. Beim Fahren leuchtet die Regel auf, die gerade läuft.
- **Niemand ist der Buhmann:** Alle haben ihren eigenen Roboter mit Fantasienamen, und Fehler schaden niemand anderem. Es gibt keine Rangliste, sondern Auszeichnungen für ganz verschiedene Stärken, verteilt auf möglichst viele. Die Sterne aus dem Training zählen gemeinsam, und im Finale treten alle zusammen gegen den Koloss an.
- **Nächste Woche weitermachen:** Der Beamer-Rechner merkt sich alle Roboter. „Weiter bei Etappe …“ zeigt einen neuen QR-Code, und alle suchen sich ihren Roboter aus der Liste.
- **Computer ohne Kamera:** Unter dem QR-Code steht ein kurzer Code. Auf der Startseite (<https://is.gd/teamspiele>) bei „Mitmachen mit Code“ eintippen.
- **Nur online**, wie Raumschiff und Kritzelpost. Im Schul-WLAN vorher mit einem Gerät ausprobieren.
- **Prüfen:** Der Ring rechnet in [`robosumo/arena.js`](robosumo/arena.js), die Aufgaben stehen in [`robosumo/aufgaben.js`](robosumo/aufgaben.js). Nach Änderungen `node werkzeuge/sumo-pruefen.mjs` ausführen: Das löst jede Aufgabe und rechnet 40 Kämpfe mit 30 Robotern durch.

| Taste | Wirkung |
|---|---|
| Leertaste, Enter, Bild↓ | weiter, im Ring Pause |
| T | Werkstattzeit anhalten oder weiterlaufen lassen |
| Strg+Z | einen Schritt zurück, Programme und Sterne bleiben |
| F / M | Vollbild / Ton |

## Roboter-Werkstatt: Roboter-Disko

Dieselbe Werkstatt wie bei Robo-Sumo, nur wird getanzt: Alle programmieren einen Tanz für ihren Roboter, dann tanzen die Roboter gleichzeitig zur selben Musik. Es gibt weder Sieger noch Verlierer.

- **Etappen:** Schritt für Schritt (Abläufe im Takt), noch einmal (Wiederholungen und Figur A, ein eigener Baustein), Strophe und Refrain (auf die Musik reagieren), Gas und Bremse (halbe und doppelte Schläge, Figur B), ab ins Rampenlicht (das eigene Solo). Zum Schluss kommt die Gala, bei der Zugabe steht jeder Roboter einmal ganz allein vorn.
- **Mein Tanz und Übung:** Oben auf dem Gerät lässt sich zwischen dem eigenen Tanz für die Show und drei Übungen je Etappe wechseln. Beim Nachtanzen macht eine Figur vor, was das eigene Programm genauso können soll. Eine gelöste Übung lässt sich als eigener Tanz übernehmen.
- **Show:** etwa eine Minute. Vorn steht immer eine andere Gruppe mit Namen im Rampenlicht, jeder Roboter gleich lange.
- **Musik:** entsteht im Browser und kommt vom Beamer oder Fernseher. Die einzelnen Geräte bleiben still, zum Mitzählen leuchten acht Punkte.
- **Passt zu** Ottobots und humanoiden Robotern wie dem Alpha Mini, die selbst tanzen können.
- **Prüfen:** Die Schritte rechnet [`robodisko/tanz.js`](robodisko/tanz.js), die Aufgaben stehen in [`robodisko/aufgaben.js`](robodisko/aufgaben.js). Nach Änderungen `node werkzeuge/disko-pruefen.mjs` ausführen.

Zeiten, Weitermachen in der nächsten Woche, der kurze Code und die Tasten sind wie bei Robo-Sumo.

## Roboter-Werkstatt: Linienflitzer

Alle bringen ihrem Roboter bei, einer schwarzen Linie zu folgen, und stellen Tempo und Lenkung immer besser ein. Beim Rennen fahren alle gleichzeitig, verglichen wird nur mit der eigenen Bestzeit.

- **Etappen:** Immer der Linie nach (zwei Sensoren, drei Regeln), Vollgas und Bremse (Regler für Tempo und Lenkung), Linie weg (Ecken und Lücken), vier Augen sehen mehr (zwei Sensoren außen), Rot und Blau (Farbmarken stellen das Gas um). Zum Schluss kommen das Nachtrennen und der Große Preis.
- **Regler:** Sie lassen sich auch verstellen, während der Roboter fährt. Die Spur zeigt mit ihrer Farbe, wo er schnell war, und an ihren Schlenkern, wo er gezappelt hat.
- **Sterne:** Runde geschafft, ohne Abschleppwagen, unter der Zielzeit. Für die Schnellsten steht eine Profizeit dabei.
- **Rennen:** erst auf der Strecke, die alle üben konnten, dann auf einer unbekannten. Gezählt werden die Meter aller zusammen.
- **Passt zu** Fahrrobotern mit Spur- oder Farbsensor: Regeln und Regler lassen sich fast genauso auf das echte Modell übertragen.
- **Prüfen:** Strecken in [`linienflitzer/strecken.js`](linienflitzer/strecken.js), Fahrphysik in [`linienflitzer/fahrt.js`](linienflitzer/fahrt.js), Aufgaben in [`linienflitzer/aufgaben.js`](linienflitzer/aufgaben.js). Nach Änderungen `node werkzeuge/linien-pruefen.mjs` ausführen.

Zeiten, Weitermachen in der nächsten Woche, der kurze Code und die Tasten sind wie bei Robo-Sumo.

## Roboter-Werkstatt: Zeichenroboter

Alle programmieren einen eigenen Roboter mit Stift: erst einfache Figuren, dann Schleifen in Schleifen, am Ende eigene Mandalas.

- **Etappen:** Stift an (vorwärts und drehen), noch einmal (Figur A wiederholen), Muster im Kreis (Bögen und Figur in Figur), größer und kleiner (Figuren wachsen lassen, Stift heben), die Mandala-Maschine (viele Arme, auf Wunsch gespiegelt).
- **Mein Bild und Übung:** Beim eigenen Bild ist jede Änderung sofort zu sehen. In den Übungen wird eine Vorlage nachgezeichnet: ein Stern für alle Linien, einer für sauberes Zeichnen, einer für wenige Bausteine.
- **Ausstellung:** Alle Roboter malen gleichzeitig, dann hängt jedes Bild einmal groß vorn. Im Finale kommen die Vernissage und ein Gemeinschaftsbild, in dem alle Zeichnungen nach Farben im Kreis liegen.
- **Drucken:** Am Schluss gibt es zwei Knöpfe: alle Bilder mit Namen (sechs je Seite) oder das Gemeinschaftsbild als Poster. Der Druckdialog kann auch als PDF speichern.
- **Passt zu** Zeichenrobotern und Plottern: Ein Schritt entspricht einem Millimeter, die Programme lassen sich fast genauso übertragen.
- **Prüfen:** Zeichenlogik in [`zeichenroboter/zeichnung.js`](zeichenroboter/zeichnung.js), Vorlagen in [`zeichenroboter/aufgaben.js`](zeichenroboter/aufgaben.js). Nach Änderungen `node werkzeuge/zeichen-pruefen.mjs` ausführen.

Zeiten, Weitermachen in der nächsten Woche, der kurze Code und die Tasten sind wie bei Robo-Sumo.

## Roboter-Werkstatt: Roboter-Klinik

Hier geht es ums Fehlersuchen. In der Klinik liegen Roboter aus den vier anderen Roboter-Spielen, und in jedem Programm steckt ein Fehler. Gezählt werden nur die Patienten, die alle zusammen geheilt haben.

- **Stationen:** Zeichenstation, Tanzstation, Linienstation, Sumostation, zum Schluss Notaufnahme (zwei Fehler auf einmal) und Labor. Auf jeder warten vier Patienten.
- **Sterne:** Je kleiner der Eingriff, desto mehr Sterne. Nach der Heilung steht der Befund da, „Von vorn“ stellt den kranken Zustand wieder her.
- **Konsil:** Statt eines Auftritts schauen alle gemeinsam zwei schwere Fälle an und tippen auf dem eigenen Gerät auf den kranken Baustein. Der Beamer zeigt danach, wohin alle getippt haben, aber nie, wer was getippt hat. Vorher lohnt es sich, die Pause zu drücken und laut zu überlegen.
- **Labor:** In der letzten Etappe bauen alle selbst einen Fehler in ein gesundes Programm ein.
- **Finale:** Beim Patiententausch heilen alle einen Patienten, den jemand anderes gebaut hat. Was in der Zeit nicht klappt, übernimmt am Ende der Chefarzt. Dann steigt das Klinikfest.
- **Vorwissen:** Am schönsten nach den anderen Roboter-Spielen, nötig ist es nicht.
- **Prüfen:** Patienten in [`roboklinik/patienten.js`](roboklinik/patienten.js), Regeln in [`roboklinik/behandlung.js`](roboklinik/behandlung.js). Nach Änderungen dort oder an einem der vier Spiele `node werkzeuge/klinik-pruefen.mjs` ausführen.

Zeiten, Weitermachen in der nächsten Woche, der kurze Code und die Tasten sind wie bei Robo-Sumo.

## Ein neues Spiel hinzufügen

1. Ordner mit `index.html` anlegen und `../gemeinsam/basis.css` sowie `../gemeinsam/basis.js` einbinden. Darin stecken Teams, Punktetafel, Töne, Stoppuhr, Dialog, Vollbild und das zweite Fenster. Bei Spielen mit Teams dazu `../gemeinsam/namen.js` für die Namensvorschläge.
2. Kachel mit `data-game="ordner"` in der [`index.html`](index.html) im Hauptordner und Zeile in der Tabelle oben ergänzen.
3. Für Fernseher und Handy zusätzlich `../gemeinsam/funk.js` und `../gemeinsam/fernseher.js` einbinden und das Spiel mit `Fernseher.connect(…)` anschließen (Beschreibung dort, Beispiel am Ende von [`wellenlaenge/spiel.js`](wellenlaenge/spiel.js)).

Weitere Regeln stehen in [`AGENTS.md`](AGENTS.md).
