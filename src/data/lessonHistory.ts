import { lessons, type Lesson, type LessonQuiz } from "./lessons";
import { retiredLessonQuizzes } from "./retiredLessonQuizzes";

export type ArchivedLessonQuiz = LessonQuiz & { inlineQuestionCount: number };

// Historical quizzes preserve old attempts, reward receipts and review IDs.
// Reader entry points use the live catalogue in lessons.ts instead.
export const lessonQuizzes: readonly (Lesson | ArchivedLessonQuiz)[] = [...lessons, ...retiredLessonQuizzes];
export const lessonQuizById = new Map(lessonQuizzes.map(lesson => [lesson.id, lesson]));
