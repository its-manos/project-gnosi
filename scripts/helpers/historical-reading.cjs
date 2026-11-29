const fs = require("node:fs");
const path = require("node:path");
const { load } = require("./load-typescript.cjs");

const archive = "content/archive/reading";
const { lessons: activeLessons } = load("src/data/lessons.ts");
const { archivedLessons: archived } = load(archive + "/archivedCatalogue.ts");
const { archivedLessonPaths } = load(archive + "/lessonPaths.ts");
const { lessons: frozen } = require("../fixtures/premerge-curriculum-20261102.json");
const historicOrder = new Map(frozen.map(({ id }, index) => [id, index]));
// Share ordinary Node arrays with both the VM and require-hook test harnesses.
const archivedLessons = JSON.parse(JSON.stringify(archived));
const lessons = [...JSON.parse(JSON.stringify(activeLessons)), ...archivedLessons].sort((a, b) =>
  (historicOrder.get(a.id) ?? frozen.length) - (historicOrder.get(b.id) ?? frozen.length));

function archivedPath(subcategoryId) {
  const byId = new Map(archivedLessons.map(lesson => [lesson.id, lesson]));
  return Array.from(archivedLessonPaths[subcategoryId], id => byId.get(id));
}

function imageMappingSource() {
  return ["src/data/bundledLessonImages.ts", archive + "/bundledLessonImages.ts"]
    .map(file => fs.readFileSync(path.resolve(__dirname, "../..", file), "utf8")).join("\n");
}

module.exports = { archive, lessons, archivedPath, imageMappingSource };
