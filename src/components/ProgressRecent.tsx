import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Lesson } from "../data/lessons";
import { useAthensDate } from "../hooks/useAthensDate";
import { useLearningDataSnapshot } from "../state/LearningSession";
import { getAthensDateKey } from "../utils/dailyChallenge";
import { shiftDateKey, type CompletionEvents } from "../utils/learningActivity";
import { getCategoryWorldIcon } from "./worldIcons/categoryIconMap";
import { colors } from "../theme";

const WEEKDAYS = ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"];
const ROW_HEIGHT = 44;
const HEADING_HEIGHT = 32;
export const RECENT_LIMIT = 3;

/** "Σήμερα", "Χθες", a weekday within the last week, otherwise "12 Νοε". */
export function relativeDay(dateKey: string, today: string) {
  if (dateKey === today) return "Σήμερα";
  if (dateKey === shiftDateKey(today, -1)) return "Χθες";
  const date = new Date(dateKey + "T12:00:00Z");
  if (dateKey > shiftDateKey(today, -7)) return WEEKDAYS[date.getUTCDay()];
  return new Intl.DateTimeFormat("el-GR", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(date).replace(".", "");
}

/** The latest completion of each lesson, newest first. Undated legacy
 * completions have no event and never appear here. */
export function recentLessons(events: CompletionEvents, lessons: Lesson[], limit = RECENT_LIMIT) {
  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const seen = new Set<string>();
  const rows: RecentLesson[] = [];
  for (const event of Object.values(events).sort((a, b) => b.at - a.at)) {
    const lesson = byId.get(event.lessonId);
    if (!lesson || seen.has(lesson.id)) continue;
    seen.add(lesson.id);
    rows.push({ lesson, at: event.at });
    if (rows.length === limit) break;
  }
  return rows;
}

export type RecentLesson = { lesson: Lesson; at: number };

/** The parent needs the rows too: it tightens the section gaps when they exist. */
export function useRecentLessons(completedLessons: Lesson[]) {
  const learning = useLearningDataSnapshot();
  return useMemo(() => recentLessons(learning.activity, completedLessons), [learning.activity, completedLessons]);
}

type Props = {
  rows: RecentLesson[];
  onOpenLesson: (id: string) => void;
  /** Fixed page: show only the rows that fit the measured height. */
  fitToHeight: boolean;
};

/**
 * Recently finished lessons, to reread. On a fixed page it takes the height
 * left below the other sections and shows as many rows as fit, two to three.
 */
export default function ProgressRecent({ rows, onOpenLesson, fitToHeight }: Props) {
  const today = useAthensDate();
  const [height, setHeight] = useState(0);
  const fit = fitToHeight ? Math.max(0, Math.min(RECENT_LIMIT, Math.floor((height - HEADING_HEIGHT) / ROW_HEIGHT))) : RECENT_LIMIT;
  // A lone row under its own heading looks like a leftover: two or none.
  const visible = fit >= 2 ? rows.slice(0, fit) : [];

  return <View testID="progress-recent" style={fitToHeight ? styles.fill : undefined}
    onLayout={fitToHeight ? event => {
      const next = Math.round(event.nativeEvent.layout.height);
      setHeight(previous => Math.abs(previous - next) >= 1 ? next : previous);
    } : undefined}>
    {visible.length ? <View style={styles.section}>
      <View style={styles.headingRow}>
        <Text accessibilityRole="header" style={styles.heading}>Πρόσφατα</Text>
        <View accessible={false} pointerEvents="none" style={styles.rule} />
      </View>
      {visible.map(({ lesson, at }) => {
        const Artwork = getCategoryWorldIcon(lesson.categoryId);
        const day = relativeDay(getAthensDateKey(new Date(at)), today);
        return <Pressable key={lesson.id} testID={"progress-recent-" + lesson.id} accessibilityRole="button"
          accessibilityLabel={"Ξαναδιάβασε το μάθημα " + lesson.title + ". " + day}
          onPress={() => onOpenLesson(lesson.id)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={styles.art} accessible={false} pointerEvents="none">
            {Artwork ? <Artwork size={24} displayScale={1.18} /> : null}
          </View>
          <Text style={styles.title} numberOfLines={1}>{lesson.title}</Text>
          <Text style={styles.day}>{day}</Text>
        </Pressable>;
      })}
    </View> : null}
  </View>;
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, overflow: "hidden" },
  section: { gap: 0 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 12, height: HEADING_HEIGHT - 4, marginBottom: 4 },
  heading: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
  pressed: { opacity: 0.7 },
  row: { height: ROW_HEIGHT, flexDirection: "row", alignItems: "center", gap: 12 },
  art: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center",
    backgroundColor: "#151C2E", borderWidth: 1, borderColor: "#2E3350" },
  title: { flex: 1, color: colors.textBody, fontSize: 13, lineHeight: 19 },
  day: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
});
