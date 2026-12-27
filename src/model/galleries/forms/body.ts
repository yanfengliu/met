/**
 * A body from its bones (./pose.ts): the flesh as a field of a few dozen masses, and its skin in shells (./shell.ts) for torso, legs and arms, with hands and
 * feet set on. Metres on a figure 1.75 m tall. Proportions follow ../../collection/roman/body.ts, with fewer and fuller masses. Worker-safe.
 */
import { Field } from '../../collection/sculpture/field.js';
import { tilt } from '../../collection/roman/frame.js';
import { add, basisFrom, cross, dot, lerp, mad, mix, norm, rot, smooth, sub } from '../../collection/sculpture/vec.js';
import type { M3, V3 } from '../../collection/sculpture/vec.js';
import type { Cast } from './cast.js';
import type { Bones, Limb } from './pose.js';
import { shell, spine } from './shell.js';
import type { Ring } from './shell.js';

export interface Build {
  readonly female?: boolean;
  /** Breasts and hips, 1 for a classical goddess, 1.6 for an Indian one. */
  readonly full?: number;
  /** Width of the whole frame, 1 for a young man. */
  readonly girth?: number;
  /** How far the muscles stand out, 1 for an athlete. */
  readonly muscle?: number;
  readonly belly?: number;
  readonly child?: boolean;
  /** Broken off at the neck. */
  readonly beheaded?: boolean;
}

/** A place in a part's own axes. */
const spot = (o: V3, m: M3, x: number, y: number, z: number): V3 => { const q = rot(m, [x, y, z]); return [o[0] + q[0], o[1] + q[1], o[2] + q[2]]; };

export interface Flesh {
  /** The trunk and the legs. */
  readonly trunk: Field;
  /** The trunk with the round of its shoulders: what a bare torso's skin is read from. */
  readonly torso: Field;
  /** Trunk, legs and arms. */
  readonly whole: Field;
  /** The legs alone: what a lap's cloth lies on. */
  readonly lap: Field;
  /** Trunk, legs and the arms to the middle of the forearm: what a robe hangs from. `left` has only the arm at the figure's left. */
  readonly robed: Field;
  readonly left: Field;
  readonly ribs: M3;
  readonly hips: M3;
  readonly bones: Bones;
  readonly build: Build;
}

