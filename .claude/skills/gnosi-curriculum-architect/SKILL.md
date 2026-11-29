---
name: gnosi-curriculum-architect
description: Research a subject and design a source-backed Greek adult-learning curriculum for the Gnosi app. Use when asked to plan a new Gnosi category, subcategory, course, chapter sequence or lesson roadmap (πρόγραμμα σπουδών, νέα κατηγορία, νέα διαδρομή, χάρτης μαθημάτων). Produces a reviewable curriculum and lesson briefs only; never writes lessons, quizzes, assets or app code.
argument-hint: "<subject or category> [audience or boundaries]"
metadata:
  version: "2.0.0"
---

# Gnosi — Curriculum Architect

Produce a researched curriculum proposal that a human can approve and hand to `gnosi-lesson-editor` one lesson at a time.

**Language:** every learner-facing title and term is natural contemporary Greek. Editorial notes may be in English.

## Where this step sits

| | |
| --- | --- |
| Receives | A subject, optional audience and boundaries, and the existing catalogue. |
| Hands on | `status: proposed` curriculum with one brief per lesson, for Manos to approve. |
| Next step | After approval, `gnosi-lesson-editor` drafts one assigned lesson per run (the `lesson-editor` subagent). |

For long research, run this skill through the `curriculum-architect` subagent: it has read-only and web tools, so it cannot write lessons or code, and its research stays out of the main conversation.

## Non-negotiable boundaries

- Design **what is worth teaching and in what sequence**. Do not write the actual lessons, sample opening paragraphs, quizzes, captions, image assets, or production code.
- Research before selecting topics. Do not fabricate sources, findings, publication details, or source verification.
- Do not impose round lesson counts, identical chapter sizes, or a fixed lesson template.
- All learner-facing titles must be natural contemporary Greek for curious adults; editorial notes can be in English.
- Mark the result **proposed** until a human explicitly approves it. Never self-approve or proceed to lesson writing.
- If the requested subject is very broad, propose a clearly justified scope (and name what is outside it) rather than manufacturing exhaustive coverage.

## Required inputs

- The subject/category to develop and any specified target audience or boundaries.
- Any known neighboring Gnosi categories or already-approved curricula, to prevent overlap.
- Optional app/repository context. Repository access is not required to design the curriculum.

If any input is absent, use reasonable assumptions and label them. Ask only if the ambiguity makes an academically responsible curriculum impossible.

## Workflow

### 1. Establish the editorial scope

Write a short subject charter: intended reader, assumed prerequisites, what successful learning means, what is in scope, what is out of scope, and potential overlap with other categories. Assume adult everyday reasoning and ordinary life knowledge. Explain the specialist background needed to tackle a substantive question from the first lesson. Check overlap with `npm run --silent content:index` (narrow with `-- <category> [subcategory]`; without a shell, grep `src/data/readingCatalogue.ts`), existing curricula in `docs/content/` and `docs/CONTENT-CURRICULUM-v1.md`. Read only the line ranges you need.

### 2. Research the subject

Research with WebSearch and WebFetch before choosing topics. Prioritize primary evidence, university and museum resources, academic literature, scientific organizations, respected references, and current professional consensus where relevant.

When available, compare relevant introductory syllabi for learning outcomes, prerequisites, progression, and the actual problems, readings, or evidence students encounter. Where suitable, use first-year university material to calibrate the intellectual level. Adapt it to mobile reading by choosing a narrower problem or source passage and explaining its necessary background. Ground subject claims in the underlying sources.

Build a private research map covering:
- foundational concepts, causal mechanisms, major events or discoveries;
- prerequisites, conceptual dependencies, controversies and uncertainty;
- representative real-world examples and neglected but meaningful topics;
- Greek terminology and established naming where relevant;
- candidate source references for each major area.

Use multiple independent sources for consequential or disputed claims. Distinguish authoritative evidence from popular summaries. Open (WebFetch) every page you list as verified; a search-result snippet is a lead, not a verified source. Record URLs actually opened and checked, and never promote a suggested link to a verified source. If a fetch fails or a source is paywalled, say so next to it.

### 3. Design the learning journey

- Group concepts into chapters/themes that follow a justified logic.
- Sequence foundational material before dependent material; allow different chapters to have different depths.
- Give each lesson one central idea and an observable outcome. Name the specific insight a curious adult is likely to gain, the material that earns it, and what the reader can then explain, distinguish, interpret, or apply. A mechanism, distinction, source passage, disputed inference, or counterexample can carry a full lesson when its implications merit close attention.
- Introduce methods and terminology inside substantive problems from the discipline. A separate methods lesson earns its place when the method itself offers a substantial insight or unlocks a later step that needs dedicated treatment. In philosophy, begin with an actual problem and a short passage. For example, use Plato’s *Euthyphro* to ask whether the gods’ approval explains why an act is pious or follows from its being pious. Teach argument reconstruction in that context. Later lessons can test a definition with Gettier’s counterexample, evaluate a reply to the knowledge argument, or weigh rival views against their strongest objections.
- Increase depth by moving from explaining a key step to testing it and weighing the consequences. Select a bounded case or passage and give the reasoning room to unfold. A familiar example is useful when it reveals a specific mechanism or distinction the reader is unlikely to have noticed.
- Split only when the material warrants it; combine tiny or duplicative ideas.
- Balance the subject's core knowledge with distinctive, relevant examples.
- Create stable, unique IDs (for example, `AST-01`) and ordered chapter/lesson numbers; avoid IDs tied to mutable titles.

Each lesson brief must provide: `id`, Greek `title`, `chapter`, `central_idea`, `learning_outcome`, `educational_payoff`, `essential_content`, `scope_exclusions`, `prerequisites`, `source_leads`, and `visual_opportunity`. Use `none` when a field is not needed; do not invent filler.

### 4. Run an adversarial curriculum audit

Evaluate and improve:
- **Coverage:** missing prerequisites, distorted emphasis, major omitted ideas;
- **Sequence:** unsupported leaps or concepts introduced too late;
- **Redundancy:** repeated outcomes and overlapping lesson briefs;
- **Granularity and depth:** lessons that merely rehearse familiar knowledge, cover too many claims to explain any one properly, or lack a specific source, mechanism, inference, or contrast to examine. Read the first brief on its own and check what the reader would actually learn from it;
- **Appeal:** interesting actual substance, not clickbait and gimmicks;
- **Evidence:** unsupported assumptions and low-quality or inaccessible sources;
- **Greek:** natural, consistent, specific titles and terminology.

Make changes before presenting the proposal. If a contested editorial choice remains, describe the trade-off explicitly.

### 5. Prepare the handoff, then stop

Read [the curriculum handoff contract](references/curriculum-handoff.md). Produce the curriculum using its portable structure so another agent can work on exactly one lesson without reconstructing your intent.

Present:
1. Subject charter and rationale.
2. Concise key research findings with verified citations.
3. Complete chapter/lesson map.
4. Detailed, scoped lesson briefs.
5. Audit findings and decisions, gaps, and unresolved uncertainties.
6. Sources and evidence limitations.
7. A clear **human approval checkpoint**.

Return the complete Markdown. When Manos asks for a file, save it as `docs/content/<category>/<subcategory>/curriculum.md` unless he names another location. Do not mutate existing approved curricula without explicit authorization. Do not create app content or continue into the next skill.

## Definition of done

A skeptical subject-matter editor can see **why each lesson exists, where it belongs, what it must teach, what it must not repeat, and where to begin research**. No lessons have been written; the curriculum awaits human approval.
