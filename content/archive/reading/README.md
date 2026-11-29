# Archived reading articles

This directory preserves articles withdrawn from the app's reading catalogue, their editorial order, inline figures and the original asset mappings. The image files and licensing manifests live in `assets/lesson-images/`.

The full archive is used by offline validation and historical regression tests. App modules use the quiz-only projection in `src/data/retiredLessonQuizzes.ts` to keep saved IDs, attempts, rewards and review questions compatible with older clients.

Earlier curricula, research and image-rights records for architecture, geology, perception, psychology and world history are in [retired-course notes](../editorial/retired-reading/).

If a lesson is archived or restored, update its active and archived article, path and image mappings, then run `node scripts/generate-retired-lesson-quizzes.cjs` and `npm run validate:content`.