function trunkOf(f: Field, b: Bones, o: Build, ribs: M3, hips: M3): void {
  const g = o.girth ?? 1, w = o.female === true ? 1 : 0, full = o.full ?? 1, m = o.muscle ?? 0.6, belly = o.belly ?? 0;
  const P = (x: number, y: number, z: number): V3 => spot(b.pelvis, hips, x, y, z), C = (x: number, y: number, z: number): V3 => spot(b.chest, ribs, x, y, z), mid = lerp(b.waist, b.chest, 0.15);
  f.ellipsoid(P(0, 0.01, -0.004), [(0.134 + 0.03 * w * full) * g, 0.11, 0.102 * g], hips, { k: 0.036 });
  f.ellipsoid(P(0, 0.055, 0.014 + 0.05 * belly), [(0.12 + 0.014 * w) * g * (1 + 0.25 * belly), 0.105, (0.092 + 0.03 * belly) * g], hips, { k: 0.05 });
  f.ellipsoid(mid, [(0.128 - 0.02 * w * full) * g * (1 + 0.2 * belly), 0.125, (0.092 + 0.02 * belly) * g], ribs, { k: 0.06 });
  f.ellipsoid(C(0, 0.0, -0.002), [(0.152 - 0.016 * w) * g, 0.165, 0.112 * g], ribs, { k: 0.05 });
  f.cone(C(-0.115 * g * (1 - 0.06 * w), 0.105, -0.012), C(0.115 * g * (1 - 0.06 * w), 0.105, -0.012), [0.062 * g, 0.07 * g], [0.062 * g, 0.07 * g], basisFrom(rot(ribs, [1, 0, 0]), rot(ribs, [0, 0, 1])), { k: 0.05 });
  // Neck and the slope of the shoulders.
  for (const s of [-1, 1]) f.cone(mad(b.neck, [0, 1, 0], -0.02), C(s * 0.15 * g * (1 - 0.06 * w), 0.128, -0.016), [0.05 * g, 0.044 * g], [0.036 * g, 0.04 * g], basisFrom(sub(C(s * 0.15 * g, 0.128, -0.016), mad(b.neck, [0, 1, 0], -0.02)), [0, 0, 1]), { k: 0.04 });
  const nape = add(b.neck, o.beheaded === true ? [0, -0.004, 0.004] : [0, 0.062, 0.02]);
  f.cone(C(0, 0.13, -0.022), nape, [0.07 * g, 0.062 * g], o.beheaded === true ? [0.056, 0.05] : [0.05 - 0.005 * w, 0.05 - 0.004 * w], basisFrom(sub(nape, C(0, 0.13, -0.022)), rot(ribs, [0, 0, 1])), { k: 0.05 });
  for (const s of [-1, 1]) {
    f.ellipsoid(P(s * 0.066 * g, -0.035, -0.058 - 0.012 * w), [0.068 * g * (1 + 0.14 * w), 0.08, 0.068 * g * (1 + 0.12 * w)], hips, { k: 0.03 });
    if (w > 0) f.ellipsoid(C(s * 0.069, 0.035, 0.088 + 0.012 * full), [0.05 + 0.014 * full, 0.05 + 0.014 * full, 0.036 + 0.028 * full], ribs, { k: 0.02 });
    else f.ellipsoid(C(s * 0.062 * g, 0.052, 0.072), [0.066 * g, 0.05, 0.03 + 0.012 * m], ribs, { k: 0.024 });
    f.ellipsoid(C(s * 0.075 * g, 0.06, -0.075), [0.065 * g, 0.085, 0.04], ribs, { k: 0.035 });
  }
}

function legOf(f: Field, l: Limb, side: number, o: Build): void {
  const g = (o.girth ?? 1) * (o.female === true ? 1.04 : 1), m = o.muscle ?? 0.6, up = sub(l.joint, l.root), bent = cross(norm(up), norm(sub(l.end, l.joint)));
  // The knee looks away from the bend; a straight leg's looks where the foot points.
  const front = Math.hypot(...bent) > 0.12 ? norm(sub(l.joint, lerp(l.root, l.end, 0.5))) : l.tip, t = basisFrom(up, front), c = basisFrom(sub(l.end, l.joint), front);
  const at = (part: 0 | 1, x: number, y: number, z: number): V3 => spot(part === 0 ? l.root : l.joint, part === 0 ? t : c, x, y * (part === 0 ? 0.43 : 0.415), z);
  f.cone(l.root, l.joint, [0.083 * g, 0.086 * g], [0.047 * g, 0.05 * g], t, { k: 0.04 });
  f.ellipsoid(at(0, 0, 0.45, 0.022), [0.058 * g, 0.16, 0.05 * g * (0.85 + 0.15 * m)], t, { k: 0.03 });
  f.ellipsoid(at(0, 0, 0.45, -0.032), [0.052 * g, 0.15, 0.043 * g], t, { k: 0.03 });
  f.ellipsoid(mad(l.joint, norm(front), 0.012), [0.037 * g, 0.045, 0.034 * g], t, { k: 0.028 });
  f.cone(l.joint, l.end, [0.045 * g, 0.046 * g], [0.029 * g, 0.033 * g], c, { k: 0.03 });
  f.ellipsoid(at(1, 0.006 * side, 0.29, -0.024), [0.046 * g, 0.1, 0.041 * g], c, { k: 0.026 });
}

