/**
 * The bare head horse-1 sculpted on this kit's 22874 pose (its sheet: .shots/sculpture-dev/horse/cmp-fbh-0.jpg), as its outer surface's
 * distance from this kit's head loft, in metres along the loft's normal (positive outside it). Rows are the loft's t; columns the angle from the
 * face toward either side, in degrees (the head is symmetric). The face's front lies 6 mm inside the loft; the eyelids reach 0 to +3 mm at t
 * 0.35 to 0.4 between 60° and 90°; the jowls stand out 17 to 39 mm between t 0.45 and 0.7 from 90° to 150°, where the cheek plates hang; the
 * nostrils 5 to 23 mm at t 0.93 to 1 between 30° and 60°; at t 0.85 to 1 the 180° column is the chin. The shaffron, cheek plates and crown
 * plate lie at their own offsets plus max(0, this), so that they stand outside the head.
 */
const AT = [-0.03, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.93, 0.96, 1];
const ANGLE = [0, 30, 60, 90, 120, 150, 180];
const MM = [
  [-44, -50, -53, -8, -59, -74, -1],
  [-26, -30, -31, -21, -30, -16, 10],
  [-11, -12, -12, -11, -11, -7, 18],
  [-7, -7, -7, -7, -6, -5, -1],
  [-6, -6, -6, -6, -6, -6, -25],
  [-6, -6, -11, -6, -6, -9, -43],
  [-6, -7, -14, -6, -6, -15, -58],
  [-6, -7, -9, -6, -5, -51, -68],
  [-6, -6, -1, -3, 0, -55, -69],
  [-6, -6, 4, 3, 7, -49, -64],
  [-6, -6, -4, 12, 17, 3, -56],
  [-6, -6, -2, 16, 25, 18, -49],
  [-6, -6, -1, 17, 31, 29, -39],
  [-6, -6, -3, 16, 33, 37, 30],
  [-6, -6, -5, 9, 29, 39, -16],
  [-6, -6, -6, -3, 15, 29, -10],
  [-6, -6, -6, -6, -2, 10, -11],
  [-6, -6, -6, -6, -4, 5, -12],
  [-2, -2, -2, -1, -2, 12, 45],
  [6, 15, 14, 8, 5, 21, 51],
  [10, 22, 19, 10, 7, 25, 48],
  [13, 20, 21, 9, 6, 26, 43],
  [13, 12, 12, 6, 2, 11, 32],
];

/** Index and share between the two entries of `keys` either side of `x`, clamped to the ends. */
function between(keys: readonly number[], x: number): [number, number] {
  const last = keys.length - 1;
  if (x <= (keys[0] ?? 0)) return [0, 0];
  if (x >= (keys[last] ?? 0)) return [last - 1, 1];
  let i = 0;
  while (x > (keys[i + 1] ?? Infinity)) i++;
  const a = keys[i] ?? 0;
  const b = keys[i + 1] ?? a;
  return [i, b > a ? (x - a) / (b - a) : 0];
}

/** How far the sculpted head stands outside the head loft at `t` and angle `a` (radians from the face, either side), in metres. */
export function headSurface(t: number, a: number): number {
  const deg = Math.min(180, (Math.abs(a) * 180) / Math.PI);
  const [i, s] = between(AT, t);
  const [j, r] = between(ANGLE, deg);
  const at = (row: number, col: number): number => MM[row]?.[col] ?? 0;
  const near = at(i, j) + (at(i, j + 1) - at(i, j)) * r;
  const far = at(i + 1, j) + (at(i + 1, j + 1) - at(i + 1, j)) * r;
  return (near + (far - near) * s) / 1000;
}

/** How far a plate laid `off` outside the head loft must stand instead, so that it clears the sculpted head. */
export function clearHead(t: number, a: number, off: number): number {
  return off + Math.max(0, headSurface(t, a));
}
