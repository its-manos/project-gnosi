---
name: gnosi-question-editor
description: Write or revise Greek Gnosi reader checkpoints using all six supported formats as candidates (ερωτήσεις, checkpoints, κουίζ μαθήματος, διόρθωση ερωτήσεων). Use for a lesson draft, an approved lesson, or a requested batch of question revisions.
argument-hint: "<LESSON-ID or draft path> [batch]"
---

# Gnosi Lesson Question Editor

**Language:** prompts, options, tiles and feedback are short, natural modern Greek.

## Where this step sits

| | |
| --- | --- |
| Receives | Approved Greek prose (exact text), its lesson ID, revision and objective. |
| Hands on | Checkpoints with type, anchor, solution and feedback, or a reasoned case for zero. Prose unchanged. |
| Next step | `gnosi-lesson-reviewer` checks teaching and questions together, then `/lesson-review-html` builds the batch review file. |

Use the exact lesson draft or approved text, its stable ID or unambiguous title, and its learning objective. Read the relevant source notes and existing questions. Use the approved brief if needed to recover the objective. For requested batch work, make the editorial decisions lesson by lesson and inspect the resulting mix across the batch.

## Choose what to test and how

Place a checkpoint where the reader has enough information to reason through it, preferably at a natural pause. Test a distinct part of the objective through interpretation, comparison, reconstruction of an argument or application to a new case. Give any facts the new case needs. Use recall where retrieving a term or relation matters. Keep the number of questions proportional to what they assess. Zero is a valid editorial recommendation.

Choose the format before writing the options. Ask what the reader should do with the material they just learned. A sequence, a set of independent judgments, a mapping, one missing relationship, and a false claim each call for a different action. Use multiple choice when comparing complete explanations or conclusions is the action that best serves the objective.

### Format mix: rules, not suggestions

Earlier versions of this skill only encouraged variety, and it did not hold. Across the 58 checkpoints of AST-03 to AST-25, multiple choice was used 29 times, multiple select and spot the mistake 10 times each, matching and ordering 5 times each, and fill in the blank once. 16 of the 23 lessons opened with multiple choice. Treat these as rules; break one only with a written reason in the handoff that names the reasoning the other formats cannot ask for.

1. **Decide the reader's action before the format.** For each checkpoint, first write one line: "the reader must ___" (order steps, pair causes with effects, judge several claims, find the false claim, complete one relation, choose the best explanation). Pick the format from that line using the table below. Write options only after that.
2. **Try the alternatives on every multiple-choice draft.** Before keeping a multiple-choice item, sketch it in at least two other formats. Keep multiple choice only when both sketches are weaker, and say why in one line.
3. **Per lesson:** with two or more checkpoints, at most one is multiple choice. With three, use at least two different non-multiple-choice formats. Do not open with multiple choice by default; the first checkpoint gets whatever format its passage calls for.
4. **Per batch or path stretch:** when writing for one lesson, read the formats used in the previous three lessons of the same path (their drafts or `src/data/`) and favour the formats they did not use. In a batch of four or more lessons, every one of the six formats appears at least once and multiple choice is at most a third of the checkpoints.
5. **Report the tally.** End the handoff with a table: lesson, checkpoint, format, and the one-line reader action. For a batch, add the totals per format.

Fill in the blank and matching are the most neglected. They are not only for recall:

- **Fill in the blank** tests one relation, with a word bank of plausible alternatives that all fit grammatically: «Όσο ψηλότερα στην ατμόσφαιρα εκπέμπεται η θερμική ακτινοβολία που φτάνει στο διάστημα, τόσο ___ είναι η θερμοκρασία της πηγής της.» (χαμηλότερη · υψηλότερη · ίδια)
- **Matching** tests a distinction the reader applies to several cases at once: three observations from a fan-shaped deposit matched with what each one says about where the material was deposited.
- **Ordering** fits any mechanism whose steps depend on each other, not just chronology: the steps by which an atmosphere that absorbs infrared raises the surface temperature until balance returns.
- **Spot the mistake** fits a summary of the lesson's argument in which one link is a common misconception.

