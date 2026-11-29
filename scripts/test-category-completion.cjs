const assert = require("node:assert/strict");
const { load } = require("./helpers/load-typescript.cjs");
const { lessons } = load("src/data/lessons.ts");
const { readingCategories, readingCategoriesWithLessons, readingLessons, readingSubcategories } = load("src/data/readingCatalogue.ts");
const { categoryCompletionRows } = load("src/utils/categoryCompletion.ts");

const empty = categoryCompletionRows([]);
assert.deepEqual(Array.from(readingCategories, category => [category.id, category.title]), [
  ["history", "Ιστορία και πολιτισμοί"],
  ["science", "Γη και διάστημα"],
  ["nature", "Φύση και ανθρώπινο σώμα"],
  ["technology", "Τεχνολογία στην καθημερινότητα"],
]);
assert.deepEqual(Array.from(readingSubcategories, item => item.id), ["ancient-greece", "space"]);
assert.equal(readingSubcategories.find(subcategory => subcategory.id === "space").title, "Αστρονομία");
assert.deepEqual(Array.from(readingLessons, lesson => lesson.id),
  Array.from(lessons.filter(lesson => ["ancient-greece", "space"].includes(lesson.subcategoryId)), lesson => lesson.id));
assert.equal(empty.length, readingCategoriesWithLessons.length);
assert.ok(empty.every(row => row.count === 0 && row.percent === 0));
assert.deepEqual(Array.from(empty, row => row.category.id), ["history", "science"]);

const { retiredLessonQuizzes } = load("src/data/retiredLessonQuizzes.ts");
const retiredHistoryLesson = retiredLessonQuizzes.find(lesson => lesson.categoryId === "history");
const completed = [readingLessons[0].id, readingLessons[1].id, readingLessons[0].id, retiredHistoryLesson.id];
const rows = categoryCompletionRows(completed);
for (const row of rows) {
  const categoryLessons = readingLessons.filter(lesson => lesson.categoryId === row.category.id);
  const count = categoryLessons.filter(lesson => new Set(completed).has(lesson.id)).length;
  assert.equal(row.total, categoryLessons.length);
  assert.equal(row.count, count);
  assert.equal(row.percent, row.total ? Math.round(count / row.total * 100) : 0);
}
const all = categoryCompletionRows(lessons.map(lesson => lesson.id));
assert.ok(all.every(row => row.total === 0 || row.percent === 100));
console.log("Category completion selector passed");
