import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { REWARD_RULES } from "../gamification/rules";
import { hasReward } from "../gamification/rewards";
import { useAthensDate } from "../hooks/useAthensDate";
import { useMistakesModel } from "../hooks/useMistakesModel";
import { useLearningDataSnapshot } from "../state/LearningSession";
import { MotionPressable, MotionShimmer } from "./HomeMotion";
import { ReviewMark } from "./QuizCardIcons";
import { colors } from "../theme";

type Props = {
  onReview: () => void;
  onOpenMistakes: () => void;
  dense?: boolean;
};

export function mistakesLabel(count: number) {
  return count === 1 ? "1 λάθος" : count + " λάθη";
}

function Chevron() {
  return <Svg width={14} height={14} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
    <Path d="M6 3.5 10.5 8 6 12.5" stroke={colors.accentLight} strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Svg>;
}

/**
 * Mistakes are the one thing on Progress that asks for action. A card appears
 * only when a review is waiting or under way; otherwise a quiet line remains.
 */
export default function ProgressReview({ onReview, onOpenMistakes, dense = false }: Props) {
  const { model, ready } = useMistakesModel();
  const learning = useLearningDataSnapshot();
  const today = useAthensDate();
  const session = learning.mistakeSession?.quiz;
  const active = !!(session && !session.completed);
  const pending = model.pending.length;
  const corrected = model.revised;

  const heading = <View style={styles.headingRow}>
    <Text accessibilityRole="header" style={styles.heading}>Επανάληψη</Text>
    <View accessible={false} pointerEvents="none" style={styles.rule} />
  </View>;

  if (!ready) return <View testID="progress-review" style={styles.section}>
    {heading}
    <Text style={styles.quiet}>Φόρτωση επανάληψης…</Text>
  </View>;

  if (active || pending > 0) {
    const left = active && session ? session.questions.filter(q => !session.answers[q.id]).length : 0;
    const title = active ? "Συνέχισε την επανάληψη"
      : pending === 1 ? "1 λάθος σε περιμένει" : pending + " λάθη σε περιμένουν";
    const caption = active
      ? (left === 1 ? "Απομένει 1 ερώτηση." : left > 1 ? "Απομένουν " + left + " ερωτήσεις." : "Η επανάληψή σου έχει αποθηκευτεί.")
      : "Ξαναδοκιμάζεις τις ερωτήσεις που έχασες. Μία σωστή απάντηση διορθώνει το λάθος.";
    // The daily review bonus, shown only while today's is still available.
    const bonus = !hasReward(learning.rewards ?? {}, "review:" + today);
    // The card's eyebrow names the section, so it needs no heading above.
    return <View testID="progress-review" style={styles.section}>
      <View testID="progress-review-due" style={[styles.card, dense && styles.cardDense]}>
        <View style={styles.eyebrowRow}>
          <ReviewMark size={dense ? 20 : 22} />
          <Text style={styles.eyebrow}>ΕΠΑΝΑΛΗΨΗ ΛΑΘΩΝ</Text>
          {bonus ? <Text testID="progress-review-xp" style={styles.xp}>{"+" + REWARD_RULES.review + " XP"}</Text> : null}
        </View>
        <Text style={[styles.title, dense && styles.titleDense]} numberOfLines={1}>{title}</Text>
        <Text testID="progress-review-caption" style={styles.caption} numberOfLines={2}>{caption}</Text>
        <View style={styles.actions}>
          <MotionPressable testID="progress-review-start" pressScale={0.97}
            accessibilityRole="button" accessibilityLabel={active ? "Συνέχεια επανάληψης" : "Ξεκίνα την επανάληψη"}
            onPress={onReview} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
            <MotionShimmer />
            <Text style={styles.buttonLabel}>{active ? "Συνέχεια" : "Ξεκίνα"}</Text>
          </MotionPressable>
          <Pressable testID="progress-review-all" accessibilityRole="button"
            accessibilityLabel="Δες όλα τα λάθη σου" onPress={onOpenMistakes}
            style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}>
            <Text style={styles.linkText}>Όλα τα λάθη</Text>
            <Chevron />
          </Pressable>
        </View>
      </View>
    </View>;
  }

  if (model.total > 0) return <View testID="progress-review" style={styles.section}>
    {heading}
    <Pressable testID="progress-review-all" accessibilityRole="button"
      accessibilityLabel={"Κανένα λάθος σε αναμονή. Έχεις διορθώσει " + mistakesLabel(corrected) + ". Δες τα λάθη σου"}
      onPress={onOpenMistakes} style={({ pressed }) => [styles.quietRow, pressed && styles.linkPressed]}>
      <View style={styles.quietCopy}>
        <Text style={styles.quietTitle}>Κανένα λάθος σε αναμονή</Text>
        <Text style={styles.quiet}>Έχεις διορθώσει {mistakesLabel(corrected)}.</Text>
      </View>
      <Chevron />
    </Pressable>
  </View>;

  return <View testID="progress-review" style={styles.section}>
    {heading}
    <Text testID="progress-review-empty" style={styles.quiet}>
      Όσες ερωτήσεις απαντήσεις λάθος θα έρχονται εδώ για επανάληψη.
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  heading: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
  eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 2 },
  eyebrow: { flex: 1, color: colors.accentLight, fontSize: 11, lineHeight: 15, fontWeight: "900", letterSpacing: 0.7 },
  xp: { color: colors.accentLight, fontSize: 11, lineHeight: 16, fontWeight: "800", fontVariant: ["tabular-nums"] },
  card: { padding: 14, gap: 4, borderRadius: 18, borderWidth: 1, borderColor: "#595375", backgroundColor: "#22213A" },
  cardDense: { padding: 12 },
  title: { color: colors.text, fontSize: 17, lineHeight: 23, fontWeight: "800" },
  titleDense: { fontSize: 16, lineHeight: 22 },
  caption: { color: colors.textBody, fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 },
  button: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.accent, overflow: "hidden" },
  buttonPressed: { opacity: 0.9 },
  buttonLabel: { color: "#111421", fontSize: 14, fontWeight: "900" },
  link: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 4 },
  linkPressed: { opacity: 0.7 },
  linkText: { color: colors.accentLight, fontSize: 13, fontWeight: "800" },
  quietRow: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10 },
  quietCopy: { flex: 1, gap: 2 },
  quietTitle: { color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: "800" },
  quiet: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
});
