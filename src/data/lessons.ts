import type { QuestionMetadata } from "../quiz/types";
import { greekWorldLessons } from "./greekWorldLessons";
import { greekEvidenceLessons } from "./greekEvidenceLessons";
import { greekChronologyLessons } from "./greekChronologyLessons";
import { greekGeographyLessons } from "./greekGeographyLessons";
import { aegeanBronzeAgeLessons } from "./aegeanBronzeAgeLessons";
import { minoanCreteLessons } from "./minoanCreteLessons";
import { mycenaeanPalacesLessons } from "./mycenaeanPalacesLessons";
import { palaceCollapseLessons } from "./palaceCollapseLessons";
import { geometricGreeceLessons } from "./geometricGreeceLessons";
import { riseOfPolisLessons } from "./riseOfPolisLessons";
import { greekSettlementsLessons } from "./greekSettlementsLessons";
import { spartaSocietyLessons } from "./spartaSocietyLessons";
import { athensLawCourtsLessons } from "./athensLawCourtsLessons";
import { greekWarHoplitesLessons } from "./greekWarHoplitesLessons";
import { greekSanctuariesGamesLessons } from "./greekSanctuariesGamesLessons";
import { persianWarsGreekWorldLessons } from "./persianWarsGreekWorldLessons";
import { athenianEmpireLessons } from "./athenianEmpireLessons";
import { peloponnesianWarLessons } from "./peloponnesianWarLessons";
import { greekCrisesFourthCenturyLessons } from "./greekCrisesFourthCenturyLessons";
import { macedonPhilipLessons } from "./macedonPhilipLessons";
import { alexanderConquestsLessons } from "./alexanderConquestsLessons";
import { greekStageTragedyLessons } from "./greekStageTragedyLessons";
import { greekPhilosophyInContextLessons } from "./greekPhilosophyInContextLessons";
import { greekScienceKnowledgeLessons } from "./greekScienceKnowledgeLessons";
import { greekImagesSculptureLessons } from "./greekImagesSculptureLessons";
import { hellenisticKingdomsCitiesLessons } from "./hellenisticKingdomsCitiesLessons";
import { ancientAthensLesson } from "./ancientAthensLesson";
import { greekSupplementalLessons } from "./greekSupplementalLessons";
import { astronomyLessons } from "./astronomyLessons";

export type Category = {
  id: string;
  title: string;
  /** Optional compact name for tight UI: Home world nodes, Progress world tiles. */
  shortTitle?: string;
  emoji: string;
  description: string;
};

export type Subcategory = {
  id: string;
  categoryId: string;
  title: string;
  description: string;
};

export type LessonQuestion = QuestionMetadata & {
  question: string;
  answers: string[];
  correctIndex: number;
  explanation: string;
  /** Optional structured presentation. Legacy numeric answers are retained for
   * scoring/reviews; rich submissions are stored separately by question version. */
  presentation?:
    | { type: "spot-the-mistake"; correction: string }
    | { type: "fill-in-the-blank"; before: string; after: string }
    | { type: "multiple-select"; correctIndices: number[] }
    | { type: "ordering"; items: { id: string; label: string }[]; correctOrder: string[] }
    | { type: "matching"; pairs: { leftId: string; leftLabel: string; rightId: string; rightLabel: string }[] };
};

export type LessonParagraph = string | { id: string; text: string };

export type LessonSection = {
  title: string;
  paragraphs: LessonParagraph[];
};

export type LessonCheckpoint = { questionId: string; afterParagraphId: string };

export type LessonSource = {
  title: string;
  publisher: string;
  url: string;
};

export type Lesson = {
  coverKind?: "editorial";
  imageResizeMode?: "cover" | "contain";
  /** Opt-in for revised lessons: unversioned legacy attempts cannot be trusted. */
  requireCurrentAttemptQuiz?: boolean;
  /** Explicit, stable anchor-based checkpoint placement. Omit for legacy pairs. */
  checkpoints?: LessonCheckpoint[];
  /** Reader-only display rule; authored checkpoints, IDs and quiz keys stay unchanged. */
  questionPlacement?: "section-end";
  contentNote?: string;
  editorialReviewedAt?: string;
  /** Prior quiz versions with identical objectives, question order and answer keys. */
  compatibleQuizKeys?: string[];
  id: string;
  categoryId: string;
  subcategoryId: string;
  title: string;
  summary: string;
  readingMinutes: number;
  intro: string;
  imageUrl: string;
  imageCaption: string;
  imageCredit: string;
  imageCreditUrl: string;
  sections: LessonSection[];
  sources: LessonSource[];
  questions: LessonQuestion[];
};

