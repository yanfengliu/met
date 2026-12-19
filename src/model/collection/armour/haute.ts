/**
 * A haute-piece: Kunz Lochner's (23198), traced on the front photograph (sfma29.151.2 151931) as half-spans and stood on the pauldron's fitted
 * shell (measured in the armour studio, work unit 35). From the front it is a band 3.3 cm high under a roped upper edge, rising at 32° from beside the gorget, 9 cm out
 * and 1.39 m up, to 19 cm out and 1.46 m up, where a narrow fin stands on up to its tip, 20.6 cm out and 1.495 m up; from behind only the fin
 * shows over the pauldron's top, from 1.44 m (157946). Its foot stands on the main plate's front 3.3 cm under the rope and 6 cm behind it,
 * so that the face leans forward 61 degrees, toward the front, the outside and down, and shows 6 cm deep from DT271714's three-quarter view;
 * 2.5 mm thick, a twisted rope along its upper edge and up the fin, gilt studs under the rope; DT271714 shows its face dark, framed by an etched
 * band along its foot and crossed by an etched stripe in the middle.
 */
import { ETCHED } from './roles.js';
import { Vector3 } from './vec.js';

import type { Sculpt } from './sculpt.js';

type Point = readonly [number, number, number];

export interface HautePlate {
  /** The upper edge, under its rope, from the end by the gorget to the foot of the fin: metres from the shoulder joint (x outward). */
  readonly top: readonly Point[];
  /** The lower edge, standing on the top lame: a point under each of `top`'s. */
  readonly foot: readonly Point[];
  /** The fin's inner edge, on up from the last of `top` to the tip. */
  readonly fin: readonly Point[];
  /** The fin's width across at its foot; it narrows to the tip. */
  readonly width: number;
  /** Etched: a band along the foot, `border` of the face up from it, and a stripe across the face between two places along `top` (in its points). */
  readonly etch?: { readonly border: number; readonly stripe: readonly [number, number] };
  /** The face's shade, 0 to 1: it looks down on the body (and the horse), which hide the room's light from it. */
  readonly shade?: number;
  /** The studs under the rope: how many, and how far down the face (5 and 0.36 if not given). */
  readonly studs?: { readonly count: number; readonly at: number };
  /** The rope's radius (2.6 mm if not given). */
  readonly rope?: number;
}

const THICK = 0.0025;
const ROPE = 0.0026;
/** Twists of the rope to the metre, as on the pauldron's own roped edges. */
const TWISTS = 240;

/** A tube along `path` whose surface carries a rope's twist (the material draws it from the flute coordinate). */
export function rope(sc: Sculpt, path: readonly Vector3[], r: number, sides: number): void {
  const run: number[] = [0];
  for (let k = 1; k < path.length; k++) run.push((run[k - 1] ?? 0) + (path[k]?.distanceTo(path[k - 1] ?? new Vector3()) ?? 0));
  const rows = path.map((p, k) => {
    const tangent = (path[Math.min(path.length - 1, k + 1)] ?? p).clone().sub(path[Math.max(0, k - 1)] ?? p).normalize();
    const u = new Vector3().crossVectors(Math.abs(tangent.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0), tangent).normalize();
    const v = new Vector3().crossVectors(tangent, u);
    return Array.from({ length: sides }, (_, j) => {
      const a = (2 * Math.PI * j) / sides;
      return p.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(v, r * Math.sin(a));
    });
  });
  sc.patch(rows, { wrap: true, flute: (i: number, j: number) => 1 + (run[j] ?? 0) * TWISTS + i / sides });
}

