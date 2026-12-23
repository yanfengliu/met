/**
 * Materials of the McKim, Mead & White area that the shared palette lacks, each defined once (docs/design/spec.md, Batching).
 * Colours are the suggested bases of docs/research/interior.md (Arms and Armor Court, Leon Levy and Shelby White Court) or, for the Astor Court, by eye from the
 * Met's published views of a Ming scholar's garden (white walls, grey tiles, dark timber, grey paving); confidence low-medium as each entry says.
 */
import { Color, MeshStandardMaterial } from 'three';
import type { MeshPhysicalMaterial } from 'three';

import { surfaced } from '../finishes.js';
import { palette } from '../palette.js';

function standard(name: string, colour: string, roughness: number, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness });
}

/** Frosted glass lit from within: the mesh's colour is no paint but the share of the lamp's glow a point gives. */
function lampGlass(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'mmwLampGlass', color: new Color('#d9cdb8'), roughness: 0.35, emissive: new Color('#ffd9a3'), emissiveIntensity: 0.85, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;');
  };
  material.customProgramCacheKey = () => 'met-lamp-glass';
  return material;
}

/**
 * The clear glass of the Arms and Armor Court's windows. #P7 and #77 show the sun's patches on its walls far brighter than the walls about them, and the lamplit rooms
 * behind its columns a fifth as bright: museum glass that lets less of the day in than the palette's does.
 */
function courtGlass(): MeshPhysicalMaterial {
  const material = palette.glass.clone();
  material.name = 'mmwCourtGlass';
  material.userData['sunThrough'] = 0.3;
  return material;
}

export const mmwMaterials = Object.freeze({
  /** Greek and Roman court floor: dark polished marble (interior.md, P6: #2e3236). */
  marbleDark: surfaced(standard('mmwMarbleDark', '#2e3236', 0.22), 'marble'),
  /** The court floor's central field of green marble (interior.md, P6: #2f4a3f). */
  marbleGreen: surfaced(standard('mmwMarbleGreen', '#2f4a3f', 0.24), 'marble'),
  /** White marble inlay and borders (interior.md, P6: #dcd8cf). */
  marbleWhite: surfaced(standard('mmwMarbleWhite', '#dcd8cf', 0.3), 'marble'),
  /** Dark grey pedestals (interior.md, P6: #5b5f63). */
  pedestalGrey: standard('mmwPedestalGrey', '#5b5f63', 0.5),
  /** Flat plaster ceilings of the courts' porticoes. */
  ceilingPlaster: surfaced(standard('mmwCeilingPlaster', '#e4dccd', 0.9), 'plaster'),
  /** The parade's stage: its deck and the strip inside its band, dark boarded wood (interior-images.md #104 and #105: sRGB 74, 59, 51 and 48, 31, 24). */
  armorPlatform: surfaced(standard('mmwArmorPlatform', '#6e5240', 0.9), 'boards'),
  /** The stage's sloped band, a lighter boarded wood (interior-images.md #104 and #105: sRGB 127, 86, 65 and 64, 40, 30). */
  armorBand: surfaced(standard('mmwArmorBand', '#96653a', 0.5), 'boards'),
  courtGlass: courtGlass(),
  /** The court's lamps: frosted bells lit from within (interior-images.md #77). */
  lampGlass: lampGlass(),
  /** Astor Court: grey roof tiles of the half-pavilion, the walk and the Ming Room. */
  tileGrey: standard('mmwTileGrey', '#45494b', 0.75),
  /** Astor Court: dark lacquered nanmu timber of columns, beams and lattices. */
  timber: standard('mmwTimber', '#5a3324', 0.6),
  /** Astor Court: grey stone paving of the courtyard. */
  pavingGrey: surfaced(standard('mmwPavingGrey', '#8f8b83', 0.85), 'paving'),
  /** Astor Court: grey Taihu rockery. */
  rock: standard('mmwRock', '#9a9890', 0.95),
  /** Flat roof decks: light grey membrane and pavers (NYC orthophoto 2018). */
  roofDeck: standard('mmwRoofDeck', '#a6a29a', 0.9),
  /** The north end pavilion's hipped tile roof over its south range (orthophoto: brown). */
  roofTile: standard('mmwRoofTile', '#8a5a46', 0.85),
  /** Rooftop plant and the south link's mechanical penthouse, painted metal (orthophoto: pale grey). */
  plant: standard('mmwPlant', '#b8bab8', 0.6, 0.2),
});
