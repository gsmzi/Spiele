/* Roboter-Disko auf iPad, Handy oder Computer. Der Ablauf steckt in gemeinsam/werkstatt-handy.js. */
WerkstattHandy.start({
  page: 'robodisko/team.html', kit: Disko.kit, tasks: Tanzstunde.TASKS, partners: Tanzstunde.FREE, emptyProgram: Programm.empty,
  extra: { value: 0, render(box) { box.hidden = true; } },
  createRun: Disko.createRun, createStage: Disko.createStage, createShow: Disko.createShow, story: Disko.story
});
