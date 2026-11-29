/**
 * Profile's small faceted marks, drawn as flat polygons in the Midnight Atlas
 * palette (docs/visual-identity.md): a full silhouette first, facets on top,
 * so abutting facets never leave hairline seams. All are decorative; the
 * pressable or text around them carries the accessible label.
 */
import Svg, { ClipPath, Defs, G, Path, Polygon } from "react-native-svg";
import type { TrophyFamily } from "../gamification/trophies";

type Tone = { light: string; base: string; dark: string };

/** Tier I to V: lavender, teal, brass, pale brass, ivory. */
export const medalTones: readonly Tone[] = [
  { light: "#D4CCFF", base: "#A89BFF", dark: "#6A5FB3" },
  { light: "#B4E0DC", base: "#7CB8BA", dark: "#477A80" },
  { light: "#F2D9A3", base: "#D9B46A", dark: "#94733A" },
  { light: "#FFF2D6", base: "#EAD8AB", dark: "#AE9764" },
  { light: "#FFFFFF", base: "#F3F0E8", dark: "#AFA9C2" },
];

const NAVY = "#1A1F33";
const FRAME = "#4D5372";

// Pointy-top hexagon around (24, 24): outer rim and inner face.
const OUTER = [[24, 3], [42.2, 13.5], [42.2, 34.5], [24, 45], [5.8, 34.5], [5.8, 13.5]];
const INNER = [[24, 9.5], [36.6, 16.8], [36.6, 31.2], [24, 38.5], [11.4, 31.2], [11.4, 16.8]];
const pts = (list: number[][]) => list.map(p => p.join(",")).join(" ");

const emblems: Record<TrophyFamily, string[]> = {
  // Open book: the cover, with light pages on top.
  lessons: ["12,19.5 24,22 36,19.5 36,32 24,34.5 12,32"],
  // Four-point compass star.
  worlds: ["24,12.5 27,21 35.5,24 27,27 24,35.5 21,27 12.5,24 21,21"],
  // A calendar page with two rings.
  daily: ["14.5,17.5 33.5,17.5 33.5,32.5 14.5,32.5", "18,14 21,14 21,19 18,19", "27,14 30,14 30,19 27,19"],
  // Flame.
  streak: ["24,12 30.5,21 31,27.5 27,33 21,33 17,27.5 18,21.5 21.5,24.5"],
  // An eye: "Δεύτερη ματιά".
  revision: ["12.5,24 18.5,18 29.5,18 35.5,24 29.5,30 18.5,30"],
  // A letter tile.
  hangman: ["16,16 32,16 32,32 16,32"],
};
// Inner details, painted over the navy emblem in the medal's base tone,
// or its light tone for the book's pages.
const emblemDetails: Partial<Record<TrophyFamily, { points: string[]; light?: boolean }>> = {
  lessons: { points: ["13.8,18.2 23,20.3 23,31.6 13.8,29.6", "25,20.3 34.2,18.2 34.2,29.6 25,31.6"], light: true },
  daily: { points: ["14.5,22 33.5,22 33.5,23.8 14.5,23.8"] },
  revision: { points: ["24,20.5 27.5,24 24,27.5 20.5,24"] },
  hangman: { points: ["24,17.8 29.6,30 26.9,30 24,23.3 21.1,30 18.4,30"] },
};

/**
 * One trophy family as a faceted hexagonal medal, in the tone of its highest
 * earned tier. A family with no tier yet shows its frame only.
 */
export function TrophyMedal({ family, tier, size = 48 }: { family: TrophyFamily; tier: number; size?: number }) {
  const earned = tier > 0;
  const tone = medalTones[Math.max(0, Math.min(4, tier - 1))];
  const rim = (i: number) => pts([OUTER[i], OUTER[(i + 1) % 6], INNER[(i + 1) % 6], INNER[i]]);
  return <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false} pointerEvents="none">
    {earned ? <>
      <Polygon points={pts(OUTER)} fill={tone.base} />
      {/* Light from the top left: two light rims, two mid, two dark. */}
      <Polygon points={rim(5)} fill={tone.light} />
      <Polygon points={rim(0)} fill={tone.light} fillOpacity={0.7} />
      <Polygon points={rim(1)} fill={tone.base} />
      <Polygon points={rim(2)} fill={tone.dark} />
      <Polygon points={rim(3)} fill={tone.dark} fillOpacity={0.8} />
      <Polygon points={rim(4)} fill={tone.base} />
      <Polygon points={pts([INNER[5], INNER[0], INNER[3], INNER[4]])} fill={tone.light} fillOpacity={0.28} />
      <G>{emblems[family].map(p => <Polygon key={p} points={p} fill={NAVY} />)}</G>
      {emblemDetails[family]?.points.map(p => <Polygon key={p} points={p}
        fill={emblemDetails[family]?.light ? tone.light : tone.base} />)}
    </> : <>
      <Polygon points={pts(OUTER)} fill="#171C2D" stroke={FRAME} strokeWidth={1.4} strokeLinejoin="round" />
      <G opacity={0.75}>{emblems[family].map(p => <Polygon key={p} points={p} fill={FRAME} />)}</G>
      {emblemDetails[family] && !emblemDetails[family]?.light
        ? emblemDetails[family]?.points.map(p => <Polygon key={p} points={p} fill="#171C2D" />) : null}
    </>}
  </Svg>;
}

