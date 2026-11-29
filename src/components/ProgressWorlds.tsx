import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Lesson } from "../data/lessons";
import { getReadingCategoryLessons, readingCategoriesWithLessons } from "../data/readingCatalogue";
import { getCategoryWorldIcon } from "./worldIcons/categoryIconMap";
import { MotionPressable } from "./HomeMotion";
import { ProgressBarFill } from "./ProgressMotion";
import ProgressTrack from "./ProgressTrack";
import { colors } from "../theme";

type Props = {
  completedLessons: Lesson[];
  ready: boolean;
  onOpenWorld: (categoryId: string) => void;
  dense?: boolean;
};

export function worldRows(completedLessons: Lesson[]) {
  const done = new Set(completedLessons.map(lesson => lesson.id));
  return readingCategoriesWithLessons.map(category => {
    const lessons = getReadingCategoryLessons(category.id);
    const completed = lessons.reduce((count, lesson) => count + Number(done.has(lesson.id)), 0);
    return { category, completed, total: lessons.length };
  });
}

/** Every world that has lessons, as free-standing rows on the Atlas background. */
export default function ProgressWorlds({ completedLessons, ready, onOpenWorld, dense = false }: Props) {
  const rows = useMemo(() => worldRows(completedLessons), [completedLessons]);
  const art = dense ? 40 : 46;

  return <View testID="progress-worlds" style={[styles.section, dense && styles.sectionDense]}>
    <View style={styles.headingRow}>
      <Text accessibilityRole="header" style={styles.heading}>Οι κόσμοι σου</Text>
      <View accessible={false} pointerEvents="none" style={styles.rule} />
    </View>
    {rows.map(({ category, completed, total }, index) => {
      const Artwork = getCategoryWorldIcon(category.id);
      const started = ready && completed > 0;
      const complete = started && completed >= total;
      // An untouched world shows its size and an empty frame, never "0 από 30".
      const count = !ready ? "—" : complete ? "Ολοκληρώθηκε"
        : started ? completed + " από " + total : total + " μαθήματα";
      return <MotionPressable key={category.id} testID={"progress-world-" + category.id}
        entranceDelay={160 + index * 50} pressScale={0.985}
        accessibilityRole="button"
        accessibilityLabel={category.title + ". " + (!ready ? "Φόρτωση"
          : started ? completed + " από " + total + " μαθήματα ολοκληρωμένα" : total + " μαθήματα")}
        onPress={() => onOpenWorld(category.id)}
        style={({ pressed }) => [styles.row, dense && styles.rowDense, pressed && styles.pressed]}>
        <View accessible={false} pointerEvents="none"
          style={[styles.disc, { width: art, height: art, borderRadius: art / 2 }]}>
          {Artwork ? <Artwork size={Math.round(art * 0.8)} displayScale={1.18} />
            : <Text style={styles.emoji}>{category.emoji}</Text>}
        </View>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {category.title}
            </Text>
            <Text testID={"progress-world-count-" + category.id}
              style={[styles.count, started && styles.countStarted, complete && styles.countComplete]}>
              {count}
            </Text>
          </View>
          <ProgressTrack variant="destination" accessible={false}>
            <ProgressBarFill tone="knowledge" percent={started ? Math.min(100, completed / total * 100) : 0} />
          </ProgressTrack>
        </View>
      </MotionPressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 6 },
  sectionDense: { gap: 2 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  heading: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 58, paddingVertical: 4 },
  rowDense: { minHeight: 50, gap: 12 },
  pressed: { opacity: 0.8 },
  disc: { alignItems: "center", justifyContent: "center", backgroundColor: "#151C2E",
    borderWidth: 1, borderColor: "#2E3350" },
  emoji: { fontSize: 22 },
  body: { flex: 1, minWidth: 0, gap: 8 },
  titleRow: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  title: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: "800" },
  count: { color: colors.textMuted, fontSize: 12, lineHeight: 17, fontVariant: ["tabular-nums"] },
  countStarted: { color: colors.accentLight, fontWeight: "800" },
  countComplete: { color: "#D9B46A", fontWeight: "800" },
});