export function hautePlate(sc: Sculpt, c: HautePlate, rivets: boolean): void {
  const far = sc.level === 'far';
  const top = c.top.map((q) => new Vector3(...q));
  const foot = c.foot.map((q) => new Vector3(...q));
  const fin = c.fin.map((q) => new Vector3(...q));
  const n = top.length;
  const end = top[n - 1] ?? new Vector3();
  const tip = fin[fin.length - 1] ?? end;
  // The face's normal at the fin's foot, toward the front; across the fin, outward in that plane.
  const run = end.clone().sub(top[n - 2] ?? end);
  const rise = end.clone().sub(foot[n - 1] ?? end);
  const face = new Vector3().crossVectors(run, rise).normalize();
  if (face.z < 0) face.negate();
  const along = tip.clone().sub(end).normalize();
  const across = new Vector3().crossVectors(along, face).normalize();
  if (across.x < 0) across.negate();
  // Columns along the upper edge: the face's, over its foot (with the stripe's edges among them), then the fin's, over its outer edge
  // narrowing into the tip.
  const at = (pts: readonly Vector3[], f: number): Vector3 => {
    const k = Math.max(0, Math.min(pts.length - 2, Math.floor(f)));
    return (pts[k] ?? end).clone().lerp(pts[k + 1] ?? end, f - k);
  };
  const stripe = far ? undefined : c.etch?.stripe;
  const places = stripe === undefined ? top.map((_, k) => k) : [...top.map((_, k) => k), ...stripe].sort((x, y) => x - y);
  const nf = places.length;
  const upper = [...places.map((f) => at(top, f)), ...fin];
  const lower = [...places.map((f) => at(foot, f)), ...fin.map((p, k) => p.clone().addScaledVector(across, c.width * (1 - (k + 1) / fin.length) ** 0.8))];
  const cols = far ? [0, Math.floor(nf / 2), nf - 1, upper.length - 1] : upper.map((_, k) => k);
  const normals = cols.map((k) => {
    const prev = upper[Math.max(0, k - 1)] ?? end;
    const next = upper[Math.min(upper.length - 1, k + 1)] ?? end;
    const up = (upper[k] ?? end).clone().sub(lower[k] ?? end);
    const m = up.lengthSq() < 1e-8 ? face.clone() : new Vector3().crossVectors(next.clone().sub(prev), up).normalize();
    return m.z < 0 ? m.negate() : m;
  });
  const border = far ? undefined : c.etch?.border;
  const shares = far ? [0, 1] : border === undefined ? [0, 0.34, 0.67, 1] : [0, border, 0.55, 1];
  const rows = (side: number): Vector3[][] =>
    shares.map((s) => cols.map((k, i) => (lower[k] ?? end).clone().lerp(upper[k] ?? end, s).addScaledVector(normals[i] ?? face, (side * THICK) / 2)));
  const front = rows(1);
  const rear = rows(-1);
  // A patch's front is its columns' run crossed with its rows' (foot to top): toward +z, the face; the rear is turned over. On the face the
  // band along the foot and the stripe are etched.
  const first = stripe === undefined ? -1 : places.indexOf(stripe[0]);
  const shade = c.shade;
  sc.patch(front, {
    ...(border === undefined ? {} : { role: (i: number, j: number) => ((j === 0 && i < nf - 1) || i === first ? ETCHED : undefined) }),
    ...(shade === undefined ? {} : { shade: () => shade }),
  });
  sc.patch(rear, { flip: true });
  const pairs: [Vector3[], Vector3[]][] = [
    [front[0] ?? [], rear[0] ?? []],
    [front[front.length - 1] ?? [], rear[rear.length - 1] ?? []],
    [front.map((r) => r[0] ?? end), rear.map((r) => r[0] ?? end)],
    [front.map((r) => r[r.length - 1] ?? end), rear.map((r) => r[r.length - 1] ?? end)],
  ];
  for (const [a, b] of pairs) {
    sc.strip(a, b);
    sc.strip(b, a);
  }
  if (far) return;
  // The rope along the upper edge and up the fin, over the tip and a little way down its outer edge.
  const round = [0.25, 0.5, 0.75, 1].map((s) => tip.clone().addScaledVector(across, 0.004 * Math.sin(Math.PI * s * 0.5)).addScaledVector(along, 0.003 * Math.cos(Math.PI * s * 0.5) - 0.006 * s));
  rope(sc, [...upper, ...round], c.rope ?? ROPE, 8);
  if (rivets) {
    const count = c.studs?.count ?? 5;
    const down = c.studs?.at ?? 0.36;
    sc.as('gilt', () => {
      for (let s = 0; s < count; s++) {
        const x = (count === 5 && c.studs === undefined ? [0.12, 0.3, 0.5, 0.7, 0.88][s] ?? 0.5 : (s + 0.5) / count) * (n - 1);
        const a = at(top, x);
        const b = at(foot, x);
        const k = Math.max(0, Math.min(n - 2, Math.floor(x)));
        const m = new Vector3().crossVectors((top[k + 1] ?? end).clone().sub(top[k] ?? end), a.clone().sub(b)).normalize();
        if (m.z < 0) m.negate();
        sc.stud(a.lerp(b, down).addScaledVector(m, THICK / 2), m, 0.0032, 0.0025, c.studs === undefined ? 6 : 8);
      }
    });
  }
}
