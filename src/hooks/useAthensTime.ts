import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { athensTime } from "../utils/homeGreeting";

/**
 * Athens hour and minute, refreshed once a minute and when the app returns
 * to the foreground. Use it in small leaf components so a clock tick never
 * re-renders a whole screen.
 */
export function useAthensTime() {
  const [time, setTime] = useState(() => athensTime());
  useEffect(() => {
    const refresh = () => setTime(previous => {
      const next = athensTime();
      return next.hour === previous.hour && next.minute === previous.minute ? previous : next;
    });
    const subscription = AppState.addEventListener("change", state => { if (state === "active") refresh(); });
    const timer = setInterval(refresh, 60_000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, []);
  return time;
}
