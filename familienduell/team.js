/* Herdentrieb auf dem Handy eines Teams, Ablauf siehe gemeinsam/team-handy.js */
TeamHandy.start({
  page: 'familienduell/team.html',
  open: ['frage', 'antworten'],
  input: { maxlength: 40, 'aria-label': 'Eure Antwort' },
  placeholder: () => 'Eure Antwort',
  read: () => ({ valid: true }),
  describe: tip => `„${tip}“`,

  result({ title, answers, herds, gains }, team) {
    const answer = answers[team];
    const mates = herds[team];      // Namen der Teams mit derselben Antwort
    return {
      title,
      headline: !answer ? 'Keine Antwort' : mates.length ? `Zu ${['zweit', 'dritt', 'viert', 'fünft', 'sechst'][mates.length - 1]}!` : 'Ganz allein',
      note: mates.length ? `Dasselbe meinten: ${Basis.listNames(mates)}` : '',
      text: answer ? `Eure Antwort: ${answer}` : 'Von euch kam diesmal nichts.',
      gain: gains[team]
    };
  }
});
