import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Category, Lesson, Subcategory } from "../data/lessons";
import IslandAtlasMap from "../components/IslandAtlasMap";
import CategoryWorldAtlasBackground from "../components/CategoryWorldAtlasBackground";
import { getCategoryWorldIcon } from "../components/worldIcons/categoryIconMap";
import { MotionIcon, MotionPressable, MotionView } from "../components/HomeMotion";
import AtlasContinueCard, { atlasContinueStyles } from "../components/AtlasContinueCard";
import { AtlasContinueAccent, AtlasContinueArrow, AtlasProgressFill } from "../components/CategoryAtlasMotion";
import { colors } from "../theme";
import { getAtlasCategoryProgress, getAtlasRegionProgress } from "../utils/categoryAtlas";

type Props = {
  category: Category;
  subcategories: readonly Subcategory[];
  lessons: readonly Lesson[];
  completedLessonIds: string[];
  inProgressLessonIds: string[];
  progressLoaded: boolean;
  onBack: () => void;
  onOpenSubcategory: (subcategoryId: string, categoryId: string) => void;
};

// The atlas is free exploration: this choice affects only the shortcut card,
// not the order, access, or placement of any destination.
export function chooseAtlasFeaturedRegion<T extends { id: string; status: string }>(
  regions: T[], lessons: readonly Pick<Lesson, "id" | "subcategoryId">[],
  inProgressLessonIds: readonly string[],
): T | undefined {
  const active = new Set(inProgressLessonIds);
  const inProgressRegionId = [...lessons].reverse()
    .find(lesson => active.has(lesson.id))?.subcategoryId;
  return regions.find(region => region.id === inProgressRegionId && region.status === "in-progress")
    ?? regions.find(region => region.status === "in-progress")
    ?? regions.find(region => region.status === "new")
    ?? regions[0];
}

