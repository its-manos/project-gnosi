# Gnosi visual identity

Gnosi uses original faceted illustrations as its shared visual identity. Player characters and knowledge-world objects belong to the same illustrated world: crisp silhouettes, large angular colour planes and quiet matte shading, with enough personality to feel collectible.

## Art direction

- Use clear, recognisable subjects and a compact silhouette. One dominant subject per icon.
- Build volume with a few intentional flat facets. Avoid realistic material grain, glossy 3D rendering, soft painted highlights and excessive triangular detail.
- Use midnight navy, muted teal, lavender, warm ivory and antique brass. Allow restrained subject-specific colours, such as the moth's sage green or the Oni mask's terracotta.
- Let the app background and UI supply the frame. Artwork has genuine transparency, with no embedded card, label, border or external shadow.
- Keep details legible at 40–64 points. People use the existing friendly adult character proportions; object icons use a matching simplified treatment.
- Appearance choices use neutral presentation. Do not attach personality traits or learning ability to an appearance.

## Category subjects

| Category | Established motif |
| --- | --- |
| Ιστορία | Ionic column capital and short fluted shaft |
| Επιστήμη & Διάστημα | Decorative brass solar-system orrery |
| Φύση & Ζώα | Luna moth |
| Τέχνες & Πολιτισμός | Japanese Oni theatre mask |
| Τεχνολογία | Microchip |
| Γεωγραφία & Κοινωνία | Navigation compass |
| Δύσκολη Ιστορία | Sealed archive folder |
| Φιλοσοφία | Open book with ivory pages and a brass ribbon bookmark |

The orrery is a decorative symbol, not an instructional astronomical diagram. Exact scientific relationships belong in the lesson's verified diagrams and text.

## Asset delivery

The category illustrations live under `assets/category-world-icons/faceted/`. `CategoryArtworkIcons` statically requires the WebP files and `categoryIconMap` supplies the same illustrations to Home, Category headers and onboarding. Use the existing dimensions, `contentFit="contain"`, zero transition and memory caching. Keep route IDs, card sizing, labels, touch targets and animations independent of the artwork.

Exports fit the transparent subject to 176px, add an 8px transparent margin on all sides, and encode a 192×192 WebP at quality 85, alpha quality 100 and effort 6. These assets cover the app's compact category icons without decoding large source artwork. The previous set remains in the repository; only the faceted set is referenced by the current category registry.

## Generation references and prompts

The built-in image generator created each category illustration using its previous category image as the subject reference and the approved explorer portrait as the style/palette reference. The reference character was not added to the object icons.

Shared prompt: reillustrate the established category motif with the character's bold faceted polygon language, large angular colour planes, clean edges, matte illustrated surfaces and restrained warm highlights. Center a standalone subject on true transparency, readable at 40–64px. Use midnight navy, muted teal, lavender, warm ivory and antique brass with subject-specific accents. Exclude typography, frames, scenery, external shadows, photorealism, material grain, shiny 3D rendering, glow and excessive tiny decoration.

Individual subjects: warm limestone Ionic column; brass orrery with central sun and eight planets; sage/teal luna moth; ivory/terracotta/indigo Oni mask with brass horns; indigo/lavender microchip with brass pins; brass compass with teal face and cream/lavender needle; layered parchment archive with tied cord and terracotta wax seal.

The Philosophy icon was generated using the built-in ImageGen tool and exported as `faceted/gnosi_philosophy.webp`.

<details>
<summary>Philosophy generation prompt</summary>

Create one original small category illustration for the ΓΝΩΣΗ mobile learning app, the Philosophy knowledge world. Canvas square with genuine alpha transparency. Show an OPEN BOOK as the single dominant silhouette, viewed from slightly above at a quiet three-quarter angle, a deep midnight-navy and muted teal cover, warm ivory pages with large flat matte planes, and one small antique-brass ribbon bookmark. No writing, no lines suggesting readable words, no text, no other objects. Match the existing Gnosi Midnight Atlas object language: hand-shaped precise faceted planes, few large angular facets, crisp compact outline, modest warm highlights and deep, cool edge shadows, readable when reduced to 40px. Keep book centered with breathing space; no frame, scenery, surface, glow, cast shadow or gradient, genuine transparent cutout. This is a flat illustrated collectible, not a vector logo or shiny 3D render.

</details>

Device review should compare Home and all Category headers at small and large text sizes, with attention to silhouette, contrast, consistent optical size and clear subject recognition.

## Validation of the first faceted category set

All seven files are 192×192 transparent WebP images and total 83,152 bytes (81.2 KiB), compared with 88,552 bytes for the previous category set: a reduction of about 6.1%. The set was visually inspected together at 32px and 64px on the Midnight Atlas background. Metadata inspection verified dimensions, alpha channels and non-opaque backgrounds for every image.

Typecheck and the existing Home/Adventure Path, Category Atlas, Welcome/onboarding and shared card checks pass. These checks preserve the existing icon dimensions, scaling, decorative accessibility behaviour and category navigation. Native visual review remains necessary to confirm the final optical balance on Android and iOS devices.

Android and iOS Metro exports also pass and package the seven faceted files. Inspection of the Android export confirms the previous category WebP files are not included alongside the new set.

## Mini-game icons

Home's mini-game tiles use two faceted icons in the same language as the category set: two ivory letter tiles (Α and Ω) over a brass blank for Κρεμάλα, and a lavender question bubble over a teal answer bubble for Με φίλους. They were drawn by hand as flat polygon SVGs in the Midnight Atlas palette (sources in `assets/mini-game-icons/source/`) and exported to the category spec: 176px subject, 8px transparent margin, 192×192 WebP at quality 85 (`assets/mini-game-icons/faceted/`, 4.9 KB and 2.5 KB). `MiniGameIcon` loads them with `contentFit="contain"`, zero transition and memory caching. They were checked at 40px and 64px on the Midnight Atlas background; device review should confirm their optical balance next to the world artwork.

## Profile marks

Profile's small marks are flat polygons drawn in code (`src/components/ProfileMarks.tsx`), not WebP files: each trophy family is a hexagonal medal with six bevel facets lit from the top left and a navy emblem (open book, compass star, calendar, flame, eye, letter tile). The medal takes the tone of its highest earned tier: lavender, teal, brass, pale brass, ivory. A family with no tier shows its frame only. The same file holds the four "Ο χώρος σου" tile icons (faceted columns, bookmark, four-point star, folded map), the settings gear and the class-path diamonds. Each is painted as a full silhouette first with facets on top. They were checked at 2x on the Midnight Atlas background and at 40 to 48 points in the web preview; device review should confirm their weight next to the world artwork.

## Topic icons

The Ενδιαφέροντα page shows each daily-quiz topic as faceted artwork through `TopicIcon`. Topics that are also knowledge worlds reuse the world illustration. The two topics without a world have their own icons, drawn by hand as flat polygon SVGs in the Midnight Atlas palette (sources in `assets/topic-icons/source/`) and exported to the category spec with `.claude/skills/screen-polish/scripts/export-icon.cjs` (`assets/topic-icons/faceted/`): a brass octagonal medal with a lavender star on crossed lavender and teal ribbons for Αθλητισμός (2.9 KB), and an ivory faceted light bulb with a brass filament and a lavender base for Καθημερινές γνώσεις (2.1 KB). They were checked at 40 and 64 px on the Midnight Atlas background; device review should confirm their optical balance next to the world artwork.
