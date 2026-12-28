/**
 * Shared materials (docs/design/spec.md, Batching): builders take materials from here, never cloning one per piece, so equal pieces batch into one InstancedMesh.
 * Owner: the engine creates; others request changes. Base colours come from docs/research/exterior.md section 8 ([C1]..[C7], photographed sRGB) and the
 * colour notes of docs/research/interior.md (suggested bases), as each entry says. The three stones were recalibrated on 2026-10-13 (integration worker) by
 * sampling matched patches of the ref-front-axis and ref-front-street renders against their photographs (Schneider 2019, Haklai 2012): the sunlit front's
 * columns, walls and spandrels rendered (213, 209, 203) against the photographs' (172, 162, 146) and (208, 203, 193), and a north wall in shade in
 * ref-park-northwest rendered (165, 163, 159) against King of Hearts 2013's (148, 147, 142). All three were scaled by the same linear factors (0.80, 0.78, 0.74),
 * so the front now renders (203, 197, 188), between its two photographs, and the shaded wall (149, 145, 138).
 * No texture is fetched. Shadows: a material with `userData.castShadow === false`, or any transparent one, never casts shadows (see `castsShadow` in src/build/batch.ts):
 * glass and water because they are clear, and the flat ground materials because a slab on the ground shades nothing and would only widen the sun's shadow camera.
 * Section cut: a material with `userData.sectionCut === false` is landscape the cut leaves whole (src/viewer/section-cut.ts); here the lawns and the
 * roadway, which only the site uses. Foliage and bark stay cut, because the building's courts and roof garden use them; the site has its own copies.
 * Walking: a material with `userData.solid === false` is walked through (src/walk/collision.ts): here water and foliage, which copies keep.
 * Sight: a material with a sight distance (`userData.sight`, metres; src/build/sight.ts `seenWithin`) is drawn in walk mode only within that distance
 * of the eye (src/viewer/sight-view.ts). None here carries one: it is for a detailed object's own material, walked through and casting no shadow.
 */
import { Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import { AVENUE_WINDOW, facesAvenue } from './avenue-glass.js';
import { surfaced } from './finishes.js';

interface Surface {
  readonly colour: string;
  readonly roughness: number;
  readonly metalness?: number;
  /** False for flat ground surfaces; see the header. */
  readonly castShadow?: boolean;
  /** False for landscape the section cut leaves whole; see the header. */
  readonly sectionCut?: boolean;
  /** False for what walking passes through; see the header. */
  readonly solid?: boolean;
}

function standard(name: string, surface: Surface): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    name,
    color: new Color(surface.colour),
    roughness: surface.roughness,
    metalness: surface.metalness ?? 0,
  });
  if (surface.castShadow === false) material.userData['castShadow'] = false;
  if (surface.sectionCut === false) material.userData['sectionCut'] = false;
  if (surface.solid === false) material.userData['solid'] = false;
  return material;
}

function glass(name: string, colour: string, opacity: number, roughness: number): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    name,
    color: new Color(colour),
    roughness,
    metalness: 0,
    transparent: true,
    opacity,
    depthWrite: false,
    // The parts library's glazing is a single pane, seen from both sides (src/model/lib/index.ts, glazing).
    side: DoubleSide,
    envMapIntensity: 1.4,
    specularIntensity: 1,
  });
  // Laminated, coated against ultraviolet and often fritted: half of the sun's beam passes (src/viewer/light/glazing.ts).
  material.userData['sunThrough'] = 0.5;
  return material;
}

/**
 * A laylight: white glass with the day behind it, opaque to the eye and seen from both sides. It stops the sun's beam and spreads it: `glow` is how bright it
 * then is, as it is drawn and as the traced light takes it from here (scripts/light/scene.ts). Left out, it is that of a gallery under louvred skylights.
 */
export function laylight(name: string, glow = 0.52): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: new Color('#ebece6'), roughness: 0.85, side: DoubleSide, emissive: new Color('#ebeef0'), emissiveIntensity: glow });
  material.userData['diffuses'] = true;
  return material;
}

const marbleFloor = new MeshPhysicalMaterial({
  name: 'marbleFloor',
  // interior.md, Great Hall: floor field, suggested base #d8ccb0.
  color: new Color('#d8ccb0'),
  roughness: 0.24,
  metalness: 0,
  clearcoat: 0.35,
  clearcoatRoughness: 0.18,
});

const water = new MeshPhysicalMaterial({
  name: 'water',
  color: new Color('#2b4a52'),
  roughness: 0.05,
  metalness: 0,
  clearcoat: 0.6,
  clearcoatRoughness: 0.05,
});
water.userData['castShadow'] = false;
water.userData['solid'] = false;

