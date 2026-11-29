import { additionalLessons } from "./additionalLessons";
import { catalogueExpansion } from "./catalogueExpansion";
import { worldHistoryLessons } from "./worldHistoryLessons";
import { architectureLessons } from "./architectureLessons";
import { perceptionLessons } from "./perceptionLessons";
import { perceptionAttentionLessons } from "./perceptionAttentionLessons";
import { psychologyLessons } from "./psychologyLessons";
import { philosophyLessons } from "./philosophyLessons";
import { archivedAstronomyLessons } from "./astronomyLessons";
import { astronomySupplementalLessons } from "./astronomySupplementalLessons";
import { marsLesson } from "./marsLesson";
import { geologyLessons } from "./geologyLessons";
import type { Lesson } from "../../../src/data/lessons";

export const archivedLessons: Lesson[] = [
  ...additionalLessons,
  ...catalogueExpansion,
  ...worldHistoryLessons,
  ...architectureLessons,
  ...perceptionLessons,
  ...perceptionAttentionLessons,
  ...psychologyLessons,
  ...philosophyLessons,
  ...archivedAstronomyLessons,
  ...astronomySupplementalLessons,
  marsLesson,
  ...geologyLessons,
];
