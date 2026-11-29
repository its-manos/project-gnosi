import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLearningDataSnapshot } from "../state/LearningSession";
import { activityBuckets, type ActivityBucket } from "../utils/learningActivity";
import { MotionColumnGrow, MotionRise } from "./ActivityMotion";
import { SectionHeading } from "./ProfilePageHeader";
import { colors } from "../theme";

export const FIRST_COLOR = "#BEA7F4";
export const REPLAY_COLOR = "#6FC7BD";

type Mode = "daily" | "weekly";

function day(key: string) {
  return new Date(key + "T12:00:00Z");
}
function longDate(key: string) {
  return new Intl.DateTimeFormat("el-GR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(day(key));
}
function shortDate(key: string) {
  return new Intl.DateTimeFormat("el-GR", { day: "numeric", month: "short", timeZone: "UTC" }).format(day(key)).replace(".", "");
}
/** "Κυριακή 29 Νοεμβρίου", or "23 Νοε – 29 Νοε" for a week. */
export function bucketLabel(bucket: ActivityBucket) {
  return bucket.key === bucket.end ? longDate(bucket.key) : shortDate(bucket.key) + " – " + shortDate(bucket.end);
}
function lessonsLabel(count: number) {
  return count === 1 ? "1 νέο μάθημα" : count + " νέα μαθήματα";
}
function replaysLabel(count: number) {
  return count === 1 ? "1 επανάληψη" : count + " επαναλήψεις";
}

export type PageStat = { value: string; label: string; detail?: string; quiet?: boolean; testID?: string };

/**
 * Two or three numbers side by side, straight on the Atlas background with
 * hairline dividers: no card, since they are one glance, not three objects.
 */
export function PageStats({ stats, delay = 0, testID }: { stats: PageStat[]; delay?: number; testID?: string }) {
  return <MotionRise delay={delay} style={styles.stats}>
    <View testID={testID} style={styles.statsRow}>
      {stats.map((stat, index) => <View key={stat.label} testID={stat.testID} style={[styles.stat, index === 0 ? styles.statFirst : styles.statDivider]}
        accessible accessibilityLabel={stat.value + " " + stat.label + (stat.detail ? ", " + stat.detail : "")}>
        <Text style={[styles.statValue, stat.quiet && styles.statValueQuiet]} numberOfLines={1}
          adjustsFontSizeToFit minimumFontScale={0.75}>{stat.value}</Text>
        <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{stat.label}</Text>
        {stat.detail ? <Text style={styles.statDetail} numberOfLines={1}>{stat.detail}</Text> : null}
      </View>)}
    </View>
  </MotionRise>;
}

/**
 * The learner's rhythm: lessons per day for the last week, or per week for
 * the last eight. Columns grow from the baseline when the page opens; the
 * selected column is named under the chart, with the colour key inline.
 */
export default function ActivityRhythm({ todayKey, dense = false }: { todayKey: string; dense?: boolean }) {
  const learning = useLearningDataSnapshot();
  const [mode, setMode] = useState<Mode>("daily");
  const [selectedKey, setSelectedKey] = useState("");
  const buckets = useMemo(() => activityBuckets(learning.activity, todayKey, mode), [learning.activity, todayKey, mode]);
  const selected = buckets.find(bucket => bucket.key === selectedKey) ?? buckets[buckets.length - 1];
  const max = Math.max(1, ...buckets.map(bucket => bucket.first + bucket.replay));
  const total = buckets.reduce((sum, bucket) => sum + bucket.first + bucket.replay, 0);
  const barArea = dense ? 92 : 118;
  const switchMode = (value: Mode) => { setMode(value); setSelectedKey(""); };

  return <View testID="activity-rhythm" style={styles.section}>
    <SectionHeading title="Ο ρυθμός σου" corner={<View style={styles.switch} accessibilityRole="tablist">
      {(["daily", "weekly"] as const).map(value => <Pressable key={value} testID={"activity-mode-" + value}
        onPress={() => switchMode(value)} accessibilityRole="tab" accessibilityState={{ selected: mode === value }}
        accessibilityLabel={value === "daily" ? "Ανά ημέρα, τελευταίες 7 ημέρες" : "Ανά εβδομάδα, τελευταίες 8 εβδομάδες"}
        hitSlop={{ top: 8, bottom: 8 }} style={[styles.switchButton, mode === value && styles.switchSelected]}>
        <Text style={[styles.switchText, mode === value && styles.switchTextSelected]}>{value === "daily" ? "Ημέρες" : "Εβδομάδες"}</Text>
      </Pressable>)}
    </View>} />
    <View testID="activity-chart" style={styles.chart}>
      {buckets.map((bucket, index) => {
        const count = bucket.first + bucket.replay;
        const active = bucket.key === selected.key;
        const today = mode === "daily" ? bucket.key === todayKey : bucket.key <= todayKey && todayKey <= bucket.end;
        return <Pressable key={mode + bucket.key} testID={"activity-column-" + bucket.key}
          onPress={() => setSelectedKey(bucket.key)} accessibilityRole="button" accessibilityState={{ selected: active }}
          accessibilityLabel={bucketLabel(bucket) + ": " + lessonsLabel(bucket.first) + ", " + replaysLabel(bucket.replay)}
          style={[styles.column, active && styles.columnSelected]}>
          <View style={[styles.barArea, { height: barArea }]}>
            {count > 0 ? <Text style={[styles.barCount, active && styles.barCountSelected]}>{count}</Text> : null}
            {count > 0 ? <MotionColumnGrow growKey={mode} delay={120 + index * 55}
              style={[styles.stack, { height: Math.max(4, (barArea - 20) * count / max) }]}>
              {bucket.replay > 0 ? <View style={[styles.replay, { flex: bucket.replay }]} /> : null}
              {bucket.first > 0 ? <View style={[styles.first, { flex: bucket.first }]} /> : null}
            </MotionColumnGrow> : <View style={styles.zero} />}
          </View>
          <Text style={[styles.columnLabel, today && styles.columnLabelToday, active && styles.columnLabelSelected]}>
            {day(bucket.key).getUTCDate()}{"\n"}{shortDate(bucket.key).split(" ")[1]}
          </Text>
        </Pressable>;
      })}
    </View>
    <View testID="activity-selection" style={styles.selection} accessibilityLiveRegion="polite">
      <Text style={styles.selectionTitle} numberOfLines={1}>{bucketLabel(selected)}</Text>
      <View style={styles.legend}>
        <View style={[styles.dot, { backgroundColor: FIRST_COLOR }]} />
        <Text style={styles.legendText}>{lessonsLabel(selected.first)}</Text>
        <View style={[styles.dot, styles.dotGap, { backgroundColor: REPLAY_COLOR }]} />
        <Text style={styles.legendText}>{replaysLabel(selected.replay)}</Text>
      </View>
      {!total ? <Text style={styles.hint}>Κάθε μάθημα που ολοκληρώνεις υψώνει μια στήλη.</Text> : null}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  switch: { flexDirection: "row", gap: 2, padding: 2, borderRadius: 10, backgroundColor: "rgba(21,28,46,0.8)",
    borderWidth: 1, borderColor: "#2F3550" },
  switchButton: { minHeight: 28, paddingHorizontal: 10, borderRadius: 8, justifyContent: "center" },
  switchSelected: { backgroundColor: colors.accentSurface },
  switchText: { color: colors.textMuted, fontSize: 11, lineHeight: 15, fontWeight: "700" },
  switchTextSelected: { color: "#C9BEFF", fontWeight: "800" },
  chart: { flexDirection: "row", gap: 4, borderBottomWidth: 0 },
  column: { flex: 1, minWidth: 0, alignItems: "center", paddingTop: 4, paddingBottom: 5, borderRadius: 12 },
  columnSelected: { backgroundColor: "rgba(48,43,74,0.6)" },
  barArea: { width: "100%", alignItems: "center", justifyContent: "flex-end",
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#3B3956" },
  barCount: { color: colors.textBody, fontSize: 10, lineHeight: 14, fontWeight: "700", marginBottom: 3,
    fontVariant: ["tabular-nums"] },
  barCountSelected: { color: "#C9BEFF", fontWeight: "900" },
  stack: { width: "62%", maxWidth: 26, borderTopLeftRadius: 5, borderTopRightRadius: 5, overflow: "hidden" },
  first: { backgroundColor: FIRST_COLOR },
  replay: { backgroundColor: REPLAY_COLOR },
  zero: { width: "36%", height: 2, borderRadius: 1, backgroundColor: "#3B3956" },
  columnLabel: { marginTop: 5, color: colors.textMuted, fontSize: 10, lineHeight: 13, textAlign: "center",
    fontVariant: ["tabular-nums"] },
  columnLabelToday: { color: colors.textBody, fontWeight: "800" },
  columnLabelSelected: { color: "#C9BEFF", fontWeight: "900" },
  selection: { gap: 2, paddingHorizontal: 2 },
  selectionTitle: { color: colors.text, fontSize: 13, lineHeight: 19, fontWeight: "800" },
  legend: { flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  dot: { width: 8, height: 8, borderRadius: 2, marginRight: 6 },
  dotGap: { marginLeft: 14 },
  legendText: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  hint: { color: colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  stats: {},
  statsRow: { flexDirection: "row" },
  stat: { flex: 1, minWidth: 0, paddingHorizontal: 12, gap: 1 },
  statFirst: { paddingLeft: 2 },
  statDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: "rgba(177,165,255,0.32)" },
  statValue: { color: "#C9BEFF", fontSize: 24, lineHeight: 29, fontWeight: "900", fontVariant: ["tabular-nums"] },
  statValueQuiet: { color: colors.textMuted },
  statLabel: { color: colors.text, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  statDetail: { color: colors.textMuted, fontSize: 11, lineHeight: 15 },
});