/** `fore` is how much of the forearm there is. */
function armOf(f: Field, l: Limb, o: Build, fore = 1): void {
  const g = (o.girth ?? 1) * (o.female === true ? 0.84 : 1), m = o.muscle ?? 0.6, u = basisFrom(sub(l.joint, l.root), sub(lerp(l.root, l.end, 0.5), l.joint)), down = l.left;
  f.ellipsoid(spot(l.root, u, 0, 0.034, 0), [0.056 * g, 0.066, 0.06 * g], u, { k: 0.036 });
  if (down <= 0.12) return;
  f.cone(l.root, lerp(l.root, l.joint, Math.min(1, down * 1.9)), [0.046 * g, 0.05 * g], [0.037 * g, 0.037 * g], u, { k: 0.028 });
  f.ellipsoid(spot(l.root, u, 0, 0.16, 0.01), [0.038 * g, 0.08, 0.042 * g * (0.9 + 0.2 * m)], u, { k: 0.018 });
  if (down <= 0.55) return;
  const a = basisFrom(sub(l.end, l.joint), l.face);
  f.cone(l.joint, lerp(l.joint, l.end, fore), [0.036 * g, 0.034 * g], [mix(0.036, 0.027, fore) * g, mix(0.034, 0.021, fore) * g], a, { k: 0.02 });
  if (fore > 0.5) f.ellipsoid(spot(l.joint, a, 0, 0.07, 0), [0.038 * g, 0.078, 0.033 * g], a, { k: 0.02 });
}

/** The solid body of a pose. */
export function flesh(bones: Bones, build: Build): Flesh {
  const ribs = tilt(bones.ribs[0], bones.ribs[1], bones.ribs[2]), hips = tilt(bones.hips[0], bones.hips[1], bones.hips[2]);
  const trunk = new Field(), torso = new Field(), whole = new Field(), lap = new Field(), robed = new Field(), left = new Field();
  for (const f of [trunk, torso, whole, robed, left]) trunkOf(f, bones, build, ribs, hips);
  // On a chair the thighs lie out in front: what hangs from the breast ends in the lap, and must not run out along them.
  const chair = bones.pelvis[1] > 0.4 && bones.pelvis[1] < 0.6;
  for (const f of chair ? [torso, whole, lap] : [trunk, torso, whole, robed, left, lap]) bones.legs.forEach((l, i) => { legOf(f, l, i === 0 ? -1 : 1, build); });
  bones.arms.forEach((l, i) => {
    armOf(whole, l, build);
    armOf(torso, { ...l, left: i > 1 ? 0.05 : 0.12 }, build);
    if (i > 1) return;
    armOf(robed, l, build, 0.45);
    if (i === 1) armOf(left, l, build, 0.6);
  });
  return { trunk, torso, whole, lap, robed, left, ribs, hips, bones, build };
}

/** What shows on a bare trunk beside its masses: collar bones, breastbone, the belly's divisions, navel, spine and shoulder blades, metres outward. */
function relief(x: number, y: number, front: boolean, m: number, w: number): number {
  const g = (v: number, s: number): number => Math.exp(-((v / s) ** 2)), side = Math.abs(x);
  if (!front) return -0.007 * g(x, 0.016) * smooth(-0.3, -0.18, y) * smooth(0.2, 0.1, y) - 0.003 * m * g(side - 0.045, 0.012) * g(y - 0.06, 0.07);
  let d = 0.004 * g(y - 0.168 + 0.22 * side, 0.009) * smooth(0.012, 0.04, side) * smooth(0.17, 0.12, side) - 0.004 * g(x, 0.02) * g(y - 0.17, 0.02);
  d -= (0.004 + 0.003 * m) * g(x, 0.011) * smooth(-0.27, -0.2, y) * smooth(0.13, 0.02, y);
  if (w === 0) d -= 0.0045 * m * (g(y + 0.075, 0.01) + g(y + 0.13, 0.009) + 0.7 * g(y + 0.012 - 0.35 * Math.max(0, side - 0.05), 0.009)) * smooth(0.1, 0.06, side) + 0.004 * m * g(side - 0.072, 0.012) * smooth(-0.24, -0.16, y) * smooth(0, -0.05, y);
  d -= 0.009 * g(x, 0.0085) * g(y + 0.19, 0.0085);
  if (w === 0) d += 0.0025 * g(side - 0.078, 0.007) * g(y - 0.036, 0.007);
  // The groin's lines run down from the hip bones.
  return d - 0.005 * m * g(y + 0.2 + 0.62 * (side - 0.15), 0.012) * smooth(0.03, 0.06, side) * smooth(0.16, 0.12, side);
}

