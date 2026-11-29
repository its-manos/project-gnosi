/**
 * Decorative dotted route that links the Home world nodes in one row.
 * Static SVG, drawn once per width; it never takes touches or focus.
 */
import { memo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

type Props = { count: number; height: number; centerY: number };

/** A gentle wave through the centre of each equal-width column. */
export function worldRoutePath(width: number, count: number, centerY: number, wave = 14): string {
  if (width <= 0 || count < 2) return "";
  const column = width / count;
  let d = "M" + (column / 2).toFixed(1) + " " + centerY;
  for (let index = 1; index < count; index++) {
    const from = column * (index - 0.5);
    const to = column * (index + 0.5);
    const lift = index % 2 === 1 ? -wave : wave;
    d += " Q" + ((from + to) / 2).toFixed(1) + " " + (centerY + lift) + " " + to.toFixed(1) + " " + centerY;
  }
  return d;
}

function HomeWorldRoute({ count, height, centerY }: Props) {
  const [width, setWidth] = useState(0);
  const d = worldRoutePath(width, count, centerY);
  return <View testID="home-world-route" pointerEvents="none" accessible={false}
    importantForAccessibility="no-hide-descendants" style={[styles.route, { height }]}
    onLayout={event => {
      const next = Math.round(event.nativeEvent.layout.width);
      setWidth(current => current === next ? current : next);
    }}>
    {d ? <Svg width={width} height={height} accessible={false} pointerEvents="none">
      <Path d={d} fill="none" stroke="#B1A5FF" strokeOpacity={0.38} strokeWidth={1.5}
        strokeDasharray="2 6" strokeLinecap="round" />
    </Svg> : null}
  </View>;
}

export default memo(HomeWorldRoute);

const styles = StyleSheet.create({
  route: { position: "absolute", top: 0, left: 0, right: 0 },
});
