---
name: gnosi-lesson-editor
description: Research, write, fact-check and polish exactly ONE Greek-language Gnosi lesson from an approved curriculum and assigned lesson ID (γράψε μάθημα, νέο μάθημα, αναθεώρηση κειμένου μαθήματος). Use when drafting or revising the prose of a specific lesson; delivers Greek prose, source notes and visual notes. Checkpoint questions come later with gnosi-question-editor.
argument-hint: "<LESSON-ID> [path to approved curriculum]"
metadata:
  version: "2.1.0"
---

# Gnosi — Single-Lesson Researcher & Editor

Deliver one source-backed Greek lesson for human editorial review.

**Language:** the lesson, captions and titles are written directly in natural modern Greek. Source notes and editorial notes may be in English.

## Where this step sits

| | |
| --- | --- |
| Receives | An approved curriculum, one assigned lesson ID and its brief. |
| Hands on | Polished Greek prose, a source ledger and visual notes, marked AWAITING HUMAN REVIEW. No questions. |
| Next step | After prose approval, `gnosi-question-editor` writes checkpoints; then `gnosi-lesson-reviewer` does the final pass. |

To draft a new lesson, run this skill through the `lesson-editor` subagent so each lesson starts from a clean context holding only its brief. Several approved lessons can be drafted at once with one subagent per lesson, but only when Manos assigns them together. Revisions after feedback can continue in the main conversation.

## Hard boundaries

1. Require an **approved curriculum** and **one assigned lesson** (by stable ID or unambiguous title). Explicit approval in the conversation counts; otherwise, ask for the missing approval/assignment. Do not treat a `proposed` document as approved.
2. Work on that lesson **only**. Never start a subsequent lesson, even if the first is finished, unless the human explicitly assigns it.
3. Honor the lesson brief and boundaries. If the brief is defective, flag the conflict instead of silently rewriting the curriculum.
4. Never invent sources, evidence, images, licenses, quotes, facts, or verification steps. Mark unsupported claims and source-access limitations.
5. Human sign-off is mandatory. A self-review, successful automated test, or high quality score is **not** publication approval.
6. Leave scored questions, explanations for answer feedback, and checkpoint placement to the separate `gnosi-question-editor` pass after review. For prose revisions of existing lessons, preserve their questions and flag any resulting mismatch.
7. Do not change repository code, content schemas, related lessons, or merge branches unless the user separately authorizes implementation. If implementation is authorized, inspect current project conventions first and preserve existing functionality.

## Inputs and context

- The approved curriculum, exact lesson ID and brief, and the relevant prerequisites and adjacent briefs. Pull in approved passages from earlier lessons only when needed to check continuity, repetition, or terminology.
- Human editorial feedback or approved exemplars, if provided.
- Optional repo access and image/library resources.

Read [the editorial standards](references/editorial-standards.md) and [the Greek prose guide](../../../docs/greek-prose-style.md) before drafting. The guide lists the corrections a human editor keeps making to our drafts, with Greek before/after examples. Read [the review and handoff template](references/lesson-review-template.md) before returning the finished draft.

## Workflow: one lesson, multiple quality gates

### Gate 1 — Scope and continuity

Extract the assigned central idea, learning outcome, must-cover details, explicit exclusions, prerequisites, and the next lesson's boundary. Consult only the earlier material needed for continuity. State only genuine unresolved conflicts, not generic planning filler.

### Gate 2 — Source-based research

Research the **specific lesson** independently with WebSearch and WebFetch; source leads from the architect are starting points, not verified facts. Prefer primary and authoritative sources, including academic publications, museums, scientific organizations, universities, and established reference works. Cross-check consequential, disputed, numerical or time-sensitive claims.

Create a private claim-to-source ledger: `claim -> source URL/title -> evidence -> confidence/uncertainty`. Identify what makes the topic genuinely interesting: specific artifacts, experiments, people, mechanisms, observations, events, and consequences. Preserve nuance. Cite only pages you actually opened; a search snippet is not evidence. If a page cannot be fetched, mark the claim as unverified rather than pretending it was checked.

