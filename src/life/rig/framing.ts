/** Both hands on one phone. Solve the arms in the same frame as the handset, with its long edge upright.
 * Local X points to the wearer's left, Y to the top of the screen and Z away from the viewer.
 */
import { hand } from './lap.js';
import { arm } from './limbs.js';
import type { Doing } from './pose.js';
import { between, within } from './quat.js';
import { B, RIGHT_ARM } from './skeleton.js';
import type { V3 } from './skeleton.js';
import type { Rig } from './skin.js';

/** The wrists measured from the centre of the handset. Hands scale with the figure, unlike the case.
 * On the right, undo the diagonal offset to the centre (116 along, 14 to the thumb and 22 off the palm, in mm).
 * The relaxed left hand supports the other corner with its thumb, clear of the right fingertips.
 */
const RIGHT: V3 = [-0.0844, -0.0808, 0.022];
const SUPPORT: V3 = [0.0793, -0.1274, -0.0013], SMALL: V3 = [0.0793, -0.1235, -0.0023];

export function grip(d: Doing, name: 'photo' | 'phoneTwo'): number {
  return (d.stanceB === name ? d.holdB : 0) + (d.stanceA === name ? d.holdA * (1 - d.holdB) : 0);
}

function axis(x: number, y: number, z: number, s: number, c: number, up: number, ahead: number): V3 {
  const t = z * ahead - y * up;
  return [c * x + s * t, y * ahead + z * up, -s * x + c * t];
}

/** Hold a camera out in the direction of the subject. A reader keeps the phone tilted up even during a glance at a passer-by. */
export function framePhone(world: Float32Array, place: Float32Array, local: Float32Array, t: Float32Array, rig: Rig, size: number, d: Doing, camera: number, read: number): void {
  const hold = camera + read, taking = camera / hold;
  // The eyes lead the head (sim/manners.ts). Aim the back of the phone toward their subject.
  const bearing = Math.max(-1.3, Math.min(1.3, d.lookYaw + d.gazeX));
  const tilt = Math.max(-0.65, Math.min(0.82, d.lookPitch + d.gazeY));
  const yaw = d.yaw + taking * bearing, pitch = -0.92 + taking * (0.92 + tilt);
  const s = Math.sin(yaw), c = Math.cos(yaw), up = Math.sin(pitch), ahead = Math.cos(pitch);
  const small = rig.figure.name === 'woman', scale = size * rig.figure.height / 1.76, k = size * (small ? 0.9 : 1);
  const support = small ? SMALL : SUPPORT;
  const upper = Math.abs(rig.offsets[B.forearm * 3] ?? 0.3) * size, fore = Math.abs(rig.offsets[B.hand * 3] ?? 0.26) * size;
  const fx = s * ahead, fy = up, fz = c * ahead;
  const head = B.head * 3, offset = 0.032 * scale;
  const ox = (place[head] ?? 0) - s * up * offset, oy = (place[head + 1] ?? 0) + ahead * offset, oz = (place[head + 2] ?? 0) - c * up * offset;
  // Slide the whole phone closer when a steep or oblique view would make the farther wrist unreachable.
  const left = axis(...support, s, c, up, ahead), right = axis(...RIGHT, s, c, up, ahead);
  let distance = (0.445 - taking * 0.066) * scale;
  for (const side of [0, 1] as const) {
    const p = (B.arm + side * RIGHT_ARM) * 3, wrist = side === 0 ? left : right;
    const x = ox + k * wrist[0] - (place[p] ?? 0), y = oy + k * wrist[1] - (place[p + 1] ?? 0), z = oz + k * wrist[2] - (place[p + 2] ?? 0);
    const along = x * fx + y * fy + z * fz, reach = (upper + fore) * 0.978;
    distance = Math.min(distance, Math.sqrt(Math.max(0, reach * reach - x * x - y * y - z * z + along * along)) - along);
  }
  distance = Math.max(distance, 0.205 * scale);
  for (const side of [0, 1] as const) {
    const sign = side === 0 ? 1 : -1, a = B.arm + side * RIGHT_ARM, p = a * 3, wrist = side === 0 ? left : right;
    arm(world, a * 4, (a + 1) * 4, sign, place[p] ?? 0, place[p + 1] ?? 0, place[p + 2] ?? 0,
      ox + fx * distance + k * wrist[0], oy + fy * distance + k * wrist[1], oz + fz * distance + k * wrist[2], upper, fore,
      sign * c * 0.46 - s * 0.14, -0.86, -sign * s * 0.46 - c * 0.14);
    const fingers = side === 1 ? axis(0.8, 0.6, 0, s, c, up, ahead) : small ? axis(0.117, 0.785, 0.609, s, c, up, ahead) : axis(0.128, 0.838, 0.53, s, c, up, ahead);
    const back = side === 1 ? axis(0, 0, 1, s, c, up, ahead) : small ? axis(0.955, 0.079, -0.285, s, c, up, ahead) : axis(0.908, 0.117, -0.403, s, c, up, ahead);
    hand(world, (a + 2) * 4, sign, fingers, back);
    for (let j = a; j < a + 3; j++) {
      within(world, (j - 1) * 4, world, j * 4, t, 0);
      between(local, j * 4, t, 0, hold, local, j * 4);
    }
  }
}
