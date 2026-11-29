---
name: content-lookup
description: Find a Gnosi lesson, category or path in the reading catalogue and read only its source range (βρες μάθημα, πού είναι το μάθημα). Use before editing or discussing any existing lesson, its questions or its path order, and when asked which lessons exist in a category.
argument-hint: "[category [subcategory [LESSON-ID]]]"
---

# Look up Gnosi content

1. Run `npm run --silent content:index` with the narrowest arguments you have:
   - no arguments: category IDs
   - `-- <category>`: its subcategories
   - `-- <category> <subcategory>`: its lessons with IDs, titles and line ranges, in reading order
   - `-- <category> <subcategory> <LESSON-ID>`: the source file and line range of one lesson
   If you only know a title or topic, list the likely subcategory first, then pick the ID.
2. Read only the returned line range of the source file (usually `src/data/lessons.ts` or a topic file it aggregates). Do not read whole content files.
3. If the lesson has an approved brief or draft, read it from `docs/content/<category>/<subcategory>/`.
4. Retired lessons survive only as frozen quiz records in `src/data/retiredLessonQuizzes.ts` (never edit it); their prose is in git history. For path order, `src/data/lessonPaths.ts`. Ancient Greece research dossiers are in `docs/content/history/ancient-greece/`.

Report the lesson ID, title, file and line range, and its brief or draft path if one exists. Lesson IDs, question revisions and answer-slot order are published identities: never change them while editing.
