import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useAthensDate } from "../hooks/useAthensDate";
import { useDailyDataSnapshot, useLearningDataSnapshot } from "../state/LearningSession";
import { dailyHistory } from "../utils/dailySyncDocument";
import { learningDateKeys, learningWeek } from "../utils/learningActivity";
import { MotionPop, TodayHalo } from "./ProgressScreenMotion";
import { colors } from "../theme";

const DAYS = [
  ["Δ", "Δευτέρα"], ["Τ", "Τρίτη"], ["Τ", "Τετάρτη"], ["Π", "Πέμπτη"],
  ["Π", "Παρασκευή"], ["Σ", "Σάββατο"], ["Κ", "Κυριακή"],
] as const;

export function learningDaysLabel(count: number) {
  return count === 1 ? "1 ημέρα" : count + " ημέρες";
}

function listInGreek(items: string[]) {
  return items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " και " + items[items.length - 1];
}

/**
 * Monday to Sunday with the days that had learning lit. A leaf with its own
 * date clock (useAthensDate), so midnight never re-renders the whole screen.
 */
export default function ProgressWeekStrip({ dense = false }: { dense?: boolean }) {
  const today = useAthensDate();
  const learning = useLearningDataSnapshot();
  const daily = useDailyDataSnapshot();
  const week = useMemo(() => learningWeek(today, learningDateKeys(learning,
    dailyHistory(daily.doc).map(row => row.dateKey))),
  [today, learning, daily.doc]);
  const ready = learning.ready;
  const activeNames = week.flatMap((day, index) => day.active ? [DAYS[index][1]] : []);
  const size = dense ? 30 : 36;
  const label = !ready ? "Αυτή την εβδομάδα: φόρτωση"
    : activeNames.length
      ? "Αυτή την εβδομάδα: " + learningDaysLabel(activeNames.length) + " μάθησης, " + listInGreek(activeNames)
      : "Αυτή την εβδομάδα: καμία ημέρα μάθησης ακόμη";

  return <View testID="progress-week" style={styles.section}>
    <View style={styles.headingRow}>
      <Text accessibilityRole="header" style={styles.heading}>Αυτή την εβδομάδα</Text>
      <View accessible={false} pointerEvents="none" style={styles.rule} />
      {ready && activeNames.length ? <Text testID="progress-week-count" style={styles.count}>
        {learningDaysLabel(activeNames.length)}
      </Text> : null}
    </View>
    <View testID="progress-week-days" style={styles.days} accessible accessibilityLabel={label}>
      {week.map((day, index) => {
        const lit = ready && day.active;
        // Ticks pop in one after another, Monday first.
        const litOrder = week.slice(0, index).filter(other => ready && other.active).length;
        return <View key={day.key} style={styles.day} accessible={false}>
          <Text style={[styles.letter, day.today && styles.todayLetter, day.future && styles.futureLetter]}>
            {DAYS[index][0]}
          </Text>
          <View style={{ width: size, height: size }}>
            <View testID={"progress-day-" + day.key} style={[styles.node,
              { width: size, height: size, borderRadius: size / 2 },
              day.future && styles.futureNode, day.today && styles.todayNode]} />
            {day.today && ready ? <TodayHalo size={size} lit={lit} /> : null}
            {lit ? <MotionPop testID={"progress-day-lit-" + day.key} delay={180 + litOrder * 110}
              style={[styles.lit, { width: size, height: size, borderRadius: size / 2 },
                day.today && styles.litToday]}>
              <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
                <Path d="M3.5 8.4 6.6 11.3 12.5 4.9" stroke="#161427" strokeWidth={2.2}
                  strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
            </MotionPop> : null}
          </View>
        </View>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  heading: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
  count: { color: colors.accentLight, fontSize: 12, lineHeight: 17, fontWeight: "800" },
  days: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 2 },
  day: { alignItems: "center", gap: 5, minWidth: 34 },
  letter: { color: colors.textMuted, fontSize: 11, lineHeight: 15, fontWeight: "700" },
  todayLetter: { color: colors.accentLight, fontWeight: "900" },
  futureLetter: { color: "#6E7387" },
  node: { position: "absolute", top: 0, left: 0, borderWidth: 1.5, borderColor: "#3B3956", backgroundColor: "rgba(21,28,46,0.45)" },
  futureNode: { borderColor: "#262B3D", backgroundColor: "transparent" },
  todayNode: { borderWidth: 2, borderColor: colors.accentLight },
  lit: { position: "absolute", top: 0, left: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent },
  litToday: { borderWidth: 2, borderColor: "#E4DEFF" },
});
