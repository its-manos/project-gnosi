/* global __dirname */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), crypto = require('node:crypto'), ts = require('typescript');
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, file);
const root = path.resolve(__dirname, '..');
const { lessons: activeLessons } = require(root + '/src/data/lessons.ts');
const { getReadingCategorySubcategories } = require(root + '/src/data/readingCatalogue.ts');
const { lessons } = require('./helpers/historical-reading.cjs');
const { astronomyLessons } = require(root + '/src/data/astronomyLessons.ts');
const { getOrderedPathAccess, getPathChapters, getSubcategoryPath, getLessonAccess, getNextPathLesson } = require(root + '/src/utils/lessonPath.ts');
const { getInlineQuestionCount, getParagraphCount, getReadingQuestionPlacements, getResumeParagraphNumber } = require(root + '/src/utils/lessonProgress.ts');
const { lessonReview } = require(root + '/src/utils/lessonReview.ts');
const { lessonScores, weeklyPlan } = require(root + '/src/utils/weeklyReview.ts');
const { quizFingerprint } = require(root + '/src/utils/learningActivity.ts');
const { adaptInteractiveLessonQuestion, adaptLessonQuestion, projectInteractiveLessonAnswer } = require(root + '/src/quiz/adapters.ts');
const { evaluateAnswer } = require(root + '/src/quiz/engine.ts');
const { astronomyArticleMedia } = require(root + '/src/data/astronomyMedia.ts');
const { LearningStore } = require(root + '/src/state/LearningStore.ts');
const { emptySyncDocument } = require(root + '/src/utils/syncDocument.ts');
const before = require('./fixtures/catalogue-before-astronomy-20261030.json');
const {assertPremergeCurriculum}=require('./helpers/assert-premerge-curriculum.cjs');
const expected = ['astronomy-introduction', 'moon-synchronous-rotation', 'AST-02', 'AST-03', 'AST-04', 'AST-05', 'AST-06'];
const sequence = getSubcategoryPath([...activeLessons].reverse(), 'space');
assert.deepEqual(sequence.map(l => l.id), expected);
assert.deepEqual(getReadingCategorySubcategories('science').map(subcategory => subcategory.id), ['space']);
assert.deepEqual(activeLessons.filter(lesson => lesson.categoryId === 'science').map(lesson => lesson.id), expected);
const chapters = getPathChapters(sequence, 'space');
assert.deepEqual(chapters.map(({ title, startIndex, endIndex }) => [title, startIndex, endIndex]), [
  ['Ο ουρανός και η Σελήνη', 0, 4],
  ['Βαρύτητα και τροχιές', 4, 7],
]);
const entryIds = new Set(['astronomy-introduction', 'AST-04']);
const freshAccess = getOrderedPathAccess(sequence, [], [], false);
assert.deepEqual(sequence.filter((_, index) => freshAccess[index].unlocked).map(lesson => lesson.id), [...entryIds]);
assert.equal(sequence[0].title, 'Τι είναι αυτή η φωτεινή κουκκίδα;');
assert.equal(astronomyLessons.length, 7);
assert.equal(sequence.reduce((sum, lesson) => sum + lesson.questions.length, 0), 21);
assert.deepEqual(lessons.filter(l => before.some(old => old.id === l.id)).map(l => l.id), before.map(l => l.id), 'old catalogue order remains stable');
const historicalIds=new Set(before.map(old=>old.id));
assert.deepEqual(lessons.filter(l=>historicalIds.has(l.id)).map(l=>l.id),before.map(old=>old.id),'historical astronomy-era IDs and order survive editorial changes');
assertPremergeCurriculum(lessons);
for(const old of before.filter(old=>old.kind==='questions')){
  const current=lessons.find(l=>l.id===old.id);
  if(!current.requireCurrentAttemptQuiz){
    const hash=crypto.createHash('sha256').update(JSON.stringify(current.questions)).digest('hex');
    assert.equal(hash,old.sha256,old.id+': unrewritten legacy quiz still matches historical answer slots');
  }
}
for (const l of sequence) {
  assert.equal(l.categoryId, 'science');
  if (!l.checkpoints) assert.equal(getParagraphCount(l), l.questions.length * 2);
  assert.equal(getInlineQuestionCount(l), l.questions.length, 'all questions are reachable in the reader');
  for (const q of l.questions) {
    assert.ok(q.answers.length >= 3);
    assert.equal(new Set(q.answers).size, q.answers.length);
    assert.ok(q.explanation.length > 60);
  }
}
const rotation = sequence.find(lesson => lesson.id === 'moon-synchronous-rotation');
assert.equal(getLessonAccess(rotation, activeLessons, []).prerequisite.id, 'astronomy-introduction');
assert.equal(getLessonAccess(rotation, activeLessons, ['astronomy-introduction']).unlocked, true);
const spot = adaptInteractiveLessonQuestion(rotation, 2);
const spotReview = adaptLessonQuestion(rotation, 2);
assert.equal(spot.type, 'spot-the-mistake');
assert.match(spotReview.prompt, /λανθασμένη/);
assert.equal(evaluateAnswer(spot, 'option-1').correct, true);
assert.equal(evaluateAnswer(spot, 'option-0').correct, false);
assert.equal(projectInteractiveLessonAnswer(rotation, 2, 'option-1'), spotReview.content.correctIndex);
assert.equal(evaluateAnswer(spotReview, 1).correct, true);
const eclipse = sequence.find(lesson => lesson.id === 'AST-02');
assert.equal(getLessonAccess(eclipse, activeLessons, []).prerequisite.id, rotation.id);
assert.equal(getLessonAccess(eclipse, activeLessons, [rotation.id]).unlocked, true);
assert.equal(getNextPathLesson(rotation, activeLessons, [rotation.id]).id, eclipse.id);
const eclipsePlacements = getReadingQuestionPlacements(eclipse);
assert.deepEqual(eclipsePlacements.map(placement => placement.afterParagraphId), [
  'ast-02-nodes', 'ast-02-shadow-cone', 'ast-02-map-reading', 'ast-02-lunar-visibility',
]);
assert.deepEqual(eclipsePlacements.map(placement => placement.afterParagraphNumber), [2, 4, 6, 9]);
assert.deepEqual(astronomyArticleMedia[eclipse.id].map(figure => figure.afterParagraphId), [
  'ast-02-shadow-parts', 'ast-02-totality-path',
]);
const eclipseSpot = adaptInteractiveLessonQuestion(eclipse, 1);
assert.equal(eclipseSpot.type, 'spot-the-mistake');
assert.equal(evaluateAnswer(eclipseSpot, 'option-1').correct, true);
const eclipseMatch = adaptInteractiveLessonQuestion(eclipse, 2);
const eclipseMatchReview = adaptLessonQuestion(eclipse, 2);
const correctPairs = { 'site-a': 'none', 'site-b': 'total', 'site-c': 'partial' };
const wrongPairs = { 'site-a': 'none', 'site-b': 'partial', 'site-c': 'total' };
assert.equal(eclipseMatch.type, 'matching');
assert.equal(evaluateAnswer(eclipseMatch, correctPairs).correct, true);
assert.equal(evaluateAnswer(eclipseMatch, wrongPairs).correct, false);
assert.equal(projectInteractiveLessonAnswer(eclipse, 2, correctPairs), eclipseMatchReview.content.correctIndex);
assert.equal(eclipseMatchReview.content.answers[eclipseMatchReview.content.correctIndex], 'Α — καμία έκλειψη · Β — ολική · Γ — μερική');
for (const [id, questionAnchors, figureAnchors] of [
  ['AST-03', ['ideal-ocean', 'phases', 'timing'], ['alma', 'ideal-ocean', 'gauges']],
  ['AST-04', ['near-far-geometry', 'copernicus-brahe'], ['near-far-geometry', 'copernicus-brahe']],
  ['AST-05', ['ast05-speed', 'ast05-period'], ['ast05-mars', 'ast05-area']],
  ['AST-06', ['ast06-miss', 'ast06-combined'], ['ast06-apple-moon', 'ast06-acceleration']],
]) {
  const lesson = sequence.find(item => item.id === id);
  assert.deepEqual(getReadingQuestionPlacements(lesson).map(placement => placement.afterParagraphId), questionAnchors);
  assert.deepEqual(astronomyArticleMedia[id].map(figure => figure.afterParagraphId), figureAnchors);
}
const tides = sequence.find(lesson => lesson.id === 'AST-03');
assert.equal(adaptInteractiveLessonQuestion(tides, 0).type, 'spot-the-mistake');
assert.equal(projectInteractiveLessonAnswer(tides, 0, 'option-1'), adaptLessonQuestion(tides, 0).content.correctIndex);
const stores = [];
(async () => {
  // An actual persisted document from the old three-lesson path: preserve results,
  // a partial answer and weekly mistake eligibility after the introductory lessons arrive.
  const moon = lessons.find(l => l.id === 'moon-phases-not-shadow'), mars = lessons.find(l => l.id === 'why-mars-is-red');
  const introduction = sequence[0];
  const oldEvent = { lessonId: moon.id, at: Date.parse('2026-10-20T12:00:00Z'), wasCompleted: false, correctCount: 3, questionCount: 4, quizKey: quizFingerprint(moon.questions), missedQuestionIndices: [3] };
  const oldDoc = { ...emptySyncDocument(), clock: 1, progress: {
    [introduction.id]: { stamp: [1, 'oldphone'], value: { completed: false, attempt: { checkpointAnswers: { 0: 1 }, score: 1, updatedAt: oldEvent.at, replayOfCompletedLesson: false } } },
    [moon.id]: { stamp: [1, 'oldphone'], value: { completed: true, attempt: null } },
    [mars.id]: { stamp: [1, 'oldphone'], value: { completed: false, attempt: { checkpointAnswers: { 0: mars.questions[0].correctIndex }, score: 1, updatedAt: oldEvent.at, replayOfCompletedLesson: false } } },
  }, activity: { original: oldEvent } };
  const oldDisk = new Map([['@gnosi/sync-device-id', 'oldphone'], ['@gnosi/learning-v2/guest', JSON.stringify({ format: 1, userId: null, dirty: false, doc: oldDoc })]]);
  const oldStore = new LearningStore(null, { getItem: async k => oldDisk.get(k) ?? null, setItem: async (k, v) => { oldDisk.set(k, v); } }); stores.push(oldStore); await oldStore.start();
  const snap = oldStore.getSnapshot();
  assert.ok(snap.ready);
  assert.ok(snap.backup.completedIds.includes(moon.id), 'retired completion is preserved');
  assert.ok(!activeLessons.some(lesson => lesson.id === moon.id || lesson.id === mars.id));
  assert.deepEqual({ ...snap.backup.attempts[mars.id].checkpointAnswers }, { 0: mars.questions[0].correctIndex }, 'retired in-progress answers are preserved');
  assert.equal(getResumeParagraphNumber(introduction, snap.backup.attempts[introduction.id].checkpointAnswers), 3);
  assert.deepEqual(lessonReview(moon, snap.activity).indices, [3]);
  assert.equal(lessonScores(moon, snap.activity, {}).best, 3);
  assert.ok(weeklyPlan(snap.activity, {}, '2026-10-30').some(q => q.lesson.id === moon.id && q.questionIndex === 3));

  const memory = new Map([['@gnosi/sync-device-id', 'astronomytest']]);
  const storage = { getItem: async k => memory.get(k) ?? null, setItem: async (k, v) => { memory.set(k, v); } };
  const store = new LearningStore(null, storage); stores.push(store); await store.start();
  for (let i = 0; i < sequence.length; i++) {
    const l = sequence[i], before = store.getSnapshot();
    assert.ok(getLessonAccess(l, activeLessons, before.backup.completedIds).unlocked);
    for (const later of sequence.slice(i + 1)) {
      assert.equal(getLessonAccess(later, activeLessons, before.backup.completedIds).unlocked, entryIds.has(later.id));
    }
    // A zero-score first completion must also unlock the next lesson.
    const answers = Object.fromEntries(l.questions.map((q, index) => [index, i === 0 || index === l.questions.length - 1 ? (q.correctIndex + 1) % q.answers.length : q.correctIndex]));
    const incomplete = { ...answers }; delete incomplete[l.questions.length - 1];
    assert.throws(() => store.complete(l.id, { id: 'unfinished' + i, answers: incomplete }), /incomplete_quiz/);
    store.complete(l.id, { id: 'run' + i, answers });
    const after = store.getSnapshot(), event = Object.values(after.activity).find(e => e.lessonId === l.id);
    assert.equal(event.questionCount, l.questions.length);
    assert.equal(event.correctCount, i === 0 ? 0 : l.questions.length - 1);
    assert.deepEqual(lessonReview(l, after.activity).indices, i === 0 ? [0, 1, 2, 3] : [l.questions.length - 1]);
    assert.equal(lessonScores(l, after.activity, {}).total, l.questions.length);
    assert.equal(getNextPathLesson(l, activeLessons, after.backup.completedIds)?.id ?? null, sequence[i + 1]?.id ?? null);
  }
  await store.flushLocal();
  const reopened = new LearningStore(null, storage); stores.push(reopened); await reopened.start();
  assert.ok(expected.every(id => reopened.getSnapshot().backup.completedIds.includes(id)));
  const final = sequence.at(-1), result = Object.entries(reopened.getSnapshot().activity).find(([, e]) => e.lessonId === final.id);
  assert.equal(result[1].questionCount, 2); assert.deepEqual(result[1].missedQuestionIndices, [1]);
  const old = { [result[0]]: { ...result[1], at: oldEvent.at } };
  assert.ok(weeklyPlan(old, {}, '2026-10-30').some(q => q.lesson.id === final.id && q.questionIndex === 1));
  console.log('Astronomy passed: 7 active lessons, 21 checkpoints, historical lesson and quiz snapshots, saved progress, zero-score unlocks, offline restart and typed/weekly review scoring.');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => stores.forEach(s => s.stop()));