export interface Fine { readonly rows: number; readonly cols: number }

/** A line up the trunk from `foot`, that ends as rays fanned over the shoulders to the neck: its last `over` share is the fan. */
export function upTrunk({ bones: b, ribs }: Flesh, foot: readonly V3[], over = 0.3): (t: number) => Ring {
  const up = rot(ribs, [0, 1, 0]), top = mad(b.chest, up, 0.09), line = spine([...foot, b.waist, b.chest, top], rot(ribs, [0, 0, 1]));
  return (t) => (t < 1 - over ? line(t / (1 - over)) : { ...line(1), e: ((t - 1 + over) / over) * 1.32 });
}

/** The same line for a bust, from `foot` under the breast. */
export function overChest({ bones: b, ribs }: Flesh, foot: V3, over = 0.45): (t: number) => Ring {
  const line = spine([foot, b.chest, mad(b.chest, rot(ribs, [0, 1, 0]), 0.09)], rot(ribs, [0, 0, 1]));
  return (t) => (t < 1 - over ? line(t / (1 - over)) : { ...line(1), e: ((t - 1 + over) / over) * 1.32 });
}

/** The bare trunk's skin from the neck to `down` metres under the hip joints; less when the thighs lie flat, and under −0.1 only the breast of a bust. */
export function bareTrunk(cast: Cast, body: Flesh, { rows, cols }: Fine, down = 0.14): (t: number, a: number) => V3 {
  const { bones: b, ribs, build } = body, bust = down < -0.1, foot = bust ? mad(b.chest, rot(ribs, [0, 1, 0]), -0.13) : mad(b.pelvis, rot(body.hips, [0, 1, 0]), -down), m = build.muscle ?? 0.6, w = build.female === true ? 1 : 0, up = rot(ribs, [0, 1, 0]), left = rot(ribs, [1, 0, 0]);
  // Few columns cut the corners of both skins: its end lies deeper by as much, or it would show over the thigh as rags.
  const dive = DIVE + 0.4 * (1 - Math.cos(Math.PI / cols)) + 0.012;
  return shell(cast, body.torso, bust ? overChest(body, foot) : upTrunk(body, [foot, b.pelvis]), { rows, cols, out: 0.3, rays: [Math.round(rows * 0.75), Math.round(cols * 0.75)], capped: [0.0, 0.004], cloth: { grow: 0, cling: 99, taut: 0 },
    // Its lower part sinks slowly under the thighs' skin.
    ...(bust ? {} : { sink: (t: number) => dive * smooth(0.14, 0, t) }),
    // Beside a thigh and an arm both skins are lit as one body.
    lit: { field: body.whole, by: (t, p) => Math.max(bust ? 0 : smooth(0.3, 0.16, t), smooth(-0.0002, -0.002, at(body.whole, p))) }, fold: (_, a, __, p) => { const q = sub(p, b.chest); return relief(dot(q, left), dot(q, up), Math.cos(a) > 0, m, w); } });
}
/** How far outside a field a place lies, metres. */
const at = (f: Field, p: V3): number => f.evalList(f.all(), f.count, p[0], p[1], p[2]);
/** How deep one skin's end lies under its neighbour's, metres. */
const DIVE = 0.005;