| Reader format | Choose it when |
| --- | --- |
| Multiple choice (`multiple-choice`) | The reader must choose one defensible conclusion or explanation among plausible alternatives. This is the default when a question has no `presentation`. |
| Multiple select (`multiple-select`) | The reader must assess several claims independently and select every claim that follows. Account for the weekly-review limitation below. |
| Correct order (`ordering`) | Chronology, a dependency or a stated rule fixes one sequence. State the direction and present the cards out of solution order. |
| Matching (`matching`) | Each item has exactly one defensible partner. The pairings must test a meaningful distinction the reader can apply. |
| Spot the mistake (`spot-the-mistake`) | One of three to six complete claims is false in context. Selecting it diagnoses a specific misconception. Supply a correction. |
| Fill in the blank (`fill-in-the-blank`) | One exact term or relationship completes the meaning. The reader selects from a word bank. Each option should fit grammatically. |

## Check the question from the reader's position

- Write short, natural modern Greek for the prompt, options, tiles and feedback. State what the reader needs to do and keep any new scenario self-contained. Apply [the Greek prose guide](../../../docs/greek-prose-style.md) to every option and tile, where compression tempts most: name the subject («Η μία ομάδα θεωρεί», not «Η μία προτείνει»), use the lesson's exact term («απόθεσε», not «άφησε»; «έχουν την ίδια κλίση», not «γέρνουν το ίδιο»), and give positions a reference point («κοντά στη βάση της τομής», not «χαμηλά»).
- Base wrong answers, wrong sequences or wrong pairings on plausible reasoning errors. If length, grammar, repeated words, an absurd alternative or the initial display order gives away the key, revise the item. If the reader can answer by echoing the adjacent sentence, make them apply the idea or remove the question.
- Solve the item using only what the reader has reached at its anchor. Try to defend each alternative or construct another valid sequence or pairing. Revise ambiguous items and explain the reasoning in the feedback.

## Check reader and weekly-review behavior

Use the [lesson types](../../../src/data/lessons.ts), [reader](../../../src/screens/ReaderLessonScreen.tsx), [adapter](../../../src/quiz/adapters.ts) and [typed checkpoint guide](../../../docs/typed-lesson-checkpoints.md) to verify the proposed interaction and any integration. Other quiz modes may have different support.

Current lesson review flows use the authored format. For multiple select, put every correct choice in `correctIndices` and set `correctIndex` to one of those choices for historical scoring compatibility. Write feedback that explains why each correct choice follows and addresses the key misconception. For ordering and matching, keep meaningful complete sequences or mappings in the legacy `answers` slots so older clients and saved scores stay compatible. Include the sentence with its blank in the canonical prompt for fill in the blank.

## Deliver for review

In the Greek review, keep each checkpoint at the paragraph or section that teaches what it assesses. Show the prompt, choices or tiles, solution and feedback. For a text-only proposal, give the lesson ID and revision, objective and anchor. Flag anything the prose still needs to teach.

Keep approved prose intact. If explicitly assigned integration, use the existing reader checkpoints and shared quiz model. Follow authored anchors and display rules, preserve published identities, order and anchors unless an intentional compatibility revision requires a change, and follow the repository's quiz fingerprint and version rules. When the lesson exists as a draft JSON, render it before handing over with `node scripts/render-lesson-review.cjs <out.html> <draft.json>` to confirm the questions appear at their anchors, and, for integrated lessons, run `npm run validate:content` and the relevant `scripts/test-*` checks. Check the [content validator](../../../scripts/validate-content.cjs) and reader completion behavior. The validator requires at least one question for integrated lessons. If zero is the editorial recommendation, surface that as a product decision. Return the proposal for human review before publication.
