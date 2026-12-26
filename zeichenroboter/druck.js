/*
 * Druckt die Ausstellung: zuerst das Gemeinschaftsbild als Poster, dann alle Bilder mit Namen, sechs je Seite.
 * Gedruckt werden SVG-Zeichnungen, sie bleiben in jeder Größe scharf.
 */
window.Druck = (function () {
  'use strict';

  const { el, svg } = Basis;
  const PER_PAGE = 6;

  function poster(pieces) {
    const pictures = pieces.map(({ program, extra }) => Zeichnung.create(program, extra));
    const { part, spots } = Blatt.arrange(pictures);
    return svg('svg', { viewBox: '-500 -500 1000 1000', class: 'poster' }, ...pictures.map((picture, i) =>
      svg('g', { transform: `rotate(${spots[i].turn}) translate(0 ${-spots[i].far * 495})` }, Blatt.group(picture, 0, 0, part * 476))));
  }

  function print(robots, { withPoster = true, withPictures = true } = {}) {
    const pieces = robots.filter(r => r.program && Zeichnung.create(r.program, r.extra).strokes.length);
    if (!pieces.length) return;
    const old = document.getElementById('print');
    if (old) old.remove();
    const pages = [];
    const today = new Date().toLocaleDateString('de-DE');
    if (withPoster) pages.push(el('section', { class: 'print-page is-poster' }, el('h1', {}, 'Unser Gemeinschaftsbild'), poster(pieces), el('p', {}, `Gezeichnet von ${pieces.length === 1 ? 'einem Roboter' : `${pieces.length} Robotern`} am ${today}`)));
    for (let i = 0; withPictures && i < pieces.length; i += PER_PAGE) {
      pages.push(el('section', { class: 'print-page' }, ...pieces.slice(i, i + PER_PAGE).map(({ name, program, extra, titles = [] }) => {
        const names = [...new Set(titles.map(t => t.name))];
        return el('figure', {}, svg('svg', { viewBox: '-104 -104 208 208' }, Blatt.group(Zeichnung.create(program, extra), 0, 0, 100)), el('figcaption', {}, el('strong', {}, name), names.length ? el('span', {}, Basis.listNames(names)) : null));
      })));
    }
    document.body.append(el('div', { id: 'print' }, ...pages));
    window.print();
  }

  return { print, poster };
})();
