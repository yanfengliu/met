/** What people carry: a phone, a museum map or a paper cup in the right hand, a coat over the left arm (./coat.ts). Places are along the fingers, toward the thumb and out of the palm, millimetres for a man's hand. */
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import type { Body } from '../body/form.js';
import { handFrame } from '../body/hand.js';
import { MeshBuilder, SLOT } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { coatOver } from './coat.js';
import { add, pillow, rod } from './strap.js';
import { ribbon } from './trim.js';

export const HELD = ['phone', 'map', 'cup', 'coat'] as const;
export type HeldName = (typeof HELD)[number];

// The case rests on the fleshy edge of the palm. The thumb reaches around the opposite side to the glass.
const PHONE = [116, 14, 22] as const, PAGE = [112, 26, 13] as const;

/** Centre of the handset or the open map in the build pose, midway between its fold and its outer edges in depth. */
export function readingPoint(name: 'phone' | 'map', body: Body): V3 {
  const { wrist, along, thumb, back } = handFrame(body, 1), k = (body.figure.name === 'man' ? 1 : 0.9) / 1000;
  const [a, t, p] = name === 'phone' ? PHONE : PAGE;
  return add(add(add(wrist, along, a * k), thumb, t * k), back, -(name === 'phone' ? p : p + 13) * k);
}

export function heldPart(name: HeldName, body: Body): Mesh[] {
  if (name === 'coat') return coatOver(body);
  const { wrist, along, thumb, back } = handFrame(body, 1), k = (body.figure.name === 'man' ? 1 : 0.9) / 1000, palm: V3 = [-back[0], -back[1], -back[2]];
  const hold = rigid(B.hand + RIGHT_ARM);
  const at = (a: number, t: number, p: number): V3 => add(add(add(wrist, along, a * k), thumb, t * k), palm, p * k);
  const real = (v: number): number => v / 1000;
  return [1, 2, 4].map((every) => {
    const out = new MeshBuilder();
    if (name === 'phone') {
      // 148 by 72 by 8 mm with a glass front, slantwise across the palm.
      const tall = add([0.8 * thumb[0], 0.8 * thumb[1], 0.8 * thumb[2]], along, 0.6), wide = add([0.8 * along[0], 0.8 * along[1], 0.8 * along[2]], thumb, -0.6);
      pillow(out, { c: at(...PHONE), axes: [wide, tall, palm], r: [real(36), real(74), real(4.2)], square: [9, 5], slot: SLOT.prop, hold, rows: 4, cols: 12 }, every === 4 ? 2 : 1);
      pillow(out, { c: at(PHONE[0], PHONE[1], PHONE[2] + 4.1), axes: [wide, tall, palm], r: [real(33), real(70), real(0.7)], square: [9, 9], slot: SLOT.prop, second: true, hold, rows: 4, cols: 12 }, every === 4 ? 2 : 1);
    } else if (name === 'map') {
      // A folder half open: two leaves of 100 by 210 mm with a coloured head and pictures.
      const leaf = (u: number, v: number, lift: number): V3 => at(PAGE[0] + u * 98, PAGE[1] + v * 105, PAGE[2] + 26 * Math.abs(u) + lift);
      for (const [from, to, second, lift] of [[-1, 0.55, false, 0], [0.55, 1, true, 0.2]] as const)
        for (const side of [0, 1]) ribbon(out, [from, to].map((v) => [-1, -0.5, -0.04, 0.04, 0.5, 1].map((u) => leaf(u, v, side * 1.2 + (side === 0 ? -lift : lift)))), false, side === 1, { slot: SLOT.prop, sheet: 0, second, hold: () => hold, shade: (_i, j) => (j === 2 || j === 3 ? 0.8 : 1) }, 1);
      for (const [u, v, w, h] of [[-0.5, 0.1, 0.34, 0.3], [-0.5, -0.6, 0.34, 0.22], [0.5, -0.25, 0.36, 0.62]] as const)
        ribbon(out, [v - h, v + h].map((y) => [u - w, u + w].map((x) => leaf(x, y, 1.6))), false, true, { slot: SLOT.prop, sheet: 0, second: true, hold: () => hold, shade: () => 0.9 }, 1);
    } else {
      const cols = every === 4 ? 6 : 16, low = at(82, -52, 40), high = at(82, 52, 40), lid = at(82, 60, 40);
      rod(out, low, high, real(29), real(38.5), cols, { slot: SLOT.prop, hold, shut: true });
      rod(out, high, lid, real(40.5), real(37), cols, { slot: SLOT.prop, second: true, hold, shut: true });
      // The sleeve that keeps fingers from burning.
      if (every < 4) rod(out, at(82, -22, 40), at(82, 24, 40), real(32.6), real(36.8), cols, { slot: SLOT.prop, second: true, hold });
    }
    return out.done();
  });
}
