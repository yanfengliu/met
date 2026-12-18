/**
 * The legs' masses, on the armour rig's joints. A foreleg: the upper arm from the point of the shoulder to the elbow with the triceps behind it
 * (the trunk's to draw); the forearm, a wedge of muscle widest under the elbow and narrowing into the knee, with the elbow's point behind its
 * top; the knee's broad flat block with the bone that stands out behind it; the cannon, flat from the side, its bone in front and its tendon
 * behind with a groove between; the fetlock's rounded joint with the sesamoids' bulge behind and the ergot under it; the sloping pastern; the
 * hoof, leaning to the toe so its coronet falls to the heel, flaring to the ground, its sole flat on the ground (or, raised, facing back and up).
 * A hind leg: the thigh's mass over the quarters' side, the hamstrings from the point of the buttock, the stifle (the trunk's); the gaskin, a
 * wedge of muscle with the calf behind and the cord to the point of the hock; the hock; then cannon, fetlock, pastern and hoof as in front.
 * Every leg is one field (its region); its top goes into the trunk's field too, fading away from the junction, and the trunk's masses into
 * the leg's, so the two wraps agree where they meet. The sizes are measured from the photographs (the Freyberg group's left side).
 */
import { CARVE } from '../field.js';
import { add, basisFrom, cross, dot, len, lerp, mul, norm, sub } from '../vec.js';
import type { M3, V3 } from '../vec.js';
import type { Beast, Into } from './beast.js';
import { at, bone, on } from './rig.js';
import type { Bone, HorseRig } from './rig.js';

/**
 * A hoof's frame: the coronet's centre, the way down to its sole, the way to its toe and across it, its height there, how far its wall leans
 * to the toe for each metre of height, the heel bulbs' middle, its size against a standing hoof's, and whether it stands.
 */
export interface Hoof {
  readonly c: V3;
  readonly down: V3;
  readonly toe: V3;
  readonly side: V3;
  readonly height: number;
  readonly lean: number;
  readonly heel: V3;
  readonly size: number;
  readonly standing: boolean;
}

export interface Leg {
  readonly name: string;
  readonly side: -1 | 1;
  readonly z: number;
  readonly hind: boolean;
  /** The upper bone (point of the shoulder to the elbow; hip to stifle), the middle (forearm; gaskin), cannon and pastern. */
  readonly upper: Bone;
  readonly middle: Bone;
  readonly cannon: Bone;
  readonly pastern: Bone;
  readonly hoof: Hoof;
  /** Where the leg meets the trunk: the centre the two fields fade from. */
  readonly junction: V3;
  readonly region: string;
}

const deg = (a: number): number => (a * Math.PI) / 180;

/** The frame of a mass along a bone: y along it, z to its front. */
const along = (b: Bone): M3 => basisFrom(b.dir, b.front);

/** How far a standing hoof's wall leans to its toe for each metre of its height: with the toe's flare, the toe then stands at about 50 degrees. */
const LEAN = 0.5;

function hoofOf(coronet: V3, pastern: number, out: -1 | 1, lift: number): Hoof {
  if (coronet[1] < 0.12) {
    const heel = add(add(coronet, [0, -0.036, 0]), [-0.046, 0, 0]);
    return { c: coronet, down: [0, -1, 0], toe: [1, 0, 0], side: [0, 0, 1], height: coronet[1], lean: LEAN, heel, size: 1, standing: true };
  }
  // A raised hoof hangs from its pastern toe down, its sole facing back and a little up, and turned out toward the horse's own side (the
  // Freyberg photograph shows its sole and heels from the left front).
  const a = deg(pastern - 32);
  const toe: V3 = [Math.cos(a), Math.sin(a), 0];
  const turn = deg(10) * lift;
  const down = norm(add(mul([Math.sin(a), -Math.cos(a), 0], Math.cos(turn)), [0, 0, out * Math.sin(turn)]));
  // The Freyberg horse's raised hoof is an angular block, bigger than a standing hoof seen from the side (about 16 by 21 cm on the sheet),
  // its wall near square to its sole, its heels well back from the coronet with a notch between them and the fetlock's knob.
  const height = 0.072 + 0.03 * lift;
  const heel = add(add(coronet, mul(down, 0.03 + 0.035 * lift)), mul(toe, -(0.046 + 0.014 * lift)));
  return { c: coronet, down, toe, side: norm(cross(down, toe)), height, lean: LEAN - 0.3 * lift, heel, size: 1 + 0.12 * lift, standing: false };
}

