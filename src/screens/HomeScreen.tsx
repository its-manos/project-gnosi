import PlayerCharacter from "../components/PlayerCharacter";
import { usePlayerAvatar } from "../hooks/usePlayerAvatar";
import { homeDashboardLayout } from "../utils/homeDashboardLayout";
import { availableScreenHeight } from "../utils/screenLayout";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle } from "react-native-svg";
import type { Category, Lesson, Subcategory } from "../data/lessons";
import { DAILY_CHALLENGE_SIZE } from "../data/questions";
import { REWARD_RULES } from "../gamification/rules";
import { useKnowledgeProfile } from "../hooks/useKnowledgeProfile";
import { useAthensDate } from "../hooks/useAthensDate";
import { useDailySnapshot, useLearningSession } from "../state/LearningSession";
import { getCategoryWorldIcon } from "../components/worldIcons/categoryIconMap";
import { dailyHistory } from "../utils/dailySyncDocument";
import { calculateDailyChallengeProgress } from "../utils/progressStats";
import { colors } from "../theme";
import { MotionBarFill, MotionCounter, MotionPressable, MotionShimmer, MotionView, MotionXpCircle } from "../components/HomeMotion";
import HomeAtlasBackground from "../components/HomeAtlasBackground";
import HomeLessonBackdrop from "../components/HomeLessonBackdrop";
import HomeStreakBadge from "../components/HomeStreakBadge";
import { HomeGreeting, NextDailyCountdown } from "../components/HomeClockText";

