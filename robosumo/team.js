/* Robo-Sumo auf iPad, Handy oder Computer. Der Ablauf steckt in gemeinsam/werkstatt-handy.js. */
WerkstattHandy.start({
  page: 'robosumo/team.html',
  kit: Sumo.kit,
  tasks: Training.TASKS,
  partners: Training.FREE,
  emptyProgram: Arena.emptyProgram,
  extra: Sumo.extra,
  createRun: Sumo.createRun,
  createStage: Sumo.createStage,
  createShow: Sumo.createShow,
  story: Sumo.story
});