/** Where a hoof's sole is: below the coronet by its height and toward its toe by its lean. */
export function soleOf(h: Hoof): V3 {
  return add(add(h.c, mul(h.down, h.height)), mul(h.toe, h.lean * h.height));
}

/** The four legs of a rig, left fore, right fore, left hind, right hind. */
export function legsOf(rig: HorseRig): Leg[] {
  const legs: Leg[] = [];
  for (const s of rig.joints) {
    const side = s.side;
    const name = side < 0 ? 'L' : 'R';
    const f = s.fore;
    const z = s.foreZ;
    // The rig carries a raised foreleg as the Freyberg photograph shows it (forelegJoints in the armour kit's horse.ts, from the sculpture
    // studio's measures): the elbow 0.06 up and forward of the standing rig's, so the forearm stands about 40 degrees from upright, the pastern back near
    // level and the coronet at its end. The upper arm ends at the elbow the leg would have without that move, E0.
    const lift = Math.min(1, Math.max(0, (f.elbow[1] - 0.875) / 0.115));
    const E = at(f.elbow, z);
    const E0 = at([f.elbow[0] - 0.06 * lift, f.elbow[1] - 0.06 * lift], z);
    // The point of the shoulder goes forward and up as the leg reaches forward, back as it stands back under the body.
    const reach = Math.max(0, (E0[0] - 0.5) / 0.07);
    const back = Math.max(0, (0.5 - E0[0]) / 0.14);
    const S: V3 = [0.735 + 0.035 * reach - 0.07 * back, 1.105 + 0.035 * reach - 0.015 * back, side * 0.15];
    const K = at(f.knee, z);
    const F = at(f.fetlock, z);
    const pastern = f.pastern;
    const C = at(f.coronet, z);
    legs.push({
      name: `fore${name}`,
      side,
      z,
      hind: false,
      upper: bone(S, E0),
      middle: bone(E, K),
      cannon: bone(K, F),
      pastern: bone(F, C),
      hoof: hoofOf(C, pastern, side, lift),
      junction: lerp(S, E0, 0.45),
      region: `fore${name}`,
    });
  }
  for (const s of rig.joints) {
    const side = s.side;
    const name = side < 0 ? 'L' : 'R';
    const h = s.hind;
    const z = s.hindZ;
    const St = at(h.stifle, z);
    // The hip joint, deep in the quarters, follows the stifle a little as the leg steps.
    const Hj: V3 = [-0.5 + 0.3 * (h.stifle[0] + 0.44), 1.2, side * 0.17];
    const H = at(h.hock, z);
    const F = at(h.fetlock, z);
    const C = at(h.coronet, z);
    const pastern = (Math.atan2(C[0] - F[0], F[1] - C[1]) * 180) / Math.PI;
    legs.push({
      name: `hind${name}`,
      side,
      z,
      hind: true,
      upper: bone(Hj, St),
      middle: bone(St, H),
      cannon: bone(H, F),
      pastern: bone(F, C),
      hoof: hoofOf(C, pastern, side, 0),
      junction: [lerp(Hj, St, 0.5)[0] - 0.04, 1.02, side * 0.2],
      region: `hind${name}`,
    });
  }
  return legs;
}

const rotZ = (v: V3, a: number): V3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];

/**
 * A joint's block as a loft through it, its spine running down the bone above (`d1`), round an arc behind the joint's bend and down the bone
 * below (`d2`), so its sections turn with the leg and its outlines run round the bend with no flat panel or corner (a straight block across a
 * flexed knee showed both). `st` gives the sections along the spine straightened: [u from the joint `c`, a shift to the front, half-width,
 * front depth, back depth, front and back exponents]. The arc's radius `R` exceeds the depth on the bend's inside, so no two sections cross;
 * the spine's middle is pushed out by the arc's distance from the joint, so the outside of the bend stands where a sharp bend would put it.
 * The end sections lie inside the bones above and below, so the sides swell out of them and back with no edge.
 */
