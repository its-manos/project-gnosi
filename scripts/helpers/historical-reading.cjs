const { load } = require("./load-typescript.cjs");

// Active lessons plus the frozen quiz records of retired lessons, exactly as
// the app sees them (src/data/lessonHistory.ts), in the premerge editorial order.
// Retired records keep IDs, questions, sources and quiz keys, but no prose.
const { lessonQuizzes } = load("src/data/lessonHistory.ts");
const { lessons: frozen } = require("../fixtures/premerge-curriculum-20261102.json");
const historicOrder = new Map(frozen.map(({ id }, index) => [id, index]));
// Share ordinary Node arrays with both the VM and require-hook test harnesses.
const lessons = JSON.parse(JSON.stringify(lessonQuizzes)).sort((a, b) =>
  (historicOrder.get(a.id) ?? frozen.length) - (historicOrder.get(b.id) ?? frozen.length));
const isRetired = lesson => !Array.isArray(lesson.sections);

module.exports = { lessons, isRetired };
