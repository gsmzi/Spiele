/*
 * Zahlenlogik des Schätz-Duells: Eingaben lesen, Zahlen anzeigen, Tipps werten.
 * Eine Frage hat immer { value, unit, year }; year steht für Jahreszahlen (ohne Tausenderpunkt).
 */
window.Zahlen = (function () {
  'use strict';

  const WORDS = [
    [/(milliarden?|mrd\.?)$/i, 1e9],
    [/(millionen|million|mio\.?)$/i, 1e6],
    [/(tausend|tsd\.?)$/i, 1e3]
  ];
  // Fragt die Frage schon nach Millionen, bedeutet "83 Mio" einfach 83.
  const unitFactor = question => (/^(mio\b|million)/i.test(question.unit) ? 1e6 : 1);

  /*
   * Liest "1.234,5", "1234.5", "1 234", "1,5 Mio" oder "ca. 300 km".
   * Ein Punkt trennt Tausender, wenn genau drei Ziffern folgen, sonst Dezimalstellen.
   * Liefert null, wenn keine Zahl erkennbar ist.
   */
  function parse(text, question) {
    let s = String(text).trim().replace(/^(ca\.?|etwa|rund|circa|~|≈)\s*/i, '').replace(/[−–]/g, '-');
    const unit = question.unit.trim();
    if (unit && s.toLowerCase().endsWith(unit.toLowerCase())) s = s.slice(0, -unit.length).trim();
    let factor = 1;
    for (const [pattern, value] of WORDS) {
      if (pattern.test(s)) {
        factor = value / unitFactor(question);
        s = s.replace(pattern, '').trim();
        break;
      }
    }
    s = s.replace(/[\s'’]/g, '');
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d*,\d+$/.test(s)) s = s.replace(',', '.');
    if (!/^-?(\d+(\.\d+)?|\.\d+)$/.test(s)) return null;
    let n = Number(s) * factor;
    // Gefragt sind Millionen, getippt wurde die ganze Zahl: 68.800.000 bedeutet 68,8.
    if (factor === 1 && unitFactor(question) > 1 && Math.abs(n) >= 1e5) n /= unitFactor(question);
    return Number.isFinite(n) ? Number(n.toPrecision(12)) : null;
  }

  const formatter = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
  const plain = (n, question) => (question.year ? String(n) : formatter.format(n).replace('-', '−'));
  const format = (n, question) => plain(n, question) + (question.unit && !question.year ? '\u00a0' + question.unit : '');

  // Abweichung in Worten: "12 zu viel", "3 Jahre zu früh", "genau richtig"
  function difference(tip, question) {
    const d = Number((tip - question.value).toPrecision(12));
    if (d === 0) return 'genau richtig';
    const size = Math.abs(d);
    if (question.year) return `${size} ${size === 1 ? 'Jahr' : 'Jahre'} zu ${d < 0 ? 'früh' : 'spät'}`;
    return `${plain(size, question)} zu ${d < 0 ? 'wenig' : 'viel'}`;
  }

  // Punktlandung: höchstens 5 % daneben, bei Jahreszahlen höchstens 2 Jahre
  function isBullseye(tip, question) {
    const allowed = question.year ? 2 : Math.abs(question.value) * 0.05;
    return Math.abs(tip - question.value) <= allowed + 1e-9;
  }

  /*
   * Punkte je Team: 3 für den besten Tipp, 1 für den zweitbesten (ab drei Tipps),
   * 2 zusätzlich für jede Punktlandung. Gleich gute Tipps teilen sich den Platz.
   * tips: { Teamnummer: Zahl }
   */
  function score(tips, question, teamCount, factor = 1) {
    const entries = Object.entries(tips).map(([team, tip]) => ({ team: Number(team), d: Math.abs(tip - question.value), tip }));
    const gains = Array(teamCount).fill(0);
    const best = [];
    const bullseyes = [];
    for (const { team, d, tip } of entries) {
      const rank = entries.filter(e => e.d < d - 1e-9).length + 1;
      if (rank === 1) {
        gains[team] += 3;
        best.push(team);
      } else if (rank === 2 && entries.length >= 3) gains[team] += 1;
      if (isBullseye(tip, question)) {
        gains[team] += 2;
        bullseyes.push(team);
      }
    }
    return { gains: gains.map(g => g * factor), best, bullseyes };
  }

  // Runder Achsenbereich um alle Werte mit einer Schrittweite von 1, 2 oder 5 mal Zehnerpotenz
  function axis(values, question) {
    const low = Math.min(...values);
    const high = Math.max(...values);
    const pad = (high - low) * 0.15 || (question.year ? 20 : Math.abs(high) * 0.2) || 1;
    let from = low - pad;
    let to = high + pad;
    if (low >= 0 && from < 0) from = 0;
    const raw = (to - from) / 5;
    const power = 10 ** Math.floor(Math.log10(raw));
    let step = [1, 2, 5, 10].find(f => f * power >= raw - 1e-12) * power;
    if (question.year) step = Math.max(1, Math.round(step));
    const first = Math.floor(from / step + 1e-9);
    const last = Math.ceil(to / step - 1e-9);
    const ticks = [];
    for (let i = first; i <= last; i++) ticks.push(Number((i * step).toPrecision(12)));
    return { from: ticks[0], to: ticks[ticks.length - 1], ticks };
  }

  return { parse, format, plain, difference, score, axis };
})();
