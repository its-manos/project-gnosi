/** Home greeting that depends on the Athens clock; it owns its own timer. */
import { Text, type TextProps } from "react-native";
import { useAthensTime } from "../hooks/useAthensTime";
import { homeGreeting } from "../utils/homeGreeting";

export function HomeGreeting({ level, ...props }: TextProps & { level: number | null }) {
  const { hour } = useAthensTime();
  return <Text {...props}>{homeGreeting(hour, level)}</Text>;
}
