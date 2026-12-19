/**
 * Materials of the McKim, Mead & White area that the shared palette lacks, each defined once (docs/design/spec.md, Batching).
 * Colours are the suggested bases of docs/research/interior.md (Arms and Armor Court, Leon Levy and Shelby White Court) or, for the Astor Court, by eye from the
 * Met's published views of a Ming scholar's garden (white walls, grey tiles, dark timber, grey paving); confidence low-medium as each entry says.
 */
import { Color, DoubleSide, MeshStandardMaterial } from 'three';

import { polishedSteel, roomIrradiance } from '../../build/steel.js';
import { finishingLight, SURROUNDINGS, surroundingsLight } from '../collection/armour/metal-light.js';
import { exhibitLight } from '../collection/exhibit-light.js';
import { surfaced } from '../finishes.js';

function standard(name: string, colour: string, roughness: number, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness });
}

/**
 * A ceiling surface lit from below by the room's own bounce light: the scene's hemisphere light gives downward faces only its warm ground colour, so a vault in a
 * daylit court read dark brown. A dim emissive term of the surface's own colour stands in for the light its windows spill onto it. Interior use only.
 */
function ceiling(name: string, colour: string, bounce: number): MeshStandardMaterial {
  const material = standard(name, colour, 0.9);
  material.emissive = new Color(colour).multiplyScalar(bounce);
  return material;
}

/**
 * The court's back rank of placeholder armours in polished steel (src/build/steel.ts): the page has it mirror the court the placed armours mirror
 * (src/viewer/steel-environment.ts), through the same gain, exhibit light and shoulder as their far forms (../collection/armour/far.ts), its diffuse
 * light the room's (`roomIrradiance`), so that it reads as their steel does beside them. Their steel's finish, roughness 0.22 and metalness 0.86
 * (armour/roles.ts), a lighter colour than their #7f7b79: the placeholder's round torso turns half of itself to the court's dark floor, where their
 * plates turn to its walls. By a mask render over each figure's steel from the court's south end, the rank read 0.38 of the wall's light at #7f7b79,
 * under the placed armours' 0.42 to 0.55 by the same mask, and 0.52 at #a09b99; tests/e2e/court-tones.spec.ts holds boxes on its two torsos at
 * 0.512 and 0.499, within those on the placed armours' plates. Refuses, naming it, a standard shader without the line it adds the look after.
 */
function backRankSteel(): MeshStandardMaterial {
  const material = polishedSteel(standard('mmwSteel', '#a09b99', 0.22, 0.86));
  const anchor = '#include <lights_fragment_end>';
  material.onBeforeCompile = (shader) => {
    if (shader.fragmentShader.split(anchor).length !== 2) throw new Error(`backRankSteel: three.js's standard shader has no "${anchor}" once to add the steel's look after.`);
    shader.fragmentShader = shader.fragmentShader.replace(anchor, () => `${anchor}\n${surroundingsLight(SURROUNDINGS.toFixed(1))}\n${exhibitLight}\n${finishingLight('1.')}`);
    roomIrradiance(shader, material);
  };
  material.customProgramCacheKey = () => 'met-mmw-steel';
  return material;
}

/**
 * Drawn from both sides: the parts library's coffered barrel vault winds some coffer sides away from the room (reported in the handoff), which showed the roof
 * through the coffers. Remove once the library's winding is fixed.
 */
function twoSided(material: MeshStandardMaterial): MeshStandardMaterial {
  material.side = DoubleSide;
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
  /** Arms and Armor Court floor, warm brown (interior.md, P7: #a88a6a). */
  armorFloor: surfaced(standard('mmwArmorFloor', '#a88a6a', 0.7), 'paving'),
  /** Flat plaster ceilings of the courts' porticoes, with the same bounce light as the vault. */
  ceilingPlaster: surfaced(ceiling('mmwCeilingPlaster', '#e4dccd', 0.45), 'plaster'),
  /** Arms and Armor Court vault, cream-white (interior.md, P7: vault #ece6da; Robinson 1910). */
  vaultCream: twoSided(ceiling('mmwVaultCream', '#ece6da', 0.62)),
  /** The low platform under the mounted figures (interior.md, P7: edge #4a3a2c). */
  armorPlatform: standard('mmwArmorPlatform', '#4a3a2c', 0.6),
  /** Polished plate armour, steel: the court's back rank of placeholder figures, mirroring the placed armours' court and as light in it. */
  steel: backRankSteel(),
  /** Horses' caparisons and the banners' red. */
  clothRed: standard('mmwClothRed', '#7d2622', 0.85),
  /** Banners' and caparisons' second colour. */
  clothBlue: standard('mmwClothBlue', '#2b3d66', 0.85),
  /** Banners' gold. */
  clothGold: standard('mmwClothGold', '#b8922c', 0.85),
  /** Gilt of the chandeliers and the organ case's pipes. */
  gilt: standard('mmwGilt', '#b08a3e', 0.35, 0.9),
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
