/** What people carry: a phone, a museum map or a paper cup in the right hand, a coat over the left arm (./coat.ts). Places are along the fingers, toward the thumb and out of the palm, millimetres for a man's hand. */
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { rigid, type Hold } from '../rig/weights.js';
import type { Body } from '../body/form.js';
import { handFrame } from '../body/hand.js';
import { MeshBuilder, SLOT } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { coatOver } from './coat.js';
import { add, dot, pillow, rod, sub } from './strap.js';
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

/** The two cameras sit above the fingers on the back. The earpiece faces the reader. Dimensions in millimetres. */
function fittings(out: MeshBuilder, every: number, hold: Hold, centre: V3, glass: V3, wide: V3, tall: V3, back: V3): void {
  const at = (c: V3, x: number, y: number, z: number): V3 => add(add(add(c, wide, x / 1000), tall, y / 1000), back, z / 1000);
  // A fitting starts on the actual flat facets of the four-row, twelve-sided pillow. From the middle to the next row is 45 degrees, to the next column 30.
  const taper = 2 ** (1 / 9) - 1, slope = (power: number): number => (1 - Math.cos(Math.PI / 6) ** (2 / power)) * 2 ** (2 / power);
  const shell = slope(5), screen = slope(9);
  // From the foot of a bezel over its lip to the recessed glass: radius as a fraction, rise and light left.
  const rings = (profile: readonly V3[], count: number, point: (u: number, v: number, rise: number) => V3, normal: V3 = back, front = false): void => {
    const last = profile.length - 1, shade = (i: number): number => profile[i]?.[2] ?? 1;
    const rows = profile.slice(0, last).map(([r, rise]) => Array.from({ length: count }, (_, j) => {
      const a = 2 * Math.PI * j / count;
      return point(r * Math.cos(a), r * Math.sin(a), rise);
    }));
    ribbon(out, rows, true, true, { slot: SLOT.prop, sheet: 0, second: front, hold: () => hold, shade }, every);
    // Close the centre with one fan. The glass has its own facing, independent of the sloping inner wall.
    const face = (p: V3, i: number): number => out.vertex(p, normal, hold, SLOT.prop, 0, undefined, shade(i), front ? 3 : 0);
    const mid = face(point(0, 0, profile[last]?.[1] ?? 0), last);
    const edge = (rows[last - 1] ?? []).filter((_, j) => j % every === 0).map((p) => face(p, last - 1));
    edge.forEach((v, j) => { out.triangle(mid, v, edge[(j + 1) % edge.length] ?? v); });
  };
  for (const [top, radius] of [[56, 8.5], [37, 7.8]] as const) {
    rings([[1, 0, 0.25], [0.9, 1.8, 1], [0.76, 2, 1], [0.68, 1.4, 0.21], [0, 1.7, 0.48]], 12, (u, v, rise) => {
      const x = -16.5 + u * radius, y = top + v * radius;
      return at(centre, x, y, 4.2 * (1 - taper * y / 74 - shell * Math.abs(x) / 36) + rise);
    });
  }
  if (every !== 1) return;
  rings([[1, 0, 0.5], [0.86, 0.3, 0.16], [0, 0.3, 0.08]], 8, (u, v, rise) => {
    const x = -8 * u, y = 62 + v;
    return at(glass, x, y, -0.7 * (1 - taper * y / 70 - screen * Math.abs(x) / 33) - rise);
  }, [-back[0], -back[1], -back[2]], true);
  rings([[1, 0, 0.23], [0.85, 0.65, 1], [0, 0.75, 0.8]], 8, (u, v, rise) => {
    const z = 1.35 * u, y = 33 + 10 * v;
    return at(centre, -36 * (1 - taper * y / 74 - shell * Math.abs(z) / 4.2) - rise, y, z);
  }, [-wide[0], -wide[1], -wide[2]]);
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
      const centre = at(...PHONE), glass = at(PHONE[0], PHONE[1], PHONE[2] + 4.1);
      pillow(out, { c: centre, axes: [wide, tall, palm], r: [real(36), real(74), real(4.2)], square: [9, 5], slot: SLOT.prop, hold, rows: 4, cols: 12 }, every === 4 ? 2 : 1);
      // Keep the reflection of the room or sky strongest at the top, away from the gripping hand.
      const first = out.count;
      pillow(out, { c: glass, axes: [wide, tall, palm], r: [real(33), real(70), real(0.7)], square: [9, 9], slot: SLOT.prop, second: true, hold, rows: 4, cols: 12, shade: (up, face) => 0.62 + 0.2 * up + 0.18 * face }, every === 4 ? 2 : 1);
      const last = out.count;
      if (every < 4) fittings(out, every, hold, centre, glass, wide, tall, back);
      // The reader's right and up on the glass, independent of the spacing of the rounded box's rings.
      // Only the glass has these coordinates. The earpiece keeps (0, 0) even though it takes the same dye.
      const mesh = out.done(), unit = (t: number): number => Math.round(65535 * Math.max(0, Math.min(1, t + 0.5)));
      for (let i = first; i < last; i++) {
        const p = sub([mesh.position[i * 3] ?? 0, mesh.position[i * 3 + 1] ?? 0, mesh.position[i * 3 + 2] ?? 0], glass);
        mesh.chart[2 * i] = unit(-dot(p, wide) / real(66));
        mesh.chart[2 * i + 1] = unit(dot(p, tall) / real(140));
      }
      return mesh;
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