function block(b: Beast, into: readonly Into[], c: V3, d1: V3, d2: V3, st: readonly (readonly number[])[], R0: number, k: number, n = 11): void {
  const side: V3 = [0, 0, 1];
  const fr = (d: V3): V3 => norm([-d[1], d[0], 0]);
  const theta = Math.acos(Math.min(1, Math.max(-1, dot(d1, d2))));
  const sgn = d1[0] * d2[1] - d1[1] * d2[0] >= 0 ? 1 : -1;
  const u0 = st[0]?.[0] ?? -0.08;
  const u1 = st[st.length - 1]?.[0] ?? 0.08;
  const tp = Math.min(R0 * Math.tan(theta / 2), -u0 - 0.01, u1 - 0.01);
  const R = theta > 1e-4 ? tp / Math.tan(theta / 2) : 0;
  const len1 = -u0 - tp;
  const arc = R * theta;
  const total = len1 + arc + (u1 - tp);
  const apex = theta > 1e-4 ? R / Math.cos(theta / 2) - R : 0;
  const n1 = rotZ(d1, (sgn * Math.PI) / 2);
  const T1 = sub(c, mul(d1, tp));
  const O = add(T1, mul(n1, R));
  const prof = (u: number): number[] => {
    for (let i = 0; i + 1 < st.length; i++) {
      const a = st[i] ?? [];
      const e = st[i + 1] ?? [];
      const ua = a[0] ?? 0;
      const ue = e[0] ?? 0;
      if (u <= ue || i + 2 === st.length) {
        const f = Math.min(1, Math.max(0, (u - ua) / (ue - ua)));
        return a.map((x, j) => x + ((e[j] ?? x) - x) * f);
      }
    }
    return [...(st[0] ?? [])];
  };
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = (i / (n - 1)) * total;
    let p: V3;
    let d: V3;
    let push = 0;
    if (s <= len1) {
      d = d1;
      p = add(c, mul(d1, u0 + s));
    } else if (s >= len1 + arc || arc < 1e-6) {
      d = d2;
      p = add(c, mul(d2, tp + (s - len1 - arc)));
    } else {
      const phi = ((s - len1) / arc) * theta;
      d = rotZ(d1, sgn * phi);
      p = sub(O, mul(rotZ(n1, sgn * phi), R));
      push = apex * Math.sin((Math.PI * phi) / theta);
    }
    const [, fw = 0, w = 0, fd = 0, bd = 0, nf = 2, nb = 2] = prof(u0 + ((u1 - u0) * s) / total);
    const centre = add(add(p, mul(fr(d), fw)), mul(rotZ(d, (sgn * Math.PI) / 2), -push));
    out.push(...centre, ...d, ...side, ...fr(d), w, fd, bd, nf, nb);
  }
  b.loft(into, new Float64Array(out), 0, { k });
}

