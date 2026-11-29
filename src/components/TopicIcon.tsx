import { Image } from "expo-image";
import { getCategoryWorldIcon } from "./worldIcons/categoryIconMap";

// The two topics with no knowledge world of their own, drawn to the category
// icon spec (192px WebP, 176px subject, transparent). Sources: assets/topic-icons/source/.
const ownArtwork: Record<string, number> = {
  sports: require("../../assets/topic-icons/faceted/sports.webp"),
  everyday: require("../../assets/topic-icons/faceted/everyday.webp"),
};

/**
 * A daily-quiz topic as faceted artwork: the world's illustration where the
 * topic is also a knowledge world, otherwise its own. Decorative: the tile
 * that holds it owns the label and the tap.
 */
export default function TopicIcon({ topicId, size = 40 }: { topicId: string; size?: number }) {
  const World = getCategoryWorldIcon(topicId);
  if (World) return <World size={size} displayScale={1.18} />;
  const source = ownArtwork[topicId];
  if (!source) return null;
  return <Image testID={"topic-icon-" + topicId} source={source} contentFit="contain" transition={0}
    cachePolicy="memory" accessible={false} pointerEvents="none"
    style={{ width: size, height: size, transform: [{ scale: 1.18 }] }} />;
}
