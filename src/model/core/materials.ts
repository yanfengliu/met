/**
 * Materials the core area needs beyond src/model/palette.ts, each created once and shared (docs/design/spec.md, Batching).
 * Colours: exterior.md [C7] (the Vaux front's granite bands about #B9B4AA and its dark voussoirs) and the Petrie Court photo (interior-images.md #33:
 * Weston's light grey stone trim). The Medieval Sculpture Hall's own are in ../mmw/armor-relief.ts, ./medieval-hangings.ts and ./choir-metal.ts. Everything
 * else comes from the palette.
 */
import { Color, DoubleSide, MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import { surfaced } from '../finishes.js';
import { polished } from '../floor-gloss.js';
import { palette } from '../palette.js';
import { oak } from './gallery-floor.js';
import { shaded } from './gallery-shade.js';
import { barredLaylight } from './gallery-surfaces.js';

function standard(name: string, colour: string, roughness: number, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness });
}

/** Mouldings a few centimetres proud of walls the walk reads already: they are walked through, and cast no shadow of the sun, which never reaches them. */
function trim(material: MeshStandardMaterial): MeshStandardMaterial {
  material.userData['castShadow'] = false;
  material.userData['solid'] = false;
  return material;
}

/** A copy of a palette material under its own name, looking the same. */
function named<T extends Material>(source: T, name: string): T {
  const material = source.clone();
  material.name = name;
  return material;
}

export const core = Object.freeze({
  /** The European Paintings galleries' painted walls, each room's paint an instance colour (gallery-plan.ts). */
  galleryWall: shaded(surfaced(standard('core.galleryWall', '#ffffff', 0.9), 'plaster')),
  /** Their mouldings, casings and coves in satin paint, each piece's an instance colour (gallery-trim.ts). */
  galleryTrim: trim(standard('core.galleryTrim', '#ffffff', 0.62)),
  /** Their oak floors and benches (gallery-floor.ts). */
  galleryOak: oak('core.galleryOak'),
  /**
   * Gallery 600's polished dark stone floor, grey with a green cast (interior-images.md #42): it reads 1.5 to 2.1 times the blue wall's foot there, of which
   * about a third is what it mirrors.
   */
  tiepoloFloor: polished(shaded(surfaced(standard('core.tiepoloFloor', '#3b3d32', 0.2), 'bank')), 'gloss'),
  /** The Vaux front's grey-white granite bands, voussoirs and trim ([C7] about #B9B4AA). */
  granite: surfaced(standard('core.granite', '#b9b4aa', 0.72), 'granite'),
  /**
   * The rock-faced dark grey granite of the Vaux voussoirs that alternate with the light ones ([C7]): the light granite's colour times 0.72, which
   * renders at about 0.62 of the light granite seen from the Lehman court, as five photographs read the dark stones against the light, 0.63 on average.
   */
  graniteDark: surfaced(standard('core.graniteDark', '#85827a', 0.85), 'granite'),
  /** The 1880 building's pressed red brick, as the old west front has it (vaux-front-head.ts, exterior.md [C7]); the 1888 and 1894 wings keep the palette's. */
  vauxBrick: surfaced(standard('core.vauxBrick', '#95533f', 0.85), 'pressed'),
  /** Weston's light grey stone base, piers, arches and cornice (Petrie Court photo). */
  westonStone: surfaced(standard('core.westonStone', '#c4c0b7', 0.78), 'ashlar'),
  /**
   * The dark granite of the shafts of Weston's end blocks' columns (weston-ends.ts): about 0.37 of the light stone's value and warm grey, as
   * interior-images.md #33 and #35 read them (two shafts in #33 sampled at 3c3733 and 38322d against the stone's a4a1a0; 0.37 in #35); polished, so
   * smoother than the stone.
   */
  westonGranite: standard('core.westonGranite', '#4a4540', 0.45),
  /** Rubble-stone and concrete foundations. */
  footing: standard('core.footing', '#7d776e', 0.95),
  /** Cast iron of Radford's frame, columns and stairs. */
  castIron: standard('core.castIron', '#34393b', 0.5, 0.7),
  /** Light aluminium of the gallery skylights and laylights (exterior.md [R2]: glass in aluminium frames; the 2018 orthophoto shows light frames). */
  aluminium: standard('core.aluminium', '#c3c7ca', 0.45, 0.6),
  /** The European Paintings galleries' laylights, renewed with their skylights in 2023. */
  laylight: barredLaylight('core.laylight'),
  /**
   * The wood of the 1888 door's leaves (weston-facade.ts), which open: the palette's wood, casting a shadow, unlike the Fifth Avenue entrance's leaves
   * (docs/design/spec.md, Doors: The leaves' shadows), so a swing's frames redraw the shadows. At the porch's front the page's one sun
   * (src/viewer/sun.ts, from the south-east, 46° up) shines into the doorway past its east reveal: without the leaves it lights the passage's floor back to
   * 1.01 m out from the brick face and its west reveal back to 0.97 m, up to 4.65 m, so with no shadow from them 0.88 m² of that floor and 2.2 m² of that
   * reveal behind the closed leaves would be sunlit through a shut door (a probe through the finished model's casters, 2026-11-04, work unit 18).
   */
  westonDoorWood: named(palette.wood, 'core.westonDoorWood'),
});

/** The clear panes of the old west front's windows: one looks through them into the lit stair halls (exterior-images.md #60 and #61), so they add no grey of their own. */
export const windowGlass = (() => {
  const material = palette.glass.clone();
  material.name = 'core.windowGlass';
  material.color.set('#262c2e');
  material.opacity = 0.1;
  material.userData['castShadow'] = false;
  return material;
})();

/** Glass that must read from both sides (the skylights' panes face one way). */
export const glassBoth = (() => {
  const material = palette.glass.clone();
  material.name = 'core.glassBoth';
  material.side = DoubleSide;
  material.userData['castShadow'] = false;
  return material;
})();
