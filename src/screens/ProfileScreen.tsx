import { useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { usePlayerAvatar } from "../hooks/usePlayerAvatar";
import { useKnowledgeProfile } from "../hooks/useKnowledgeProfile";
import { useSavedLessons } from "../hooks/useSavedLessons";
import { useDailyChallengePreferences } from "../hooks/useDailyChallengePreferences";
import { useLearningSession, useLearningDataSnapshot } from "../state/LearningSession";
import { playerTitle } from "../gamification/rules";
import AppBackground from "../components/AppBackground";
import { MotionPressable, MotionView } from "../components/HomeMotion";
import PlayerCollection from "../components/PlayerCollection";
import ProfileClassPath from "../components/ProfileClassPath";
import { SettingsMark, SpaceMark, type SpaceMarkName } from "../components/ProfileMarks";
import { MotionSettle } from "../components/ProgressScreenMotion";
import SyncStatus from "../components/SyncStatus";
import { profileLayout } from "../utils/profileLayout";
import { availableScreenHeight, stableLayoutHeight } from "../utils/screenLayout";
import { colors } from "../theme";

type Props = {
  // Retained for compatibility with the earlier secondary-screen route;
  // Profile is now also directly accessible as a bottom-tab destination.
  onBack: () => void;
  onStats: () => void;
  onAccount: () => void;
  onInterests: () => void;
  onSaved: () => void;
  onGuide: () => void;
};

function countLabel(count: number, one: string, many: string) {
  return count === 1 ? "1 " + one : count + " " + many;
}

/** A destination in "Ο χώρος σου", in the Progress world-tile language:
 * artwork and a corner state, then the title. */
function SpaceTile({ title, icon, corner, testID, delay, dense, onPress }: {
  title: string; icon: SpaceMarkName; corner?: string; testID: string;
  delay: number; dense: boolean; onPress: () => void;
}) {
  return <MotionPressable testID={testID} entranceDelay={delay} pressScale={0.97}
    accessibilityRole="button" accessibilityLabel={corner ? title + ". " + corner : title}
    onPress={onPress} style={({ pressed }) => [styles.tile, dense && styles.tileDense, pressed && styles.tilePressed]}>
    <View style={styles.tileTop}>
      <SpaceMark name={icon} size={dense ? 26 : 30} />
      {corner ? <Text style={styles.tileCorner} numberOfLines={1}>{corner}</Text> : null}
    </View>
    <Text style={styles.tileTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{title}</Text>
  </MotionPressable>;
}

/**
 * Who the player is: class and level, trophies, and their own corner of the
 * app. Home owns the XP bar and the streak; Progress owns lessons and worlds.
 */
export default function ProfileScreen({ onStats, onAccount, onInterests, onGuide, onSaved }: Props) {
  const { email } = useLearningSession();
  const learning = useLearningDataSnapshot();
  const avatar = usePlayerAvatar(learning.userId);
  const { profile, ready: profileReady } = useKnowledgeProfile();
  const { savedLessonIds, isSavedLessonsLoaded } = useSavedLessons();
  const daily = useDailyChallengePreferences();
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const [viewportHeight, setViewportHeight] = useState(0);
  const availableHeight = availableScreenHeight(viewportHeight, windowHeight);
  const { dense, roomy, scroll } = profileLayout(availableHeight, fontScale);
  const identity = learning.userId ? email ?? "Συνδεδεμένος παίκτης" : "Παίζεις ως επισκέπτης";
  const saved = isSavedLessonsLoaded && savedLessonIds.length
    ? countLabel(savedLessonIds.length, "μάθημα", "μαθήματα") : undefined;
  const topics = daily.isLoading ? undefined : countLabel(daily.preferences.topicIds.length, "θέμα", "θέματα");
  // Spare height goes between sections, capped, never into padding.
  const gap = <View pointerEvents="none" style={[styles.gap, (dense || scroll) && styles.gapDense]} />;

  const content = <>
    <SyncStatus quiet />
    <MotionView entranceDelay={0} style={styles.header}>
      <View style={styles.headerCopy}>
        <Text accessibilityRole="header" style={styles.title}>Το προφίλ σου</Text>
        <Text testID="profile-identity-caption" style={styles.caption} numberOfLines={1}>{identity}</Text>
      </View>
      <MotionPressable testID="profile-settings" pressScale={0.94} accessibilityRole="button"
        accessibilityLabel="Λογαριασμός και ρυθμίσεις" onPress={onAccount}
        hitSlop={4} style={({ pressed }) => [styles.settings, pressed && styles.settingsPressed]}>
        <SettingsMark size={22} />
      </MotionPressable>
    </MotionView>
    {gap}
    <MotionView entranceDelay={60} testID="profile-identity" style={styles.hero}>
      {/* box-none: the portrait is the button that opens the character picker. */}
      <MotionSettle delay={140} pointerEvents="box-none">
        <PlayerCollection mode="character" trophies={profile.trophies} ready={profileReady && avatar.ready}
          level={profile.level} characterSize={dense ? 96 : roomy ? 140 : 116}
          variant={avatar.variant} onChooseVariant={avatar.choose} saving={avatar.saving} error={avatar.error} />
      </MotionSettle>
      <View style={styles.heroCopy}>
        <Text style={[styles.playerTitle, dense && styles.playerTitleDense]} testID="player-title" numberOfLines={1}
          adjustsFontSizeToFit minimumFontScale={0.8}>{profileReady ? playerTitle(profile.level) : "Ο παίκτης"}</Text>
        <Text testID="profile-level" style={styles.levelLabel}>{profileReady
          ? "Επίπεδο " + profile.level + " · " + profile.totalXP.toLocaleString("el-GR") + " XP" : "—"}</Text>
        <ProfileClassPath level={profile.level} ready={profileReady} />
      </View>
    </MotionView>
    {gap}
    <MotionView entranceDelay={120}>
      <PlayerCollection trophies={profile.trophies} ready={profileReady} level={profile.level} dense={dense} />
    </MotionView>
    {gap}
    <View testID="profile-links" style={styles.space}>
      <MotionView entranceDelay={180} style={styles.sectionHeading}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Ο χώρος σου</Text>
        <View accessible={false} pointerEvents="none" style={styles.sectionRule} />
      </MotionView>
      <View style={styles.grid}>
        <SpaceTile testID="profile-activity-link" title="Δραστηριότητα" icon="activity"
          delay={220} dense={dense} onPress={onStats} />
        <SpaceTile testID="profile-saved-link" title="Αποθηκευμένα" icon="saved" corner={saved}
          delay={270} dense={dense} onPress={onSaved} />
        <SpaceTile testID="profile-interests-link" title="Ενδιαφέροντα" icon="interests" corner={topics}
          delay={320} dense={dense} onPress={onInterests} />
        <SpaceTile testID="profile-guide-link" title="Οδηγός" icon="guide"
          delay={370} dense={dense} onPress={onGuide} />
      </View>
    </View>
  </>;

  return <View style={styles.screen} testID="profile-screen"
    onLayout={event => {
      const next = event.nativeEvent.layout.height;
      if (next > 0) setViewportHeight(old => stableLayoutHeight(old, next));
    }}>
    <AppBackground />
    {scroll ? <ScrollView testID="profile-scroll" style={styles.fill} showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content, dense && styles.contentDense]}>
      {content}
    </ScrollView> : <View testID="profile-fixed-dashboard" style={[styles.fill, styles.content, dense && styles.contentDense]}>
      {content}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, width: "100%", maxWidth: 720,
    alignSelf: "center", backgroundColor: "#0D1827", overflow: "hidden" },
  fill: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18 },
  contentDense: { paddingTop: 8, paddingBottom: 14 },
  gap: { flexGrow: 1, minHeight: 16, maxHeight: 40 },
  gapDense: { flexGrow: 0, minHeight: 14, maxHeight: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerCopy: { flex: 1, minWidth: 0, gap: 1 },
  title: { color: colors.text, fontSize: 24, lineHeight: 30, fontWeight: "900" },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  // Matches the size and frame of Home's avatar button.
  settings: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#6A618C", backgroundColor: "#1C2136" },
  settingsPressed: { backgroundColor: "#2D304A" },
  hero: { flexDirection: "row", alignItems: "center", gap: 14 },
  heroCopy: { flex: 1, minWidth: 0, gap: 4 },
  playerTitle: { color: colors.text, fontSize: 23, lineHeight: 29, fontWeight: "900" },
  playerTitleDense: { fontSize: 21, lineHeight: 27 },
  levelLabel: { color: colors.accentLight, fontSize: 13, lineHeight: 19, fontWeight: "800",
    fontVariant: ["tabular-nums"], marginBottom: 4 },
  space: { gap: 10 },
  sectionHeading: { flexDirection: "row", alignItems: "center", gap: 12 },
  sectionTitle: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  sectionRule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexGrow: 1, flexBasis: "45%", minWidth: 0, borderRadius: 16, borderWidth: 1, padding: 12, gap: 8,
    backgroundColor: "#1A2033", borderColor: "#343A55" },
  tileDense: { padding: 10, gap: 6 },
  tilePressed: { opacity: 0.85 },
  tileTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 6 },
  tileCorner: { flexShrink: 1, color: colors.accentLight, fontSize: 12, lineHeight: 17, fontWeight: "800" },
  tileTitle: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: "800" },
});