export const palette = Object.freeze({
  /** Indiana limestone, the Hunt and McKim, Mead & White facades: [C1] attic wall #E4E0D7 overcast, piers #D5D4CF, shafts #CBC8C2..#D0CBC4; calibrated as the header says. */
  limestone: surfaced(standard('limestone', { colour: '#c2bbad', roughness: 0.82 }), 'ashlar'),
  /** Weathered or shaded limestone: plinths, string courses, cresting ([C3] weathered cresting #89857D); scaled with limestone. */
  limestoneDark: surfaced(standard('limestoneDark', { colour: '#928c81', roughness: 0.86 }), 'ashlar'),
  /** Grey granite: steps, pedestals, landing edges ([C2] #918B81, #8C867D); scaled with limestone. */
  granite: surfaced(standard('granite', { colour: '#837c70', roughness: 0.66 }), 'granite'),
  /** Red brick of the 1888 and 1894 wings ([C7] about #9A4B3A); the 1880 building's own is core/materials.ts vauxBrick, calibrated to its photographs. */
  brick: surfaced(standard('brick', { colour: '#9a4b3a', roughness: 0.9 }), 'brick'),
  /** Sandstone: the Temple of Dendur (interior.md, Dendur: suggested base #a07a58). */
  sandstone: surfaced(standard('sandstone', { colour: '#896448', roughness: 0.85 }), 'sandstone'),
  /** Polished aggregate field inside the Great Hall's marble bands. */
  marbleFloor: surfaced(marbleFloor, 'terrazzo'),
  /** Light buff stone paving indoors (interior.md, Engelhard Court floor: suggested base #c4b8a0). */
  stoneFloor: surfaced(standard('stoneFloor', { colour: '#c4b8a0', roughness: 0.6 }), 'paving'),
  /** Interior plaster walls and vaults (interior.md: Grand Staircase vault #e6dccb, Medieval Hall #dcd8d0, Arms and Armor vault #ece6da). */
  plaster: surfaced(standard('plaster', { colour: '#e4dccd', roughness: 0.92 }), 'plaster'),
  /** Clear glazing: skylights and park-side glass walls ([C6] blue-grey, about #6F8FA8 and #7A93A6 as seen). Never casts shadows. */
  glass: glass('glass', '#a9bccb', 0.3, 0.04),
  /** Tinted or dark glazing: door glazing ([C4] #3B4346). Never casts shadows. */
  glassDark: facesAvenue(glass('glassDark', '#3b4346', 0.62, 0.06), AVENUE_WINDOW),
  /** Dark bronze-and-steel frames, grilles, railings ([C4] frames #3B4346, grilles near #2E3338). */
  metalDark: standard('metalDark', { colour: '#3b4346', roughness: 0.42, metalness: 0.85 }),
  /** Bronze doors, lamps, fittings. */
  bronze: standard('bronze', { colour: '#7a5a32', roughness: 0.38, metalness: 1 }),
  /** Roofs: brownish membrane or lead ([C6] about #8A7867). */
  roofLead: standard('roofLead', { colour: '#8a7867', roughness: 0.7, metalness: 0.1 }),
  /** Weathered copper (verdigris). */
  copperGreen: standard('copperGreen', { colour: '#6e9e89', roughness: 0.6, metalness: 0.1 }),
  /** Oak gallery floors, with a visible herringbone pattern on their upper faces. */
  parquet: surfaced(standard('parquet', { colour: '#926b4a', roughness: 0.39 }), 'parquet'),
  /** Wood doors and benches. */
  wood: standard('wood', { colour: '#8b5c39', roughness: 0.62 }),
  /** Fountain basins and pools. Never casts shadows; walked through. */
  water,
  /** Lawns. Never casts shadows; landscape, so the section cut leaves it whole. */
  grass: standard('grass', { colour: '#5a7a39', roughness: 1, castShadow: false, sectionCut: false }),
  /** Roadway ([C5] asphalt photographed #67757B in daylight; base darker). Never casts shadows; landscape, so the section cut leaves it whole. */
  asphalt: surfaced(standard('asphalt', { colour: '#4f585c', roughness: 0.95, castShadow: false, sectionCut: false }), 'granite'),
  /** Sidewalk and plaza paving ([C5] sidewalk concrete photographed #787878; base lifted for the sunlit render). Never casts shadows. */
  sidewalk: surfaced(standard('sidewalk', { colour: '#9a9895', roughness: 0.9, castShadow: false }), 'paving'),
  /** Tree crowns and hedges. Walked through. */
  foliage: surfaced(standard('foliage', { colour: '#46702e', roughness: 0.9, solid: false }), 'foliage'),
  /** Tree trunks. */
  bark: standard('bark', { colour: '#4c3a2a', roughness: 1 }),
} satisfies Record<string, Material>);

export type PaletteName = keyof typeof palette;
