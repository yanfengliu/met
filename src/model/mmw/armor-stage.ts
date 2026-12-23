/**
 * The stage of the Arms and Armor Court's parade (interior-images.md #P7, #78 and #105): its outline at the paving (X0, Z0, X1, Z1, world metres), 9.35 m
 * by 4.2. Through their solved cameras #P7 and #105 put it at X 70.35 to 79.9; it stands 0.75 m south of that, clear of the visitor who faces the armour
 * 22973 from the axis. A rail of golden wood slopes up to a flat strip, a trough lies inside it, and the riders' deck stands in the trough, dark boards
 * framed in lighter ones. A visitor walks over it, each step within the walker's.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { AXIS_Z } from './armor-dims.js';
import { drawnSolid, section, tone } from './armor-mesh.js';
import type { Pen } from './armor-mesh.js';
import { LEVEL_1 } from './dims.js';

/** The deck's top, where the hooves stand. */
export const RIDER_Y = LEVEL_1 + 0.36;
export const STAGE = [69.6, AXIS_Z - 2.1, 78.95, AXIS_Z + 2.1] as const;
/** From the outline in: the sloping rail, the strip along its top, and the deck's edge past the trough. */
const RAIL = 0.45;
const STRIP = 0.53;
const DECK = 0.78;
const TROUGH_Y = 0.12;
const plain = tone('#ffffff');

/** The rail, the trough's floor and the deck's frame. */
export function stageBand(pen: Pen): void {
  const [x0, z0, x1, z1] = STAGE;
  pen.use(plain);
  // Seen from above, counter-clockwise: the rail's face looks out.
  pen.run([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], LEVEL_1, section([[-DECK, 0], [-0.03, 0], [-0.03, 0.09], [0, 0.1], [0, 0.135], [-RAIL, 0.27], [-STRIP, 0.27], [-STRIP, TROUGH_Y], [-DECK, TROUGH_Y]]), true);
  const [dx0, dz0, dx1, dz1] = [x0 + DECK, z0 + DECK, x1 - DECK, z1 - DECK];
  const [low, high] = [RIDER_Y - 0.02, RIDER_Y + 0.004];
  const w = 0.09;
  for (const z of [dz0, AXIS_Z - w / 2, dz1 - w]) pen.box(dx0, low, z, dx1, high, z + w);
  for (const [a, b] of [[dz0 + w, AXIS_Z - w / 2], [AXIS_Z + w / 2, dz1 - w]] as const) {
    for (let k = 0; k < 5; k += 1) {
      const x = dx0 + ((dx1 - dx0 - w) * k) / 4;
      pen.box(x, low, a, x + w, high, b);
    }
  }
}

/** The deck, its edge 1 cm inside its frame's. */
export const stageDeck = (): BufferGeometry => drawnSolid('stage deck', (pen) => {
  const [x0, z0, x1, z1] = STAGE;
  const edge = DECK + 0.01;
  pen.use(plain).box(x0 + edge, LEVEL_1, z0 + edge, x1 - edge, RIDER_Y, z1 - edge);
});

/** The stage's place, for a figure standing on it. */
export const onStage = (x: number, z: number, turn: number): Matrix4 => new Matrix4().makeRotationY(turn).setPosition(x, RIDER_Y, z);
