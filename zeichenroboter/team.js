/* Zeichenroboter auf iPad, Handy oder Computer. Der Ablauf steckt in gemeinsam/werkstatt-handy.js. */
WerkstattHandy.start({
  page: 'zeichenroboter/team.html', kit: Kunst.kit, tasks: Zeichenschule.TASKS, partners: Zeichenschule.FREE, emptyProgram: Programm.empty, extra: Kunst.extra,
  createRun: Kunst.createRun, createStage: Kunst.createStage, createShow: Kunst.createShow, story: Kunst.story
});