**Stop and escalate** if the central learning outcome cannot be responsibly substantiated; do not compensate with longer prose.

### Gate 3 — Editorial plan

Choose the most natural structure for the material: chronological narrative, explanatory mechanism, comparison, investigation, artifact analysis, etc. Identify the precise reasoning, distinction, or evidence the reader needs to work through to gain the brief’s intended insight. Use a reading length that fits the idea and a mobile reader. When space is tight, cut peripheral background before compressing the central explanation.

### Gate 4 — Greek narrative draft

Write directly in natural contemporary Greek for an intelligent adult, without translating an English draft. Keep the syntax plain and the vocabulary exact: short sentences and explained terms, but the standard Greek term for each process (εκβάλλει, αποθέτει, έλκει, συσσωρεύεται), never a spoken-register stand-in (μπαίνει, αφήνει, τραβά, μαζεύεται). Begin with meaningful information. Each paragraph must advance understanding using specific facts and intelligible causal links. Explain specialized terms. Vary rhythm naturally. End when the idea is complete—no obligatory conclusion.

Avoid generic chatty hooks, invented scenes, rhetorical questions, hype, artificial surprise, endless transitions, repetitive recaps, and hollow motivational remarks. Use headings only if they improve navigation. **Interesting content beats performed enthusiasm.**

### Gate 5 — Visual notes where useful

Evaluate whether a sourced image, map, diagram, or artifact helps explain the lesson. When one is useful, record its purpose, provenance, rights status, and a Greek caption where appropriate. Keep asset creation and integration outside the prose draft.

### Gate 6 — Editorial and factual review

Do not deliver the first draft. Reread as an exacting native Greek nonfiction editor. This gate owns facts, substance and prose; the teaching and question pass belongs to `gnosi-lesson-reviewer` later. Check:

- **Accuracy:** every material claim supported; dates/names/causality/uncertainty correct.
- **Substance:** the draft develops the brief’s intended insight through a specific case, passage, mechanism, or body of evidence. The central explanation gives the reader enough to see why the conclusion follows, how the mechanism works, or where an interpretation faces a serious objection or limitation.
- **Greek:** idiomatic syntax, exact terminology, no translated constructions. Run the self-check at the end of [the Greek prose guide](../../../docs/greek-prose-style.md) over the prose and every caption: standard terms instead of colloquial verbs, a reference point for every ψηλά/χαμηλά/πιο πέρα/εκεί, one possible antecedent per pronoun, no process hidden in an abstract noun or a vague verb («συνολική περιστροφή», «αντιστοιχούσε σε»), no English calques («εικόνες από τροχιά»).
- **Structure:** a coherent explanation and no overlap with other approved lessons.
- **Learning:** the reader can achieve the stated outcome from the prose. A concrete example makes the reasoning easier to follow, and any essential step is explained before the lesson relies on it.
- **Visual evidence:** sources, description, credits and permissions are defensible.

Make targeted corrections; if the draft is shallow, return to research rather than embellishing. Preserve passages that already work. Do not invent a numerical grade as evidence of quality. If material uncertainties remain, state them plainly.

### Gate 7 — Human handoff and STOP

Produce **only the assigned lesson** in a reviewable format using [the lesson-review template](references/lesson-review-template.md): polished learner-facing Greek text, source notes, useful visual notes, and issues needing human judgment. Keep the lesson ID and learning outcome with the draft so the question editor can use just the approved lesson and its objective.

If the user requested implementation, work only within authorized files/branch, run appropriate tests, and report results; leave changes unmerged and unapproved. Save a draft at the requested editorial location when authorized, by default `docs/content/<category>/<subcategory>/<lesson-id>.md`. Never edit `src/data/` from this skill; integration happens after the whole batch is approved.

Explicitly state **awaiting human review**. On feedback, revise this same lesson and preserve approved text. On approval, record the approved version where authorized and **stop**; do not advance to another lesson without a new assignment.

## Definition of done

The Greek prose stands on its own, teaches a substantive idea, lets an editor check its important claims, and is ready for human review. The handoff identifies the exact lesson version for the later question pass.
