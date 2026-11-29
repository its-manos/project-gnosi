/**
 * Faceted marks for the settings list, in the language of Profile's marks
 * (ProfileMarks.tsx): flat polygons in the Midnight Atlas palette, the full
 * silhouette first and facets on top. Decorative: the row carries the label.
 */
import Svg, { Polygon } from "react-native-svg";

export type SettingsMarkName = "account" | "experience" | "privacy" | "sync" | "dev";

export function SettingsRowMark({ name, size = 26 }: { name: SettingsMarkName; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 32 32" accessible={false} pointerEvents="none">
    {name === "account" ? <>
      {/* A bust: lavender shoulders under an ivory head. */}
      <Polygon points="5,29 7,21 12,18 20,18 25,21 27,29" fill="#7A6FCC" />
      <Polygon points="5,29 7,21 12,18 16,22 16,29" fill="#A89BFF" />
      <Polygon points="16,3 22,6 23,12 20,16 12,16 9,12 10,6" fill="#D9C7A0" />
      <Polygon points="16,3 10,6 9,12 12,16 16,16" fill="#F3E6C4" />
    </> : name === "experience" ? <>
      {/* A speaker with two teal sound waves. */}
      <Polygon points="4,12 10,12 17,6 17,26 10,20 4,20" fill="#6A5FB3" />
      <Polygon points="4,12 10,12 17,6 17,16 4,16" fill="#A89BFF" />
      <Polygon points="20,12 22,11 23,16 22,21 20,20 21,16" fill="#7CB8BA" />
      <Polygon points="24,8 26,7 28,16 26,25 24,24 26,16" fill="#477A80" />
      <Polygon points="24,8 26,7 28,16 26,16" fill="#B4E0DC" />
    </> : name === "privacy" ? <>
      {/* A brass shield with a light half. */}
      <Polygon points="16,3 27,7 26,17 16,29 6,17 5,7" fill="#94733A" />
      <Polygon points="16,3 16,29 6,17 5,7" fill="#D9B46A" />
      <Polygon points="16,3 27,7 16,10 5,7" fill="#F2D9A3" />
      <Polygon points="16,13 21,15 16,23 11,15" fill="#1A1F33" />
    </> : name === "sync" ? <>
      {/* Two arrows chasing each other: progress kept in step. */}
      <Polygon points="5,14 9,6 17,4 22,6 20,10 16,9 11,11 9,15" fill="#7CB8BA" />
      <Polygon points="19,3 26,7 20,12" fill="#B4E0DC" />
      <Polygon points="27,18 23,26 15,28 10,26 12,22 16,23 21,21 23,17" fill="#7A6FCC" />
      <Polygon points="13,29 6,25 12,20" fill="#A89BFF" />
    </> : <>
      {/* A wrench for the development tools. */}
      <Polygon points="20,3 26,4 22,8 24,10 28,6 29,12 24,15 19,14 9,27 5,23 18,13 17,8" fill="#8E81DD" />
      <Polygon points="20,3 26,4 22,8 17,8" fill="#C9BEFF" />
      <Polygon points="5,23 18,13 19,14 9,27" fill="#6A5FB3" />
    </>}
  </Svg>;
}