export type LessonQuiz = Pick<Lesson,
  "id" | "categoryId" | "subcategoryId" | "title" | "questions" | "sources" |
  "compatibleQuizKeys" | "requireCurrentAttemptQuiz"
>;

export const categories: Category[] = [
  {
    id: "history",
    title: "Ιστορία",
    emoji: "🏛️",
    description: "Πολιτισμοί, γεγονότα και άνθρωποι",
  },
  {
    id: "science",
    title: "Επιστήμη & Διάστημα",
    emoji: "🚀",
    description: "Το σύμπαν και πώς λειτουργεί ο κόσμος",
  },
  {
    id: "nature",
    title: "Φύση & Ζώα",
    emoji: "🌿",
    description: "Η ζωή στον πλανήτη μας",
  },
  {
    id: "technology",
    title: "Τεχνολογία",
    emoji: "⚡",
    description: "Εφευρέσεις και νέες ιδέες",
  },
  {
    id: "culture",
    title: "Τέχνες & Πολιτισμός",
    emoji: "🎨",
    description: "Τέχνη, αρχιτεκτονική, μουσική και κινηματογράφος",
  },
  {
    id: "geography",
    title: "Γεωγραφία & Κοινωνία",
    emoji: "🌍",
    description: "Χώρες, κοινωνίες και παράξενα μέρη",
  },
  {
    id: "difficult-history",
    title: "Ταμπού της Ιστορίας",
    emoji: "🕯️",
    description: "Δύσκολες ιστορίες, τεκμήρια και ανθρώπινες εμπειρίες — χωρίς εντυπωσιοθηρία.",
  },
  {
    id: "philosophy",
    title: "Φιλοσοφία",
    emoji: "📖",
    description: "Ιδέες και επιχειρήματα για το πώς σκεφτόμαστε και πώς ζούμε.",
  },
];

