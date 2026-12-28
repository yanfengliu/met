/**
 * Materials of the site area that the shared palette does not have, each defined once here (docs/design/spec.md, Batching).
 * Colours are sRGB as photographed or judged from the 2018 orthophoto and the Hałun 2023 view (docs/research/exterior-images.md #9 and #5);
 * flat ground surfaces opt out of shadow casting like the palette's ground materials, and water jets are transparent, so they never cast shadows.
 * Landscape opts out of the section cut (`userData.sectionCut === false`, src/viewer/section-cut.ts): only the building is cut, so everything the site
 * builds as landscape stays whole: trees, ground, streets, paths, rocks, walls, fences, lamps, benches, fountains and the plaza's furniture. Where the
 * building uses a palette material too (granite, dark metal, wood, glass, water, sidewalk paving, foliage, bark), the site takes its own copy, so the
 * building's courts, pools and roof garden stay cut with the building. Only the building's own works stay cut here: the excavation faces, the pad and
 * the front steps' treads (src/model/site/steps.ts builds those steps with the palette's granite and metal).
 * Walking passes through water and foliage (`userData.solid === false`, src/walk/collision.ts): the jets and the site's own greens here, and the
 * copies of the palette's water and foliage, which keep its flag.
 */
import { Color, MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import { barkMaterial } from '../../planting/bark.js';
import { canvasMaterial } from '../../planting/canvas-material.js';
import { coatMaterial } from '../../planting/coat-material.js';
import { painted, silted, stony, tarred, trodden, turf } from '../../planting/land-material.js';
import { gritMaterial } from '../../planting/grit-material.js';
import { massMaterial } from '../../planting/mass-material.js';
import { inscribed } from '../../planting/needle-material.js';
import { flagged, slabbed } from '../../planting/pave-material.js';
import { givesWay, LEAVES } from '../../planting/presence.js';
import { surfaced } from '../finishes.js';
import { palette } from '../palette.js';
import { poolMaterial, streamMaterial } from './water.js';

function surface(name: string, colour: string, roughness: number, castShadow: boolean, metalness = 0): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness });
  if (!castShadow) material.userData['castShadow'] = false;
  return material;
}

/** Marks `material` as landscape the section cut leaves whole. */
function uncut<T extends Material>(material: T): T {
  material.userData['sectionCut'] = false;
  return material;
}

/** A copy of a palette material for the site's own landscape, under its own name. */
function landscapeCopy<T extends Material>(source: T, name: string): T {
  const material = source.clone();
  material.name = name;
  return uncut(material);
}

/** Marks `material` as walked through: foliage. */
function soft<T extends Material>(material: T): T {
  material.userData['solid'] = false;
  return material;
}

