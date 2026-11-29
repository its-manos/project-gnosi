/** Completed daily-quiz streak; deliberately not a progress ring or login count. */
import { Pressable, StyleSheet, Text } from "react-native";
import Svg, { Path } from "react-native-svg";
import { colors } from "../theme";
import { MotionFlame } from "./HomeMotion";

type Props = { streak: number | null; onPress?: () => void };

export default function HomeStreakBadge({ streak, onPress }: Props) {
  // No active streak (or still loading): a dimmed flame alone invites; a bright
  // "0" scolds. A live streak flickers and shows its day count.
  const inactive = !streak;
  // The streak belongs to the daily quiz, so tapping the flame opens it.
  return <Pressable testID="home-quiz-streak" style={[styles.badge, inactive && styles.inactive]} accessible
    onPress={onPress} disabled={!onPress} hitSlop={10}
    accessibilityRole={onPress ? "button" : undefined}
    accessibilityHint={onPress ? "Ανοίγει το καθημερινό κουίζ" : undefined}
    accessibilityLabel={streak === null ? "Φόρτωση σερί καθημερινού κουίζ"
      : String(streak) + " συνεχόμενες ημέρες ολοκληρωμένου καθημερινού κουίζ"}>
    <MotionFlame lit={!inactive}>
      <Svg width={20} height={24} viewBox="0 0 24 28" accessible={false} pointerEvents="none">
        <Path d="M13 2C15 8 21 10 21 17a9 9 0 0 1-18 0c0-4 2-7 5-10 0 4 1 5 2 6 3-3 4-7 3-11Z"
          fill="#E6B87B" />
        <Path d="M12 15c1 3 4 4 4 7a4 4 0 0 1-8 0c0-3 2-5 4-7Z" fill="#FFE6B8" />
      </Svg>
    </MotionFlame>
    {streak === 0 ? null : <Text testID="home-streak-count" style={[styles.count, inactive && styles.inactiveCount]}
      numberOfLines={1} adjustsFontSizeToFit>{streak === null ? "—" : streak}</Text>}
  </Pressable>;
}
const styles = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 3 },
  inactive: { opacity: 0.45 },
  inactiveCount: { color: colors.textMuted },
  count: { color: "#E6B87B", fontSize: 18, lineHeight: 24, fontWeight: "800", fontVariant: ["tabular-nums"] },
});