type Props = {
  categories: Category[];
  subcategories: Subcategory[];
  featuredLesson: Lesson | null;
  progressLoaded: boolean;
  inProgressLesson: Lesson | null;
  inProgressAnsweredCount: number;
  inProgressQuestionCount: number;
  onResumeLesson: (lessonId: string) => void;
  onOpenCategory: (categoryId: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onStartDailyChallenge: () => void;
  onOpenQuickQuiz: () => void;
  onOpenHangman: () => void;
  onOpenPvp: () => void;
  quickQuizInProgress?: boolean;
  onOpenProfile?: () => void;
  /** Titles of the topics the Quick Quiz draws from, in preference order. */
  quickQuizTopics?: readonly string[];
  /** Completed and total reading lessons for each world, keyed by category ID. */
  worldProgress?: Readonly<Record<string, { completed: number; total: number }>>;
};

// Most XP a daily quiz can award: every answer correct, completion and perfect bonus.
const DAILY_MAX_XP = DAILY_CHALLENGE_SIZE * REWARD_RULES.dailyCorrect + REWARD_RULES.daily + REWARD_RULES.perfectDaily;

/** "Πολιτισμός και 4 ακόμη": the first topic, then how many more. A bare
 * "+4" read like XP next to the cards' XP labels. */
function topicSummary(topics: readonly string[]) {
  return topics.length > 1 ? topics[0] + " και " + (topics.length - 1) + " ακόμη" : topics[0] ?? "";
}

function readingTimeLabel(minutes: number) {
  return minutes === 1 ? "1 λεπτό ανάγνωσης" : minutes + " λεπτά ανάγνωσης";
}

export default function HomeScreen({
  categories, subcategories, featuredLesson, progressLoaded,
  inProgressLesson, inProgressAnsweredCount, inProgressQuestionCount,
  onResumeLesson, onOpenCategory, onOpenLesson, onStartDailyChallenge,
  onOpenQuickQuiz, onOpenHangman, onOpenPvp, quickQuizInProgress, onOpenProfile, worldProgress, quickQuizTopics,
}: Props) {
  const { profile, ready: profileReady } = useKnowledgeProfile();
  const daily = useDailySnapshot();
  const { store } = useLearningSession();
  const avatar = usePlayerAvatar(store.userId);
  const { width, height, fontScale } = useWindowDimensions();
  // Development-only A/B switch for isolating Android native SVG paint from
  // its four twinkles + ambient glow. Release builds always use the full atlas.
  const atlasDebugMode = __DEV__ ? process.env.EXPO_PUBLIC_GNOSI_HOME_ATLAS_MODE : undefined;
  // The available Home viewport excludes the top safe area and bottom tabs.
  // Window height alone made some iPhones use the spacious layout and scroll
  // by a few points after the lesson breadcrumb was added.
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const availableHeight = availableScreenHeight(viewportHeight, height);
  const layout = homeDashboardLayout(availableHeight, width, fontScale ?? 1);
  const compact = layout.density >= 1;
  const tight = layout.density >= 2;
  const worldIconSize = layout.iconSize;
  const worldPlatformSize = layout.platformSize;
  // Each world is a free-standing node: artwork inside a progress ring, with
  // a count pill on the ring and the short name below. Nothing links the
  // nodes, because worlds are independent and never unlock one another.
  // Four share one row; large text uses two columns.
  const worldRing = worldPlatformSize + 8;
  // Artwork stays inside the ring's inner circle instead of spilling over it.
  const worldArtSize = Math.round(worldIconSize * 0.8);
  const worldColumns = layout.naturalText ? 2 : 4;
  const fitDashboard = availableHeight >= 620 && !layout.naturalText;
  const canScroll = viewportHeight > 0 && contentHeight > viewportHeight + 1;
  const today = useAthensDate();
  // This existing metric counts completed daily quizzes, not app logins.
  // A separate login streak requires account-scoped, synchronised visit records.
  const quizStreak = useMemo(
    () => calculateDailyChallengeProgress(dailyHistory(daily.doc), today).currentStreak,
    [daily.doc, today],
  );
  const todayRecord = daily.doc.days[today]?.record;
  const todayCompleted = todayRecord?.completed === true;
  // The daily quiz stores one answer per completed question, including wrong
  // answers and the current question before the Next button is pressed.
  const dailyAnsweredCount = todayRecord ? Object.keys(todayRecord.answers).length : 0;
  const dailySegments = Array.from({ length: DAILY_CHALLENGE_SIZE }, (_, index) =>
    daily.ready && index < dailyAnsweredCount);
  const dailyProgress = daily.ready
    ? String(dailyAnsweredCount) + "/" + String(DAILY_CHALLENGE_SIZE)
    : "—/" + String(DAILY_CHALLENGE_SIZE);
  const fraction = profileReady ? Math.max(0, Math.min(1, profile.earned / Math.max(1, profile.required))) : 0;
  const nextLevelXP = profileReady ? Math.max(0, profile.required - profile.earned) : null;
  const ringLength = 2 * Math.PI * 21;
  const hero = inProgressLesson ?? (progressLoaded ? featuredLesson : null);
  const heroIsResume = Boolean(inProgressLesson);
  const heroCategory = categories.find(category => category.id === hero?.categoryId);
  const heroSubcategory = subcategories.find(subcategory =>
    subcategory.id === hero?.subcategoryId && subcategory.categoryId === hero?.categoryId);
  const heroLocation = [heroCategory?.title, heroSubcategory?.title].filter(Boolean).join(" · ");
  const progress = inProgressQuestionCount > 0
    ? Math.max(0, Math.min(100, inProgressAnsweredCount / inProgressQuestionCount * 100))
    : 0;

  const startHero = () => {
    if (inProgressLesson) onResumeLesson(inProgressLesson.id);
    else if (hero) onOpenLesson(hero.id);
    else if (categories[0]) onOpenCategory(categories[0].id);
  };

  return (
    <View testID="home-atlas-screen" style={styles.screen}>
      {atlasDebugMode === "off" ? null
        : <HomeAtlasBackground showAmbientMotion={atlasDebugMode !== "static"} />}
      <ScrollView testID="home-game-dashboard" style={styles.viewport}
      contentContainerStyle={[styles.content, tight && styles.tightContent]}
      scrollEnabled={canScroll} bounces={false} alwaysBounceVertical={false}
      overScrollMode="never" showsVerticalScrollIndicator={false}
      onLayout={event => {
        const nextHeight = event.nativeEvent.layout.height;
        if (Math.abs(viewportHeight - nextHeight) >= 1) {
          setViewportHeight(nextHeight);
        }
      }}
      onContentSizeChange={(_width, nextHeight) => {
        setContentHeight(previous => Math.abs(previous - nextHeight) < 1 ? previous : nextHeight);
      }}>
      <MotionView entranceDelay={0} style={styles.topBar}>
        <View style={styles.brand}>
          <Text style={styles.logo}>ΓΝΩΣΗ</Text>
          <HomeGreeting testID="home-greeting" level={profileReady ? profile.level : null}
            style={styles.greeting} numberOfLines={1} />
          <View style={styles.xpRow}>
            <View testID="home-xp-bar" style={styles.xpTrack} accessible={false} pointerEvents="none">
              <MotionBarFill testID="home-xp-fill" progress={fraction} style={styles.xpFill} />
            </View>
            <Text testID="home-next-level" style={styles.nextLevel} numberOfLines={1}>
              {nextLevelXP === null ? "Φόρτωση προόδου…" : nextLevelXP + " XP ως το επίπεδο " + (profile.level + 1)}
            </Text>
          </View>
        </View>
        <View style={styles.headerStats}>
          <HomeStreakBadge streak={daily.ready ? quizStreak : null} onPress={onStartDailyChallenge} />
          {onOpenProfile ? <MotionPressable entranceDelay={0} testID="home-level-profile" style={styles.levelBadge}
            onPress={onOpenProfile} accessibilityRole="button"
            accessibilityLabel={profileReady ? "Το προφίλ μου. Επίπεδο " + profile.level + ". " + profile.earned + " από " + profile.required + " XP για το επόμενο επίπεδο." : "Το προφίλ μου. Φόρτωση επιπέδου."}>
            <Svg width={50} height={50} viewBox="0 0 50 50" style={styles.levelRing} accessible={false} pointerEvents="none">
              <Circle cx={25} cy={25} r={21} fill="none" stroke={colors.borderStrong} strokeWidth={3.5} />
              {fraction > 0 ? <MotionXpCircle progress={fraction} circumference={ringLength} testID="home-xp-ring" cx={25} cy={25} r={21}
                fill="none" stroke={colors.accentLight} strokeWidth={3.5} strokeLinecap="round"
                strokeDasharray={String(ringLength * fraction) + " " + String(ringLength)}
                rotation={-90} origin="25, 25" /> : null}
            </Svg>
            <View pointerEvents="none" style={styles.levelCenter}>
              <View style={styles.portraitFrame}>{profileReady && avatar.ready ? <PlayerCharacter level={profile.level} variant={avatar.variant} size={38} /> : null}</View>
            </View>
            <View pointerEvents="none" style={styles.levelPill}>
              <Text testID="home-level" style={styles.levelNumber} numberOfLines={1}
                adjustsFontSizeToFit>{profileReady ? profile.level : "—"}</Text>
            </View>
          </MotionPressable> : null}
        </View>
      </MotionView>

      <MotionPressable entranceDelay={60} testID="home-primary-action" style={({ pressed }) => [styles.hero, compact && styles.compactHero, tight && styles.tightHero, { minHeight: layout.heroHeight }, pressed && styles.pressed]}
        onPress={startHero} disabled={!progressLoaded}
        accessibilityRole="button"
        accessibilityState={{ disabled: !progressLoaded }}
        accessibilityLabel={hero
          ? (heroIsResume ? "Συνέχισε το μάθημα " : "Ξεκίνα το μάθημα ") + hero.title
            + (heroLocation ? ". " + heroLocation : "")
            + (heroIsResume && inProgressQuestionCount > 0
              ? ". " + inProgressAnsweredCount + " από " + inProgressQuestionCount + " ερωτήσεις" : "")
            + (!heroIsResume && hero.readingMinutes > 0 ? ". " + readingTimeLabel(hero.readingMinutes) : "")
            + ". " + REWARD_RULES.lesson + " XP με την ολοκλήρωση"
          : "Εξερεύνησε τους κόσμους γνώσης"}>
        <HomeLessonBackdrop subcategoryId={heroSubcategory?.id} categoryId={hero?.categoryId} scale={fitDashboard && compact ? 0.8 : 1} />
        <View style={[styles.heroCopy, compact && styles.compactHeroGroup, tight && styles.tightHeroGroup]}>
          <View style={[styles.heroIntro, { paddingRight: fitDashboard ? 88 : 112 }]}>
            <View style={styles.heroStatus}>
              <Text style={styles.eyebrow}>{heroIsResume ? "ΣΥΝΕΧΙΣΕ" : "ΕΠΟΜΕΝΟ ΜΑΘΗΜΑ"}</Text>
              {heroIsResume && inProgressQuestionCount > 0 ? <Text testID="home-lesson-progress"
                style={styles.heroCount}>
                {inProgressAnsweredCount + "/" + inProgressQuestionCount + " ερωτήσεις"}
              </Text> : null}
            </View>
            {heroLocation ? <Text testID="home-hero-location" numberOfLines={fitDashboard ? 1 : undefined} style={styles.heroLocation}>
              {heroLocation}</Text> : null}
          </View>
          <Text numberOfLines={fitDashboard ? 2 : undefined} adjustsFontSizeToFit={fitDashboard} minimumFontScale={0.85}
            style={[styles.heroTitle, tight && styles.tightHeroTitle]}>
            {hero?.title ?? "Ανακάλυψε έναν νέο κόσμο"}
          </Text>
        </View>
        <View style={[styles.heroFooter, compact && styles.compactHeroGroup, tight && styles.tightHeroGroup]}>
          {/* Progress (when resuming) and the lesson's XP share one quiet line above the button. */}
          {hero ? <View style={styles.heroMeta}>
            {heroIsResume && inProgressQuestionCount > 0 ?
              <View style={styles.track}>
                <MotionBarFill testID="home-lesson-track" progress={progress / 100} style={styles.trackFill}>
                  <View pointerEvents="none" style={styles.trackSheen} />
                </MotionBarFill>
              </View>
              : <Text testID="home-lesson-time" style={[styles.heroCount, styles.heroMetaSpacer]}>
                {hero.readingMinutes > 0 ? hero.readingMinutes + "′ ανάγνωση" : ""}</Text>}
            <Text testID="home-lesson-xp" style={styles.heroXp}>{"+" + REWARD_RULES.lesson + " XP"}</Text>
          </View> : null}
          <View style={styles.heroButton}>
            <MotionShimmer />
            <Text style={styles.heroButtonLabel}>{heroIsResume ? "Συνέχισε το μάθημα" : hero ? "Ξεκίνα το μάθημα" : "Εξερεύνησε"}</Text>
            <Text style={styles.heroButtonLabel}>→</Text>
          </View>
        </View>
      </MotionPressable>

      <MotionView entranceDelay={130} style={{ ...styles.actions, minHeight: layout.quizHeight }}>
        <MotionPressable testID="home-daily-quiz" style={({ pressed }) => [styles.actionCard, styles.quizCard, compact && styles.compactActionCard, tight && styles.tightActionCard, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={daily.ready
            ? "Καθημερινό κουίζ, " + dailyAnsweredCount + " από " + DAILY_CHALLENGE_SIZE + " απαντημένες ερωτήσεις"
              + (todayCompleted ? "" : ". Έως " + DAILY_MAX_XP + " XP")
            : "Καθημερινό κουίζ, φόρτωση προόδου"}
          onPress={onStartDailyChallenge}>
          <View pointerEvents="none" accessible={false} style={[styles.actionHalo, styles.quizHalo]} />
          <View style={styles.quizTop}>
            <Text style={styles.actionIcon}>✦</Text>
            {todayCompleted
              ? <Text testID="home-daily-done" accessible={false} style={styles.quizAnswered}>✓</Text>
              : <Text testID="home-daily-reward" accessible={false} style={styles.dailyReward}
                numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{"έως +" + DAILY_MAX_XP + " XP"}</Text>}
          </View>
          <View style={[styles.actionLabels, tight && styles.tightActionLabels]}>
            <Text style={styles.actionTitle}>Καθημερινό Κουίζ</Text>
            {daily.ready && todayCompleted
              ? <NextDailyCountdown testID="home-daily-next" style={styles.actionMeta} numberOfLines={1} />
              : <MotionCounter progressKey={today + "-" + dailyProgress} testID="home-daily-answered" style={styles.actionMeta}
                numberOfLines={1}>{!daily.ready ? "Φόρτωση…"
                  : dailyAnsweredCount > 0 ? "Συνέχισε · " + dailyProgress
                  : quizStreak > 0 ? "Κράτα το σερί σου" : "Ξεκίνα σερί σήμερα"}</MotionCounter>}
          </View>
          <View style={styles.dailySegments} pointerEvents="none" accessible={false}>
            {dailySegments.map((filled, index) => <View key={index}
              testID={filled ? "home-daily-segment-filled" : "home-daily-segment-empty"}
              style={[styles.dailySegment, filled && styles.dailySegmentFilled]} />)}
          </View>
        </MotionPressable>
        <MotionPressable testID="home-quick-quiz" style={({ pressed }) => [styles.actionCard, styles.quickQuizCard, compact && styles.compactActionCard, tight && styles.tightActionCard, pressed && styles.pressed]}
          accessibilityRole="button" accessibilityLabel={quickQuizInProgress ? "Συνέχισε το γρήγορο κουίζ" : "Γρήγορο κουίζ, 5 ερωτήσεις"
            + (quickQuizTopics?.length ? ". Με έμφαση σε: " + quickQuizTopics.join(", ") : "")}
          onPress={onOpenQuickQuiz}>
          <View pointerEvents="none" accessible={false} style={[styles.actionHalo, styles.quickQuizHalo]} />
          <View style={styles.quizTop}>
            <Text style={[styles.actionIcon, styles.quickQuizIcon]}>ϟ</Text>
            <Text accessible={false} style={styles.quickQuizCue} numberOfLines={1}>{quickQuizInProgress ? "σε εξέλιξη" : "5 ερωτήσεις"}</Text>
          </View>
          <View style={[styles.actionLabels, tight && styles.tightActionLabels]}>
            <Text style={styles.actionTitle}>Γρήγορο Κουίζ</Text>
            <Text testID="home-quick-topics" style={styles.actionMeta} numberOfLines={1}>
              {quickQuizInProgress ? "Συνέχισε τον γύρο" : quickQuizTopics?.length ? topicSummary(quickQuizTopics) : "Από όλα τα θέματα"}
            </Text>
          </View>
        </MotionPressable>
      </MotionView>

      <MotionView entranceDelay={200} testID="home-exploration" style={[styles.worlds]}>
        <View style={styles.sectionRow}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, tight && styles.tightSectionTitle]}>Κόσμοι γνώσης</Text>
          <View accessible={false} pointerEvents="none" style={styles.sectionRule} />
        </View>
        <View style={styles.categoryGrid}>
          {categories.map(category => {
            const WorldIllustration = getCategoryWorldIcon(category.id);
            const isCurrentWorld = heroIsResume && category.id === hero?.categoryId;
            const worldCount = progressLoaded ? worldProgress?.[category.id] : undefined;
            // An untouched world shows only its ring: "0/30" read like a failing score.
            const showCount = Boolean(worldCount && worldCount.total > 0 && worldCount.completed > 0);
            const worldComplete = Boolean(showCount && worldCount && worldCount.completed >= worldCount.total);
            const ringRadius = worldRing / 2 - 2;
            const ringLength = 2 * Math.PI * ringRadius;
            const ringFraction = showCount && worldCount ? Math.min(1, worldCount.completed / worldCount.total) : 0;
            return (
              <MotionPressable key={category.id} testID={"home-category-" + category.id}
                accessibilityRole="button" accessibilityLabel={"Άνοιξε τη θεματική " + category.title
                  + (showCount && worldCount ? ". " + worldCount.completed + " από " + worldCount.total + " μαθήματα ολοκληρωμένα" : "")}
                accessibilityHint={isCurrentWorld ? "Εδώ βρίσκεται το μάθημα που συνεχίζεις" : undefined}
                onPress={() => onOpenCategory(category.id)} pressScale={0.9}
                style={({ pressed }) => [styles.category, { width: (100 / worldColumns) + "%" }, pressed && styles.pressed]}>
                <View style={[styles.worldNode, { width: worldRing, height: worldRing }]} accessible={false} pointerEvents="none">
                  {isCurrentWorld ? <View testID={"home-world-glow-" + category.id} style={[styles.worldGlow,
                    { width: worldRing + 14, height: worldRing + 14, borderRadius: (worldRing + 14) / 2 }]} /> : null}
                  <View style={[styles.worldDisc, isCurrentWorld && styles.currentWorldDisc,
                    { width: worldRing, height: worldRing, borderRadius: worldRing / 2 }]} />
                  <Svg width={worldRing} height={worldRing} style={styles.worldRing} accessible={false} pointerEvents="none">
                    <Circle cx={worldRing / 2} cy={worldRing / 2} r={ringRadius} fill="none"
                      stroke={isCurrentWorld ? "#7568A0" : "#3B3956"} strokeWidth={3} />
                    {ringFraction > 0 ? <Circle testID={"home-world-ring-" + category.id} cx={worldRing / 2} cy={worldRing / 2} r={ringRadius}
                      fill="none" stroke={colors.accentLight} strokeWidth={3} strokeLinecap="round"
                      strokeDasharray={String(ringLength * ringFraction) + " " + String(ringLength)}
                      rotation={-90} origin={worldRing / 2 + ", " + worldRing / 2} /> : null}
                  </Svg>
                  <View style={[styles.categoryPlatform, { width: worldPlatformSize, height: worldPlatformSize }]}>
                    {WorldIllustration
                      ? <WorldIllustration size={worldArtSize} displayScale={1.18} />
                      : <Text style={styles.categoryEmoji}>{category.emoji}</Text>}
                  </View>
                  {showCount && worldCount ? <View style={styles.worldCountRow}>
                    <View style={[styles.worldCountPill, worldComplete && styles.worldCountPillComplete]}>
                      <Text testID={"home-world-progress-" + category.id} accessible={false}
                        style={[styles.worldCount, worldComplete && styles.worldCountComplete]}>
                        {(worldComplete ? "✓ " : "") + worldCount.completed + "/" + worldCount.total}
                      </Text>
                    </View>
                  </View> : null}
                </View>
                <Text numberOfLines={2} style={[styles.categoryLabel, isCurrentWorld && styles.currentCategoryLabel]}>
                  {category.shortTitle ?? category.title}
                </Text>
              </MotionPressable>
            );
          })}
        </View>
      </MotionView>
      <MotionView entranceDelay={260} testID="home-minigames-section" style={[styles.miniGames, compact && styles.compactMiniGames, tight && styles.tightMiniGames]}>
        <View style={styles.sectionRow}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, tight && styles.tightSectionTitle]}>Μίνι παιχνίδια</Text>
          <View accessible={false} pointerEvents="none" style={styles.sectionRule} />
        </View>
        <View style={styles.miniGamesRow}>
          <MotionPressable testID="home-hangman" style={[styles.hangmanCard, styles.miniGameTile, fitDashboard && styles.fittedHangman]}
            onPress={onOpenHangman} accessibilityRole="button" accessibilityLabel="Παίξε Κρεμάλα">
            <View accessible={false} style={styles.hangmanIcon}><Text style={styles.hangmanGlyph}>Α_Ω</Text></View>
            <View style={styles.hangmanCopy}>
              <Text style={styles.hangmanTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Κρεμάλα</Text>
              <Text style={styles.hangmanMeta} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Βρες τη λέξη</Text>
            </View>
          </MotionPressable>
          <MotionPressable testID="home-pvp" style={[styles.hangmanCard, styles.miniGameTile, styles.friendsCard, fitDashboard && styles.fittedHangman]}
            onPress={onOpenPvp} accessibilityRole="button" accessibilityLabel="Παίξε κουίζ με φίλους, 2 έως 4 παίκτες">
            <View accessible={false} style={styles.friendsIcon}><Text style={styles.friendsGlyph}>2–4</Text></View>
            <View style={styles.hangmanCopy}>
              <Text style={styles.hangmanTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Με φίλους</Text>
              <Text style={styles.hangmanMeta} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Ιδιωτικό κουίζ</Text>
            </View>
          </MotionPressable>
        </View>
      </MotionView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  miniGamesRow: { flexDirection: "row", gap: 10 },
  miniGameTile: { flex: 1, minWidth: 0, paddingHorizontal: 10, gap: 8 },
  friendsIcon: { minWidth: 35, minHeight: 38, borderRadius: 11, backgroundColor: "#353052", alignItems: "center", justifyContent: "center" },
  friendsGlyph: { color: colors.accentLight, fontSize: 14, fontWeight: "800" },
  friendsCard: { borderColor: "#5A4F7A", backgroundColor: "#24223A" },
  screen: { flex: 1, overflow: "hidden", backgroundColor: "#101827" },
  viewport: { flex: 1 },
  // Cards keep bounded natural minimums; spare screen height is shared out
  // between the sections rather than left as a gap above the tab bar or
  // turned into card padding. Real text overflow stays scrollable.
  content: { width: "100%", maxWidth: 620, alignSelf: "center", paddingHorizontal: 16,
    paddingTop: 4, paddingBottom: 18, gap: 8, flexGrow: 1, justifyContent: "space-between" },
  // Compact screens reduce spacing; tight screens also use smaller artwork.
  tightContent: { gap: 5, paddingTop: 4, paddingBottom: 10 },
  fittedHangman: { minHeight: 54, paddingVertical: 6 },
  compactHero: { padding: 14, gap: 8 },
  tightHero: { padding: 10, gap: 4 },
  heroCopy: { gap: 12 },
  heroFooter: { gap: 10 },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 10 },
  heroMetaSpacer: { flex: 1 },
  compactHeroGroup: { gap: 8 },
  tightHeroGroup: { gap: 4 },
  tightHeroTitle: { fontSize: 18, lineHeight: 23 },
  compactActionCard: { minHeight: 90, padding: 10, gap: 4 },
  tightActionCard: { minHeight: 80, padding: 8, gap: 2 },
  tightSectionTitle: { fontSize: 16, lineHeight: 20 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 62 },
  brand: { flex: 1, minWidth: 0, gap: 1, paddingRight: 10 },
  logo: { color: colors.accentLight, fontSize: 19, lineHeight: 25, fontWeight: "900", letterSpacing: 2.4 },
  nextLevel: { flexShrink: 1, color: colors.textMuted, fontSize: 11, lineHeight: 15 },
  greeting: { color: colors.textBody, fontSize: 13, lineHeight: 17, fontWeight: "700" },
  xpRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 2 },
  xpTrack: { width: 64, height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden" },
  xpFill: { height: "100%", borderRadius: 3, backgroundColor: colors.accentLight },

  headerStats: { flexDirection: "row", alignItems: "center", gap: 8 },
  levelBadge: { width: 50, height: 50 },
  levelRing: { position: "absolute", top: 0, left: 0 },
  levelCenter: { width: 50, height: 50, alignItems: "center", justifyContent: "center" },
  portraitFrame: { width: 38, height: 38, borderRadius: 19, overflow: "hidden" },
  levelPill: { position: "absolute", right: -2, bottom: -2, minWidth: 18, height: 18, paddingHorizontal: 3, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: colors.accentSurface, borderWidth: 1, borderColor: colors.accentLight },
  levelNumber: { color: colors.text, fontSize: 10, lineHeight: 13, fontWeight: "900" },
  hero: { padding: 18, borderRadius: 20, borderWidth: 1, borderColor: "#595375",
    overflow: "hidden", backgroundColor: "#1B2434", gap: 10,
    justifyContent: "center" },
  heroIntro: { gap: 3 },
  heroStatus: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 2 },
  eyebrow: { color: colors.accentLight, fontSize: 11, lineHeight: 15, fontWeight: "900", letterSpacing: 0.7 },
  heroCount: { color: colors.textMuted, fontSize: 11, lineHeight: 16, flexShrink: 1 },
  heroXp: { color: colors.accentLight, fontSize: 11, lineHeight: 16, fontWeight: "800", fontVariant: ["tabular-nums"] },
  heroTitle: { color: colors.text, fontSize: 21, lineHeight: 28, fontWeight: "700" },
  heroLocation: { color: "#D1C9EB", fontSize: 12, lineHeight: 17,
    fontWeight: "700" },
  track: { flex: 1, height: 5, borderRadius: 4, backgroundColor: colors.border, overflow: "hidden" },
  trackFill: { height: "100%", borderRadius: 4, backgroundColor: colors.accentLight },
  trackSheen: { position: "absolute", top: 0, left: 0, right: 0, height: 1,
    backgroundColor: "#F3EDFF", opacity: 0.47 },
  heroButton: { flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 9, backgroundColor: colors.accent, borderRadius: 12, minHeight: 44, marginTop: 2, overflow: "hidden" },
  heroButtonLabel: { color: "#111421", fontSize: 14, fontWeight: "900" },
  actions: { flexDirection: "row", gap: 10 },
  actionCard: { flex: 1, borderRadius: 16, borderWidth: 1, minHeight: 96,
    padding: 12, justifyContent: "center", gap: 10, overflow: "hidden" },
  actionLabels: { gap: 4 },
  tightActionLabels: { gap: 2 },
  quizCard: { backgroundColor: "#201D30", borderColor: "#514463" },
  actionHalo: { position: "absolute", width: 88, height: 88, borderRadius: 44, right: -37, top: -44 },
  quizHalo: { backgroundColor: "rgba(177,165,255,0.07)" },
  quickQuizHalo: { backgroundColor: "rgba(108,224,182,0.06)" },
  // Full-width segment bar under the caption: one segment per question.
  dailySegments: { flexDirection: "row", gap: 3 },
  dailySegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#4A405D" },
  dailySegmentFilled: { backgroundColor: colors.accentLight },
  quizTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  quizAnswered: { color: colors.accentLight, fontSize: 18, lineHeight: 26,
    fontWeight: "900", letterSpacing: -0.6, fontVariant: ["tabular-nums"] },
  quickQuizCard: { backgroundColor: "#192B2A", borderColor: "#395D54" },
  actionIcon: { color: colors.accentLight, fontSize: 23, lineHeight: 26 },
  quickQuizCue: { flexShrink: 1, marginLeft: 8, color: "#6CE0B6", fontSize: 12, lineHeight: 26, fontWeight: "800" },
  dailyReward: { flexShrink: 1, color: colors.accentLight, fontSize: 12, lineHeight: 26, fontWeight: "800" },
  quickQuizIcon: { color: "#6CE0B6" },
  actionTitle: { color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: "800" },
  actionMeta: { color: colors.textMuted, fontSize: 11, lineHeight: 15 },
  worlds: { gap: 4, paddingTop: 0 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  sectionRule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
  sectionTitle: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: "800" },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: 8 },
  // No card chrome: each world is a ringed node sitting on the Atlas.
  category: { minHeight: 44, alignItems: "center", gap: 6, paddingHorizontal: 2 },
  worldNode: { alignItems: "center", justifyContent: "center" },
  // A soft disc behind the artwork gives each world its own ground on the Atlas.
  worldGlow: { position: "absolute", backgroundColor: "rgba(177,165,255,0.16)" },
  worldDisc: { position: "absolute", top: 0, left: 0, backgroundColor: "#151C2E" },
  currentWorldDisc: { backgroundColor: "#282641" },
  worldRing: { position: "absolute", top: 0, left: 0 },
  currentCategoryLabel: { color: "#D4C8FF" },
  worldCountRow: { position: "absolute", left: 0, right: 0, bottom: -7, alignItems: "center" },
  worldCountPill: { minWidth: 26, height: 16, paddingHorizontal: 5, borderRadius: 8, alignItems: "center",
    justifyContent: "center", backgroundColor: "#1E2338", borderWidth: 1, borderColor: "#46435D" },
  worldCountPillComplete: { backgroundColor: colors.accentSurface, borderColor: colors.accentLight },
  worldCount: { color: colors.textBody, fontSize: 10, lineHeight: 13, fontWeight: "800",
    fontVariant: ["tabular-nums"] },
  worldCountComplete: { color: colors.text },
  categoryPlatform: { alignItems: "center", justifyContent: "center" },
  categoryEmoji: { fontSize: 23, lineHeight: 29 },
  categoryLabel: { color: colors.textBody, fontSize: 12, lineHeight: 15, fontWeight: "700", textAlign: "center",
    marginTop: 4 },
  miniGames: { gap: 6 },
  compactMiniGames: { gap: 4 },
  tightMiniGames: { gap: 3 },
  hangmanCard: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 66,
    borderRadius: 16, borderWidth: 1, borderColor: "#6D5947", backgroundColor: "#292536",
    paddingHorizontal: 14, paddingVertical: 10, overflow: "hidden" },
  hangmanIcon: { minWidth: 40, minHeight: 38, borderRadius: 11, backgroundColor: "#3A3041", alignItems: "center", justifyContent: "center" },
  hangmanGlyph: { color: "#E1BF88", fontSize: 16, fontWeight: "800" },
  hangmanCopy: { flex: 1, minWidth: 0, gap: 2 },
  hangmanTitle: { color: colors.text, fontSize: 15, lineHeight: 21, fontWeight: "800" },
  hangmanMeta: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },
  pressed: { opacity: 0.76 },
});
