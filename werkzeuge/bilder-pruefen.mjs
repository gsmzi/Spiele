/*
 * Prüft Dalli Klick (ohne Internet): Gehört zu jedem Eintrag in bilder.js eine Datei und umgekehrt, haben
 * alle Bilder ein passendes Format, und deckt jede Aufdeckart jedes Teil genau einmal auf?
 *
 * Aufruf:  node werkzeuge/bilder-pruefen.mjs
 */
import fs from 'node:fs';
import { loadData } from './quellen.mjs';

const FOLDER = new URL('../dalliklick/bilder/', import.meta.url);
const MIN_SIZE = 600;          // Pixel
const MAX_BYTES = 500_000;     // im Schul-WLAN soll kein Bild lange laden
const MAX_NAME = 24;           // Zeichen, damit die Lösung groß dastehen kann
const themes = loadData('../dalliklick/bilder.js', 'DALLIKLICK_BILDER');
const { MODES, MOST, pointsFor, pieces } = loadData('../dalliklick/aufdecken.js', 'Aufdecken');

let bad = 0;
const report = (where, text) => { bad++; console.log(`✗ ${where}: ${text}`); };

// Breite und Höhe aus dem Kopf einer WebP-Datei (Formate VP8, VP8L und VP8X)
function webpSize(data) {
  if (data.toString('latin1', 0, 4) !== 'RIFF' || data.toString('latin1', 8, 12) !== 'WEBP') return null;
  const kind = data.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8X') return [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1];
  const bits = data.readUInt32LE(21);
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
}

// ==================== BILDER ====================
const files = new Set(fs.readdirSync(FOLDER));
const seen = new Set();
let bytes = 0;
for (const { id: theme, name: title, pictures } of themes) {
  if (!/^[a-z]+$/.test(theme) || !title) report(theme, 'Thema ohne Kennung oder Namen');
  for (const [id, name, note = ''] of pictures) {
    const file = `${id}.webp`;
    if (!/^[a-z0-9-]+$/.test(id)) report(id, 'Dateinamen nur aus Kleinbuchstaben, Ziffern und Bindestrichen');
    if (seen.has(id)) report(id, 'steht doppelt in der Liste');
    seen.add(id);
    if (!name || name.length > MAX_NAME) report(id, `Lösung „${name}“ fehlt oder ist länger als ${MAX_NAME} Zeichen`);
    if (/[.!?]$/.test(note)) report(id, 'Zusatz ohne Satzzeichen am Ende schreiben, das ergänzt das Spiel');
    if (!files.has(file)) {
      report(id, `${file} fehlt im Ordner`);
      continue;
    }
    const data = fs.readFileSync(new URL(file, FOLDER));
    const [width, height] = webpSize(data) || [0, 0];
    bytes += data.length;
    if (!width) report(id, 'ist kein WebP-Bild');
    else if (width !== height || width < MIN_SIZE) report(id, `${width} × ${height} Pixel statt quadratisch und mindestens ${MIN_SIZE}`);
    if (data.length > MAX_BYTES) report(id, `${Math.round(data.length / 1000)} KB, höchstens ${MAX_BYTES / 1000}`);
  }
}
for (const file of files) if (!seen.has(file.replace(/\.webp$/, ''))) report(file, 'liegt im Ordner, steht aber nicht in bilder.js');

// ==================== AUFDECKEN ====================
for (const [mode] of MODES) {
  for (let seed = 0; seed < 64; seed++) {
    for (const [grain, steps] of [[10, 30], [18, 20], [28, 10]]) {
      const order = pieces({ mode, seed, steps, grain });
      const total = mode === 'torte' ? Math.max(grain, steps) : grain * grain;
      if (['zoom', 'unscharf'].includes(mode)) {
        if (order.length) report(mode, 'zeigt immer das ganze Bild und braucht keine Teile');
      } else if (order.length !== total || new Set(order).size !== total || Math.min(...order) !== 0 || Math.max(...order) !== total - 1) {
        report(mode, `Startzahl ${seed}, ${grain} Kacheln je Seite: nicht jedes Teil genau einmal`);
      }
      if (String(order) !== String(pieces({ mode, seed, steps, grain }))) report(mode, 'dieselbe Startzahl ergibt zwei Reihenfolgen');
    }
  }
}
for (const steps of [10, 15, 20, 30]) {
  const values = Array.from({ length: steps + 1 }, (_, step) => pointsFor(step, steps));
  if (values[0] !== MOST || values[1] !== MOST || values[steps] !== 1) report('Punkte', `${steps} Schritte: ${values.join(', ')}`);
  if (values.some((value, i) => i && value > values[i - 1])) report('Punkte', `${steps} Schritte: Die Punkte steigen zwischendurch`);
}

console.log(`${seen.size} Bilder in ${themes.length} Themen (${Math.round(bytes / 1e6)} MB) und ${MODES.length} Aufdeckarten geprüft, ${bad} auffällig.`);
process.exitCode = bad ? 1 : 0;
