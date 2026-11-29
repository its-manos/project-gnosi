const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { load } = require("./helpers/load-typescript.cjs");

const { archivedLessons } = load("content/archive/reading/archivedCatalogue.ts");
const { lessons } = load("src/data/lessons.ts");
const { getInlineQuestionCount } = load("src/utils/lessonProgress.ts");
const activeIds = new Set(lessons.map(lesson => lesson.id));
const retiredIds = new Set();
const rows = archivedLessons.map(lesson => {
  assert.ok(!activeIds.has(lesson.id), `Archived lesson is in the active catalogue: ${lesson.id}`);
  assert.ok(!retiredIds.has(lesson.id), `Duplicate archived lesson: ${lesson.id}`);
  retiredIds.add(lesson.id);
  const { id, categoryId, subcategoryId, title, questions, sources, compatibleQuizKeys, requireCurrentAttemptQuiz } = lesson;
  return { id, categoryId, subcategoryId, title, questions, sources, compatibleQuizKeys, requireCurrentAttemptQuiz,
    inlineQuestionCount: getInlineQuestionCount(lesson) };
});
const output = [
  'import type { ArchivedLessonQuiz } from "./lessonHistory";',
  "",
  "// Generated from content/archive/reading by scripts/generate-retired-lesson-quizzes.cjs.",
  "export const retiredLessonQuizzes: ArchivedLessonQuiz[] = [",
  ...rows.map(row => `  ${JSON.stringify(row)},`),
  "];",
  "",
].join("\n");
const file = path.resolve(__dirname, "../src/data/retiredLessonQuizzes.ts");
if (process.argv.includes("--check")) {
  assert.equal(fs.readFileSync(file, "utf8") === output, true, "Run node scripts/generate-retired-lesson-quizzes.cjs");
} else {
  fs.writeFileSync(file, output);
}
