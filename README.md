# Spiele

Spiele für Klassen und Gruppen: ein Beamer, ein Rechner, mehrere Teams. Niemand braucht ein eigenes Gerät.

**Starten:** Doppelklick auf [`index.html`](index.html). Es gibt nichts zu installieren, und alles läuft auch ohne Internet.

| Spiel | Ordner | Stand |
|---|---|---|
| Wellenlänge | [`wellenlaenge/`](wellenlaenge/) | spielbar |
| Schätz-Duell (mit „Mehr oder weniger?“) | | geplant |
| Familienduell / Herdentrieb | | geplant |
| Tabu-Sprint | | geplant |

## Wellenlänge

Eine Person sieht geheim, wo auf der Skala die Zielzone liegt, und nennt einen Begriff, der genau dorthin passt. Ihr Team berät und dreht den Zeiger. Die anderen Teams tippen, ob die Mitte der Zielzone links oder rechts vom Zeiger liegt.

- **Punkte:** 4, 3 oder 2 für das Team am Zeiger, je nach Abstand zur Mitte. Je 1 Punkt für jedes andere Team mit richtigem Tipp; bei einem Volltreffer (4 Punkte) zählen diese Tipps nicht.
- **Ziel geheim zeigen, ein Bildschirm:** Alle drehen sich um, die Person mit dem Hinweis hält den Knopf (oder die Leertaste) gedrückt. Beim Loslassen ist das Ziel sofort wieder verdeckt.
- **Ziel geheim zeigen, zwei Bildschirme:** „Geheimfenster“ öffnen und auf dem Laptop lassen, das Spiel auf den Beamer ziehen (Windows+P → „Erweitern“).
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

## Ein neues Spiel hinzufügen

1. Ordner mit `index.html` anlegen und `../gemeinsam/basis.css` sowie `../gemeinsam/basis.js` einbinden. Darin stecken Teams, Punktetafel, Töne, Stoppuhr, Dialog, Vollbild und das zweite Fenster.
2. Kachel in der [`index.html`](index.html) im Hauptordner und Zeile in der Tabelle oben ergänzen.

Weitere Regeln stehen in [`AGENTS.md`](AGENTS.md).
