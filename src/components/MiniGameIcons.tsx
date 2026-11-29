import { Image } from "expo-image";

export type MiniGameIconId = "hangman" | "friends";

// Faceted mini-game artwork, drawn to the category icon spec (192px WebP,
// 176px subject, transparent). Sources: assets/mini-game-icons/source/.
const artwork: Record<MiniGameIconId, number> = {
  hangman: require("../../assets/mini-game-icons/faceted/hangman.webp"),
  friends: require("../../assets/mini-game-icons/faceted/friends.webp"),
};

/** Decorative: the tile that holds it owns the label and the tap. */
export default function MiniGameIcon({ game, size = 42 }: { game: MiniGameIconId; size?: number }) {
  return <Image testID={"mini-game-icon-" + game} source={artwork[game]} contentFit="contain" transition={0}
    cachePolicy="memory" accessible={false} pointerEvents="none" style={{ width: size, height: size }} />;
}
