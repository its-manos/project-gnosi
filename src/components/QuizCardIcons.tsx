/** Small faceted marks for Home's quiz cards, matching the faceted artwork's flat planes. */
import Svg, { Polygon } from "react-native-svg";

type Props = { size?: number };

/** Daily quiz: a four-point star split into light and shaded facets, over a solid base (no seams). */
export function DailyQuizMark({ size = 26 }: Props) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} pointerEvents="none">
    <Polygon points="12,1 14.6,9.4 23,12 14.6,14.6 12,23 9.4,14.6 1,12 9.4,9.4" fill="#9E91EC" />
    <Polygon points="12,1 14.6,9.4 12,12" fill="#D6CEFF" />
    <Polygon points="12,1 9.4,9.4 12,12" fill="#B1A5FF" />
    <Polygon points="23,12 14.6,9.4 12,12" fill="#B1A5FF" />
    <Polygon points="23,12 14.6,14.6 12,12" fill="#8C7DD3" />
    <Polygon points="12,23 14.6,14.6 12,12" fill="#7465BE" />
    <Polygon points="12,23 9.4,14.6 12,12" fill="#8C7DD3" />
    <Polygon points="1,12 9.4,14.6 12,12" fill="#9E91EC" />
    <Polygon points="1,12 9.4,9.4 12,12" fill="#C3B8F4" />
  </Svg>;
}

/**
 * Quick quiz: a lightning bolt. The whole silhouette is painted first and the
 * facets are layered on top, so no hairline seam can open between them.
 */
export function QuickQuizMark({ size = 26 }: Props) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} pointerEvents="none">
    <Polygon points="14,1 4,14 11,14 10,23 20,9.5 13,9.5" fill="#6CE0B6" />
    <Polygon points="14,1 4,14 11,14 13,9.5" fill="#9CF0CF" />
    <Polygon points="20,9.5 10,23 14.6,13" fill="#3FB58D" />
  </Svg>;
}

/**
 * Mistake review: a faceted octagonal ring that turns back on itself, with a
 * head at its end. Solid C-shaped base first, facets and head on top.
 */
export function ReviewMark({ size = 26 }: Props) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} pointerEvents="none">
    <Polygon points="21.4,8.1 21.4,15.9 15.9,21.4 8.1,21.4 2.6,15.9 2.6,8.1 8.1,2.6 15.9,2.6 14.3,6.5 9.7,6.5 6.5,9.7 6.5,14.3 9.7,17.5 14.3,17.5 17.5,14.3 17.5,9.7" fill="#9E91EC" />
    <Polygon points="21.4,15.9 15.9,21.4 14.3,17.5 17.5,14.3" fill="#7465BE" />
    <Polygon points="15.9,21.4 8.1,21.4 9.7,17.5 14.3,17.5" fill="#8C7DD3" />
    <Polygon points="2.6,15.9 2.6,8.1 6.5,9.7 6.5,14.3" fill="#B1A5FF" />
    <Polygon points="2.6,8.1 8.1,2.6 9.7,6.5 6.5,9.7" fill="#D6CEFF" />
    <Polygon points="8.1,2.6 15.9,2.6 14.3,6.5 9.7,6.5" fill="#C3B8F4" />
    <Polygon points="23.5,7.3 15.9,10.4 17.7,4.0" fill="#E9E4FF" />
    <Polygon points="23.5,7.3 19.7,8.8 17.7,4.0" fill="#C3B8F4" />
  </Svg>;
}
