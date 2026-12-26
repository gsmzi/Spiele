/*
 * Programme aus dem Baukasten prüfen und zählen, für Spiele auf den Geräten und in den Prüfwerkzeugen.
 * Ein Programm ist eine Liste von Regeln { when, arg, todo: [[Befehl, Wert, …], …] }, die letzte heißt „sonst“.
 * Welche Werte erlaubt sind, steht beim Baustein: eine Auswahl [[Wert, Name], …] oder ein Schieberegler
 * { slider: [von, bis, Schritt], name, unit, text(Wert) }.
 */
window.Programm = (function () {
  'use strict';

  function allows(options, value) {
    if (!options.slider) return options.some(([v]) => v === value);
    const [min, max, step] = options.slider;
    return Number.isInteger(value) && value >= min && value <= max && (value - min) % step === 0;
  }

  // Kommt vom Gerät eines Kindes: nur annehmen, was der Baukasten hergibt
  function isValid(rules, { when, todo, maxRules, maxSteps }) {
    if (!Array.isArray(rules) || !rules.length || rules.length > maxRules) return false;
    const fits = rule => {
      const w = rule && when.find(x => x.id === rule.when);
      if (!w || !Array.isArray(rule.todo) || rule.todo.length > (w.max || maxSteps) || (w.arg && !allows(w.arg, rule.arg))) return false;
      if (w.once && rules.filter(r => r && r.when === w.id).length > 1) return false;
      return rule.todo.every(step => {
        const t = Array.isArray(step) && todo.find(x => x.id === step[0]);
        const args = (t && t.args) || [];
        if (t && t.only && !t.only.includes(w.id)) return false;
        return Boolean(t) && step.length === args.length + 1 && args.every((options, i) => allows(options, step[i + 1]));
      });
    };
    return rules.every(fits) && rules.filter(r => r.when === 'sonst').length === 1 && rules[rules.length - 1].when === 'sonst';
  }

  const empty = () => [{ when: 'sonst', todo: [] }];

  // Bausteine zählen: jeder Befehl und jede benutzte Regel außer „sonst“
  const sizeOf = program => program.reduce((sum, { when, todo }) => sum + todo.length + (when === 'sonst' || !todo.length ? 0 : 1), 0);

  return { isValid, empty, sizeOf };
})();
