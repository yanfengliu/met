/**
 * Materials the core area needs beyond src/model/palette.ts, each created once and shared (docs/design/spec.md, Batching).
 * Colours: exterior.md [C7] (the Vaux front's granite bands about #B9B4AA and its dark voussoirs), interior.md "The Medieval Sculpture Hall" (iron
 * #1e1c1a, gilding #b08a3e, walls and vault #dcd8d0), the Petrie Court photo (interior-images.md #33: Weston's light grey stone trim) and Heckscher's
 * black-and-white marble floor with red-slate borders (interior.md). Everything else comes from the palette.
 */
import { Color, DoubleSide, MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import { surfaced } from '../finishes.js';
import { laylight, palette } from '../palette.js';

function standard(name: string, colour: string, roughness: number, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness });
}

const screenIron = standard('core.screenIron', '#1e1c1a', 0.45, 0.8);

/** A copy of a palette material under its own name, looking the same. */
function named<T extends Material>(source: T, name: string): T {
  const material = source.clone();
  material.name = name;
  return material;
}

export const core = Object.freeze({
  /** Gallery 600 in interior-images.md #42, with the dark floor and deep blue wall behind Tiepolo. */
  tiepoloBlue: surfaced(standard('core.tiepoloBlue', '#344e64', .87), 'plaster'),
  darkParquet: surfaced(standard('core.darkParquet', '#60574c', .34), 'parquet'),
  /** The Vaux front's grey-white granite bands, voussoirs and trim ([C7] about #B9B4AA). */
  granite: surfaced(standard('core.granite', '#b9b4aa', 0.72), 'granite'),
  /**
   * The rock-faced dark grey granite of the Vaux voussoirs that alternate with the light ones ([C7]): the light granite's colour times 0.72, which
   * renders at about 0.62 of the light granite seen from the Lehman court, as five photographs read the dark stones against the light, 0.63 on average.
   */
  graniteDark: surfaced(standard('core.graniteDark', '#85827a', 0.85), 'granite'),
  /**
   * The 1880 building's red brick, duller than the palette's (the 1888 and 1894 wings keep that): calibrated so its render from the Lehman court reads
   * against the light granite as the west front's photographs read it, a mean of (0.75, 0.55, 0.55) a channel (exterior.md [C7]).
   */
  vauxBrick: surfaced(standard('core.vauxBrick', '#9a7971', 0.9), 'brick'),
  /** Weston's light grey stone base, piers, arches and cornice (Petrie Court photo). */
  westonStone: surfaced(standard('core.westonStone', '#c4c0b7', 0.78), 'ashlar'),
  /**
   * The dark granite of the shafts of Weston's end blocks' columns (weston-ends.ts): about 0.37 of the light stone's value and warm grey, as
   * interior-images.md #33 and #35 read them (two shafts in #33 sampled at 3c3733 and 38322d against the stone's a4a1a0; 0.37 in #35); polished, so
   * smoother than the stone.
   */
  westonGranite: standard('core.westonGranite', '#4a4540', 0.45),
  /** The Medieval Sculpture Hall's plaster walls and vault (interior.md #dcd8d0). */
  hallPlaster: surfaced(standard('core.hallPlaster', '#dcd8d0', 0.9), 'plaster'),
  /** Dark marble and slate of the hall floor pattern. */
  slate: surfaced(standard('core.slate', '#3d3b3a', 0.35), 'marble'),
  /** Wrought iron of the choir screen (interior.md #1e1c1a). */
  screenIron,
  /** Gilded friezes and cresting of the choir screen (interior.md #b08a3e). */
  gilt: standard('core.gilt', '#b08a3e', 0.32, 1),
  /** Rubble-stone and concrete foundations. */
  footing: standard('core.footing', '#7d776e', 0.95),
  /** Cast iron of Radford's frame, columns and stairs. */
  castIron: standard('core.castIron', '#34393b', 0.5, 0.7),
  /** Light aluminium of the gallery skylights and laylights (exterior.md [R2]: glass in aluminium frames; the 2018 orthophoto shows light frames). */
  aluminium: standard('core.aluminium', '#c3c7ca', 0.45, 0.6),
  /** The European Paintings galleries' laylights, renewed with their skylights in 2023. */
  laylight: laylight('core.laylight'),
  /**
   * The wood of the 1888 door's leaves (weston-facade.ts), which open: the palette's wood, casting a shadow, unlike the Fifth Avenue entrance's leaves
   * (docs/design/spec.md, Doors: The leaves' shadows), so a swing's frames redraw the shadows. At the porch's front the page's one sun
   * (src/viewer/sun.ts, from the south-east, 46° up) shines into the doorway past its east reveal: without the leaves it lights the passage's floor back to
   * 1.01 m out from the brick face and its west reveal back to 0.97 m, up to 4.65 m, so with no shadow from them 0.88 m² of that floor and 2.2 m² of that
   * reveal behind the closed leaves would be sunlit through a shut door (a probe through the finished model's casters, 2026-11-04, work unit 18).
   */
  westonDoorWood: named(palette.wood, 'core.westonDoorWood'),
});

/** Glass that must read from both sides (the skylights' panes face one way). */
export const glassBoth = (() => {
  const material = palette.glass.clone();
  material.name = 'core.glassBoth';
  material.side = DoubleSide;
  material.userData['castShadow'] = false;
  return material;
})();
