import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Lesson } from "../data/lessons";
import { categoryCompletionRows } from "../utils/categoryCompletion";
import { getCategoryWorldIcon } from "./worldIcons/categoryIconMap";
import { MotionPressable } from "./HomeMotion";
import { ProgressBarFill } from "./ProgressMotion";
import { MotionSettle } from "./ProgressScreenMotion";
import ProgressTrack from "./ProgressTrack";
import { colors } from "../theme";

type Props = {
  completedLessons: Lesson[];
  ready: boolean;
  onOpenWorld: (categoryId: string) => void;
  dense?: boolean;
};

/**
 * Every world that has lessons, as side-by-side tiles in Home's card
 * language: artwork and a corner count, the world's name, a progress bar.
 */
export default function ProgressWorlds({ completedLessons, ready, onOpenWorld, dense = false }: Props) {
  const rows = useMemo(() => categoryCompletionRows(completedLessons.map(lesson => lesson.id)), [completedLessons]);
  const art = dense ? 42 : 48;

  return <View testID="progress-worlds" style={styles.section}>
    <View style={styles.headingRow}>
      <Text accessibilityRole="header" style={styles.heading}>Οι κόσμοι σου</Text>
      <View accessible={false} pointerEvents="none" style={styles.rule} />
    </View>
    <View style={styles.grid}>
      {rows.map(({ category, count: completed, total }, index) => {
        const Artwork = getCategoryWorldIcon(category.id);
        const started = ready && completed > 0;
        const complete = started && completed >= total;
        // An untouched world shows its size and an empty bar, never "0 από 30".
        const count = !ready ? "—" : complete ? "Ολοκληρώθηκε"
          : started ? completed + " από " + total : total + " μαθήματα";
        return <MotionPressable key={category.id} testID={"progress-world-" + category.id}
          entranceDelay={160 + index * 50} pressScale={0.97}
          accessibilityRole="button"
          accessibilityLabel={category.title + ". " + (!ready ? "Φόρτωση"
            : started ? completed + " από " + total + " μαθήματα ολοκληρωμένα" : total + " μαθήματα")}
          onPress={() => onOpenWorld(category.id)}
          style={({ pressed }) => [styles.tile, dense && styles.tileDense,
            started && styles.tileStarted, complete && styles.tileComplete, pressed && styles.pressed]}>
          <View style={styles.top}>
            <View accessible={false} pointerEvents="none" style={{ width: art, height: art }}>
              <MotionSettle delay={240 + index * 90}>
                {Artwork ? <Artwork size={art} displayScale={1.18} />
                  : <Text style={styles.emoji}>{category.emoji}</Text>}
              </MotionSettle>
            </View>
            <Text testID={"progress-world-count-" + category.id}
              style={[styles.count, started && styles.countStarted, complete && styles.countComplete]}>
              {count}
            </Text>
          </View>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {category.shortTitle ?? category.title}
          </Text>
          <ProgressTrack variant="destination" accessible={false}>
            <ProgressBarFill tone="knowledge" percent={started ? Math.min(100, completed / total * 100) : 0} />
          </ProgressTrack>
        </MotionPressable>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  heading: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexGrow: 1, flexBasis: "45%", minWidth: 0, borderRadius: 16, borderWidth: 1, padding: 12, gap: 8,
    backgroundColor: "#1A2033", borderColor: "#343A55" },
  tileDense: { padding: 10, gap: 7 },
  tileStarted: { backgroundColor: "#1F1D33", borderColor: "#4A4470" },
  tileComplete: { borderColor: "#7A6744" },
  pressed: { opacity: 0.85 },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 6 },
  emoji: { fontSize: 26 },
  title: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: "800" },
  count: { flexShrink: 1, textAlign: "right", color: colors.textMuted, fontSize: 12, lineHeight: 17, fontVariant: ["tabular-nums"] },
  countStarted: { color: colors.accentLight, fontWeight: "800" },
  countComplete: { color: colors.brass, fontWeight: "800" },
});
