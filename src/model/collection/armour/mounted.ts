/**
 * The armours for man and horse of the Arms and Armor Court, each as itself: one geometry in metres, hooves on y = 0, facing +X, the horse's
 * middle over the origin. Horse, bard, saddle, rider, reins, stirrups and lance are built apart and merged. The Freyberg armour (22874) is built
 * from The Met's photographs of it (docs/research/interior-images.md #95, #96, #97, #98 and #99); the horse's body is the sculpture kit's
 * (../sculpture/horse/horse.ts), in this kit's frame and pose.
 */
import { Matrix4, Vector3 } from './vec.js';

import { horseBody } from '../sculpture/horse/horse.js';

import { crinet, crupper, peytral, peytralEdge, saddle } from './bard.js';
import type { Bard } from './bard.js';
import { ribbon } from './fittings.js';
import { man, topOf } from './figure.js';
import type { Suit } from './figure.js';
import { horseJoints, horseLofts } from './horse.js';
import type { HorseLofts, HorsePose } from './horse.js';
import { ringNormal, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import { span } from './curve.js';
import { palette } from './roles.js';
import { riding, trunkMatrix } from './rig.js';
import type { Pose } from './rig.js';
import { ETCHED, Sculpt } from './sculpt.js';
import type { Built, Level, Palette } from './sculpt.js';
import { shaffron } from './shaffron.js';
import { BRIGHT, GERMAN, MILANESE, WORKED } from './riders.js';

export interface Mounted {
  readonly id: number;
  readonly title: string;
  /** The rider's armour, and its height standing (helmet top to sole), in metres. */
  readonly suit: Suit;
  readonly riderHeight: number;
  readonly bard: Bard;
  readonly pose: HorsePose;
  readonly colours: Palette;
  /** The reins' role (leather, or steel for a chain), and whether the rider carries a lance. */
  readonly reins: string;
  readonly lance: boolean;
  /** How the rider sits, where it differs from the kit's riding pose: the trunk's lean and the head's nod (radians), the left knee and ankle. */
  readonly seat?: {
    readonly lean: number;
    readonly pitch: number;
    /** The head's turn to the rider's left on the trunk, and the trunk's own turn to his left about the spine, radians. */
    readonly yaw?: number;
    readonly twist?: number;
    readonly knee: readonly [number, number, number];
    readonly ankle: readonly [number, number, number];
    /** The hands on the reins: the left elbow, wrist and knuckles; the right arm mirrors it, unless the rider carries a lance. */
    readonly reins?: readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
  };
}

/**
 * The kit's riding pose, with the trunk, head and legs as `seat` gives them; the right leg mirrors the left. A rider who carries a lance holds it in
 * his right fist as the riding pose does, kept where that pose puts it beside the horse's neck however his trunk turns, and `out` further out to
 * his right, so that the shaft clears the saddle and the horse's barrel.
 */
/**
 * How much further out to his right a seated rider holds his lance than the riding pose does: 13 cm, the least that keeps the shaft 8 mm clear of
 * the saddle's flap and the sabaton by his stirrup, as 22874 measured at 1 cm steps (./mounted.test.ts holds 5 mm).
 */
const OUT = new Vector3(-0.13, 0, 0);

function seated(seat: Mounted['seat'], lance: boolean): Pose {
  const base = riding();
  if (seat === undefined) return base;
  const knee = new Vector3(...seat.knee);
  const ankle = new Vector3(...seat.ankle);
  const mirror = (p: Vector3): Vector3 => new Vector3(-p.x, p.y, p.z);
  const left = { ...base.left, knee, ankle };
  const right = { ...base.right, knee: mirror(knee), ankle: mirror(ankle) };
  const head = { yaw: seat.yaw ?? base.head.yaw, pitch: seat.pitch };
  const twist = seat.twist ?? 0;
  if (seat.reins === undefined) return { ...base, lean: seat.lean, twist, head, left, right };
  const [elbow, wrist, knuckle] = seat.reins.map((p) => new Vector3(...p));
  if (elbow === undefined || wrist === undefined || knuckle === undefined) throw new Error('the reins need an elbow, a wrist and the knuckles');
  // The hands stay on the reins as the trunk turns: their places are given as if it did not, so each is turned back by the trunk's turn.
  const unturn = new Matrix4().makeRotationY(-twist);
  const back = (p: Vector3): Vector3 => p.clone().applyMatrix4(unturn);
  return {
    ...base,
    lean: seat.lean,
    twist,
    head,
    left: { ...left, elbow: back(elbow), wrist: back(wrist), knuckle: back(knuckle) },
    right: lance
      ? { ...right, elbow: back(base.right.elbow.clone().add(OUT.clone().multiplyScalar(0.6))), wrist: back(base.right.wrist.clone().add(OUT)), knuckle: back(base.right.knuckle.clone().add(OUT)) }
      : { ...right, elbow: back(mirror(elbow)), wrist: back(mirror(wrist).add(new Vector3(0, -0.01, -0.03))), knuckle: back(mirror(knuckle).add(new Vector3(0, -0.01, -0.03))), curl: base.left.curl, thumb: mirror(base.left.thumb) },
  };
}

export const MOUNTED: readonly Mounted[] = [
  {
    id: 22874,
    title: 'Armor for Man and Horse Presumably Made for Baron Pankraz von Freyberg',
    suit: GERMAN,
    riderHeight: 1.75,
    bard: { shaffron: { spike: 'star', cheeks: true, curl: false }, crinet: { count: 10, reach: 1.15, mail: true }, peytral: { bosses: true, scallop: true, flare: 1 }, crupper: 'straps', flanchards: false, banded: false, rivets: true, rivetRole: 'steel', cloth: 'saddle', edging: 'velvet' },
    // The head and neck as horse-1 fitted them to the Freyberg photograph (2026-12-17): the poll 8 cm forward and 2 cm up, the head bent 4° at
    // the poll, turned 45° to the horse's left, 0.63 m from poll to chin.
    pose: { raised: -1, lift: 1, tuck: 0.2, head: { poll: [0.94, 2.23], bend: (4 * Math.PI) / 180, turn: Math.PI / 4, length: 0.63 } },
    colours: BRIGHT,
    reins: 'plated',
    // The court's photographs show its rider with a lance upright in his right fist (docs/research/interior-images.md #P7 and #27), though The
    // Met's own photographs of the object show none.
    lance: true,
    // Leaning forward over the reins, the trunk turned 26° to his left (the breastplate seen nearly square in DT271706) and the head 9° back
    // from it, bowed; the knee out to the side over the horse's barrel and a little forward of the hip, the foot
    // under it; the hands 0.3 m before the elbows on the reins over the withers (DT271706 overlaid on the render).
    seat: { lean: 0.2, pitch: 0.12, yaw: -0.15, twist: 0.45, knee: [0.34, 0.615, 0.1], ankle: [0.32, 0.2, 0.05], reins: [[0.27, 1.1, 0], [0.15, 1.06, 0.25], [0.11, 1.03, 0.33]] },
  },
  {
    id: 35772,
    title: 'Armor for Man and Horse',
    suit: MILANESE,
    riderHeight: 1.75,
    bard: { shaffron: { spike: 'twist', cheeks: true, curl: true }, crinet: { count: 12, reach: 1.35, mail: false }, peytral: { bosses: false, scallop: true, flare: 0.8 }, crupper: 'plate', flanchards: true, banded: true, rivets: true, cloth: 'saddle', edging: 'strap' },
    pose: { raised: 1, lift: 0.7, tuck: 0.6 },
    colours: WORKED,
    reins: 'steel',
    lance: true,
  },
];

/** Points every `step` metres along a path, by its length. */
function resample(path: readonly Vector3[], step: number): Vector3[] {
  const out: Vector3[] = [];
  let carried = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    if (a === undefined || b === undefined) continue;
    const length = a.distanceTo(b);
    for (let s = carried; s < length; s += step) out.push(a.clone().lerp(b, s / length));
    carried = (Math.ceil((length - carried) / step) * step + carried) - length;
  }
  const last = path[path.length - 1];
  if (last !== undefined) out.push(last.clone());
  return out;
}

