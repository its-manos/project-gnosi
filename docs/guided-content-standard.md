# Guided lesson editorial standard

Architecture established this format; astronomy applies it to a second subject. Use it for future paths while adapting the structure to the discipline.

1. Start with an accessible introduction that explains what the field studies, why it matters and how its practitioners reason. Plan the whole sequence before drafting individual articles.
2. Progress from foundations toward deeper questions. Draw inspiration from credible curricula, adapt prerequisites for general readers, and write original examples rather than copying a course.
3. Write directly in natural Greek. Open with a concrete scene, question or puzzle. Define technical terms when they first become necessary. Keep the syntax plain and the vocabulary exact; [the Greek prose guide](greek-prose-style.md) collects the corrections our editor keeps making. Use familiar comparisons with their limits made clear.
4. Let difficulty and information determine length. Use connected paragraphs, specific examples and purposeful sections; avoid padding, repetitive summaries and a uniform word quota. Reading estimates exclude quiz time.
5. Teach what each checkpoint tests before showing it. Anchor each question to the passage that gives the reader enough information to answer. Let the learning objective determine the number and type of questions.
6. Use [gnosi-question-editor](../.claude/skills/gnosi-question-editor/SKILL.md) to choose from the six reader formats according to what each checkpoint asks the reader to do. Test interpretation, prediction, comparison and application. Follow its format-mix rules: at most one multiple-choice checkpoint per lesson unless justified, and all six formats across a batch. Wrong answers should reflect plausible misconceptions. Balance answer length and correct positions. Explain the reasoning, including assumptions and limits.
7. Finish a substantial path with a case that connects earlier skills. Clearly label invented data or scenarios. Observation exercises are optional and never prerequisites for completion.
8. Choose a small number of visuals that teach or establish a useful context. Look first for a suitable photograph, figure or dataset from a reliable source and verify reuse rights and attribution. Draw an original diagram when a specific concept, mechanism or comparison needs a visual and available material does not explain it clearly enough for this lesson. Let the prose carry explanations that work on their own. Put each figure beside the passage that uses it. Distinguish photographs from reconstructions and processed maps. The app bundles original ΓΝΩΣΗ figures and loads third-party images from their sources.
9. Use primary sources for factual claims and link them in each lesson. Separate evidence, inference and uncertainty; avoid overstating a discovery or presenting an analogy as proof.
10. Preserve published IDs and the meaning/order of answer slots. A prose refresh must retain existing quizzes unless a deliberate, separately tested quiz-version change is required. Check existing results, partial attempts, unlocks, mistake practice and weekly review after any catalogue change.

## Review lessons in batches

1. Write each assigned lesson in plain, natural Greek from its approved curriculum brief. Check the facts, draft the questions and prepare the illustrations while the draft is outside the app catalogue. Once they are in place, use [gnosi-lesson-reviewer](../.claude/skills/gnosi-lesson-reviewer/SKILL.md) to improve the explanations, verify that each question assesses what the reader has learned, and polish the language before editorial approval.
2. Deliver one standalone HTML file for the batch. Open each lesson with its first body paragraph, then show the relevant image and continue the reading. Put the selection introduction in its own collapsible panel. Show illustrations at their planned positions with captions, credits and enlargement. Show the questions where they occur, with answers and explanations available on demand. Include the sources.
3. Review the file in a browser. Check the image and question order, the readability of labels and captions, and that all images open at full size. The editor can approve a batch or identify individual lessons for revision from this file.
4. Integrate the approved lessons together. Verify the integrated batch in the app for navigation, checkpoints, image loading and saved progress. Use device checks for the behavior of the integrated batch.

### Generate the review file

Use `scripts/render-lesson-review.cjs` with one or more draft JSON files kept outside the active catalogue. Each file accepts a lesson object or an array in the lesson model used by `src/data/lessons.ts`. The preview reads `title`, `intro`, `sections`, `questions`, `checkpoints` and `sources`. For each `figures` entry, use `afterParagraphId` or a one-based `afterParagraphCount`, plus `caption`, `credit`, `creditUrl` and either a local `path` relative to the draft or an HTTPS `url`. The renderer embeds each image in the HTML, so the review copy travels as a single file and opens offline.

```sh
node scripts/render-lesson-review.cjs astronomy-review.html draft-one.json draft-two.json
```