/** A bare limb's skin: `from` and `to` shares of it, 0 at the root, 1 at its end; under 0 a leg runs up into the trunk. */
export function bareLimb(cast: Cast, body: Flesh, l: Limb, { rows, cols }: Fine, leg: boolean, from = leg ? -0.06 : 0, to = 1): void {
  const up = norm(sub(l.joint, l.root)), down = norm(sub(l.end, l.joint)), broken = l.left < 1, cut = broken ? l.left : to, out = leg ? 0.115 : 0.078, whole = leg ? 0.845 : 0.54;
  const piece = (pts: readonly V3[], n: number, front: V3, capped: readonly [number | null, number | null], root: boolean): void => {
    const line = spine(pts, front);
    if (!root || leg || from > 0) { shell(cast, body.whole, line, { rows: n, cols, out, capped, ...(root ? { sink: (t: number) => DIVE * smooth(leg ? 0.16 : 0.1, 0, t) } : {}), lit: { field: body.whole, by: (t) => (root ? smooth(0.4, 0.25, t) : smooth(0.3, 0.12, t)) } }); return; }
    // An arm begins as a dome over the shoulder: its first rows fan out of the joint.
    const dome = 4 / (n + 4);
    shell(cast, body.whole, (t) => (t < dome ? { ...line(0), e: -1.4 * (1 - t / dome) } : line((t - dome) / (1 - dome))), { rows: n + 4, cols, out, capped: [0.002, capped[1]],
      // Where the trunk's own skin lies as high, the arm's slips under it.
      sink: (t, p) => (t > 0.5 ? 0 : DIVE * smooth(0.004, 0.0005, at(body.torso, p))), lit: { field: body.whole, by: (t) => smooth(0.6, 0.4, t) } });
  };
  /** A place at a share of the limb. */
  const along = (t: number): V3 => (t < 0.5 ? mad(l.root, up, t * whole) : lerp(l.joint, l.end, 2 * t - 1));
  if (dot(up, down) > 0.25 || cut <= 0.5) {
    const marks = [from, 0.12, 0.25, 0.4, 0.5, 0.62, 0.8, 1].filter((t) => t < cut - 0.05);
    piece([...marks.map(along), along(cut)], Math.max(5, Math.round(rows * (cut - from))), leg ? (dot(down, l.tip) > 0.8 ? [0, 0, 1] : l.tip) : l.face, [null, broken ? 0.003 : 0.004], true);
    return;
  }
  // Bent sharply: the skin of each half to a little past the joint.
  const front = norm(sub(l.joint, lerp(l.root, l.end, 0.5)));
  piece([along(from), along(0.25), mad(l.joint, up, 0.03)], Math.round(rows * 0.55), front, [null, 0.006], true);
  piece([mad(l.joint, down, -0.03), along(0.75), l.end], Math.round(rows * 0.55), front, [0.006, 0.004], false);
}

