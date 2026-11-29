---
name: lesson-review-html
description: Build the single offline HTML review file for a batch of Gnosi lesson drafts (lessons, embedded images, inline questions, sources) so Manos can approve them in a browser. Use after the question and review passes, before integrating a batch, or when asked for a "review file" or "αρχείο ελέγχου".
argument-hint: "<output.html> <draft.json> [more drafts...]"
---

# Build the batch review file

Follows "Review lessons in batches" in `docs/guided-content-standard.md`.

1. Collect the batch's draft JSON files. They live outside the live catalogue, normally in `docs/content/<category>/<subcategory>/`. Each holds a lesson object or an array in the lesson model of `src/data/lessons.ts` (`title`, `intro`, `sections`, `questions`, `checkpoints`, `sources`, `figures`).
2. Check each figure has `afterParagraphId` or `afterParagraphCount`, `caption`, `credit`, `creditUrl`, and either a local `path` relative to the draft or an HTTPS `url`.
3. Run `node scripts/render-lesson-review.cjs <output.html> <draft.json> [...]`. Name the output after the batch, for example `docs/content/science/space/ast-25-28-review.html`.
4. Tally the checkpoint formats from the drafts (`questions[].presentation.type`, or `multiple-choice` when there is no `presentation`): per lesson and totals for the batch. Flag any lesson with more than one multiple-choice checkpoint, any of the six formats missing from a batch of four or more, and multiple choice above a third of the batch, as set out in `gnosi-question-editor`.
5. Open-check the result: the file exists, its size is plausible (images are embedded, so usually hundreds of KB to a few MB), and every lesson title appears in it. Report any figure that failed to embed.

Hand Manos the file path, the format tally with any flags, and what to check in the browser: image and question order, readable labels and captions, every image opening at full size, answers and explanations on demand, and sources. He approves the batch or names lessons to revise. Integrate only approved lessons, all together, then verify the batch in the app.
