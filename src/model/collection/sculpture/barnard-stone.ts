/** The roughly pointed stone below the men is part of the work. The
 * gallery's separate architectural pedestal lies beneath the bottom plane. */
import type { Out } from './out.js';
import { lerp, mix, noise, sub, add } from './vec.js';
import type { V3 } from './vec.js';

type Plan = readonly [x: number, z: number];

/** Subdivide each arris in proportion to its length, retaining the corners. */
function walk(points: Plan[], spans: number): Plan[] {
  let length = 0;
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i] ?? [0, 0], [a, b] = points[i - 1] ?? [0, 0];
    length += Math.hypot(x - a, z - b);
    distances.push(length);
  }
  const result: Plan[] = [];
  for (let i = 1; i < points.length; i++) {
    const count = Math.round(spans * (distances[i] ?? 0) / length) - result.length;
    const [x, z] = points[i - 1] ?? [0, 0], [a, b] = points[i] ?? [0, 0];
    for (let k = 0; k < count; k++) result.push([mix(x, a, k / count), mix(z, b, k / count)]);
  }
  return result;
}

function block(o: Out): void {
  const w = o.far ? 22 : 62, d = o.far ? 11 : 29;
  const a: Plan = [-853, 311], b: Plan = [1256, -3], c: Plan = [1271, -401], f: Plan = [-820, -476];
  const points = [
    ...walk([a, [-834, 379], [198, 580], [248, 580], b], w),
    ...walk([b, [1275, -56], [1288, -368], c], d),
    ...walk([c, [1244, -437], [739, -555], [282, -604], [-566, -588], [-772, -521], f], w),
    ...walk([f, [-842, -411], [-861, 281], a], d),
  ];
  const count = points.length, levels = o.far ? 7 : 15;
  const wall = (i: number, j: number): V3 => {
    const [x, z] = points[i] ?? [0, 0], t = j / levels;
    const stroke = noise(x / 21 - t * 9, z / 23 + t * 3, 13 * t);
    const chip = noise(x / 13, z / 15, t * 17);
    const p = 1 - .022 * Math.exp(-t * 21) - .042 * Math.exp((t - 1) * 14) +
      (1 - .81 * t ** 6) * (.006 * stroke + .004 * chip);
    return [190 + (x - 190) * p, t * (207 + 6 * noise(x / 143, z / 130) + 4 * chip), z * p];
  };
  o.grid(count, levels + 1, wall, {
    wrap: true, shade: (i, j) => .89 + .15 * noise(i * 1.31 - j * .79, j * .83),
  });
  const underside = o.vertex(193, 0, -42, 0, -1, 0);
  const floor = points.map((_, i) => o.vertex(...wall(i, 0), 0, -1, 0));
  for (const [i, k] of floor.entries()) o.tri(underside, floor[(i + 1) % count] ?? 0, k);

  // Transfinite interpolation between the four broken edges of the slab.
  // The interior grid carries the contact shadows under the legs and elbow.
  const rim = points.map((_, i) => wall(i, levels));
  const at = (i: number): V3 => rim[i % count] ?? [0, 0, 0];
  o.grid(w + 1, d + 1, (i, j) => {
    const front = at(i), rear = at(w * 2 + d - i), left = at(count - j), right = at(w + j);
    if (j === 0) return front;
    if (j === d) return rear;
    if (i === 0) return left;
    if (i === w) return right;
    const u = i / w, v = j / d;
    const line = lerp(lerp(at(0), at(w), u), lerp(at(w * 2 + d), at(w + d), u), v);
    const [x,, z] = sub(add(lerp(front, rear, v), lerp(left, right, u)), line);
    return [x, 207 + 4 * noise(x / 87, z / 93) + 1.6 * noise(x / 16, z / 17), z];
  });
}

export function stone(out: Out): void {
  out.part('stone', () => { out.as('rough', () => { block(out); }); });
}