/** The cannon, fetlock, pastern and hoof, alike before and behind. */
function lower(b: Beast, leg: Leg, own: { cannon: string; pastern: string; hoof: string }): void {
  const only: Into[] = [leg.region];
  const c = leg.cannon;
  const p = leg.pastern;
  const deep = leg.hind ? 1.08 : 1;
  b.own(own.cannon);
  // Flat from the side: the bone in front and the flexor tendons behind it, touching (a ray must leave the bone through the tendon, or the
  // tendon is never drawn), so the back of the leg runs straight from the knee or hock to the fetlock with a shallow groove along each side.
  b.cone(only, on(c, 0, 0.008), on(c, 1, 0.006, 0, 0.02), [0.032, 0.033 * deep], [0.03, 0.031 * deep], c.front, { k: 0.02 });
  b.cone(only, on(c, 0.02, -0.042 * deep), on(c, 1, -0.046 * deep, 0, 0.045), [0.021, 0.022], [0.023, 0.024], c.front, { k: 0.008 });
  b.own(own.hoof);
  const h = leg.hoof;
  const side = h.side;
  const top = h.c;
  // The wall: a loft square to its lean, flat across the coronet (a cone's round end would reach up inside the pastern and take its skin), its
  // sections falling to the heel; the toe flares to stand at about 50 degrees, the heel's wall runs near parallel to it, and the loft goes on
  // past the ground so the sole is cut flat across it.
  const ground = soleOf(h);
  const axis = norm(sub(ground, top));
  const frame = basisFrom(mul(h.down, -1), h.toe);
  const narrow = leg.hind ? 0.94 : 1;
  const toeF = norm(sub(h.toe, mul(axis, dot(h.toe, axis))));
  const L = len(sub(ground, top));
  // A raised hoof shows its wall's side: an angular block (the Freyberg horse's), straight-sided, its heels a flat ledge across its top
  // standing proud of the pastern's back, so the pastern dips in a notch between them and the fetlock's knob; no round bulbs, which the
  // hoof's rays, across them, drew as coarse lumps and a flap.
  const [ef, eb] = h.standing ? [2.1, 2.5] : [3, 4.5];
  const z = h.size;
  const ring = (u: number, w: number, fd: number, bd: number): number[] => [...add(top, mul(axis, u)), ...axis, ...side, ...toeF, w * narrow * z, fd * narrow * z, bd * z, ef, eb];
  if (h.standing) b.loft(only, new Float64Array([...ring(-0.002, 0.05, 0.054, 0.048), ...ring(L, 0.07, 0.07, 0.0446), ...ring(L + 0.045, 0.073, 0.08, 0.043)]), 0, { k: 0.006 });
  else b.loft(only, new Float64Array([...ring(-0.002, 0.05, 0.054, 0.062), ...ring(0.3 * L, 0.06, 0.06, 0.07), ...ring(L, 0.068, 0.07, 0.07), ...ring(L + 0.045, 0.07, 0.078, 0.07)]), 0, { k: 0.006 });
  // The sole: flat on the ground for a standing hoof, square to the hoof for a raised one (flat: a hollow and a frog only made shards at its
  // rim); only near the hoof, so the cannon of a raised leg, flexed back over its hoof, is not cut.
  // A raised sole is carved, not clipped: the shading solid takes carves but not clips, and with the wall running on unclipped inside it
  // the sole would count as buried and go undrawn.
  if (h.standing) b.clip(only, ground, basisFrom(h.down, h.toe), {}, { c: ground, r: 0.1 });
  else b.box(only, add(ground, mul(h.down, 0.06)), [0.12, 0.06, 0.12], basisFrom(h.down, h.toe), 0, { op: CARVE, k: 0.007 });
  b.own(own.pastern);
  // The heel bulbs, low at the back: skin, the coat's, as the coronet's band is.
  // A raised hoof's heels stand up behind the pastern's notch, as its fetlock's knob stands up before it.
  if (h.standing) for (const x of [-1, 1]) b.ell(only, add(h.heel, mul(side, x * 0.025)), [0.024, 0.026, 0.022], frame, { k: 0.016 });
  // The fetlock: nearly straight in front and barely wider than the cannon at the sides (no bead round it), round behind over the sesamoids,
  // with the ergot's tuft under them.
  const F = c.b;
  b.ell(only, add(F, mul(c.front, -0.004)), [0.036, 0.055, 0.045], along(c), { k: 0.03 });
  if (h.standing) b.ell(only, add(add(F, mul(c.front, -0.048)), mul(c.dir, 0.008)), [0.038, 0.045, 0.04], along(c), { k: 0.025 });
  else b.ell(only, add(add(F, mul(c.front, -0.058)), mul(c.dir, -0.004)), [0.04, 0.05, 0.042], along(c), { k: 0.02 });
  b.ell(only, add(add(F, mul(c.front, -0.078)), mul(c.dir, 0.04)), [0.014, 0.02, 0.015], along(c), { k: 0.018 });
  // The pastern, widening to the coronet, and the coronet's band round the wall's top, which the pastern's skin owns (the hoof's wrap
  // starts below it, so the two meet on the band and leave no sliver between).
  b.cone(only, on(p, 0.2, -0.004), on(p, 1, 0.004), [0.035, 0.037], [0.046, 0.048], p.front, { k: 0.03 });
  // A raised pastern's notch: the dip in its back (up, as it lies) between the fetlock's knob and the hoof's heel ledge, about 3 cm across and
  // 1.5 cm deep on the Freyberg photograph.
  if (!h.standing) b.ell(only, on(p, 0.62, -0.05), [0.03, 0.022, 0.026], along(p), { op: CARVE, k: 0.012 });
  b.ell(only, add(add(top, mul(axis, 0.006)), mul(toeF, 0.004)), [0.054 * narrow, 0.012, 0.056], basisFrom(mul(axis, -1), toeF), { k: 0.012 });
}

