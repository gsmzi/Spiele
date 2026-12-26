/*
 * Die Karten eines Blatts nebeneinander: Begriff, Bild, Rat, Bild … Am Beamer und Fernseher erscheint
 * die neueste groß, am Ende stehen alle gleich groß nebeneinander. Dazu die Abstimmung am Handy.
 *
 *   data.key     steht für das Blatt; bei einem neuen beginnt die Reihe von vorn
 *   data.cards   schon aufgedeckte Karten: [{ call, name, color, kind: 'bild' | 'text', data, hearts }]
 *   data.total   so viele werden es
 *   data.arrived der Begriff ist heil angekommen (erst, wenn alle Karten liegen)
 */
window.Karten = (function () {
  'use strict';

  const { el, svg } = Basis;
  const HEART = 'M12 21C5 15 2 12 2 8A5 5 0 0 1 12 6 5 5 0 0 1 22 8C22 12 19 15 12 21Z';
  const heart = () => svg('svg', { viewBox: '0 0 24 24', class: 'heart', 'aria-hidden': 'true' }, svg('path', { d: HEART }));
  const longest = text => Math.max(4, ...text.split(/[\s-]/).map(word => word.length));

  function createCard({ call, name, color, kind, data }, animate) {
    const hearts = el('div', { class: 'postcard-hearts' });
    const content = kind === 'bild' && data ? Stift.picture(data, { animate })
      : el('p', { class: `postcard-text${data ? '' : ' is-blank'}`, vars: { '--len': longest(data || 'Sprachlos') } }, data || (kind === 'bild' ? 'Der Stift war leer' : 'Sprachlos!'));
    const who = name ? el('strong') : null;
    if (who) Basis.fitName(who, name);
    const node = el('article', { class: `postcard${color ? '' : ' is-term'}`, 'data-kind': kind, vars: { '--team': color } },
      el('header', {}, el('small', {}, call), who),
      el('div', { class: 'postcard-body' }, content), hearts);
    return {
      node,
      setHearts(n = 0) {
        while (hearts.children.length > n) hearts.lastChild.remove();
        while (hearts.children.length < n) hearts.append(heart());
        hearts.classList.toggle('is-many', n > 8);
        hearts.dataset.count = n;
        hearts.setAttribute('aria-label', n === 1 ? '1 Herz' : `${n} Herzen`);
      }
    };
  }

  // animate: Neue Bilder zeichnen sich selbst. follow: Liegen die Karten untereinander, rückt die neueste ins Bild.
  function create(root, { animate = false, follow = () => false } = {}) {
    let key = '';
    let cards = [];
    const stamp = el('div', { class: 'stamp' }, 'Angekommen!');
    root.classList.add('cards');

    return {
      render(data) {
        if (data.key !== key || cards.length > data.cards.length) {
          key = data.key;
          cards = [];
          root.replaceChildren();
        }
        const before = cards.length;
        const first = !before;
        while (cards.length < data.cards.length) {
          const i = cards.length;
          // Nur eine neu aufgedeckte Karte zeichnet sich selbst, nach dem Neuladen liegen alle sofort da.
          const card = createCard(data.cards[i], animate && !(first && data.cards.length > 1));
          cards.push(card);
          root.append(card.node);
        }
        if (cards.length > before && follow()) cards[cards.length - 1].node.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const complete = cards.length === data.total;
        root.style.setProperty('--cards', data.total);
        root.classList.toggle('is-complete', complete);
        cards.forEach((card, i) => {
          card.node.classList.toggle('is-newest', !complete && i === cards.length - 1);
          card.setHearts(data.cards[i].hearts);
        });
        if (data.arrived) cards[cards.length - 1].node.append(stamp);
        else stamp.remove();
      }
    };
  }

  /*
   * Abstimmung: Welche Karte bekommt das Herz? Antippen wählt, noch einmal antippen nimmt es zurück.
   * vote: { solo, mine: gewählte Karte oder null, cards: [{ card, name, color, kind, data, own }] }
   */
  function votes(root, vote, onPick) {
    const label = ({ kind, data, name }) => (kind === 'bild' ? [`Bild von ${name}`] : [`„${data}“`, el('small', {}, `von ${name}`)]);
    root.replaceChildren(...vote.cards.map(card => el('button', {
      type: 'button', class: 'vote', disabled: card.own || !card.data, 'aria-pressed': String(vote.mine === card.card), vars: { '--team': card.color },
      onclick: () => onPick(vote.mine === card.card ? null : card.card)
    }, heart(), el('span', {}, ...label(card)), card.own ? el('small', { class: 'vote-own' }, vote.solo ? 'deine Karte' : 'eure Karte') : null)));
  }

  return { create, votes, heart };
})();
