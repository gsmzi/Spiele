# Hinweise für KI-Agenten

## Synchronisation zwischen Rechnern (Git)

An diesem Repository wird auf mehreren Rechnern gearbeitet. Damit die Stände nicht auseinanderlaufen, gilt für jeden KI-Agenten, egal von welchem Hersteller oder Modell:

- **Vor Arbeitsbeginn** den aktuellen Stand holen: `git pull --ff-only`. Liegen lokale, uncommittete Änderungen vor, die nicht von dir stammen, nichts überschreiben, sondern den Nutzer fragen.
- **Nach jeder abgeschlossenen Änderung** committen und pushen (`git add -A`, `git commit`, `git push`), direkt auf dem aktuellen Branch. Commit-Nachrichten auf Deutsch und aussagekräftig.
- Lehnt GitHub den Push ab, weil dort ein neuerer Stand liegt: `git pull --rebase`, danach erneut pushen. Bei Konflikten nichts erzwingen (kein `--force`, kein `reset --hard`), sondern den Nutzer informieren.
- Vor jedem Commit prüfen, dass keine echten Personendaten, Schlüssel, Tokens oder Passwörter und nichts aus per `.gitignore` ausgeschlossenen Ordnern enthalten ist.
- Ist `github.com` nicht erreichbar (z. B. im Schulnetz), den Proxy aus den Windows-Interneteinstellungen als `HTTPS_PROXY` setzen.
- In Claude Code erledigt das ein Hook (`~/.claude/hooks/git-sync.ps1`) automatisch; für alle anderen Werkzeuge gilt diese Regel trotzdem.

## Aufbau und Regeln der Spiele

- Reines HTML, CSS und JavaScript ohne Build-Schritt, ohne Bibliotheken und ohne Module: Jedes Spiel muss per Doppelklick (`file://`) und ohne Internet laufen. Das Original nutzt Schriften des Systems, die übrigen Designs freie Schriften aus `gemeinsam/schriften/` (mit Lizenzdatei). Töne entstehen im Browser.
- Pro Spiel ein Ordner (klein, ohne Umlaute) mit `index.html`; dazu eine Kachel in der Start-`index.html` und eine Zeile in der Tabelle der `README.md`.
- Gemeinsames gehört nach `gemeinsam/` (`window.Basis`): Speicher, Töne, Teams, Punktetafel, Siegerehrung, Startmenü, Dialog, Stoppuhr, Tastatur, Rückgängig, Vollbild, zweites Fenster; dazu der Anschluss an Fernseher und Handy (siehe unten). Vor dem Neubauen dort nachsehen. Änderungen daran betreffen alle Spiele, also alle prüfen.
- Gespielt wird am Beamer: Die Spielansicht passt ohne Scrollen auf 1024×768, 1366×768 und 1920×1080, Texte sind aus der letzten Reihe lesbar, Leertaste, Enter und Bild↓ führen weiter (Presenter), Strg+Z nimmt den letzten Schritt zurück.
- Fernseher und Handy (`gemeinsam/fernseher.js`, `funk.js`, `anzeige.js`, `qr.js`) sind eine Zugabe: Ohne Internet und per Doppelklick muss jedes Spiel weiter vollständig laufen. Das Handy führt das Spiel und schickt nach jeder Änderung einen Stand (`Fernseher.push`), der Fernseher zeichnet ihn nur. Geheimes (Zielzone, Antworten) darf am Fernseher nicht erscheinen, bevor es aufgelöst ist. Nach Änderungen an einem Spiel beide Seiten prüfen: Handy 375×812 (`is-remote`) und Fernseher ab 960×540 (`is-display`). Zum Testen genügt `python -m http.server` mit zwei Tabs auf `localhost`; das zweite öffnet `<spiel>/#tv=<Schlüssel>`, der Schlüssel steht im `sessionStorage` des ersten unter `spiele.tv.fernseher`.
- Eigene Handys der Teams (`gemeinsam/teams.js`, bisher Schätz-Duell und Herdentrieb) laufen in einem eigenen Raum neben dem Fernseher. `teamView` in `spiel.js` legt fest, was die Handys erfahren: nie die Lösung vor der Auflösung und nie die Tipps der anderen. Die Handyseite ist `<spiel>/team.html`: Aufbau und Ablauf stecken in `gemeinsam/team-handy.js`, die `team.js` des Spiels ergänzt nur, was dort anders ist. Beim Spielwechsel ziehen die Handys von selbst auf die Seite des neuen Spiels um. Der Schlüssel steht beim Spiel im `sessionStorage` unter `spiele.team.raum`, das Test-Handy öffnet `<spiel>/team.html#team=<Schlüssel>`.
- Designs: `gemeinsam/design.js` (Wahl, Abgleich zwischen den Geräten) und `gemeinsam/designs.css` (muss nach allen anderen Stylesheets geladen werden). Das Original steckt in `basis.css` und der CSS-Datei des Spiels, die anderen setzen nur Variablen und Formen neu. Neue Farben deshalb als Variable unter `:root` anlegen, nicht fest eintragen, und jede neue Ansicht in allen vier Designs ansehen. `--turn` ist die Farbe des Teams, das dran ist, `--time` der Rest der Zeit (0 bis 1).
- Oberfläche und Kommentare auf Deutsch, Bezeichner im Code auf Englisch.
- Texte aus Eingaben nur über `textContent` bzw. `Basis.el` einfügen, nie über `innerHTML`.
- Inhalte (Fragen, Begriffe) stehen in einer eigenen Datendatei. Zahlen und Fakten müssen belegt sein (nach Änderungen ausführen: Schätz-Duell `node werkzeuge/schaetzdaten-pruefen.mjs`, Familienduell `node werkzeuge/tafeln-pruefen.mjs`, Tabu-Sprint `node werkzeuge/begriffe-pruefen.mjs`); keine Inhalte aus Kaufspielen übernehmen.
