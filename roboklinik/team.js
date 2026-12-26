/* Roboter-Klinik auf iPad, Handy oder Computer. Der Ablauf steckt in gemeinsam/werkstatt-handy.js. */
WerkstattHandy.start({
  page: 'roboklinik/team.html', kit: Klinik.kit, tasks: Klinik.TASKS, partners: Klinik.LAB, emptyProgram: () => [], extra: Klinik.extra,
  createRun: Klinik.createRun, createStage: Klinik.createStage, createShow: Klinik.createShow, story: Klinik.story
});
