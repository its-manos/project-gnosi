import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { Lesson } from "../data/lessons";
import KnowledgeMastery from "../components/KnowledgeMastery";
import AppBackground from "../components/AppBackground";
import { MotionView } from "../components/HomeMotion";
import { colors } from "../theme";

export type LearningInsightsView = "knowledge" | "reading";

type Props = {
  initialView: LearningInsightsView;
  onViewChange: (view: LearningInsightsView) => void;
  onBack: () => void;
  onKnowledgeReview: () => void;
  completedLessons: Lesson[];
  inProgressLessons: Lesson[];
  lessonProgressLoaded: boolean;
  onOpenLesson: (id: string) => void;
};

const TABS: { key: LearningInsightsView; label: string }[] = [
  { key: "knowledge", label: "Λάθη" },
  { key: "reading", label: "Μαθήματα" },
];

function Chevron({ color, back = false }: { color: string; back?: boolean }) {
  return <Svg width={14} height={14} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
    <Path d={back ? "M10 3.5 5.5 8 10 12.5" : "M6 3.5 10.5 8 6 12.5"} stroke={color} strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Svg>;
}

function Check() {
  return <Svg width={12} height={12} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
    <Path d="M3.5 8.4 6.6 11.3 12.5 4.9" stroke="#94D7BD" strokeWidth={2.2}
      strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Svg>;
}

/**
 * The lists behind Progress: the mistakes themselves and the lessons read.
 * Totals and per-world progress stay on Progress, so nothing here repeats them.
 */
export default function LearningInsightsScreen({
  initialView, onViewChange, onBack, onKnowledgeReview,
  completedLessons, inProgressLessons, lessonProgressLoaded, onOpenLesson,
}: Props) {
  const [view, setView] = useState<LearningInsightsView>(initialView);
  const lessonRow = (lesson: Lesson, done: boolean) => (
    <Pressable key={lesson.id} style={({ pressed }) => [styles.lesson, pressed && styles.lessonPressed]}
      accessibilityRole="button"
      accessibilityLabel={(done ? "Ξαναδιάβασε το μάθημα " : "Συνέχισε το μάθημα ") + lesson.title}
      onPress={() => onOpenLesson(lesson.id)}>
      {done ? <View style={styles.lessonCheck}><Check /></View> : <View style={styles.lessonOpen} />}
      <Text style={styles.lessonText}>{lesson.title}</Text>
      <Chevron color={colors.accentLight} />
    </Pressable>
  );

  return <View style={styles.screen} testID="learning-insights-screen">
    <AppBackground />
    <View style={styles.foreground}>
      <MotionView entranceDelay={0} style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Πίσω στην πρόοδο"
          style={({ pressed }) => [styles.back, pressed && styles.backPressed]}>
          <Chevron color={colors.accentLight} back />
          <Text style={styles.backText}>Πρόοδος</Text>
        </Pressable>
      </MotionView>

      <MotionView entranceDelay={60} style={styles.tabs} accessibilityRole="tablist">
        {TABS.map(({ key, label }) => {
          const selected = view === key;
          return <Pressable key={key} testID={"insights-tab-" + key} accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={({ pressed }) => [styles.tab, selected && styles.selected, pressed && styles.tabPressed]}
            onPress={() => {
              if (view === key) return;
              setView(key);
              onViewChange(key);
            }}>
            <Text style={[styles.tabText, selected && styles.selectedText]}>{label}</Text>
          </Pressable>;
        })}
      </MotionView>

      <ScrollView key={view} style={styles.scroll} contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {view === "reading" ? <MotionView entranceDelay={90} testID="learning-insights-reading" style={styles.details}>
          {!lessonProgressLoaded ? <Text style={styles.empty}>Φόρτωση μαθημάτων…</Text> : <>
            {inProgressLessons.length ? <View testID="insights-in-progress" style={styles.group}>
              <Text accessibilityRole="header" style={styles.groupTitle}>Σε εξέλιξη</Text>
              <View style={styles.lessons}>{inProgressLessons.map(lesson => lessonRow(lesson, false))}</View>
            </View> : null}
            {completedLessons.length ? <View testID="insights-completed" style={styles.group}>
              <Text accessibilityRole="header" style={styles.groupTitle}>Ολοκληρωμένα</Text>
              <View style={styles.lessons}>{completedLessons.map(lesson => lessonRow(lesson, true))}</View>
            </View> : <Text style={styles.empty}>Τα ολοκληρωμένα μαθήματα θα εμφανιστούν εδώ.</Text>}
          </>}
        </MotionView> : <MotionView entranceDelay={90} testID="learning-insights-knowledge" style={styles.details}>
          <KnowledgeMastery onOpen={onKnowledgeReview} />
        </MotionView>}
      </ScrollView>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1, minHeight: 0, width: "100%", maxWidth: 720,
    alignSelf: "center", overflow: "hidden", backgroundColor: "#0D1827",
  },
  foreground: { flex: 1, minHeight: 0, paddingHorizontal: 18, paddingTop: 7 },
  header: { minHeight: 44, flexDirection: "row", alignItems: "center" },
  back: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 4, paddingRight: 12, borderRadius: 12 },
  backPressed: { opacity: 0.7 },
  backText: { color: colors.accentLight, fontSize: 14, fontWeight: "800" },
  tabs: {
    flexDirection: "row", padding: 4, gap: 4, borderRadius: 15,
    backgroundColor: "#171B2C", borderWidth: 1, borderColor: "#34364D", marginTop: 6,
  },
  tab: { flex: 1, minHeight: 44, justifyContent: "center", alignItems: "center", borderRadius: 11, paddingHorizontal: 6 },
  selected: { backgroundColor: "#322D4E" },
  tabPressed: { opacity: 0.8 },
  tabText: { color: colors.textMuted, fontSize: 14, fontWeight: "700" },
  selectedText: { color: "#C1B5FF", fontWeight: "900" },
  scroll: { flex: 1, minHeight: 0 },
  content: { paddingTop: 16, paddingBottom: 36 },
  details: { gap: 18 },
  empty: { color: colors.textMuted, fontSize: 13, lineHeight: 21, paddingVertical: 9 },
  group: { gap: 8 },
  groupTitle: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  lessons: {
    borderRadius: 17, backgroundColor: "#17202D", borderColor: "#334453",
    borderWidth: 1, overflow: "hidden",
  },
  lesson: {
    minHeight: 52, paddingHorizontal: 12, paddingVertical: 9,
    flexDirection: "row", alignItems: "center", gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#364456",
  },
  lessonPressed: { backgroundColor: "#253545" },
  lessonCheck: {
    width: 23, height: 23, borderRadius: 12, justifyContent: "center", alignItems: "center",
    backgroundColor: "#254640",
  },
  lessonOpen: { width: 23, height: 23, borderRadius: 12, borderWidth: 2, borderColor: "#7568A0" },
  lessonText: { flex: 1, color: colors.textBody, fontSize: 13, lineHeight: 20 },
});