export default function CategoryScreen({
  category, subcategories, lessons, completedLessonIds, inProgressLessonIds,
  progressLoaded, onBack, onOpenSubcategory,
}: Props) {
  const [mapViewport, setMapViewport] = useState({ width: 0, height: 0 });
  const categoryProgress = useMemo(
    () => getAtlasCategoryProgress(lessons, category.id, completedLessonIds, progressLoaded),
    [lessons, category.id, completedLessonIds, progressLoaded],
  );
  const mapRegions = useMemo(
    () => subcategories.map(subcategory => {
      const progress = getAtlasRegionProgress(
        lessons, subcategory.id, completedLessonIds, inProgressLessonIds, progressLoaded,
      );
      return {
        id: subcategory.id,
        title: subcategory.title,
        totalLessons: progress.total,
        completedLessons: progress.completed,
        progressLoaded,
        status: progress.status,
      };
    }),
    [subcategories, lessons, completedLessonIds, inProgressLessonIds, progressLoaded],
  );
  const categoryLessons = useMemo(
    () => lessons.filter(lesson => lesson.categoryId === category.id),
    [lessons, category.id],
  );
  const featuredRegion = useMemo(
    () => chooseAtlasFeaturedRegion(mapRegions, categoryLessons, inProgressLessonIds),
    [mapRegions, categoryLessons, inProgressLessonIds],
  );
  const CategoryIllustration = getCategoryWorldIcon(category.id);
  const hasProgress = featuredRegion?.status === "in-progress";
  const featuredPercent = featuredRegion?.totalLessons
    ? Math.round(featuredRegion.completedLessons / featuredRegion.totalLessons * 100) : 0;

  // Atlas 2.0: separate cached cartography, fixed header/card and a dedicated
  // lightweight interactive archipelago. Destinations remain freely selectable.
  return (
    <View testID="category-atlas-screen" style={styles.screen}>
      {/* World-scale background is independent of the Adventure Path's Aegean
          chart. This static layer never delays or intercepts island taps. */}
      <View pointerEvents="none" style={styles.screenBackground}>
        <CategoryWorldAtlasBackground />
      </View>
      <MotionView entranceDelay={0} testID="category-atlas-header" style={styles.navigationHeader}>
        <MotionPressable testID="category-atlas-back" pressScale={0.95} onPress={onBack} style={styles.backButton}
          accessibilityRole="button" accessibilityLabel="Επιστροφή στους κόσμους γνώσης"
          hitSlop={8}>
          <Text style={styles.backText}>‹ ΠΙΣΩ</Text>
        </MotionPressable>
        <Text testID="category-atlas-title" accessibilityRole="header" style={styles.categoryTitle}>
          {category.title.toLocaleUpperCase("el-GR")}
        </Text>
        <View style={styles.headerMark} accessible={false}>
          <MotionIcon index={0}>
            {CategoryIllustration ? (
              <CategoryIllustration size={32} />
            ) : (
              <Text style={styles.sparkle}>✦</Text>
            )}
          </MotionIcon>
        </View>
      </MotionView>

      {featuredRegion ? (
        <AtlasContinueCard key={category.id} testID="category-atlas-continue"
          entranceDelay={75} pressScale={0.983}
          disabled={!progressLoaded}
          accessibilityRole="button"
          accessibilityState={{ disabled: !progressLoaded }}
          accessibilityLabel={progressLoaded
            ? (hasProgress ? "Συνέχισε: " : "Εξερεύνησε: ") + featuredRegion.title
            : "Φόρτωση προόδου κατηγορίας"}
          onPress={() => {
            if (progressLoaded) onOpenSubcategory(featuredRegion.id, category.id);
          }}>
          <AtlasContinueAccent />
          <View style={atlasContinueStyles.heading}>
            <Text style={styles.cardCategory} numberOfLines={1}>Η ΠΡΟΟΔΟΣ ΣΟΥ</Text>
            <Text style={styles.categoryCount} testID="category-atlas-category-progress">
              {progressLoaded ? categoryProgress.completed + " / " + categoryProgress.total : "— / " + categoryProgress.total}
            </Text>
          </View>
          <View style={atlasContinueStyles.body}>
            <View style={atlasContinueStyles.copy}>
              <Text style={atlasContinueStyles.eyebrow}>
                {!progressLoaded ? "ΦΟΡΤΩΣΗ ΠΡΟΟΔΟΥ" :
                  hasProgress ? "ΣΥΝΕΧΙΣΕ ΤΗΝ ΕΞΕΡΕΥΝΗΣΗ" :
                  featuredRegion.status === "complete" ? "ΟΛΟΚΛΗΡΩΜΕΝΗ ΠΕΡΙΟΧΗ" :
                  "ΕΞΕΡΕΥΝΗΣΕ ΜΙΑ ΠΕΡΙΟΧΗ"}
              </Text>
              <Text style={atlasContinueStyles.title} numberOfLines={2}>{featuredRegion.title}</Text>
            </View>
            <View style={atlasContinueStyles.action} accessible={false}>
              <AtlasContinueArrow />
            </View>
          </View>
          <View testID="category-atlas-progress" style={atlasContinueStyles.progressTrack}
            accessible accessibilityRole="progressbar"
            accessibilityLabel={"Πρόοδος περιοχής " + featuredRegion.title}
            accessibilityValue={{ min: 0, max: Math.max(1, featuredRegion.totalLessons),
              now: progressLoaded ? featuredRegion.completedLessons : 0 }}>
            <AtlasProgressFill percent={progressLoaded ? featuredPercent : 0} />
          </View>
        </AtlasContinueCard>
      ) : null}

      {mapRegions.length > 0 ? <View testID="category-atlas-map-viewport" style={styles.mapViewport}
        onLayout={event => {
          const { width, height } = event.nativeEvent.layout;
          if (width <= 0 || height <= 0) return;
          setMapViewport(previous => Math.abs(previous.width - width) < 1 &&
            Math.abs(previous.height - height) < 1 ? previous : { width, height });
        }}>
        {mapViewport.width > 0 && mapViewport.height > 0 ? (
          <View key={category.id} testID="category-atlas-map-entrance"
            style={styles.mapEntrance}>
            <IslandAtlasMap
              regions={mapRegions}
              width={mapViewport.width} height={mapViewport.height}
              onSelectRegion={subcategoryId => onOpenSubcategory(subcategoryId, category.id)}
            />
          </View>
        ) : null}
      </View> : (
        <MotionView entranceDelay={75} testID="category-atlas-empty" style={styles.emptyWorld}>
          <Text accessibilityRole="header" style={styles.emptyTitle}>Τα μαθήματα ετοιμάζονται</Text>
          <Text style={styles.emptyDescription}>{category.description}</Text>
        </MotionView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1, minHeight: 0, width: "100%", maxWidth: 720, alignSelf: "center",
    paddingHorizontal: 20, paddingTop: 6, gap: 9, backgroundColor: "#101827",
    overflow: "hidden",
  },
  // Offset the root padding so the artwork reaches both physical edges.
  screenBackground: { position: "absolute", top: 0, bottom: 0, left: -20, right: -20 },
  navigationHeader: {
    minHeight: 44, flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  backButton: { width: 66, minHeight: 44, justifyContent: "center" },
  backText: { color: colors.accentLight, fontSize: 11, fontWeight: "800", letterSpacing: 0.4 },
  categoryTitle: {
    flex: 1, textAlign: "center", color: colors.accentLight,
    fontSize: 19, lineHeight: 25, fontWeight: "900", letterSpacing: 1.4,
  },
  headerMark: { width: 66, minHeight: 44, justifyContent: "center", alignItems: "flex-end" },
  sparkle: { color: colors.accentLight, fontSize: 22 },
  emptyWorld: {
    width: "100%", maxWidth: 420, alignSelf: "center", marginTop: 12,
    padding: 18, gap: 8, borderWidth: 1, borderColor: "#494565",
    borderRadius: 16, backgroundColor: "#20243A",
  },
  emptyTitle: { color: colors.text, fontWeight: "800", fontSize: 19, lineHeight: 25 },
  emptyDescription: { color: colors.textBody, fontSize: 14, lineHeight: 22 },
  cardCategory: {
    flex: 1, color: colors.accentLight, fontSize: 13, lineHeight: 19,
    fontWeight: "900", letterSpacing: 0.15,
  },
  categoryCount: { color: "#C9C3E0", fontSize: 12, fontWeight: "900" },
  mapViewport: {
    flex: 1, minHeight: 0, width: "100%", position: "relative",
    overflow: "hidden", marginBottom: 8, backgroundColor: "transparent",
  },
  // Only the native island hit targets are live; do not animate the whole map.
  mapEntrance: { width: "100%" },
});