/** A player class on the class path: earlier classes brass, the current one
 * lavender and larger, later ones a frame only. */
export function ClassMark({ state, size = 14 }: { state: "earned" | "current" | "later"; size?: number }) {
  const d = "M8 0.8 15.2 8 8 15.2 0.8 8Z";
  return <Svg width={size} height={size} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
    {state === "later" ? <Path d={d} fill="#171C2D" stroke={FRAME} strokeWidth={1.3} strokeLinejoin="round" /> : <>
      <Path d={d} fill={state === "current" ? "#A89BFF" : "#D9B46A"} />
      <Polygon points="8,0.8 0.8,8 8,8" fill={state === "current" ? "#D4CCFF" : "#F2D9A3"} />
      <Polygon points="8,8 15.2,8 8,15.2" fill={state === "current" ? "#6A5FB3" : "#94733A"} />
    </>}
  </Svg>;
}

function gearPath() {
  // Eight teeth; evenodd leaves the axle open.
  const p: string[] = [];
  for (let i = 0; i < 16; i += 1) {
    const r = i % 2 === 0 ? 10.4 : 7.8;
    for (const offset of [-0.17, 0.17]) {
      const a = (i / 16) * Math.PI * 2 + offset;
      p.push((12 + r * Math.cos(a)).toFixed(2) + " " + (12 + r * Math.sin(a)).toFixed(2));
    }
  }
  return "M" + p.join(" L") + "Z M12 8.6 A3.4 3.4 0 1 0 12.01 8.6Z";
}
const GEAR = gearPath();

/** The settings gear for Profile's header button. */
export function SettingsMark({ size = 22 }: { size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} pointerEvents="none">
    <Defs><ClipPath id="gear-light"><Polygon points="0,0 24,0 0,24" /></ClipPath></Defs>
    <Path d={GEAR} fill="#8E81DD" fillRule="evenodd" />
    <Path d={GEAR} fill="#C9BEFF" fillRule="evenodd" clipPath="url(#gear-light)" />
  </Svg>;
}

export type SpaceMarkName = "activity" | "saved" | "interests" | "guide";

/** Icons for "Ο χώρος σου". */
export function SpaceMark({ name, size = 30 }: { name: SpaceMarkName; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 32 32" accessible={false} pointerEvents="none">
    {name === "activity" ? <>
      {/* Three faceted columns. */}
      <Polygon points="4,19 12,19 12,28 4,28" fill="#477A80" />
      <Polygon points="4,19 8,17 12,19 8,21" fill="#B4E0DC" />
      <Polygon points="4,19 8,21 8,28 4,28" fill="#7CB8BA" />
      <Polygon points="12,11 20,11 20,28 12,28" fill="#6A5FB3" />
      <Polygon points="12,11 16,9 20,11 16,13" fill="#D4CCFF" />
      <Polygon points="12,11 16,13 16,28 12,28" fill="#A89BFF" />
      <Polygon points="20,15 28,15 28,28 20,28" fill="#94733A" />
      <Polygon points="20,15 24,13 28,15 24,17" fill="#F2D9A3" />
      <Polygon points="20,15 24,17 24,28 20,28" fill="#D9B46A" />
    </> : name === "saved" ? <>
      {/* Bookmark ribbon. */}
      <Polygon points="8,4 24,4 24,28 16,22 8,28" fill="#7A6FCC" />
      <Polygon points="8,4 16,4 16,22 8,28" fill="#A89BFF" />
      <Polygon points="8,4 24,4 22,7.5 10,7.5" fill="#D4CCFF" />
    </> : name === "interests" ? <>
      {/* Faceted four-point star. */}
      <Polygon points="16,3 19.5,12.5 29,16 19.5,19.5 16,29 12.5,19.5 3,16 12.5,12.5" fill="#5E9A9C" />
      <Polygon points="16,3 16,16 12.5,12.5" fill="#B4E0DC" />
      <Polygon points="3,16 12.5,12.5 16,16" fill="#9BCFCB" />
      <Polygon points="16,3 19.5,12.5 16,16" fill="#7CB8BA" />
      <Polygon points="16,29 12.5,19.5 16,16" fill="#7CB8BA" />
      <Polygon points="29,16 19.5,19.5 16,16" fill="#477A80" />
    </> : <>
      {/* Folded map with a brass pin. */}
      <Polygon points="4,8 12,5 20,8 28,5 28,25 20,28 12,25 4,28" fill="#CDBB8D" />
      <Polygon points="4,8 12,5 12,25 4,28" fill="#F3E6C4" />
      <Polygon points="20,8 28,5 28,25 20,28" fill="#EAD8AB" />
      <Polygon points="16,10.5 19,14.5 16,20 13,14.5" fill="#94733A" />
      <Polygon points="16,10.5 19,14.5 16,14.5" fill="#D9B46A" />
    </>}
  </Svg>;
}
