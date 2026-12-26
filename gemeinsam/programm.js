/*
 * Programme aus dem Baukasten prüfen und zählen, für Spiele auf den Geräten und in den Prüfwerkzeugen.
 * Ein Programm ist eine Liste von Regeln { when, arg, todo: [[Befehl, Wert, …], …] }, die letzte heißt „sonst“.
 */
window.Programm = (function () {
  'use strict';

  const allows = (options, value) => options.some(([v]) => v === value);

  // Kommt vom Gerät eines Kindes: nur annehmen, was der Baukasten hergibt
  function isValid(rules, { when, todo, maxRules, maxSteps }) {
    if (!Array.isArray(rules) || !rules.length || rules.length > maxRules) return false;
    const fits = rule => {
      const w = rule && when.find(x => x.id === rule.when);
      if (!w || !Array.isArray(rule.todo) || rule.todo.length > maxSteps || (w.arg && !allows(w.arg, rule.arg))) return false;
      if (w.once && rules.filter(r => r && r.when === w.id).length > 1) return false;
      return rule.todo.every(step => {
        const t = Array.isArray(step) && todo.find(x => x.id === step[0]);
        const args = (t && t.args) || [];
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
