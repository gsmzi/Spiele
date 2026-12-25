/*
 * Die Halbkreis-Skala von „Wellenlänge“, genutzt vom Spielfenster und vom Geheimfenster.
 * Positionen sind Gradzahlen von 0 (ganz links) bis 180 (ganz rechts).
 */
window.Skala = (function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const CX = 500;
  const CY = 505;
  const R_FACE = 432;   // Zifferblatt
  const R_RING = 486;   // Gehäusering mit Teilstrichen
  const WEDGE_POINTS = [2, 3, 4, 3, 2];

  function svg(tag, attrs = {}, ...children) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    node.append(...children);
    return node;
  }

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function point(pos, r) {
    const a = pos * Math.PI / 180;
    return [CX - r * Math.cos(a), CY - r * Math.sin(a)];
  }

  function sector(from, to, r) {
    const [x1, y1] = point(from, r);
    const [x2, y2] = point(to, r);
    return `M${CX} ${CY} L${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
  }

  /*
   * Punkte für den Abstand zwischen Zeiger und Zielmitte.
   * width ist die Breite eines der fünf Streifen in Grad.
   */
  function pointsFor(needle, target, width) {
    const d = Math.abs(needle - target);
    if (d <= width * 0.5) return 4;
    if (d <= width * 1.5) return 3;
    if (d <= width * 2.5) return 2;
    return 0;
  }

  let counter = 0;

  function create(container, { onInput = () => {} } = {}) {
    const clipId = `skala-clip-${++counter}`;
    const ticks = svg('g', { class: 'ticks' });
    for (let pos = 0; pos <= 180; pos += 5) {
      const long = pos % 30 === 0;
      const [x1, y1] = point(pos, R_FACE + 12);
      const [x2, y2] = point(pos, long ? R_RING - 8 : R_RING - 24);
      ticks.append(svg('line', { x1, y1, x2, y2, class: long ? 'long' : '' }));
    }

    // Wellenmuster auf der Abdeckung
    const waves = svg('g', { class: 'waves' });
    for (let r = 90; r < R_FACE - 20; r += 48) {
      let d = '';
      for (let pos = 0; pos <= 180; pos += 1.5) {
        const [x, y] = point(pos, r + 11 * Math.sin(pos * Math.PI / 180 * 24));
        d += `${pos === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      waves.append(svg('path', { d }));
    }

    const zone = svg('g', { class: 'zone' });
    const cover = svg('g', { class: 'cover' }, svg('path', { d: sector(0, 180, R_FACE + 2), class: 'cover-face' }), waves);
    const needle = svg('g', { class: 'needle' },
      svg('line', { x1: CX, y1: CY, x2: CX - R_FACE - 6, y2: CY, class: 'needle-edge' }),
      svg('line', { x1: CX, y1: CY, x2: CX - R_FACE - 6, y2: CY, class: 'needle-line' }));

    const root = svg('svg', {
      viewBox: '0 0 1000 556', class: 'skala', role: 'slider', tabindex: '-1',
      'aria-label': 'Zeiger auf der Skala', 'aria-valuemin': 0, 'aria-valuemax': 180, 'aria-valuenow': 90
    },
      svg('defs', {}, svg('clipPath', { id: clipId }, svg('rect', { x: 0, y: 0, width: 1000, height: CY }))),
      svg('path', { d: sector(0, 180, R_RING), class: 'ring' }),
      ticks,
      svg('path', { d: sector(0, 180, R_FACE), class: 'face' }),
      svg('g', { 'clip-path': `url(#${clipId})` }, zone, cover),
      needle,
      svg('circle', { cx: CX, cy: CY, r: 46, class: 'hub' }),
      svg('circle', { cx: CX, cy: CY, r: 17, class: 'hub-dot' }));
    container.replaceChildren(root);

    let interactive = false;
    let value = 90;

    let gliding = 0;
    function setNeedle(pos) {
      cancelAnimationFrame(gliding);
      turnTo(pos);
    }

    // Läuft weich zum Ziel: Am Fernseher kommen nur etwa zehn Stellungen in der Sekunde an.
    function glideNeedle(pos) {
      cancelAnimationFrame(gliding);
      const step = () => {
        const rest = pos - value;
        turnTo(Math.abs(rest) < 0.2 ? pos : value + rest * 0.25);
        if (value !== pos) gliding = requestAnimationFrame(step);
      };
      step();
    }

    function turnTo(pos) {
      value = clamp(pos, 0, 180);
      needle.setAttribute('transform', `rotate(${value} ${CX} ${CY})`);
      root.setAttribute('aria-valuenow', Math.round(value));
    }

    // Ohne Ziel steht auch nichts im Dokument, das man unter der Abdeckung finden könnte.
    function setTarget(target, width) {
      zone.replaceChildren();
      if (target === null) return;
      const start = target - width * 2.5;
      WEDGE_POINTS.forEach((points, i) => {
        const from = clamp(start + i * width, 0, 180);
        const to = clamp(start + (i + 1) * width, 0, 180);
        if (to <= from) return;
        zone.append(svg('path', { d: sector(from, to, R_FACE), class: `wedge wedge-${points}` }));
        if (to - from < width * 0.7) return; // am Rand angeschnitten: kein Platz für die Zahl
        const mid = (from + to) / 2;
        const [x, y] = point(mid, R_FACE - 38);
        const label = svg('text', { x, y, class: 'wedge-label', transform: `rotate(${mid - 90} ${x} ${y})` });
        label.textContent = points;
        zone.append(label);
      });
    }

    function setOpen(open, animated = true) {
      cover.classList.toggle('is-instant', !animated);
      cover.classList.toggle('is-open', open);
    }

    function setInteractive(on) {
      interactive = on;
      root.classList.toggle('is-interactive', on);
      container.classList.toggle('is-interactive', on);
      root.setAttribute('tabindex', on ? '0' : '-1');
      root.setAttribute('aria-disabled', String(!on));
    }

    function fromPointer(e) {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(root.getScreenCTM().inverse());
      // Unterhalb der Grundlinie auf das nähere Ende schnappen
      if (p.y >= CY) return p.x < CX ? 0 : 180;
      return Math.atan2(CY - p.y, CX - p.x) * 180 / Math.PI;
    }

    let dragging = false;
    root.addEventListener('pointerdown', e => {
      if (!interactive || e.button !== 0) return;
      dragging = true;
      root.setPointerCapture(e.pointerId);
      onInput(fromPointer(e));
      e.preventDefault();
    });
    root.addEventListener('pointermove', e => {
      if (dragging && interactive) onInput(fromPointer(e));
    });
    const stop = () => { dragging = false; };
    root.addEventListener('pointerup', stop);
    root.addEventListener('pointercancel', stop);
    // Safari auf dem iPhone beachtet touch-action an SVG nicht und würde die Seite scrollen, statt den Zeiger zu ziehen.
    ['touchstart', 'touchmove'].forEach(type => container.addEventListener(type, e => {
      if (interactive && e.cancelable) e.preventDefault();
    }, { passive: false }));

    setNeedle(90);
    return { setNeedle, glideNeedle, setTarget, setOpen, setInteractive, get value() { return value; } };
  }

  return { create, pointsFor };
})();
