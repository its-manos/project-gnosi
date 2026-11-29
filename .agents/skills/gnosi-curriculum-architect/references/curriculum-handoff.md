# Curriculum handoff contract

This is a portable editorial contract, not a description of Gnosi's runtime data schema. Do **not** insert these fields directly into the app without first inspecting its real content format.

## File expectations

- Preferred filename: `curriculum.md` in a clearly named subject directory chosen by the user.
- The proposing agent writes `status: proposed`.
- A human must explicitly approve the proposal before status can become `approved`. Human approval may be provided in conversation or by changing the document; an AI cannot infer approval merely from a completed draft.
- Keep IDs stable across revisions; track revision notes if sequence or scope changes.
- For lesson drafting, hand over the approved curriculum path/version and the assigned lesson ID. Pass through the assigned brief, its prerequisites and any directly relevant approved predecessor if the editor cannot open the curriculum. Start each lesson only when assigned.

## Suggested Markdown structure

```markdown
---
subject_id: astronomy
subject_title: Αστρονομία
language: el
status: proposed
version: 1
---

# Subject charter
- Audience: Greek-speaking curious adults, no advanced prerequisite knowledge
- Purpose: ...
- In scope: ...
- Out of scope: ...
- Assumptions: ...

# Research findings and design decisions
- Finding and consequence for the curriculum — [credible source](https://example.org)

# Curriculum map
## Chapter 1 — [Greek title]
1. `AST-01` — [Greek lesson title]
2. `AST-02` — [Greek lesson title]

# Detailed briefs
## `AST-01` — [Greek lesson title]
- Chapter: 1
- Central idea: ...
- Learning outcome: [What the reader can explain, distinguish, interpret, or apply]
- Educational payoff: [The specific insight an informed beginner will gain and why it matters in this subject]
- Essential content:
  - [The evidence, passage, mechanism, or case that makes the insight teachable]
  - [The key reasoning the editor must explain, including a consequential objection, comparison, or limitation where relevant]
- Scope exclusions: ...
- Prerequisites: none
- Source leads:
  - [Real, verified source title](https://example.org) — what to verify
- Visual opportunity: none / relevant photo, diagram, map or artifact and why

# Curriculum audit
- Gaps addressed: ...
- Overlaps resolved: ...
- Open uncertainties: ...

# Sources and verification
- [Full citation or institution](https://example.org) — verified / source lead only

# Revision history
- v1 proposed — [editorial decision summary]
```

The URLs above are **structural placeholders**, not evidence. Replace them with real, verified URLs or remove them and disclose any missing research.

## Contract checks

- Every lesson has one and only one stable ID; IDs in the map and briefs match.
- No dangling prerequisites or prerequisites that refer to a later lesson without explicit justification.
- No chapter consists solely of filler topics to balance chapter lengths.
- No two lesson outcomes are substantially identical.
- Each brief identifies what the reader learns and gives the editor enough material to explain why it holds, what it changes, or where it reaches its limit.
- Briefs constrain content without pre-writing it.
- Source leads distinguish examined sources from ideas for later research.
- `status` remains `proposed` until human approval; approval does not authorize bulk lesson creation.
