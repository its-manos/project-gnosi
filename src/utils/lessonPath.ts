import { lessonPathChapters, lessonPaths } from "../data/lessonPaths";
import type { Lesson } from "../data/lessons";
import { devLessonsUnlocked } from "./devLessonAccess";

export { lessonPaths };

export function getSubcategoryPath(catalogue: readonly Lesson[], subcategoryId: string): Lesson[] {
  const order = lessonPaths[subcategoryId] ?? [];
  const rankById = new Map(order.map((id, index) => [id, index]));
  const rank = (id: string) => rankById.get(id) ?? order.length;
  return catalogue.filter(l => l.subcategoryId === subcategoryId)
    .sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id));
}

export function getPathChapters(path: readonly Pick<Lesson, "id">[], subcategoryId: string) {
  const definitions = lessonPathChapters[subcategoryId];
  if (!definitions) return [];

  const chaptersByLessonId = new Map(definitions.map(chapter => [chapter.startLessonId, chapter]));
  const starts = path.flatMap(({ id }, startIndex) => {
    const chapter = chaptersByLessonId.get(id);
    return chapter ? [{ ...chapter, startIndex }] : [];
  });

  return starts.map((chapter, index) => ({
    ...chapter,
    number: index + 1,
    endIndex: starts[index + 1]?.startIndex ?? path.length,
  }));
}

function getAccessAtIndex(
  path: readonly Lesson[],
  index: number,
  completed: readonly string[],
  inProgress: readonly string[],
  unlockAll: boolean,
) {
  const lesson = path[index];
  const startsChapter = lesson && lessonPathChapters[lesson.subcategoryId]
    ?.some(chapter => chapter.startLessonId === lesson.id);
  const prerequisite = index > 0 && !startsChapter ? path[index - 1] : null;
  // Keep existing completions and unfinished attempts accessible. Bookmarks are
  // not progress. Unlocks derive from the same account-scoped backup.
  const unlocked = Boolean(lesson && (
    unlockAll ||
    !prerequisite ||
    completed.includes(prerequisite.id) ||
    completed.includes(lesson.id) ||
    inProgress.includes(lesson.id)
  ));
  return { unlocked, prerequisite, position: index + 1, total: path.length };
}

export function getLessonAccessInPath(
  lesson: Lesson,
  path: readonly Lesson[],
  completed: readonly string[],
  inProgress: readonly string[],
) {
  const index = path.findIndex(item => item.id === lesson.id);
  return getAccessAtIndex(path, index, completed, inProgress, devLessonsUnlocked());
}

/** Resolve every checkpoint on a path that is already in editorial order. */
export function getOrderedPathAccess(
  path: readonly Lesson[],
  completed: readonly string[],
  inProgress: readonly string[],
  unlockAll: boolean,
) {
  return path.map((_, index) => getAccessAtIndex(path, index, completed, inProgress, unlockAll));
}

export function getLessonAccess(lesson: Lesson, catalogue: readonly Lesson[], completed: readonly string[], inProgress: readonly string[] = []) {
  return getLessonAccessInPath(lesson, getSubcategoryPath(catalogue, lesson.subcategoryId), completed, inProgress);
}

/** Reuse each ordered path for one catalogue-wide selection. */
export function createLessonAccessLookup(
  catalogue: readonly Lesson[],
  completed: readonly string[],
  inProgress: readonly string[],
) {
  const paths = new Map<string, Lesson[]>();

  return (lesson: Lesson) => {
    let path = paths.get(lesson.subcategoryId);
    if (!path) {
      path = getSubcategoryPath(catalogue, lesson.subcategoryId);
      paths.set(lesson.subcategoryId, path);
    }
    return getLessonAccessInPath(lesson, path, completed, inProgress);
  };
}

export function getNextPathLesson(current: Lesson, catalogue: readonly Lesson[], completed: readonly string[], inProgress: readonly string[] = []): Lesson | null {
  return getNextOrderedPathLesson(current, getSubcategoryPath(catalogue, current.subcategoryId), completed, inProgress);
}

export function getNextOrderedPathLesson(current: Lesson, path: readonly Lesson[], completed: readonly string[], inProgress: readonly string[]): Lesson | null {
  const index = path.findIndex(l => l.id === current.id);
  if (index < 0) return null;
  const candidates = [...path.slice(index + 1), ...path.slice(0, index)];
  return candidates.find(lesson => !completed.includes(lesson.id) && getLessonAccessInPath(lesson, path, completed, inProgress).unlocked) ?? null;
}
