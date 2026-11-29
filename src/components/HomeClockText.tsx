/** Small Home texts that depend on the Athens clock; each owns its own timer. */
import { Text, type TextProps } from "react-native";
import { useAthensTime } from "../hooks/useAthensTime";
import { homeGreeting, nextDailyLabel } from "../utils/homeGreeting";

export function HomeGreeting({ level, ...props }: TextProps & { level: number | null }) {
  const { hour } = useAthensTime();
  return <Text {...props}>{homeGreeting(hour, level)}</Text>;
}

export function NextDailyCountdown(props: TextProps) {
  const { hour, minute } = useAthensTime();
  return <Text {...props}>{nextDailyLabel(hour, minute)}</Text>;
}
