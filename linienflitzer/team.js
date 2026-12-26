/* Linienflitzer auf iPad, Handy oder Computer. Der Ablauf steckt in gemeinsam/werkstatt-handy.js. */
WerkstattHandy.start({
  page: 'linienflitzer/team.html', kit: Flitzer.kit, tasks: Fahrschule.TASKS, partners: Fahrschule.FREE, emptyProgram: Programm.empty,
  extra: { value: 0, render(box) { box.hidden = true; } },
  createRun: Flitzer.createRun, createStage: Flitzer.createStage, createShow: Flitzer.createShow, story: Flitzer.story
});