/** A hand at the end of an arm: palm, four fingers and a thumb, closed as its grip says. `fine` 0 is a mitten for a statuette. */
export function hand(cast: Cast, l: Limb, side: number, size = 1, fine = 1): void {
  if (l.grip === 'none' || l.left < 1) return;
  const y = l.tip, z = norm(mad(l.face, y, -dot(l.face, y))), x = cross(y, z), thumb = dot(x, [-side, 0.3, 0.2]) > 0 ? 1 : -1, grip = l.grip === 'fist' ? 1 : l.grip === 'soft' ? 0.42 : 0.06;
  cast.put(l.end, [x, y, z], size, () => {
    cast.bar([[0, -0.012, 0], [0, 0.03, 0], [0, 0.066, 0], [0, 0.092, 0.002]], [0.026, 0.037, 0.041, 0.037], fine > 0 ? 8 : 6, { flat: 0.42 });
    if (fine === 0) cast.bar([[0, 0.085, 0.002], [0, 0.085 + 0.05 * (1 - 0.7 * grip), 0.01 + 0.035 * grip], [0, 0.17 - 0.12 * grip, 0.012 + 0.03 * grip]], [0.036, 0.034, 0.022], 6, { flat: 0.4 });
    else for (let i = 0; i < 4; i += 1) {
      const a = (0.0285 - 0.019 * i) * thumb, long = [0.92, 1.03, 0.98, 0.78][i] ?? 1, pts: V3[] = [[a, 0.082, 0]];
      let turn = 0.12 + grip * 0.85, v = 0.09, u = 0;
      for (const part of [0.042, 0.027, 0.023]) { v += part * long * Math.cos(turn); u += part * long * Math.sin(turn); pts.push([a * (1 + 0.1 * (1 - grip)), v, u]); turn += 0.1 + grip * 1.2; }
      cast.bar(pts, [0.0098, 0.0092, 0.0085, 0.006], 5);
    }
    cast.bar([[0.026 * thumb, 0.016, 0.004], [(0.05 - 0.004 * grip) * thumb, 0.05, 0.014 + 0.012 * grip], [(0.05 - 0.026 * grip) * thumb, 0.092 - 0.012 * grip, 0.018 + 0.026 * grip]], [0.0135, 0.0108, 0.0068], 5);
  });
}

/** A foot's sections from the heel to the ball of the toes: how far forward, half width, and the height of its back over the ankle's middle. */
const FOOT: readonly (readonly [z: number, w: number, top: number])[] = [[-0.062, 0.013, -0.05], [-0.057, 0.026, -0.03], [-0.04, 0.032, -0.004], [-0.008, 0.035, 0.03], [0.03, 0.036, 0.018], [0.066, 0.041, -0.014], [0.1, 0.046, -0.034], [0.13, 0.047, -0.046], [0.15, 0.044, -0.054]];
/** A foot on the ground at the end of a leg, toes and all; `shod` rounds it into a shoe. */
export function foot(cast: Cast, l: Limb, side: number, size = 1, fine = 1, shod = false): void {
  const z = l.tip, y = norm(mad([0, 1, 0], z, -dot([0, 1, 0], z))), x = cross(y, z), last = FOOT.length - 1;
  const at = (i: number, k: 0 | 1 | 2): number => { const n = Math.min(last - 1, Math.floor(i)), a = FOOT[n]?.[k] ?? 0; return a + ((FOOT[n + 1]?.[k] ?? a) - a) * (i - n); };
  cast.put(l.end, [x, y, z], size, () => {
    cast.lattice(FOOT.length + (shod ? 2 : 0), 9, (i, j) => {
      const over = Math.max(0, i - last), k = Math.min(i, last), a = (j / 8 - 0.5) * Math.PI, w = at(k, 1) * (1 - 0.32 * over), h = (at(k, 2) + 0.075) * (1 - 0.18 * over);
      return [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * w + side * -0.008 * smooth(0.05, 0.15, at(k, 0)), -0.075 + h * Math.max(0, Math.cos(a)) ** 0.72, at(k, 0) + over * 0.028];
    }, { flip: true });
    if (shod) return;
    if (fine === 0) { cast.bar([[0, -0.06, 0.13], [0, -0.065, 0.19]], [0.043, 0.032], 6, { front: [0, 1, 0], flat: 0.3 }); return; }
    for (let i = 0; i < 5; i += 1) { const a = side * -(0.031 - 0.0165 * i) - side * 0.008, w = i === 0 ? 0.0145 : 0.0112; cast.bar([[a * 0.9, -0.058, 0.12], [a, -0.056, 0.158 - 0.005 * i], [a * 1.02, -0.0655, mix(0.196, 0.16, i / 4)]], [w, w, w * 0.72], 5); }
  });
}

/** Where the head sits: the middle of its pupils, over the neck. */
export const headAt = (b: Bones, lean: M3): V3 => add(mad(b.neck, [0, 1, 0], 0.075), rot(lean, [0, 0.085, 0.045]));