export function foreleg(b: Beast, leg: Leg): void {
  const sd = leg.side;
  const s = leg.name.slice(-1);
  const top: Into[] = [leg.region, ['trunk', leg.junction, 0.22, 0.42]];
  const only: Into[] = [leg.region];
  const u = leg.upper;
  const m = leg.middle;
  const out: V3 = [0, 0, sd];
  // The upper arm is the trunk's to draw (it lies in the trunk's side, and only the trunk's rays see it at a fair angle): the bone from the
  // point of the shoulder to the elbow, the point of the shoulder, and the triceps' mass filling the angle behind it up to the shoulder blade.
  b.own('trunk');
  b.cone(top, u.a, on(u, 1, 0.01), [0.08, 0.09], [0.075, 0.08], u.front, { k: 0.05 });
  b.ell(top, add(u.a, [0.005, 0.0, sd * 0.02]), [0.065, 0.07, 0.06], basisFrom(u.dir, u.front), { k: 0.04 });
  b.ell(top, add(u.b, [-0.015, 0.15, sd * 0.02]), [0.07, 0.16, 0.12], basisFrom(norm([0.3, 1, 0]), [1, 0, 0]), { k: 0.06 });
  // The forearm, a wedge of muscle widest under the elbow and narrowing into the knee, as separate bellies on a thinner bone so the furrows
  // between them show (the Freyberg horse's forearm is a bundle of them): the elbow's point behind its top; in front the radial extensor; down
  // the outside the common extensor and the ulnaris with a furrow either side; the flexors behind; the inside's flexor; the flat bone and
  // tendons above the knee.
  b.own(leg.name);
  b.ell(top, on(m, -0.01, -0.1), [0.05, 0.068, 0.055], along(m), { k: 0.035 });
  b.cone(top, on(m, 0, 0, 0, 0.03), on(m, 0.88, 0.002), [0.062, 0.082], [0.043, 0.04], m.front, { k: 0.035 });
  b.ell(top, add(on(m, 0.27, 0.05), mul(out, 0.01)), [0.052, 0.19, 0.054], along(m), { k: 0.02 });
  b.ell(only, add(on(m, 0.34, 0.028), mul(out, 0.05)), [0.027, 0.2, 0.028], along(m), { k: 0.014 });
  b.ell(only, add(on(m, 0.3, -0.042), mul(out, 0.05)), [0.03, 0.19, 0.03], along(m), { k: 0.014 });
  b.ell(top, on(m, 0.24, -0.075), [0.058, 0.18, 0.058], along(m), { k: 0.02 });
  b.ell(only, add(on(m, 0.3, -0.018), mul(out, -0.046)), [0.034, 0.2, 0.03], along(m), { k: 0.016 });
  b.ell(only, add(on(m, 0.72, 0.022), mul(out, -0.01)), [0.04, 0.12, 0.032], along(m), { k: 0.03 });
  // The chestnut, a horny oval on the forearm's inside above the knee.
  b.ell(only, add(on(m, 0.8, -0.005), mul(out, -0.046)), [0.006, 0.02, 0.013], along(m), { k: 0.006 });
  // The knee: an angular block, flat in front (only a little proud of the cannon's front), wider than the cannon at the sides, square to the
  // mean of the forearm and the cannon; and the bone that stands out behind it.
  b.own(`cannon${s}`);
  const kd = norm(add(m.dir, leg.cannon.dir));
  const kf: V3 = norm([-kd[1], kd[0], 0]);
  const K = m.b;
  block(b, only, K, m.dir, leg.cannon.dir, [
    [-0.085, 0, 0.042, 0.042, 0.042, 2, 2],
    [-0.035, 0.002, 0.047, 0.043, 0.047, 2.6, 2.2],
    [0.01, 0.004, 0.047, 0.042, 0.05, 3.2, 2.3],
    [0.05, 0.002, 0.038, 0.041, 0.057, 2.6, 2.2],
    [0.085, 0, 0.031, 0.04, 0.058, 2.2, 2],
  ], 0.08, 0.02);
  b.ell(only, add(add(K, mul(kf, -0.05)), mul(kd, -0.012)), [0.02, 0.045, 0.028], basisFrom(kd, kf), { k: 0.018 });
  lower(b, leg, { cannon: `cannon${s}`, pastern: `pastern${s}`, hoof: `hoof${s}` });
}

