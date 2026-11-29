import { getLessonAccessInPath, getSubcategoryPath } from "../utils/lessonPath";
import { lessons, subcategories, type Category, type Lesson } from "./lessons";

// Keep the existing IDs for progress and artwork. These titles belong to the reading catalogue.
export const readingCategories: Category[] = [
  { id: "history", title: "Ιστορία και πολιτισμοί", shortTitle: "Ιστορία", emoji: "🏛️", description: "Πώς έζησαν και οργανώθηκαν οι κοινωνίες του παρελθόντος." },
  { id: "science", title: "Γη και διάστημα", shortTitle: "Γη και διάστημα", emoji: "🪐", description: "Ο ουρανός, η Σελήνη και τα φαινόμενα που παρατηρούμε από τη Γη." },
  { id: "nature", title: "Φύση και ανθρώπινο σώμα", shortTitle: "Φύση και σώμα", emoji: "🌿", description: "Το ανθρώπινο σώμα, οι προσαρμογές των ζώων και οι σχέσεις μέσα στα οικοσυστήματα." },
  { id: "technology", title: "Τεχνολογία στην καθημερινότητα", shortTitle: "Τεχνολογία", emoji: "⚡", description: "Πώς λειτουργούν οι συσκευές, οι κατασκευές και τα δίκτυα που χρησιμοποιούμε καθημερινά." },
];

export const readingLessons = lessons;
export const readingLessonById = new Map(lessons.map(lesson => [lesson.id, lesson]));

const subcategoryIds = new Set(lessons.map(lesson => lesson.subcategoryId));
export const readingSubcategories = subcategories
  .filter(subcategory => subcategoryIds.has(subcategory.id))
  .map(subcategory => subcategory.id === "space" ? { ...subcategory, title: "Αστρονομία" } : subcategory);
const lessonsByCategory = new Map(readingCategories.map(category =>
  [category.id, lessons.filter(lesson => lesson.categoryId === category.id)]));
const subcategoriesByCategory = new Map(readingCategories.map(category =>
  [category.id, readingSubcategories.filter(subcategory => subcategory.categoryId === category.id)]));
const pathsBySubcategory = new Map(readingSubcategories.map(subcategory =>
  [subcategory.id, getSubcategoryPath(lessons, subcategory.id)]));
const empty: readonly never[] = [];

export const readingCategoriesWithLessons = readingCategories.filter(category => getReadingCategoryLessons(category.id).length > 0);

export function getReadingCategoryLessons(id: string): readonly Lesson[] {
  return lessonsByCategory.get(id) ?? empty;
}

export function getReadingCategorySubcategories(id: string) {
  return subcategoriesByCategory.get(id) ?? empty;
}

export function getReadingPath(id: string): readonly Lesson[] {
  return pathsBySubcategory.get(id) ?? empty;
}

export function getReadingLessonAccess(lesson: Lesson, completedIds: readonly string[], inProgressIds: readonly string[]) {
  return getLessonAccessInPath(lesson, getReadingPath(lesson.subcategoryId), completedIds, inProgressIds);
}
