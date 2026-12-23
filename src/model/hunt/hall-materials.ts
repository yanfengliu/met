/**
 * The Great Hall's own surfaces. Colours are the surfaces' reflectance: the stone is the research sample (docs/research/interior.md, The Great Hall), and
 * each paint is that stone times the ratio of the paint to stone lit alike in P1 and P2, taken between the two since their white balances differ.
 */
import { Color, DoubleSide, MeshStandardMaterial } from 'three';

import { surfaced } from '../finishes.js';
import { polished } from '../floor-gloss.js';
import { palette } from '../palette.js';
import { underColumns } from './colonnade.js';
import { archStone, fineJoints, hallTerrazzo, lightType, matRibs } from './hall-finish.js';
import { sheet, withSheet } from './hall-print.js';
import { hunt } from './materials.js';

function matt(name: string, colour: string, roughness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness: 0 });
}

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
 * White glass with the day behind it: an even white that shows neither sky nor roof (interior-images.md #2). It stops the sun's beam and spreads it. Its glow,
 * `emissiveIntensity` in the light's units, is what the page draws and what the traced light takes from it (scripts/light/scene.ts).
 */
const oculus = new MeshStandardMaterial({ name: 'huntOculusGlass', color: new Color('#ebece6'), roughness: 0.85, side: DoubleSide, emissive: new Color('#f6f3ea'), emissiveIntensity: 1.7 });
oculus.userData['diffuses'] = true;

export const hall = Object.freeze({
  /** Coursed Indiana limestone: the piers and the walls. */
  wall: fineJoints(hunt.hallStone),
  /** The same stone in one piece with no coursing: mouldings, the balustrade, the frieze. */
  trim: surfaced(matt('huntHallTrim', '#cbc0a9', 0.8), 'plaster'),
  /** The same stone again for geometry that carries the dust in its carving as a tint (./hall-build.ts `Painted`). */
  carved: surfaced(Object.assign(matt('huntHallCarved', '#cbc0a9', 0.8), { vertexColors: true }), 'plaster'),
  /** The same stone in the arches, with their joints and carving. */
  arch: archStone(surfaced(matt('huntHallArch', '#cbc0a9', 0.8), 'plaster')),
  /** Tan plaster of the barrel vaults behind the long walls' arches. */
  tan: surfaced(matt('huntVaultTan', '#c0a07c', 0.9), 'plaster'),
  /** Salmon plaster of the end bays' barrels. */
  salmon: surfaced(matt('huntVaultSalmon', '#c2a089', 0.9), 'plaster'),
  /** Plaster under the balcony. */
  ceiling: surfaced(matt('huntCeiling', '#cbb793', 0.9), 'plaster'),
  /** Terracotta of the lunettes and the end bays' walls, and the darker terracotta round the lunettes. */
  terracotta: surfaced(matt('huntTerracotta', '#a5683d', 0.88), 'plaster'),
  terracottaDark: surfaced(matt('huntTerracottaDark', '#8e5933', 0.88), 'plaster'),
  /** Pale olive of the pendentives and the domes' rings, its geometry tinted where dust lies in the quirks, and the domes' lighter shells. */
  olive: surfaced(Object.assign(matt('huntPendentive', '#aea27f', 0.86), { vertexColors: true }), 'plaster'),
  dome: surfaced(matt('huntDomeShell', '#cfc7b1', 0.88), 'plaster'),
  /** The domes' eyes. */
  oculus,
  /** The coursed stone again, in the wall that carries the light type. */
  title: withSheet(lightType(fineJoints(surfaced(matt('huntHallTitle', '#c8bca4', 0.84), 'ashlar')), sheet)),
  /** Floor mats, each in a colour of its own; a walker steps over them as over the floor. */
  mat: matRibs(surfaced(flat(Object.assign(matt('huntHallMat', '#ffffff', 1), { vertexColors: true })), 'plaster')),
  /** The floor. */
  floor: polished(underColumns(hallTerrazzo(surfaced(floor, 'terrazzo')))),
});