/**
 * Reins from the bit to the bridle hand, the bit's shanks, a girth, stirrups with their leathers, and the lance. All in the horse's frame. The
 * reins are dark leather 25 mm wide; a 'plated' rein carries steel plates 34 mm wide and 70 mm long along it, as the Freyberg horse's does.
 */
function tack(sc: Sculpt, piece: Mounted, lofts: HorseLofts, pose: Pose, place: (p: Vector3) => Vector3, upper: (p: Vector3) => Vector3): void {
  sc.part('reins', () => {
    const down = new Vector3(0, -1, 0);
    const centres = span(0, 1, 21).map((t) => lofts.neck.ring(t).c.clone());
    // A smooth run through the waypoints (Catmull-Rom), one point every `step` metres or so, each span sagging `sag` more at its middle.
    const through = (way: readonly Vector3[], step: number, sag = 0): Vector3[] => {
      const out: Vector3[] = [];
      for (let k = 0; k + 1 < way.length; k++) {
        const [p0, p1, p2, p3] = [way[k - 1] ?? way[k], way[k], way[k + 1], way[k + 2] ?? way[k + 1]];
        if (p0 === undefined || p1 === undefined || p2 === undefined || p3 === undefined) continue;
        const n = Math.max(2, Math.ceil(p1.distanceTo(p2) / step));
        for (let i = 0; i < n; i++) {
          const u = i / n;
          const [u2, u3] = [u * u, u * u * u];
          const w0 = -0.5 * u3 + u2 - 0.5 * u;
          const w1 = 1.5 * u3 - 2.5 * u2 + 1;
          const w2 = -1.5 * u3 + 2 * u2 + 0.5 * u;
          const w3 = 0.5 * u3 - 0.5 * u2;
          out.push(new Vector3().addScaledVector(p0, w0).addScaledVector(p1, w1).addScaledVector(p2, w2).addScaledVector(p3, w3).addScaledVector(down, sag * Math.sin(Math.PI * u)));
        }
      }
      const last = way[way.length - 1];
      if (last !== undefined) out.push(last.clone());
      return out;
    };
    // `p` pushed out to `off` from the loft's surface when it lies nearer the loft's spine than that, round the nearest of its rings.
    const clearOf = (loft: Loft, p: Vector3, off: number): Vector3 => {
      let ring = loft.ring(0);
      for (const t of span(0, 1, 41)) {
        const r = loft.ring(t);
        if (r.c.distanceToSquared(p) < ring.c.distanceToSquared(p)) ring = r;
      }
      const d = p.clone().sub(ring.c);
      const [x, z] = [d.dot(ring.s), d.dot(ring.f)];
      const q = ringPoint(ring, Math.atan2(x, z), off);
      const e = q.clone().sub(ring.c);
      if (Math.hypot(x, z) >= Math.hypot(e.dot(ring.s), e.dot(ring.f))) return p;
      const spine = new Vector3().crossVectors(ring.s, ring.f).normalize();
      return q.addScaledVector(spine, d.dot(spine) - e.dot(spine));
    };
    const clear = (p: Vector3, off: number): Vector3 => clearOf(lofts.neck, clearOf(lofts.head, p, off - 0.01), off);
    // A loop of radius `r` round `c` in the plane of `u` and `v`.
    const loop = (c: Vector3, u: Vector3, v: Vector3, r: number, n: number): Vector3[] => span(0, 2 * Math.PI, n + 1).map((q) => c.clone().addScaledVector(u, r * Math.cos(q)).addScaledVector(v, r * Math.sin(q)));
    // The curb bit's S-shanks (DT271706): 18 cm from each corner of the mouth, hanging almost plumb, bowed forward then back, a ring at each end.
    const hang = new Vector3().addScaledVector(lofts.axis, 0.35).addScaledVector(down, 0.65).normalize();
    const ahead = lofts.face.clone().addScaledVector(hang, -lofts.face.dot(hang)).normalize();
    const shanks = [-1, 1].map((side) => {
      const out = lofts.side.clone().multiplyScalar(side);
      const bit = ringPoint(lofts.head.ring(0.87), side * 1.9, 0.02);
      const points = span(0, 1, sc.far ? 3 : 11).map((s) => bit.clone().addScaledVector(hang, 0.18 * s).addScaledVector(ahead, 0.018 * Math.sin(2 * Math.PI * s)).addScaledVector(out, 0.006 * s));
      return { side, out, points };
    });
    sc.as('steel', () => {
      for (const { out, points } of shanks) {
        sc.tube(points, points.map((_, k) => 0.0055 - 0.0015 * (k / Math.max(1, points.length - 1))), sc.far ? 3 : 6);
        if (sc.far) continue;
        const [top, end] = [points[0], points[points.length - 1]];
        if (top === undefined || end === undefined) continue;
        const ring = loop(top.clone().addScaledVector(out, 0.004), hang, ahead, 0.021, 14);
        sc.tube(ring, ring.map(() => 0.0032), 5);
        const foot = loop(end.clone().addScaledVector(hang, 0.014), hang, ahead, 0.014, 12);
        sc.tube(foot, foot.map(() => 0.0028), 5);
      }
      // The curb chain from shank to shank halfway down them, hanging a little back under the chin: links 17 mm long, each turned a quarter
      // from the last.
      const [a0, a1] = [shanks[0]?.points[5], shanks[1]?.points[5]];
      if (!sc.far && a0 !== undefined && a1 !== undefined) {
        const middle = a0.clone().lerp(a1, 0.5).addScaledVector(ahead, -0.012).addScaledVector(down, 0.015);
        const path = resample(through([a0, middle, a1], 0.004), 0.016);
        for (let k = 0; k + 1 < path.length; k++) {
          const [p, q] = [path[k], path[k + 1]];
          if (p === undefined || q === undefined) continue;
          const along = new Vector3().subVectors(q, p).normalize();
          const across = new Vector3().crossVectors(along, k % 2 === 0 ? hang : ahead).normalize();
          const mid = p.clone().lerp(q, 0.5);
          const link = span(0, 2 * Math.PI, 9).map((r) => mid.clone().addScaledVector(along, 0.0085 * Math.cos(r)).addScaledVector(across, 0.005 * Math.sin(r)));
          sc.tube(link, link.map(() => 0.0017), 3);
        }
      }
    });
    for (const { side, out, points } of shanks) {
      const [bit, foot] = [points[0], points[points.length - 1]];
      if (bit === undefined || foot === undefined) continue;
      // Both reins to the bridle hand, the left; the right holds the lance.
      const hand = upper(pose.left.knuckle).add(new Vector3(0.012, -0.022, side * 0.018));
      // Beside the neck below the crinet's edge, lying on the mail (the neck's angle 0 is its crest; this side's angles have its sign).
      const beside = (t: number, a: number, off: number): Vector3 => ringPoint(lofts.neck.ring(t), side * a, off);
      // The off side's reins cross the withers over the crinet's last lame, in front of the saddle's bow, to the hand on the near side.
      const across = side > 0 ? [beside(0.36, 1.2, 0.05), ringPoint(lofts.neck.ring(0.32), 0, 0.06), ringPoint(lofts.neck.ring(0.33), -1.1, 0.05)] : [];
      // The strap's face: the head's side at the bit, then out from the neck's spine (the nearest of its rings' centres), square to the strap.
      const faces = (path: readonly Vector3[]): Vector3[] =>
        path.map((p, k) => {
          let best = centres[0] ?? p;
          for (const c of centres) if (c.distanceToSquared(p) < best.distanceToSquared(p)) best = c;
          const tangent = new Vector3().subVectors(path[Math.min(path.length - 1, k + 1)] ?? p, path[Math.max(0, k - 1)] ?? p).normalize();
          const fromNeck = p.clone().sub(best);
          const n = out.clone().lerp(fromNeck.lengthSq() > 1e-9 ? fromNeck.normalize() : out, Math.min(1, k / Math.max(1, 0.2 * path.length)));
          n.addScaledVector(tangent, -n.dot(tangent));
          return n.lengthSq() > 1e-9 ? n.normalize() : out.clone();
        });
      // The leather rein from the ring at the mouth, 22 mm: on this side straight back to the hand, sagging 7 cm, lying out over the neck where
      // the line would pass into it; on the off side back along the far side of the jaw and the neck, and over the withers.
      const reinWay =
        side < 0
          ? [bit, ...[0.25, 0.5, 0.75].map((u) => clear(bit.clone().lerp(hand, u).addScaledVector(down, 0.07 * Math.sin(Math.PI * u)), 0.04)), hand]
          : [bit, ringPoint(lofts.head.ring(0.68), 2.05, 0.055), clear(beside(0.8, 2.05, 0.045), 0.045), clear(beside(0.5, 1.9, 0.045), 0.045), ...across, hand];
      const rein = through(reinWay, sc.far ? 0.08 : 0.012, 0.008);
      ribbon(sc, rein, faces(rein), 0.022, 'leather');
      if (piece.reins !== 'plated') continue;
      // The plated rein (DT271706): from the shank's foot a short strap, then steel plates 34 mm wide on leather, 16 cm long and hinged end to
      // end, riveted along both edges and etched down the middle. On this side it lies just over the peytral's upper edge to the hand.
      const way =
        side < 0
          ? [foot, peytralEdge(piece.bard, side * 0.5, 0.03).add(new Vector3(0, 0.05, 0)), peytralEdge(piece.bard, side * 0.9, 0.03).add(new Vector3(0, 0.06, 0)), hand.clone().add(new Vector3(0.01, -0.01, 0))]
          : [foot, ringPoint(lofts.head.ring(0.72), 2.45, 0.04), clear(beside(0.78, 2.3, 0.05), 0.05), clear(beside(0.48, 2.0, 0.05), 0.05), ...across.map((p) => p.clone().add(new Vector3(0, 0.012, 0))), hand.clone().add(new Vector3(0.01, -0.01, 0))];
      const path = resample(through(way, 0.01, 0.015), sc.far ? 0.06 : 0.0125);
      const normals = faces(path);
      ribbon(sc, path, normals, 0.03, 'leather');
      if (sc.far) continue;
      const start = Math.min(path.length - 1, 8);
      const length = 14;
      for (let k = start; k + 3 < path.length; k += length - 1) {
        const run = path.slice(k, Math.min(path.length, k + length));
        const ns = normals.slice(k, k + run.length);
        // Each plate stops 2 mm short of its neighbours, so that the joint between them reads as a hairline.
        const lifted = run.map((p, i) => p.clone().addScaledVector(ns[i] ?? out, 0.0031));
        const [first, second, beforeLast, last] = [lifted[0], lifted[1], lifted[lifted.length - 2], lifted[lifted.length - 1]];
        if (first !== undefined && second !== undefined) first.lerp(second, 0.2);
        if (last !== undefined && beforeLast !== undefined) last.lerp(beforeLast, 0.2);
        ribbon(sc, lifted, ns, 0.034, 'steel', 0.0015);
        const sideways = lifted.map((p, i) => {
          const a = lifted[Math.max(0, i - 1)] ?? p;
          const b = lifted[Math.min(lifted.length - 1, i + 1)] ?? p;
          return new Vector3().crossVectors(ns[i] ?? out, new Vector3().subVectors(b, a)).normalize();
        });
        // The etched band down the middle, standing a hair proud of the plate's face so that it is drawn over it.
        const rows = [-0.0105, -0.005, 0.005, 0.0105].map((w) => lifted.map((p, i) => p.clone().addScaledVector(sideways[i] ?? out, w).addScaledVector(ns[i] ?? out, 0.0008)));
        const [r0, r1, q0] = [rows[0]?.[0], rows[0]?.[1], rows[1]?.[0]];
        const facing = r0 !== undefined && r1 !== undefined && q0 !== undefined ? new Vector3().subVectors(r1, r0).cross(new Vector3().subVectors(q0, r0)).dot(ns[0] ?? out) : 1;
        sc.as('steel', () => {
          sc.patch(rows, { flip: facing < 0, role: (_i, j) => (j === 1 ? ETCHED : undefined) });
          // Rivets along both edges, one every 5 cm.
          for (let i = 1; i < lifted.length; i += 4) {
            const p = lifted[i];
            const n = ns[i];
            const c = sideways[i];
            if (p === undefined || n === undefined || c === undefined) continue;
            for (const w of [-0.0138, 0.0138]) sc.pyramid(p.clone().addScaledVector(c, w).addScaledVector(n, 0.0008), n, 0.0022, 0.0016, 5);
          }
        });
      }
    }
  });
  sc.part('girth', () => {
    // A broad leather girth round the belly behind the elbows, from the saddle's panel on one side to the other.
    const ring = lofts.trunk.ring(0.12);
    const as = span(1.55, 2 * Math.PI - 1.55, sc.far ? 5 : 15);
    ribbon(
      sc,
      as.map((a) => ringPoint(ring, a, 0.01)),
      as.map((a) => ringNormal(ring, a)),
      0.07,
      'leather',
    );
  });
  sc.part('stirrups', () => {
    for (const [side, limb] of [
      [-1, pose.left],
      [1, pose.right],
    ] as const) {
      const ankle = place(limb.ankle);
      // A broad stirrup (DT271706): two side plates 5 cm wide from the eye down either side of the foot to a tread 10 cm deep under its ball.
      const c = new Vector3(ankle.x + 0.105, ankle.y - 0.1, ankle.z);
      const w = 0.07;
      const eye = c.clone().add(new Vector3(0, 0.15, 0));
      const out = new Vector3(0, 0, side);
      if (sc.level !== 'far') {
        // One broad band of steel: up from the eye, down round the outside of the foot, under it as the tread and up the inside, 3 cm wide at
        // the eye, 5 cm down the sides and 9 cm under the foot; its face turned out from the arch's middle. The mid form keeps it, under the
        // rider's foot, as the near form's.
        const middle = c.clone().add(new Vector3(0, 0.055, 0));
        const arch = (s: number): Vector3[] => [
          eye.clone().add(new Vector3(0, 0, s * 0.012)),
          c.clone().add(new Vector3(0, 0.12, s * w * 0.55)),
          c.clone().add(new Vector3(0, 0.085, s * w * 0.92)),
          c.clone().add(new Vector3(0, 0.04, s * w)),
          c.clone().add(new Vector3(0, 0.008, s * w * 0.93)),
          c.clone().add(new Vector3(0, -0.004, s * w * 0.6)),
        ];
        const band = [...arch(-1), ...arch(1).reverse()];
        const widths = [0.03, 0.038, 0.046, 0.052, 0.07, 0.088];
        const faces = band.map((p) => new Vector3(0, p.y - middle.y, p.z - middle.z).normalize());
        ribbon(sc, band, faces, [...widths, ...[...widths].reverse()], 'steel', 0.004);
      }
      // The leather hangs from the saddle's bar a little forward of the stirrup's eye, in front of the shin (DT271706), with a buckle a third
      // of the way up.
      const hook = new Vector3(eye.x + 0.02, 1.29, side * 0.33);
      const mid = eye.clone().lerp(hook, 0.5);
      ribbon(sc, [eye, mid, hook], out, 0.036, 'leather');
      if (!sc.far) {
        const at = eye.clone().lerp(mid, 0.6).add(new Vector3(0, 0, side * 0.004));
        const corner = (dx: number, dy: number): Vector3 => at.clone().add(new Vector3(dx, dy, 0));
        const frame = [corner(-0.025, -0.017), corner(0.025, -0.017), corner(0.025, 0.017), corner(-0.025, 0.017), corner(-0.025, -0.017)];
        sc.as('steel', () => {
          sc.tube(frame, frame.map(() => 0.0028), 5);
        });
      }
    }
  });
  if (piece.lance) {
    sc.part('lance', () => {
      // Upright in the right fist, its butt by the right stirrup: swelling either side of the necked grip.
      const grip = upper(pose.right.wrist.clone().add(new Vector3(0.02, -0.005, 0.105)));
      const at = (dy: number): Vector3 => new Vector3(grip.x - dy * 0.035, grip.y + dy, grip.z + dy * 0.01);
      sc.as('lance', () => {
        const stations: [number, number][] = [
          [-0.78, 0.016],
          [-0.72, 0.024],
          [-0.3, 0.034],
          [-0.1, 0.026],
          [-0.06, 0.018],
          [0.07, 0.018],
          [0.12, 0.03],
          [0.5, 0.034],
          [1.5, 0.026],
          [2.5, 0.015],
        ];
        // The far form keeps the shaft's ends, grip and swell.
        const kept = sc.far ? stations.filter((_s, i) => [0, 2, 5, 7, 9].includes(i)) : stations;
        sc.tube(
          kept.map(([dy]) => at(dy)),
          kept.map(([, r]) => r),
          sc.far ? 4 : 8,
        );
      });
      sc.as('steel', () => {
        if (sc.far) sc.tube([at(2.5), at(2.58), at(2.7)], [0.016, 0.02, 0.002], 4);
        else sc.tube([at(2.5), at(2.55), at(2.61), at(2.7)], [0.016, 0.022, 0.014, 0.002], 6);
      });
    });
  }
}

