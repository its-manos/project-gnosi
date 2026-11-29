import type { ImageSourcePropType } from "react-native";

/** Original ΓΝΩΣΗ lesson diagrams are available offline through Metro.
 * The URL keys link figures to their scientific references. Third-party
 * lesson images use the remote image loaders and their caches.
 */
export const bundledLessonImages: Record<string, ImageSourcePropType> = {
  "https://science.nasa.gov/skywatching/#gnosi-diagram-astronomy-introduction": require("../../assets/lesson-images/astronomy-introduction-diagram.png"),
  "https://science.nasa.gov/resource/the-moons-rotation/#gnosi-diagram-moon-synchronous-rotation": require("../../assets/lesson-images/moon-synchronous-rotation-diagram.png"),
  "https://science.nasa.gov/eclipses/geometry/#gnosi-diagram-eclipse-shadow": require("../../assets/lesson-images/ast-02-eclipse-shadow.png"),
  "https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2006Mar29Tpath.html#gnosi-diagram-eclipse-2006-map": require("../../assets/lesson-images/ast-02-eclipse-2006-map.png"),
  "https://creativecommons.org/licenses/by/2.0/#gnosi-diagram-ast-03-alma": require("../../assets/lesson-images/ast-03-alma-tides.webp"),
  "https://tidesandcurrents.noaa.gov/datum_options.html#gnosi-diagram-ast-03-tide-gauges": require("../../assets/lesson-images/ast-03-tide-gauges.png"),
  "https://catalogue.museogalileo.it/indepth/PhasesVenus.html#gnosi-diagram-ast-04-venus-models": require("../../assets/lesson-images/ast-04-venus-models.png"),
  "https://science.nasa.gov/solar-system/orbits-and-keplers-laws/#gnosi-diagram-ast-05-ellipse": require("../../assets/lesson-images/ast-05-ellipse.webp"),
  "https://science.nasa.gov/solar-system/orbits-and-keplers-laws/#gnosi-diagram-ast-05-equal-areas": require("../../assets/lesson-images/ast-05-equal-areas.webp"),
};
