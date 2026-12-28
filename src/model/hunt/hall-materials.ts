/**
 * The Great Hall's own surfaces. Colours are the surfaces' reflectance: the stone is the research sample (docs/research/interior.md, The Great Hall), and
 * each paint is that stone times the ratio of the paint to stone lit alike in P1 and P2, taken between the two since their white balances differ.
 */
import { Color, DoubleSide, MeshStandardMaterial } from 'three';

import { surfaced } from '../finishes.js';
import { polished } from '../floor-gloss.js';
import { palette } from '../palette.js';
import { underColumns } from './colonnade.js';
import { MAIN } from './dims.js';
import { archStone, dentils, eyeGlass, fineJoints, hallTerrazzo, lightType, matRibs } from './hall-finish.js';
import { poolLit } from './hall-gleam.js';
import { sheet, withSheet } from './hall-print.js';
import { DENTIL_ROW } from './hall-ways.js';
import { hunt } from './materials.js';
import { uplit } from './uplights.js';

function matt(name: string, colour: string, roughness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness: 0 });
}

/** Honed limestone has no gloss: not even along the walls, where P2 looks up them at a glancing angle, does it mirror the domes. */
const STONE_ROUGHNESS = 0.95;

/** A surface nobody stumbles on and that throws no shadow. */
function flat(material: MeshStandardMaterial): MeshStandardMaterial {
  material.userData['solid'] = false;
  material.userData['castShadow'] = false;
  return material;
}

const floor = palette.marbleFloor.clone();
floor.name = 'huntHallFloor';
floor.color.set('#cdbd97');
floor.clearcoat = 0.22;
floor.clearcoatRoughness = 0.3;
floor.roughness = 0.31;

/**
 * White glass with the day behind it: it shows neither sky nor roof (interior-images.md #161). It stops the sun's beam and spreads it. Its glow, `emissiveIntensity`
 * in the light's units, is what the traced light takes from it (scripts/light/scene.ts); the page draws a share of it (./hall-finish.ts `eyeGlass`).
 */
const oculus = eyeGlass(new MeshStandardMaterial({ name: 'huntOculusGlass', color: new Color('#ebece6'), roughness: 0.85, side: DoubleSide, emissive: new Color('#eef1f2'), emissiveIntensity: 0.56 }));
oculus.userData['diffuses'] = true;

export const hall = Object.freeze({
  /** Coursed Indiana limestone: the piers and the walls. */
  wall: Object.assign(fineJoints(hunt.hallStone), { roughness: STONE_ROUGHNESS }),
  /** The same stone in one piece with no coursing: mouldings, the balustrade, the frieze. */
  trim: surfaced(matt('huntHallTrim', '#cbc0a9', STONE_ROUGHNESS), 'plaster'),
  /** The same stone again for geometry that carries the dust in its carving as a tint (./hall-build.ts `Painted`). */
  carved: surfaced(Object.assign(matt('huntHallCarved', '#cbc0a9', STONE_ROUGHNESS), { vertexColors: true }), 'plaster'),
  /** The same stone in the arches, with their joints and carving. */
  arch: uplit(archStone(surfaced(matt('huntHallArch', '#cbc0a9', STONE_ROUGHNESS), 'plaster')), 'met-hall-arch'),
  /** Cream plaster of the barrel vaults behind the long walls' arches and of the end bays' barrels. */
  tan: uplit(surfaced(matt('huntVaultTan', '#cdc2ad', 0.9), 'plaster'), 'met-hall-vault'),
  salmon: surfaced(matt('huntVaultSalmon', '#cdc2ad', 0.9), 'plaster'),
  /** Plaster under the balcony. */
  ceiling: surfaced(matt('huntCeiling', '#cdc0a6', 0.9), 'plaster'),
  /** The painted walls under the balcony, each part in a colour of its own (./hall-ways.ts `PAINT`). */
  low: dentils(surfaced(Object.assign(matt('huntLowWalls', '#ffffff', 0.9), { vertexColors: true }), 'plaster'), { ...DENTIL_ROW, foot: MAIN + DENTIL_ROW.foot, top: MAIN + DENTIL_ROW.top }),
  /** Terracotta of the lunettes, and the darker terracotta round them. */
  terracotta: surfaced(matt('huntTerracotta', '#a06d49', 0.88), 'plaster'),
  terracottaDark: surfaced(matt('huntTerracottaDark', '#8b5f42', 0.88), 'plaster'),
  /** The pendentives and the domes' rings, a shade darker and yellower than the stone, tinted where dust lies in the quirks; and the domes' lighter shells. */
  olive: surfaced(Object.assign(matt('huntPendentive', '#ae9d82', 0.86), { vertexColors: true }), 'plaster'),
  dome: surfaced(matt('huntDomeShell', '#c5bda8', 0.88), 'plaster'),
  /** The domes' eyes. */
  oculus,
  /** The coursed stone again, in the wall that carries the light type. */
  title: withSheet(lightType(fineJoints(surfaced(matt('huntHallTitle', '#c8bca4', STONE_ROUGHNESS), 'indoorAshlar')), sheet)),
  /** Floor mats, each in a colour of its own; a walker steps over them as over the floor. */
  mat: matRibs(surfaced(flat(Object.assign(matt('huntHallMat', '#ffffff', 1), { vertexColors: true })), 'plaster')),
  /** The floor. */
  floor: poolLit(polished(underColumns(hallTerrazzo(surfaced(floor, 'terrazzo'))))),
});
