import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Path } from "react-native-svg";
import ActionButton from "../components/ActionButton";
import AppBackground from "../components/AppBackground";
import ProfilePageHeader, { SectionHeading, profilePageLayout } from "../components/ProfilePageHeader";
import TopicIcon from "../components/TopicIcon";
import { MotionView, MotionPressable } from "../components/HomeMotion";
import { MotionPop } from "../components/ProgressScreenMotion";
import {
  DAILY_CHALLENGE_TOPICS,
  type DailyChallengePreferences,
} from "../data/dailyChallengeTopics";
import { colors } from "../theme";

type Props = {
  initialPreferences: DailyChallengePreferences;
  isLoading: boolean;
  onSave: (preferences: DailyChallengePreferences) => Promise<boolean>;
  onCancel: () => void;
};

const MIN_TOPICS = 3;
const MAX_TOPICS = 5;

/**
 * The topics behind the Quick Quiz and lesson suggestions, as tiles in
 * Progress's world-tile language: artwork, a tick in the corner, the name.
 * A tap that would leave fewer than three or more than five topics says why
 * instead of doing nothing.
 */
export default function DailyChallengePreferencesScreen({
  initialPreferences,
  isLoading,
  onSave,
  onCancel,
}: Props) {
  const { height, fontScale } = useWindowDimensions();
  const compact = height < 780 || fontScale > 1.1;
  const veryCompact = height < 690;
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const needsScroll = viewportHeight > 0 && contentHeight > viewportHeight + 1;
  const [topicIds, setTopicIds] = useState<string[]>(initialPreferences.topicIds);
  const difficulty = initialPreferences.difficulty;
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [saveConfirmed, setSaveConfirmed] = useState(false);
  const [limit, setLimit] = useState<"min" | "max" | null>(null);
  const [savedTopicIds, setSavedTopicIds] = useState<string[]>(initialPreferences.topicIds);
  const hasChanges = topicIds.length !== savedTopicIds.length || topicIds.some(id => !savedTopicIds.includes(id));

  function toggleTopic(topicId: string) {
    setSaveError(false);
    setSaveConfirmed(false);
    const selected = topicIds.includes(topicId);
    if (selected && topicIds.length <= MIN_TOPICS) { setLimit("min"); return; }
    if (!selected && topicIds.length >= MAX_TOPICS) { setLimit("max"); return; }
    setLimit(null);
    setTopicIds((current) => {
      if (current.includes(topicId)) {
        return current.length > MIN_TOPICS ? current.filter((id) => id !== topicId) : current;
      }
      return current.length < MAX_TOPICS ? [...current, topicId] : current;
    });
  }

  async function handleSave() {
    if (topicIds.length < MIN_TOPICS || topicIds.length > MAX_TOPICS || isSaving || isLoading) return;
    setIsSaving(true);
    setSaveError(false);
    setSaveConfirmed(false);
    try {
      const saved = await onSave({ topicIds, difficulty });
      if (!saved) setSaveError(true);
      else {
        setSavedTopicIds([...topicIds]);
        setSaveConfirmed(true);
      }
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }

  const hint = limit === "min" ? "Κράτησε τουλάχιστον τρία θέματα."
    : limit === "max" ? "Έως πέντε θέματα. Αφαίρεσε ένα για να διαλέξεις άλλο."
    : "Τα θέματα ορίζουν το Γρήγορο Κουίζ και τις προτάσεις μαθημάτων. Το καθημερινό κουίζ είναι ίδιο για όλους.";

  return (
    <View style={styles.screen}><AppBackground /><ScrollView style={styles.scroll} onLayout={event => setViewportHeight(Math.round(event.nativeEvent.layout.height))} onContentSizeChange={(_width, nextHeight) => setContentHeight(Math.round(nextHeight))} scrollEnabled={needsScroll || veryCompact || fontScale > 1.2 || isLoading || saveError} contentContainerStyle={[styles.content, compact && styles.contentCompact]} showsVerticalScrollIndicator={false}>
      <ProfilePageHeader title="Ενδιαφέροντα" caption="Διάλεξε από τρία έως πέντε θέματα"
        backAccessibilityLabel="Πίσω στο προφίλ" onBack={onCancel} />

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accentLight} size="large" />
          <Text style={styles.helper}>Φόρτωση προτιμήσεων…</Text>
        </View>
      ) : (
        <>
          <View style={[styles.section, compact && styles.sectionCompact]}>
            <SectionHeading title="Τα θέματά σου" corner={<Text testID="topics-count" style={styles.counter}
              accessibilityLabel={topicIds.length + " από " + MAX_TOPICS + " θέματα"}>{topicIds.length} από {MAX_TOPICS}</Text>} />
            <View style={[styles.topicGrid, compact && styles.topicGridCompact]}>
              {DAILY_CHALLENGE_TOPICS.map((topic, index) => {
                const selected = topicIds.includes(topic.id);
                return (
                  <MotionPressable
                    key={topic.id}
                    testID={"topic-" + topic.id}
                    entranceDelay={55 + index * 32}
                    pressScale={0.97}
                    style={[styles.topicCard, compact && styles.topicCardCompact, selected && styles.topicCardSelected]}
                    onPress={() => toggleTopic(topic.id)}
                    disabled={isSaving}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected, disabled: isSaving }}
                    accessibilityLabel={`${topic.title}. ${topic.description}`}
                  >
                    <View style={styles.topicTopRow}>
                      <View style={[styles.art, compact && styles.artCompact, !selected && styles.artQuiet]} accessible={false} pointerEvents="none">
                        <TopicIcon topicId={topic.id} size={compact ? 34 : 40} />
                      </View>
                      <View style={[styles.check, selected && styles.checkSelected]}>
                        {selected ? <MotionPop delay={0} style={styles.checkFill}>
                          <Svg width={12} height={12} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
                            <Path d="M3.5 8.4 6.6 11.3 12.5 4.9" stroke="#161427" strokeWidth={2.4}
                              strokeLinecap="round" strokeLinejoin="round" fill="none" />
                          </Svg>
                        </MotionPop> : null}
                      </View>
                    </View>
                    <Text style={[styles.topicTitle, !selected && styles.topicTitleQuiet]} numberOfLines={1}
                      adjustsFontSizeToFit minimumFontScale={0.7}>{topic.title}</Text>
                  </MotionPressable>
                );
              })}
            </View>
            <Text testID="topics-hint" style={[styles.helper, limit && styles.helperLimit]} accessibilityLiveRegion="polite">{hint}</Text>
          </View>

          {saveError ? (
            <Text style={styles.errorText}>Δεν αποθηκεύτηκαν οι αλλαγές. Έλεγξε τον διαθέσιμο χώρο στη συσκευή και δοκίμασε ξανά.</Text>
          ) : null}

          {saveConfirmed && !hasChanges ? <MotionView entranceDelay={0} style={styles.savedNotice} accessibilityLiveRegion="polite"><Text style={styles.savedNoticeText}>Οι αλλαγές αποθηκεύτηκαν</Text></MotionView> : null}
          <ActionButton
            label={isSaving ? "Αποθήκευση…" : hasChanges ? "Αποθήκευση αλλαγών" : "Οι επιλογές σου αποθηκεύτηκαν"}
            onPress={() => { void handleSave(); }}
            disabled={isSaving || isLoading || !hasChanges || topicIds.length < MIN_TOPICS || topicIds.length > MAX_TOPICS}
          />
        </>
      )}
    </ScrollView></View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0D1827" },
  scroll: { flex: 1 },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: profilePageLayout.horizontal,
    paddingTop: profilePageLayout.top, paddingBottom: 20 },
  contentCompact: { paddingBottom: 8 },
  section: { marginTop: 22, marginBottom: 18, gap: 12 },
  sectionCompact: { marginTop: 16, marginBottom: 12, gap: 10 },
  counter: { color: colors.accentLight, fontSize: 12, lineHeight: 17, fontWeight: "800", fontVariant: ["tabular-nums"] },
  topicGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  topicGridCompact: { gap: 8 },
  topicCard: { flexBasis: "45%", flexGrow: 1, minWidth: 0, gap: 8, padding: 12, borderRadius: 16, borderWidth: 1,
    backgroundColor: "#1A2033", borderColor: "#343A55" },
  topicCardCompact: { padding: 10, gap: 6 },
  topicCardSelected: { backgroundColor: "#1F1D33", borderColor: "#7A6FCC" },
  topicTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  art: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  artCompact: { width: 38, height: 38 },
  artQuiet: { opacity: 0.72 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: "#3B3956" },
  checkSelected: { borderColor: colors.accent },
  checkFill: { position: "absolute", top: -1.5, left: -1.5, width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.accent },
  topicTitle: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: "800" },
  topicTitleQuiet: { color: colors.textBody },
  helper: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  helperLimit: { color: "#E6C98F" },
  errorText: { color: colors.error, fontSize: 12, lineHeight: 18, marginBottom: 12 },
  savedNotice: { alignItems: "center", marginBottom: 8 },
  savedNoticeText: { color: "#B8E1D5", fontSize: 12, fontWeight: "800" },
  loading: { paddingVertical: 80, alignItems: "center", gap: 14 },
});
