/*
 * Verbindet den Zeichenroboter mit der gemeinsamen Roboter-Werkstatt, für Beamer (spiel.js) und Geräte (team.js).
 */
window.Kunst = (function () {
  'use strict';

  const DRAW_S = 16;              // So lange malen alle gleichzeitig.
  const GROUP = 6;                // so viele Bilder hängen zusammen groß vorn
  const GROUP_S = 5;
  const SOLO_S = 3;
  const MIX_S = 0.7;              // Weg vom Platz an der Wand nach vorn

  const kit = {
    ...Zeichnung.KIT, icons: Galerie.ICONS, isProgram: Zeichnung.isProgram, sizeOf: Programm.sizeOf, total: KunstPreise.total,
    tasks: Zeichenschule.TASKS.map(t => t.id), titleOf: id => Zeichenschule.taskOf(id).title, stageOf: id => Zeichenschule.taskOf(id).stage,
    words: { sensors: 'Welche Figur willst du dazunehmen?', rule: '+ Neue Figur', always: 'Was soll er zeichnen?', when: name => `Woraus besteht ${name}?`, full: 'Hier passt nichts mehr hinein.', up: 'nach oben', remove: 'Figur löschen' },
    hints: { quick: 'Jetzt noch ohne überflüssige Striche!', small: 'Geht es mit weniger Bausteinen?' },
    own: { title: 'Mein Bild', take: 'Als mein Bild nehmen' },
    goLabel: 'Zur Ausstellung!', showMinutes: 4,
    actTitle: () => 'Die Ausstellung',
    actText: 'Erst malen alle gleichzeitig, dann hängt jedes Bild einmal groß vorn.',
    work: robot => Blatt.thumbnail(robot)
  };

  const createRun = (task, program, extra) => Zeichenschule.create(typeof task === 'string' ? Zeichenschule.taskOf(task) : task, program, extra);

  // ==================== AUSSTELLUNG ====================
  function actData({ act, finale, seed, robots }) {
    const n = robots.length;
    const kind = !finale ? 'galerie' : act === 0 ? 'solo' : 'gemeinsam';
    const groups = Math.ceil(n / GROUP);
    const seconds = kind === 'galerie' ? DRAW_S + groups * GROUP_S + 1.5 : kind === 'solo' ? n * SOLO_S + 1.5 : 34;
    return { kind, seconds, seed, robots, order: Gleichlauf.shuffled(robots.map((_, i) => i), Gleichlauf.dice(seed)) };
  }

  function createShow({ kind, robots, order }) {
    const n = robots.length;
    const size = kind === 'solo' ? 1 : Math.ceil(n / Math.ceil(n / GROUP));
    const groups = [];
    for (let i = 0; i < n; i += size) groups.push(order.slice(i, i + size));
    const [begin, long] = kind === 'galerie' ? [DRAW_S, GROUP_S] : [0, SOLO_S];
    const pictures = robots.map(({ program, extra }) => Zeichnung.create(program, extra));
    // lit: diese Bilder hängen vorn, mix: wie weit sie schon da sind (0 bis 1)
    const sim = { kind, t: 0, drawing: kind === 'galerie' ? DRAW_S - 1 : 16, pictures, lit: [], mix: 0, events: [], step };
    let shown = -1;
    function step() {
      sim.events = [];
      sim.t += 1 / 30;
      if (kind === 'gemeinsam') return;
      const now = Math.floor((sim.t - begin) / long);
      const at = sim.t - begin - now * long;
      sim.lit = now >= 0 && now < groups.length ? groups[now] : [];
      sim.mix = sim.lit.length ? Math.min(1, at / MIX_S, (long - at) / MIX_S) : 0;
      if (now !== shown && sim.lit.length) sim.events.push({ type: 'vorn', who: sim.lit });
      shown = now;
    }
    return sim;
  }

  function createStage(root) {
    const stage = Galerie.create(root);
    const at = item => (item ? [item.rule, item.at] : [-1, -1]);
    return {
      draw(run, still = false) {
        const own = root.dataset.look;
        stage.draw(run, own ? { look: JSON.parse(own) } : { look: { c: 1, f: 0, h: 1 } }, still);
      },
      drawShow: (show, rid) => stage.drawShow(show, rid),
      watch: run => at(run.state === 'laeuft' ? run.picture.items[run.item] : null),
      watchShow(show, rid) {
        const { sim, data } = show;
        const i = data.robots.findIndex(r => r.rid === rid);
        if (i < 0 || sim.kind !== 'galerie' || sim.t <= 0 || sim.t >= sim.drawing) return [-1, -1];
        return at(Galerie.momentOf(sim.pictures[i], sim.pictures[i].seconds * sim.t / sim.drawing).item);
      },
      reset() {}
    };
  }

  const results = sim => sim.pictures.map(({ strokes, stats, extra, closed, box }) => ({
    way: stats.way * Zeichnung.copies(extra).length, strokes: strokes.length, pens: stats.pens, depth: stats.depth, calls: stats.calls, arcs: stats.arcs, turns: Math.floor(stats.turned / 360),
    arms: Zeichnung.copies(extra).length, closed: Number(closed && strokes.length > 0), thick: stats.thick, reach: box.r
  }));

  const ticker = (event, nameOf) => (event.type === 'vorn' ? Basis.listNames(event.who.map(nameOf)) : null);
  const sounds = event => (event.type === 'vorn' ? 'blip' : null);

  function story({ sum, before }) {
    const lines = [sum.strokes === 1 ? 'Ein Strich.' : `${sum.strokes} Striche, zusammen ${(sum.way / 1000).toFixed(1).replace('.', ',')} Meter lang.`];
    if (before && sum.strokes > before.strokes) lines.push(`Das sind ${sum.strokes - before.strokes} Striche mehr als beim letzten Bild.`);
    if (sum.pens > 1) lines.push(`${sum.pens} Farben benutzt.`);
    if (sum.depth >= 2) lines.push('Mit Schleifen in Schleifen!');
    if (sum.arms > 1) lines.push(`Die Mandala-Maschine zeichnet mit ${sum.arms} Armen.`);
    return lines;
  }

  // ==================== MANDALA-MASCHINE ====================
  const extra = {
    value: Zeichnung.NO_EXTRA,
    render(box, value, stage, onChange, own) {
      box.hidden = stage < 5 || !own;
      if (box.hidden) return;
      const button = (label, on, next, more = '') => Basis.el('button', { type: 'button', class: `kit-option ${more}`, 'aria-pressed': String(on), onclick: () => onChange(next) }, label);
      box.replaceChildren(Basis.el('span', {}, 'Arme'), Basis.el('div', { class: 'kit-options', role: 'group', 'aria-label': 'Arme der Mandala-Maschine' },
        ...Zeichnung.ARMS.map(n => button(String(n), n === value.arms, { ...value, arms: n })), button('Spiegel', value.mirror, { ...value, mirror: !value.mirror }, 'is-wide')));
    }
  };

  return { kit, extra, createRun, createShow, createStage, actData, results, ticker, sounds, story };
})();