export const siteMaterials = Object.freeze({
  /** The bed under the streets and drives. All of it is paved over: only hairlines between slabs show it, so it is as dark as a joint. */
  bareGround: uncut(surface('siteBareGround', '#4c4a46', 1, false)),
  /** The cut faces of the building excavation round the footprint: the building's works, so cut. */
  excavation: surface('siteExcavation', '#6b5b49', 1, false),
  /** The building pad: a concrete slab at the bottom of the excavation; the building's works, so cut. */
  pad: surface('sitePad', '#b9ae98', 0.95, false),
  /** Manhattan schist outcrops: dark grey with a faint sheen (King of Hearts 2013, the park north of the American Wing). */
  schist: stony(uncut(surface('siteSchist', '#5f5c58', 0.8, false))),
  /** Cleopatra's Needle and its pedestal: red Aswan granite, greyed by the weather. */
  needle: inscribed(uncut(surface('siteNeedle', '#a08a78', 0.85, false))),
  /** Retaining walls of the drives and the park's perimeter wall: grey ashlar. */
  wallStone: surfaced(uncut(surface('siteWallStone', '#8a847a', 0.9, true)), 'ashlar'),
  /** Lane markings, crosswalk bars and stop lines. */
  paint: painted(uncut(surface('sitePaint', '#a9a7a2', 0.8, false))),
  /** The roadway's gutters along the curbs, darker than the lanes. */
  gutter: silted(uncut(surface('siteGutter', '#504e4a', 0.9, false))),
  /** The frosted globes of the park's cast-iron lamp posts. */
  lampGlobe: uncut(surface('siteLampGlobe', '#f1eee4', 0.35, true)),
  /** Park paths: the light asphalt of the orthophoto. */
  pathAsphalt: trodden(uncut(surface('sitePathAsphalt', '#7b7974', 0.95, false))),
  /** The 2014 plaza's granite paving, a cool grey (src/planting/pave-material.ts): 0.28 of the light of the attic's sunlit wall (Schneider 2019). */
  plazaGranite: slabbed(uncut(surface('sitePlazaGranite', '#5d5e5f', 0.84, false))),
  /** The fountains' dark granite squares, wet: brown-grey where the water leaves them bare (Hałun 2023). */
  darkGranite: surfaced(uncut(surface('siteDarkGranite', '#443f3a', 0.55, false)), 'granite'),
  /** Fountain jets as plain streams of clear water. Transparent, so it never casts shadows. */
  jet: streamMaterial('siteJet'),
  /** The red angular parasols over the benches (orthophoto 2018, both end pavilions). */
  parasolRed: canvasMaterial('siteParasolRed', '#c3302a', [1.8, 2.3], 2.9),
  /** Fine tan gravel under the grove trees and in the lindens' squares (orthophoto 2018). */
  gravel: gritMaterial('siteGravel', 'gravel', new Color('#958f85')),
  /** Bark mulch in the planting beds. */
  mulch: gritMaterial('siteMulch', 'mulch', new Color('#3f342b')),
  /** The front steps' treads, a shade lighter than the risers (palette granite); Schneider 2019 reads the flight at #716c65..#84827b by columns #bdb5a8. */
  stepTread: surfaced(surface('siteStepTread', '#a39e94', 0.7, true), 'granite'),
  /** The palette's foliage, as landscape. No piece of the site has it now, but src/viewer/section-cut.test.ts and src/model/finishes.test.ts name it. */
  // Three.js material copies need their shader hooks attached again.
  foliage: surfaced(landscapeCopy(palette.foliage, 'siteFoliage'), 'foliage'),
  /** The site's tree trunks: the ridged grey-brown of lindens, elms and oaks. */
  bark: barkMaterial('siteBark', 'ridged'),
  /** The magnolias' stems, which stand near black in the shade of their own leaves (Hałun 2023). */
  barkMagnolia: barkMaterial('siteBarkMagnolia', 'ridged', [0.42, 0.34, 0.27]),
  /** The London planes' flaking bark: cream and olive among grey. */
  barkPlane: barkMaterial('siteBarkPlane', 'plane'),
  /** Curbs, plaza kerbs and benches: grey granite, a shade lighter than the paving. */
  granite: surfaced(uncut(surface('siteGranite', '#86847f', 0.8, true)), 'granite'),
  /** Fences, lamp posts, bench frames, parasol masts, tables, chairs and light poles: the palette's dark metal, as landscape. */
  metalDark: landscapeCopy(palette.metalDark, 'siteMetalDark'),
  /** The groves' tables and chairs in grey steel, plain, where the page does not draw its finer ones; and the blocks inside the curb's furniture. */
  seat: givesWay(uncut(surface('siteSeat', '#8b908e', 0.6, true))),
  /** The park benches' slats, weathered dark: under a tenth of the light comes back (exterior-images.md #74). */
  wood: uncut(surface('siteWood', '#564d40', 0.78, true)),
  /** The lenses of the plaza's light poles: the palette's glass, as landscape. */
  glass: landscapeCopy(palette.glass, 'siteGlass'),
  /** The plaza fountains' water, a surface of its own; the building's pools keep the palette's, which is cut. */
  water: poolMaterial('siteWater'),
  /** The park's lawns within the site, with blades, wear and litter (src/planting/land-material.ts); the colour is their average, which the walls near them take on. */
  grass: turf(uncut(surface('grass', '#465929', 1, false))),
  /** The streets and drives: worn city asphalt, a neutral grey. */
  asphalt: tarred(uncut(surface('asphalt', '#5a5956', 0.93, false))),
  /** The avenue's sidewalks: concrete flags on the far side, asphalt blocks beside the park (src/planting/pave-material.ts). */
  walk: flagged(uncut(surface('siteSidewalk', '#676562', 0.85, false))),
  /** The palette's paving, as landscape. No piece of the site has it now, but src/model/finishes.test.ts names it. */
  sidewalk: surfaced(landscapeCopy(palette.sidewalk, 'sitePaving'), 'paving'),
  /** The curb's furniture and the vendors' things, drawn only: every face carries its own colour (src/planting/coat.ts). A walker meets the blocks inside them. */
  street: soft(uncut(coatMaterial('siteStreet'))),
  /** The masses of the groves' plane crowns (src/planting/wood.ts), a living leaf's green. */
  crownPlane: massMaterial('siteFoliagePlane', [0.07, 0.125, 0.034]),
  /** The clipped lindens' masses. */
  crownLinden: massMaterial('siteFoliageLinden', [0.06, 0.115, 0.027]),
  /** The park trees' masses. Where the page draws the bodies of src/planting/far-trees.ts they only throw shade. In a cut they fill in behind the leaves. */
  crownPark: massMaterial('siteFoliagePark', [0.058, 0.09, 0.016], 0, LEAVES.parkFar),
  /** The magnolias' masses, which stay near by too: the dark inside of a dense evergreen. */
  crownMagnolia: massMaterial('siteFoliageMagnolia', [0.02, 0.036, 0.013], 0.56, 0.72, 0.7, true),
  /** The beds' shrubs, dark inside in the same way. */
  crownShrub: massMaterial('siteFoliageShrub', [0.034, 0.06, 0.02], 0.8, 0.86, 0.5),
});
