/**
 * The Grand Staircase's surfaces: one grey stone, coursed or in one piece, a warm white paint on the order's entablature and the vault, darker steps, brass.
 * Colours are reflectances: the stone and the paint are the research samples (docs/research/interior.md, The Grand Staircase), set against one another by
 * their ratios where the same light falls on both in interior-images.md #9 and #89.
 */
import { Color, MeshStandardMaterial } from 'three';

import { surfaced } from '../finishes.js';
import { fineJoints } from './hall-finish.js';

const STONE = '#aea89c';

function matt(name: string, colour: string, roughness: number, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness });
}
const tinted = (material: MeshStandardMaterial): MeshStandardMaterial => Object.assign(material, { vertexColors: true });

export const stair = Object.freeze({
  /** Coursed ashlar with fine joints: the arcades' piers and the end walls. */
  wall: fineJoints(surfaced(matt('stairWall', STONE, 0.8), 'indoorAshlar')),
  /** The same stone in one piece, its geometry tinted: the rusticated stones, each a little apart from its neighbours, and the dust in carving. */
  carved: surfaced(tinted(matt('stairCarved', STONE, 0.8)), 'plaster'),
  /** The columns, of a cooler and greyer stone than the walls (P3: 96, 93, 91 beside 108, 99, 91 on the pier behind). */
  column: surfaced(matt('stairColumn', '#b0aea8', 0.78), 'plaster'),
  /** Warm white paint of the entablature, the vault and the cross hall's ceiling. */
  paint: surfaced(tinted(matt('stairPaint', '#e6dccb', 0.85)), 'plaster'),
  /** Cream plaster of the cross hall's upper walls and the galleries beside the stair. */
  cream: surfaced(matt('stairCream', '#d9ccb0', 0.88), 'plaster'),
  /** The steps, dark and worn to a polish in which P3 shows the lit doorway over them; the geometry carries their colours. */
  steps: surfaced(tinted(matt('stairSteps', '#ffffff', 0.48)), 'plaster'),
  /** The handrails, and the black cord that hangs from them. */
  brass: tinted(matt('stairBrass', '#c39a52', 0.3, 1)),
});
