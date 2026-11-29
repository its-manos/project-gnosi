import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { Image as ExpoImage } from "expo-image";
import type { ImageResizeMode, StyleProp, ViewStyle } from "react-native";
import ResilientImage, { ImageStatusPlaceholder } from "./ResilientImage";
import { remoteImageCandidates } from "../utils/commonsImage";
import { bundledLessonImages } from "../data/bundledLessonImages";
import { astronomyRemoteImageUrls } from "../data/astronomyRemoteImages";
import { commonsFilename, isCommonsFilePath, resolveCommonsThumbnail } from "../utils/commonsImageResolver";
import { colors } from "../theme";

type Props = {
  uri?: string | null;
  style?: StyleProp<ViewStyle>;
  resizeMode?: ImageResizeMode;
  accessibilityLabel?: string;
  fallbackLabel?: string;
  loadingLabel?: string;
  onDimensions?: (size: { width: number; height: number }) => void;
};
type Resolution = { uri: string; url: string | null; failed: boolean };
type LoadState = { url: string; status: "loading" | "loaded" | "error"; usingFallback?: boolean };

/**
 * Android Wikimedia thumbnails and direct Astronomy images use Expo Image.
 * Fresco's native Image returned HTTP 403 for a Wikimedia CDN URL that
 * Expo Image loaded on-device.
 */
function ExpoRemoteImage({ url, fallbackUrl, fallbackToNative, ...props }: Props & {
  url: string;
  fallbackUrl?: string;
  fallbackToNative?: boolean;
}) {
  const [lastLoad, setLastLoad] = useState<LoadState>({ url, status: "loading" });
  const current = lastLoad.url === url ? lastLoad : undefined;
  const status = current?.status ?? "loading";
  const usingFallback = current?.usingFallback ?? false;
  const requestUrl = usingFallback && fallbackUrl ? fallbackUrl : url;
  // Preserve application identification for direct and redirected Wikimedia requests.
  const headers = props.uri ? remoteImageCandidates(props.uri)[0]?.headers : undefined;

  if (status === "error" && fallbackToNative) return <ResilientImage {...props} />;

  return <View style={[styles.frame, props.style]}>
    <ExpoImage
      key={requestUrl}
      source={{ uri: requestUrl, ...(headers ? { headers } : {}) }}
      contentFit={props.resizeMode === "contain" ? "contain" : props.resizeMode === "stretch" ? "fill" : "cover"}
      cachePolicy="memory-disk"
      style={styles.image}
      accessible={Boolean(props.accessibilityLabel)}
      accessibilityLabel={props.accessibilityLabel}
      onLoad={event => {
        setLastLoad({ url, status: "loaded", usingFallback });
        const { width, height } = event.source;
        if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
          props.onDimensions?.({ width, height });
        }
      }}
      onError={event => {
        if (!usingFallback && fallbackUrl && fallbackUrl !== url) {
          setLastLoad({ url, status: "loading", usingFallback: true });
          return;
        }
        console.warn(`[ΓΝΩΣΗ] Expo Image failed to load: ${requestUrl}`, event.error);
        setLastLoad({ url, status: "error", usingFallback });
      }}
    />
    {status === "loading" ? <View pointerEvents="none" style={styles.loadingBadge}
      accessible accessibilityLabel={props.loadingLabel ?? "Φόρτωση εικόνας…"}>
      <ActivityIndicator color={colors.accentLight} size="small" />
    </View> : null}
    {status === "error" ? <ImageStatusPlaceholder status="error" label={props.fallbackLabel}
      style={StyleSheet.absoluteFill} /> : null}
  </View>;
}

/** Route verified Astronomy images directly and resolve other Commons thumbnails on Android. */
export default function ResolvedCommonsImage(props: Props) {
  const uri = props.uri?.trim() ?? "";
  const bundled = bundledLessonImages[uri];
  const astronomyUrl = bundled ? undefined : astronomyRemoteImageUrls[uri];
  const resolve = !bundled && !astronomyUrl && Platform.OS === "android" && isCommonsFilePath(uri);
  const [resolution, setResolution] = useState<Resolution | null>(null);

  useEffect(() => {
    if (!resolve) return;
    let active = true;
    resolveCommonsThumbnail(uri).then(url => {
      if (active) setResolution({ uri, url, failed: false });
    }).catch(error => {
      if (active) {
        console.warn(`[ΓΝΩΣΗ] Wikimedia thumbnail resolution failed: ${commonsFilename(uri) ?? uri}`, String(error));
        setResolution({ uri, url: null, failed: true });
      }
    });
    return () => { active = false; };
  }, [uri, resolve]);

  if (astronomyUrl) {
    const fallbackUrl = astronomyUrl !== uri ? remoteImageCandidates(uri)[0]?.uri : undefined;
    return <ExpoRemoteImage key={uri} {...props} url={astronomyUrl} fallbackUrl={fallbackUrl}
      fallbackToNative={astronomyUrl === uri} />;
  }
  if (!resolve) return <ResilientImage {...props} />;
  if (resolution?.uri === uri) {
    if (resolution.failed || !resolution.url) {
      // Don't re-request the known-failing Commons redirect URLs after an API failure.
      return <ResilientImage {...props} uri={null} />;
    }
    return <ExpoRemoteImage {...props} url={resolution.url} />;
  }
  // Reserved frame prevents jumps in article scroll position while metadata loads.
  return <View style={[styles.placeholder, props.style]} accessible accessibilityRole="image"
    accessibilityLabel={props.loadingLabel ?? "Φόρτωση εικόνας…"}>
    <ActivityIndicator color={colors.accentLight} size="small" />
  </View>;
}

const styles = StyleSheet.create({
  frame: { position: "relative", overflow: "hidden", backgroundColor: colors.surfaceSoft },
  image: { width: "100%", height: "100%" },
  loadingBadge: { position: "absolute", top: 9, right: 9, width: 30, height: 30,
    borderRadius: 15, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(11, 13, 21, 0.78)" },
  placeholder: { alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSoft },
});