/** Builds one armour for man and horse. */
export function mountedArmour(piece: Mounted, overrides: Palette = {}, level: Level = 'near'): Built {
  const sc = new Sculpt('steel', level);
  // The horse's body is the sculpture kit's (./body/horse), built on this kit's joints and lofts, which the bard is laid on.
  const lofts = horseLofts(piece.pose);
  const body = horseBody({ joints: horseJoints(piece.pose), lofts }, level);
  sc.mergeFinished(body, 'coat', body.partRanges, 'horse ');
  shaffron(sc, lofts, piece.bard);
  crinet(sc, lofts, piece.bard);
  peytral(sc, piece.bard);
  crupper(sc, lofts, piece.bard);
  saddle(sc, lofts, piece.bard);
  const pose = seated(piece.seat, piece.lance);
  const k = piece.riderHeight / topOf(piece.suit);
  // The rider faces +X and sits with the fork of the body on the saddle's seat.
  const seat = ringPoint(lofts.trunk.ring(0.03), 0, 0.034).y;
  const matrix = new Matrix4()
    .makeTranslation(0.03, seat - (piece.suit.trunk.fork + 0.03) * k, 0)
    .multiply(new Matrix4().makeRotationY(Math.PI / 2))
    .multiply(new Matrix4().makeScale(k, k, k));
  sc.merge(man(piece.suit, pose, level), matrix);
  // The hands lean with the trunk (./figure.ts `man`).
  const waist = piece.suit.trunk.waist;
  const lean = trunkMatrix(pose, waist);
  tack(
    sc,
    piece,
    lofts,
    pose,
    (p) => p.clone().applyMatrix4(matrix),
    (p) => p.clone().applyMatrix4(lean).applyMatrix4(matrix),
  );
  return sc.finish(palette({ ...piece.colours, ...overrides }));
}