export const subcategories: Subcategory[] = [
  {
    id: "ancient-greece",
    categoryId: "history",
    title: "Αρχαία Ελλάδα",
    description: "Η καθημερινή ζωή, οι πόλεις και οι ιδέες των αρχαίων Ελλήνων.",
  },
  {
    id: "world-history",
    categoryId: "history",
    title: "Παγκόσμια ιστορία",
    description: "Από το πρώιμο σύμπαν στον συνδεδεμένο κόσμο: μια διαδρομή με ιδέες, κοινωνίες και μεγάλες αλλαγές.",
  },
  {
    id: "mythology",
    categoryId: "history",
    title: "Μυθολογία",
    description: "Θεοί, ήρωες και ιστορίες από διαφορετικούς πολιτισμούς.",
  },
  {
    id: "space",
    categoryId: "science",
    title: "Αστρονομία & Διάστημα",
    description: "Από τη Σελήνη και τις τροχιές των πλανητών μέχρι τα άστρα, τους γαλαξίες και τους εξωπλανήτες.",
  },
  {
    id: "human-body",
    categoryId: "science",
    title: "Ανθρώπινο σώμα",
    description: "Οι μηχανισμοί που μας κρατούν ζωντανούς.",
  },
  {
    id: "physics",
    categoryId: "science",
    title: "Φυσική",
    description: "Οι νόμοι που εξηγούν τον κόσμο γύρω μας.",
  },
  {
    id: "wildlife",
    categoryId: "nature",
    title: "Άγρια ζωή",
    description: "Ζώα, συμπεριφορές και εντυπωσιακές προσαρμογές.",
  },
  {
    id: "oceans",
    categoryId: "nature",
    title: "Θαλάσσια ζωή",
    description: "Οι ωκεανοί και οι οργανισμοί που κρύβουν.",
  },
  {
    id: "ecosystems",
    categoryId: "nature",
    title: "Οικοσυστήματα",
    description: "Πώς συνδέονται όλα τα είδη στη φύση.",
  },
  {
    id: "artificial-intelligence",
    categoryId: "technology",
    title: "Τεχνητή νοημοσύνη",
    description: "Πώς λειτουργούν τα συστήματα AI και πού χρησιμοποιούνται.",
  },
  {
    id: "internet",
    categoryId: "technology",
    title: "Διαδίκτυο",
    description: "Η τεχνολογία πίσω από τον ψηφιακό κόσμο.",
  },
  {
    id: "inventions",
    categoryId: "technology",
    title: "Εφευρέσεις",
    description: "Ιδέες που άλλαξαν την καθημερινή ζωή.",
  },
  {
    id: "visual-arts",
    categoryId: "culture",
    title: "Εικαστικές τέχνες",
    description: "Καλλιτέχνες, έργα και καλλιτεχνικά ρεύματα.",
  },
  {
    id: "music",
    categoryId: "culture",
    title: "Μουσική",
    description: "Ήχοι, είδη και ιστορίες πίσω από τη μουσική.",
  },
  {
    id: "cinema",
    categoryId: "culture",
    title: "Κινηματογράφος",
    description: "Ταινίες, δημιουργοί και η εξέλιξη του σινεμά.",
  },
  {
    id: "countries",
    categoryId: "geography",
    title: "Χώρες του κόσμου",
    description: "Άνθρωποι, τοπία και πολιτισμοί.",
  },
  {
    id: "unusual-places",
    categoryId: "geography",
    title: "Παράξενα μέρη",
    description: "Ασυνήθιστες τοποθεσίες και φυσικά φαινόμενα.",
  },
  {
    id: "societies",
    categoryId: "geography",
    title: "Κοινωνίες",
    description: "Πώς οργανώνονται και εξελίσσονται οι ανθρώπινες κοινωνίες.",
  },
  { id: "architecture", categoryId: "culture", title: "Αρχιτεκτονική", description: "Από την πρώτη παρατήρηση στη σύνθεση: χώρος, φως, κατασκευή και πόλη." },
  { id: "brain-perception", categoryId: "science", title: "Εγκέφαλος και Ψευδαισθήσεις", description: "Πώς ο εγκέφαλος μετατρέπει το φως σε εμπειρία: όραση, χρώμα, βάθος και μοτίβα." },
  { id: "psychology-foundations", categoryId: "science", title: "Ψυχολογία: νους και συμπεριφορά", description: "Από τις εξηγήσεις της συμπεριφοράς στην προσοχή και τη μνήμη: μάθε να αξιολογείς ψυχολογικούς ισχυρισμούς." },
  { id: "geology-hidden-earth", categoryId: "science", title: "Η Γη που αλλάζει", description: "Πετρώματα, απολιθώματα και γεωλογικός χρόνος. Πώς διαβάζουμε την ιστορία του πλανήτη;" },
  { id: "genocide-memory", categoryId: "difficult-history", title: "Γενοκτονίες & μνήμη", description: "Διώξεις, ιστορικά τεκμήρια και η ευθύνη της μνήμης." },
  { id: "colonialism-slavery", categoryId: "difficult-history", title: "Αποικιοκρατία & δουλεία", description: "Καταναγκασμός, οικονομικά συστήματα και κριτική ανάγνωση των πηγών." },
  { id: "power-exclusion", categoryId: "difficult-history", title: "Εξουσία & αποκλεισμός", description: "Λογοκρισία, ψευδοεπιστήμη και ανθρώπινα δικαιώματα." },
  { id: "ethics", categoryId: "philosophy", title: "Ηθική", description: "Τι κάνει μια πράξη σωστή και πώς δικαιολογούμε την κρίση μας;" },
];

// Catalogue order is stable. Editorial sequence is defined in lessonPaths.ts.
export const lessons: Lesson[] = [
  ancientAthensLesson,
  ...greekSupplementalLessons,
  ...greekWorldLessons,
  ...greekEvidenceLessons,
  ...greekChronologyLessons,
  ...greekGeographyLessons,
  ...aegeanBronzeAgeLessons,
  ...minoanCreteLessons,
  ...mycenaeanPalacesLessons,
  ...palaceCollapseLessons,
  ...geometricGreeceLessons,
  ...riseOfPolisLessons,
  ...greekSettlementsLessons,
  ...spartaSocietyLessons,
  ...athensLawCourtsLessons,
  ...greekWarHoplitesLessons,
  ...greekSanctuariesGamesLessons,
  ...persianWarsGreekWorldLessons,
  ...athenianEmpireLessons,
  ...peloponnesianWarLessons,
  ...greekCrisesFourthCenturyLessons,
  ...macedonPhilipLessons,
  ...alexanderConquestsLessons,
  ...greekStageTragedyLessons,
  ...greekPhilosophyInContextLessons,
  ...greekScienceKnowledgeLessons,
  ...greekImagesSculptureLessons,
  ...hellenisticKingdomsCitiesLessons,
  ...astronomyLessons,
].map(lesson => lesson.subcategoryId === "ancient-greece"
  ? { ...lesson, questionPlacement: "section-end" as const }
  : lesson);