export function hindleg(b: Beast, leg: Leg): void {
  const sd = leg.side;
  const s = leg.name.slice(-1);
  const top: Into[] = [leg.region, ['trunk', leg.junction, 0.25, 0.46]];
  const only: Into[] = [leg.region];
  const u = leg.upper;
  const m = leg.middle;
  const out: V3 = [0, 0, sd];
  // The thigh is the trunk's to draw, as the upper arm is: the femur's mass from the hip down to the stifle, the outer thigh behind it, the
  // hamstrings from the point of the buttock down to the stifle's level, and the stifle at the front. The hamstrings' lower part is the gaskin's.
  b.own('trunk');
  const buttock: V3 = [-0.77, 1.06, sd * 0.1];
  const calf = on(m, 0.24, -0.09);
  const knot = lerp(buttock, calf, 0.7);
  b.cone(top, u.a, on(u, 1, 0.01), [0.1, 0.13], [0.08, 0.095], u.front, { k: 0.06 });
  b.ell(top, add(lerp(u.a, u.b, 0.45), [-0.07, 0, sd * 0.035]), [0.1, 0.22, 0.17], basisFrom(norm([0.25, 1, 0]), [1, 0, 0]), { k: 0.07 });
  b.cone(top, buttock, knot, [0.065, 0.075], [0.062, 0.07], norm([-1, -0.4, 0]), { k: 0.05 });
  b.ell(top, add(add(u.b, mul(m.front, 0.035)), [0, 0.012, -sd * 0.006]), [0.056, 0.07, 0.056], along(m), { k: 0.04 });
  // The gaskin, a wedge of muscle widest under the stifle and narrowing into the hock: the hamstrings' lower part, the calf's mass behind, the
  // long extensor in front, and the cord from the calf to the point of the hock with a hollow in front of the cord.
  b.own(`gaskin${s}`);
  b.cone(top, knot, calf, [0.062, 0.07], [0.058, 0.06], norm([-1, -0.4, 0]), { k: 0.05 });
  const point = add(add(m.b, mul(m.front, -0.068)), mul(m.dir, -0.02));
  // The gaskin's bellies on a thinner bone, with furrows between them: the calf behind, the long extensor in front, the lateral extensor down
  // the outside between them.
  b.cone(top, on(m, 0, 0, 0, 0.02), on(m, 0.9, 0.0), [0.062, 0.085], [0.036, 0.046], m.front, { k: 0.04 });
  b.ell(top, add(on(m, 0.33, -0.065), mul(out, 0.008)), [0.064, 0.19, 0.066], along(m), { k: 0.024 });
  b.ell(only, add(on(m, 0.3, 0.042), mul(out, 0.012)), [0.042, 0.17, 0.04], along(m), { k: 0.018 });
  b.ell(only, add(on(m, 0.4, -0.012), mul(out, 0.046)), [0.025, 0.18, 0.026], along(m), { k: 0.014 });
  b.cone(only, on(m, 0.5, -0.082), point, [0.024, 0.02], [0.021, 0.02], m.front, { k: 0.02 });
  // The skin across the hollow between the cord and the bone: thinner than either, so the hollow shows from the side, but joining them so
  // the rays going back leave through the cord.
  b.ell(only, on(m, 0.78, -0.062), [0.015, 0.13, 0.03], along(m), { k: 0.012 });
  // The hock: a flat plate from the side (a block narrower than it is deep, its faces flat), the point behind it, the front where it turns
  // into the cannon, and the chestnut on its inside. Nothing rings it.
  b.own(`hcannon${s}`);
  const hd = norm(add(m.dir, leg.cannon.dir));
  const hf: V3 = norm([-hd[1], hd[0], 0]);
  block(b, only, m.b, m.dir, leg.cannon.dir, [
    [-0.09, -0.006, 0.036, 0.044, 0.048, 2, 2],
    [-0.045, -0.008, 0.04, 0.05, 0.058, 2.5, 2.3],
    [0, -0.006, 0.04, 0.052, 0.062, 2.8, 2.4],
    [0.05, -0.002, 0.036, 0.048, 0.064, 2.4, 2.2],
    [0.09, 0, 0.03, 0.042, 0.062, 2.1, 2],
  ], 0.07, 0.025);
  b.ell(only, point, [0.024, 0.044, 0.03], basisFrom(norm(sub(point, on(m, 0.6, -0.05))), hf), { k: 0.025 });
  b.ell(only, add(add(m.b, mul(leg.cannon.front, 0.034)), mul(leg.cannon.dir, 0.055)), [0.034, 0.045, 0.022], along(leg.cannon), { k: 0.025 });
  b.ell(only, add(add(m.b, mul(leg.cannon.dir, -0.03)), mul(out, -0.058)), [0.006, 0.018, 0.012], basisFrom(hd, hf), { k: 0.006 });
  lower(b, leg, { cannon: `hcannon${s}`, pastern: `hpastern${s}`, hoof: `hhoof${s}` });
}
