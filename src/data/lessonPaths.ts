// Stable editorial order. New lessons are appended until explicitly placed here.
export const lessonPaths: Record<string, readonly string[]> = {
  "ancient-greece": ["ancient-athens", "greek-world-not-a-country", "greek-history-through-evidence", "greek-chronology", "greek-geography-seas", "aegean-bronze-age", "minoan-crete", "mycenaean-palaces", "linear-b-decipherment", "palace-collapse", "geometric-greece", "rise-of-polis", "greek-settlements-networks", "sparta-society", "athens-who-voted", "athens-law-courts", "greek-war-hoplites", "greek-sanctuaries-games", "persian-wars-greek-world", "athenian-empire", "peloponnesian-war", "greek-crises-fourth-century", "macedon-philip", "alexander-conquests-context", "hellenistic-kingdoms-cities", "greek-stage-tragedy", "greek-images-sculpture", "greek-philosophy-in-context", "greek-science-knowledge", "antikythera-gears"],
  space: ["astronomy-introduction", "moon-synchronous-rotation", "AST-02", "AST-03", "AST-04", "AST-05", "AST-06"],
};

// Each chapter starts a new sequence of lessons.
export const lessonPathChapters: Partial<Record<string, readonly {
  startLessonId: string;
  title: string;
}[]>> = {
  "ancient-greece": [
    { startLessonId: "ancient-athens", title: "Ο ελληνικός κόσμος και οι πηγές" },
    { startLessonId: "aegean-bronze-age", title: "Το Αιγαίο της Εποχής του Χαλκού" },
    { startLessonId: "rise-of-polis", title: "Η εποχή των πόλεων" },
    { startLessonId: "persian-wars-greek-world", title: "Πόλεμοι και ηγεμονίες" },
    { startLessonId: "hellenistic-kingdoms-cities", title: "Ελληνιστικός κόσμος, τέχνη και γνώση" },
  ],
  space: [
    { startLessonId: "astronomy-introduction", title: "Ο ουρανός και η Σελήνη" },
    { startLessonId: "AST-04", title: "Βαρύτητα και τροχιές" },
  ],
};
