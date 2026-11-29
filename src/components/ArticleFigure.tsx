import ZoomableLessonImage from "./ZoomableLessonImage";
import ExpandableImageCaption from "./ExpandableImageCaption";
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { InlineArticleImage } from "../data/articleMedia";
import ResolvedCommonsImage from "./ResolvedCommonsImage";
import { reading } from "../theme";

type Props = { figure: InlineArticleImage; compact?: boolean };

export default function ArticleFigure({ figure, compact = false }: Props) {
  const background = figure.backgroundColor ? { backgroundColor: figure.backgroundColor } : undefined;
  return (
    <View style={styles.container}>
      <ZoomableLessonImage image={{
        uri: figure.url, caption: figure.caption, credit: figure.credit, creditUrl: figure.creditUrl,
        backgroundColor: figure.backgroundColor,
      }}>
      <View style={[styles.imageFrame, background]}>
        {/* Commons FilePath URLs request raster thumbnails even for .svg originals.
            The source filename is not the format of the redirected response. */}
          <ResolvedCommonsImage
            uri={figure.url}
            style={compact ? [styles.image, styles.compactImage] : styles.image}
            resizeMode="contain"
            accessibilityLabel={figure.caption}
            fallbackLabel="Η εικόνα δεν είναι διαθέσιμη"
            loadingLabel="Φόρτωση εικόνας…"
          />
      </View>

      </ZoomableLessonImage>

      <ExpandableImageCaption caption={figure.caption} />
      <Pressable
        style={styles.creditControl}
        accessibilityRole="link"
        accessibilityLabel={`Άνοιγμα πηγής εικόνας: ${figure.credit}`}
        onPress={() => void Linking.openURL(figure.creditUrl).catch(() => {})}
      >
        <Text style={styles.credit}>Εικόνα: {figure.credit} ↗</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 2, marginBottom: 20 },
  imageFrame: {
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: reading.surface,
    borderWidth: 1,
    borderColor: reading.border,
  },
  // Reserve the space before remote images load to avoid changing scroll positions.
  // Contain preserves the whole photo/diagram, even when its source is portrait.
  image: { width: "100%", aspectRatio: 4 / 3, minHeight: 210, maxHeight: 340 },
  compactImage: { aspectRatio: 16 / 10, minHeight: 140, maxHeight: 220 },
  creditControl: { minHeight: 44, justifyContent: "center" },
  credit: {
    color: reading.accent,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
});
