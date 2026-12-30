/**
 * Hands and bare arms. A hand is a bundle of round bones under one skin: every point of its mesh lies where a line out from the middle of its finger leaves the bundle, so fingers grow out of the palm without a seam.
 */
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import type { Hold, Weights } from '../rig/weights.js';
import { held, rigid } from '../rig/weights.js';
import { SLOT, addGrid } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import type { Body } from './form.js';
import { bent, reach, smooth } from '../wear/cut.js';
import type { Hit } from './tube.js';

interface Bone {
  readonly a: V3;
  readonly b: V3;
  readonly ra: number;
  readonly rb: number;
}

/** How a hand is held: bend at each finger's three joints in degrees, spread, and the thumb. */
export interface Grip {
  readonly fingers: readonly (readonly [number, number, number])[];
  readonly thumb: readonly [across: number, out: number, bend: number];
}
/** The off hand, including the support against the corner of a phone (../rig/framing.ts). */
export const SUPPORT: Grip = { fingers: [[27, 32, 14], [30, 34, 15], [31, 36, 16], [32, 38, 17]], thumb: [20, -4, 12] };
/** Without a prop the fingers curl farther at the outer joints. The right index rests a little more open. */
export const RELAXED: Grip = { fingers: [[33, 34, 14], [34, 39, 18], [35, 41, 21], [34, 42, 22]], thumb: SUPPORT.thumb };
const FREE_RIGHT: Grip['fingers'] = [[29, 33, 15], [32, 42, 19], [34, 43, 22], [35, 42, 22]];
/** Curled around the strap of a backpack, flat behind a folder, or gripping a cup. */
export const ROUND: Grip = { fingers: [[30, 46, 26], [32, 48, 28], [33, 50, 28], [34, 52, 30]], thumb: [62, 14, 30] };
export const FLAT: Grip = { fingers: [[7.5, 5.5, 4.5], [8.5, 5, 6], [8.2, 6, 6], [8.2, 5, 6]], thumb: [6.5, -20, -3] };
const CUP: Grip = { fingers: [[22.5, 43, 35], [32, 42, 35], [26, 43, 32], [21.2, 24, 29]], thumb: [86, -7, -22] };
/** The index supports the back. The other three fingers curl round the far rim at different heights. */
const PHONE: Grip = { fingers: [[4.5, 8.5, 20], [1, 34, 66], [1, 38, 57], [6, 23, 52]], thumb: [13, -20, -24] };
const SMALL_HAND: Grip['fingers'] = [[2, 9, 15], [3, 20, 65], [1, 29, 56], [5, 23, 52]];
/** A loose index finger for reaching a ticket button. With the phone in the right hand the left one taps. */
const TAP: Grip = { fingers: [[9, 17, 10], [36, 51, 23], [40, 52, 25], [42, 55, 27]], thumb: [32, 9, 15] };
/** The fingers curl farther around two folds of flat canvas than a round cup. */
const CANVAS: Grip = { fingers: [[48, 94, 60], [49, 94, 58], [48, 92, 58], [39, 84, 50]], thumb: [56, -4, -13] };
export const GRIPS = { relaxed: RELAXED, canvas: CANVAS, round: ROUND, cup: CUP, flat: FLAT, phone: PHONE, tap: TAP, tapLeft: PHONE } as const;
export type GripName = keyof typeof GRIPS;

const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: V3, b: V3, t: number): V3 => add(a, sub(b, a), t);

const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };

/** Knuckles across the hand (toward the thumb), along it, and each finger's lengths and thickness, for a man's hand; metres. */
const FINGERS = [
  { across: 0.0285, along: 0.093, back: 0, bones: [0.043, 0.026, 0.022], thick: 0.0088, drift: -0.0013 },
  { across: 0.0085, along: 0.096, back: 0.002, bones: [0.047, 0.03, 0.023], thick: 0.009, drift: -0.00065 },
  { across: -0.0115, along: 0.091, back: 0.001, bones: [0.044, 0.028, 0.023], thick: 0.0085, drift: 0.00095 },
  { across: -0.0295, along: 0.082, back: -0.003, bones: [0.034, 0.02, 0.021], thick: 0.0075, drift: 0.00225 },
] as const;

/** Signed distance to a round bone whose thickness changes along it. */
function boneAt(p: V3, o: Bone): number {
  const ab = sub(o.b, o.a), t = Math.min(1, Math.max(0, dot(sub(p, o.a), ab) / dot(ab, ab)));
  const q = sub(p, mix(o.a, o.b, t));
  return Math.hypot(q[0], q[1], q[2]) - (o.ra + (o.rb - o.ra) * t);
}

export interface HandFrame {
  readonly wrist: V3;
  /** Along the fingers, toward the thumb, and out of the back of the hand. */
  readonly along: V3;
  readonly thumb: V3;
  readonly back: V3;
}

export function handFrame(body: Body, side: 0 | 1): HandFrame {
  const o = side * RIGHT_ARM, elbow = body.joints.p[B.forearm + o] ?? [0, 0, 0], wrist = body.joints.p[B.hand + o] ?? [0, 0, 0];
  const along = unit(sub(wrist, elbow));
  const ahead: V3 = [0, 0, 1];
  const thumb = unit(sub(ahead, [along[0] * dot(ahead, along), along[1] * dot(ahead, along), along[2] * dot(ahead, along)]));
  const c = cross(along, thumb);
  // The back of the hand faces away from the body.
  const back: V3 = c[0] * (side === 0 ? 1 : -1) > 0 ? c : [-c[0], -c[1], -c[2]];
  return { wrist, along, thumb, back };
}

/** Where the hand's skin begins, from the wrist joint; the arm's goes on a little way inside it. */
const CUFF = -0.012;

export function hand(out: MeshBuilder, body: Body, weights: Weights, side: 0 | 1, grip: Grip, layer: number, every: number): void {
  const { wrist, along, thumb, back } = handFrame(body, side), k = body.figure.name === 'man' ? 1 : 0.9;
  const at = (a: number, t: number, b: number): V3 => add(add(add(wrist, along, a * k), thumb, t * k), back, b * k);
  const flat: Bone[] = [];
  const chains: Bone[][] = [];
  const free = grip === RELAXED, canvas = grip === CANVAS, deep = grip === PHONE || grip === CUP;
  const fingers = free && side === 1 ? FREE_RIGHT : grip === PHONE && k < 1 ? SMALL_HAND : grip.fingers;
  FINGERS.forEach((f, i) => {
    // A shorter reach and a gentler arc across the knuckles bring the three long fingers closer to the little one.
    const little = free && i === 3, span = free && !little ? 0.9 : 1;
    // The free right index opens slightly toward the thumb as well as uncurling.
    const driftStep = free && side === 1 && i === 0 ? -0.0008 : f.drift;
    const knuckle = at(f.along + (little ? 0.004 : 0), f.across, (little ? 0.004 : 0.003) + f.back);
    flat.push({ a: at(0.004, f.across * 0.52, 0.001), b: knuckle, ra: 0.0132 * k, rb: f.thick * 1.17 * k });
    let turn = 0, p = knuckle;
    const chain: Bone[] = [];
    f.bones.forEach((l, n) => {
      turn += ((fingers[i]?.[n] ?? 0) * Math.PI) / 180;
      // Fingers curl toward the palm and close up toward the middle one.
      const d = unit(add(add([0, 0, 0], along, Math.cos(turn)), back, -Math.sin(turn)));
      // Spread the little finger down the case. The same case reaches farther across a smaller hand.
      const low = grip === PHONE && i === 3;
      const fan = low ? (k < 1 ? -0.0021 : -0.0004) : -Math.sign(f.across) * 0.0017 * (i === 0 || i === 3 ? 1 : 0.4);
      // Follow the broad page and cup wall in parallel. Curling toward
      // the middle here would merge the middle and ring fingers.
      const drift = grip === FLAT || grip === CUP ? 0 : (free ? driftStep : fan) * (n + 1);
      const q = add(add(p, d, l * k * span), thumb, drift * k);
      const r = f.thick * k * (1 - 0.09 * n);
      // The first grows out of the knuckle as thick as that is; the middle joints are the thickest places after it.
      chain.push({ a: p, b: q, ra: r * (n === 0 ? 1.17 : 1.03), rb: r * (n === 2 && !free ? 0.86 : 0.95) });
      p = q;
    });
    chains.push(chain);
  });
  // The thumb: its ball, then two bones, set across the palm.
  const [across, open, fold] = grip.thumb.map((d) => (d * Math.PI) / 180) as [number, number, number];
  const root = at(0.012, 0.02, -0.008), dir = (turn: number): V3 => {
    const a = Math.cos(turn) * Math.cos(open), t = Math.sin(open), b = -Math.sin(turn) * Math.cos(open);
    return unit(add(add(add([0, 0, 0], along, a), thumb, t), back, b));
  };
  // Oppose the thumb at its base to clear the near edge of the phone or the wall of a cup.
  const direction = deep ? add(add(add([0, 0, 0], along, 0.75), thumb, 0.4), back, -0.54) : add(add(add([0, 0, 0], along, 0.86), thumb, 0.42), back, -0.32);
  const joint = add(root, unit(direction), 0.046 * k);
  const mid = add(joint, dir(across), 0.034 * k), tip = add(mid, dir(across + fold), 0.026 * k);
  const ball: Bone = { a: root, b: joint, ra: 0.0165 * k, rb: 0.0114 * k };
  const thumbChain: Bone[] = [{ a: joint, b: mid, ra: 0.0114 * k, rb: 0.0098 * k }, { a: mid, b: tip, ra: 0.0101 * k, rb: 0.0078 * k }];
  flat.push(ball, { a: at(0.02, -0.022, -0.006), b: at(0.07, -0.026, -0.004), ra: 0.0125 * k, rb: 0.0105 * k }, { a: at(-0.03, 0, 0), b: at(0.012, 0, 0), ra: 0.021 * k, rb: 0.018 * k });
  // The web joins the ball of the thumb to the index metacarpal.
  // Follow the ball deeper when the pad comes over the phone.
  if (every === 1) flat.push({ a: at(0.046, 0.032, deep ? -0.024 : -0.014), b: at(0.07, 0.026, -0.005), ra: 0.009 * k, rb: 0.006 * k });
  const all = [...flat, ...chains.flat(), ...thumbChain];
  /** Distance to the skin over the bones of the palm and one finger: neighbours touch but do not web together. */
  const skin = (p: V3, bones: readonly Bone[]): number => {
    // A finger has its root in the palm and three bones. Less rounding at these joints keeps adjacent fingers apart.
    const soft = (free && bones.length === 4 ? 0.0045 : 0.0075) * k;
    let d = 1;
    for (const b of bones) {
      const e = boneAt(p, b), h = Math.max(soft - Math.abs(d - e), 0) / soft;
      d = Math.min(d, e) - h * h * soft * 0.25;
    }
    return d;
  };
  const surface = (from: V3, way: V3, bones: readonly Bone[]): V3 => {
    let lo = 0, hi = 0.075 * k;
    // Walk out until the last place that is still inside the bundle ends.
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      if (skin(add(from, way, m), bones) < 0) lo = m;
      else hi = m;
    }
    return add(from, way, lo);
  };
  const facing = (p: V3, bones: readonly Bone[]): V3 => {
    const e = 0.0012;
    return unit([
      skin([p[0] + e, p[1], p[2]], bones) - skin([p[0] - e, p[1], p[2]], bones),
      skin([p[0], p[1] + e, p[2]], bones) - skin([p[0], p[1] - e, p[2]], bones),
      skin([p[0], p[1], p[2] + e], bones) - skin([p[0], p[1], p[2] - e], bones),
    ]);
  };
  const open3 = (p: V3, n: V3): number => {
    let lost = 0;
    for (const far of [0.006, 0.016]) lost += 0.5 * (1 - Math.min(1, Math.max(0, skin(add(p, n, far), all)) / far));
    return 1 - 0.75 * lost;
  };
  const hold: Hold = rigid(B.hand + side * RIGHT_ARM), fore = body.forearm[side];
  const length = Math.hypot(...sub(wrist, fore.origin));
  /** The arm's own outline where the hand begins: the two skins are one there. */
  const outline = (from: V3, way: V3): V3 => {
    const s = length + dot(sub(from, wrist), along), [, outer, inner, front, rear] = reach(fore, Math.min(s, fore.end), 0);
    const x = dot(way, fore.x), z = dot(way, fore.z);
    return add(from, way, 1 / Math.hypot(x / (x > 0 ? outer : inner), z / (z > 0 ? front : rear)));
  };
  const rings = every === 1 ? 3 : 1;
  /** A tube of skin along a line of points, closed at its end. */
  const tube = (line: readonly V3[], cols: number, bones: readonly Bone[], round: boolean, cuff = false, finger = false): void => {
    const count = line.length + (round ? 2 : 1);
    // Carry the nail around the bend. Projecting the back of the hand onto a finger flips it past a right angle.
    const close = finger && every === 1;
    const isThumb = !round || bones[0] === ball;
    const follow = (finger && (!isThumb || across + fold > Math.PI / 2)) || (isThumb && grip === CUP);
    // The thumbnail faces out over the side of a resting hand. When the thumb
    // opposes the fingers, it is the pad that touches the screen or handle.
    const oppose = deep || grip === FLAT || grip === ROUND || canvas;
    const roll = finger && isThumb ? (oppose ? 0.5 : side === 0 ? 0.25 : 0.75) : 0;
    // On the distant fist use two of the six samples at the widest points of each ring.
    const wide = round && every === 4 && !cuff;
    const knuckles = wide && grip !== PHONE && !canvas;
    const axis = follow || wide ? cross(along, back) : undefined;
    const grid: V3[][] = [];
    for (let i = 0; i < count; i++) {
      // Aim the oblique rays toward the edges of a coarse palm. At the
      // knuckles they need to reach the bases of the outer fingers too.
      const breadth = cuff ? 1 + (every - 1) / 6 : knuckles && i === 0 ? 3.6 : 1;
      const j = Math.min(line.length - 1, i), p = line[j] ?? wrist, a = line[Math.max(0, j - 1)] ?? p, b = line[Math.min(line.length - 1, j + 1)] ?? p;
      // A closed finger can turn right back across its own palm. A ray to the skin
      // could land on a distant bone. Use the local taper and bisect the bend.
      const bone = canvas && finger ? bones[Math.min(Math.floor(j / rings), bones.length - 1)] : undefined;
      const radius = bone ? bone.ra + (bone.rb - bone.ra) * Math.hypot(...sub(p, bone.a)) / Math.hypot(...sub(bone.b, bone.a)) : 0;
      const d = bone && j > 0 && j < line.length - 1 ? unit(add(unit(sub(p, a)), unit(sub(b, p)))) : unit(sub(b, a));
      const u = axis ? unit(cross(axis, d)) : unit(sub(back, [d[0] * dot(back, d), d[1] * dot(back, d), d[2] * dot(back, d)])), v = cross(d, u);
      const lift = i < line.length ? 0 : round && i === line.length ? 0.72 : Math.PI / 2;
      grid.push(Array.from({ length: cols }, (_, c) => {
        const t = (((c + roll * cols) % cols + (wide ? 0.5 : 0)) / cols) * 2 * Math.PI, across2 = add([Math.cos(t) * u[0], Math.cos(t) * u[1], Math.cos(t) * u[2]], v, breadth * Math.sin(t));
        const way = unit([across2[0] * Math.cos(lift) + d[0] * Math.sin(lift), across2[1] * Math.cos(lift) + d[1] * Math.sin(lift), across2[2] * Math.cos(lift) + d[2] * Math.sin(lift)]);
        if (bone) return add(p, way, radius);
        // Roll the end of the palm under the knuckles. Following the bones
        // here would leave a pointed flap between the first two fingers.
        if (cuff && every === 1 && lift > 0) {
          const prev = grid[line.length - 1]?.[c] ?? p;
          return add(mix(p, prev, Math.cos(lift)), d, 0.009 * k * Math.sin(lift));
        }
        const arm = cuff && lift === 0 ? 1 - smooth(CUFF * k, 0.03 * k, dot(sub(p, wrist), along)) : 0;
        return arm > 0 ? mix(surface(p, way, bones), outline(p, way), arm) : surface(p, way, bones);
      }));
    }
    // The base must lie inside the actual chords of the palm. Coarser palms
    // cut deeper into the round bones. Keep the original ring for normals
    // and shade, since a sample inside the bone may point to the other side.
    const base = grid[0];
    let inset: V3[] | undefined;
    if (!cuff && base) {
      const tuck = (depth: number, share: number): V3[] => {
        const centre = at(depth, 0.002, 0);
        return base.map((p) => mix(p, centre, share));
      };
      if (isThumb) {
        inset = tuck(0.024, every === 4 ? 0.8 : close && !deep ? 0.2 : 0.5);
        // The bent thumb still needs its full width where it emerges.
        if (!close) grid.unshift(base);
      } else if (wide) {
        inset = tuck(0.062, 0.65);
        // Keep the knuckles broad as they emerge, tucked just below the
        // back of the hand. The phone and handles need the narrower arc.
        if (knuckles) {
          grid[0] = base.map((p) => add(p, back, -0.006 * k));
          grid.unshift(base);
        }
      } else inset = close ? tuck(0.038, 0.1) : tuck(0.047, 0.225);
    }
    const rows = grid.length;
    // Three rings per bone in a close view. Round only the joints beyond
    // the palm. Drawing in the first knuckle exposes the palm's edge.
    // Keep the occlusion samples on the original surface of the finger.
    const rounded = close ? grid.map((ring, i) => {
      // Seat a flatter nail plate between the two shoulders of the pad. The
      // last ring and the inside half of the pad stay on the contact surface.
      if (i >= rows - 4 && i < rows - 1) {
        const centre = ring[0], left = ring[1], right = ring[cols - 1];
        if (centre && left && right) return [mix(centre, mix(left, right, 0.5), 0.36), ...ring.slice(1)];
      }
      if (i <= 3 || i % 3 !== 0 || i >= line.length - 1) return ring;
      return ring.map((p, j) => {
        const a = grid[i - 1]?.[j], b = grid[i + 1]?.[j];
        if (!a || !b || (!free && !canvas && j >= 3 && j <= 5)) return p;
        const left = Math.hypot(...sub(a, p)), right = Math.hypot(...sub(b, p));
        return mix(p, mix(a, b, left / (left + right)), 0.48);
      });
    }) : grid;
    addGrid(out, {
      rows, cols, closed: true, tip: true, flip: true, slot: SLOT.skin, sheet: layer, position: (i, j) => (i === 0 && inset ? inset : rounded[i])?.[j] ?? wrist,
      normal: (i, j) => {
        const p = grid[i]?.[j] ?? wrist, n = facing(p, bones), arm = cuff ? 1 - smooth(CUFF * k, 0.03 * k, dot(sub(p, wrist), along)) : 0;
        if (close && i > 4 && i < rows - 1) {
          const a = rounded[i - 1]?.[j], b = rounded[i + 1]?.[j];
          if (a && b) {
            const tangent = unit(sub(b, a));
            if (i >= rows - 4 && (j <= 1 || j === cols - 1)) {
              const left = rounded[i]?.[(j + cols - 1) % cols], right = rounded[i]?.[(j + 1) % cols];
              if (left && right) return unit(mix(n, unit(cross(sub(right, left), tangent)), 0.8));
            }
            return unit(add(n, tangent, -0.8 * dot(n, tangent)));
          }
        }
        if (arm <= 0) return n;
        fore.hit(...p, hit);
        return unit(mix(n, [hit.nx, hit.ny, hit.nz], arm));
      },
      // Where the hand begins it bends with the arm's skin, which goes on under it.
      hold: (i, j) => {
        const p = grid[i]?.[j] ?? wrist;
        return cuff && dot(sub(p, wrist), along) < 0.045 * k ? weights.arm(p, side) : hold;
      }, flush: (i, j) => {
        const back2 = Math.cos((j / cols) * 2 * Math.PI);
        if (!finger) return [0.12 + (cuff ? 0.5 * smooth(0.075, 0.093, dot(sub(grid[i]?.[j] ?? wrist, wrist), along) / k) * Math.max(0, back2) : 0), 0];
        // Blood stands in the finger tips and over the joints; the nail is the back of the last bone's outer half.
        const t = i / (rows - 1), joint2 = Math.exp(-(((t - 0.43) / 0.07) ** 2)) + Math.exp(-(((t - 0.64) / 0.06) ** 2));
        // The coarser mesh has only two rings on the last bone. Stop the
        // nail there so its base does not spread over the previous joint.
        const nail = close ? 1.25 * back2 - (i === rows - 3 ? 0.29 : i === rows - 4 ? 0.46 : 0.59) : i === rows - 3 ? 1 : i === rows - 2 ? 0.77 : 0;
        return [Math.min(0.75, 0.16 + 0.45 * smooth(0.72, 1, t) + 0.35 * joint2 * Math.max(0, back2)), back2 > 0.55 && i >= rows - 4 && i <= rows - 2 ? nail : 0];
      }, shade: (i, j) => {
        const p = grid[i]?.[j] ?? wrist;
        return cuff && i < 3 ? 1 : open3(p, facing(p, bones));
      },
    }, 1);
  };
  const cols = every === 1 ? 8 : every === 2 ? 6 : 4;
  const along2 = (a: V3, b: V3, n: number): V3[] => Array.from({ length: n }, (_, i) => mix(a, b, i / n));
  // Meshes are thinned here, not by the grid, so that the coarse hand keeps its shape.
  const thin = (n: number): number => Math.max(1, Math.round(n / every));
  const palm = [at(CUFF, 0, 0), ...along2(at(0.004, 0.002, 0), at(0.094, 0.002, 0), thin(10))];
  if (every > 1) palm.push(at(0.094, 0.002, 0));
  tube(palm, every === 1 ? 20 : every === 2 ? 10 : 6, flat, true, true);
  if (every < 4) {
    [...chains, thumbChain].forEach((chain, n) => {
      const line = chain.flatMap((b) => along2(b.a, b.b, rings));
      const end = chain[chain.length - 1], root = n < 4 ? flat[n] : ball;
      if (end !== undefined) line.push(end.b);
      // Each grows out of its own bone in the palm: it begins well under the palm's skin, so that no ring shows where it comes out.
      // The thumb opposes the palm at a steeper angle. Leave enough room
      // for the inner edge of its first joint to turn without folding over.
      const start = n === 4 && grip === CUP ? [0.5, 0.61, 0.72] : [0.55, 0.72, n === 4 ? 0.82 : 0.88];
      if (root !== undefined) line.unshift(...(every === 1 ? start : [0.72]).map((t) => mix(root.a, root.b, t)));
      tube(line, cols, root === undefined ? chain : [root, ...chain], true, false, true);
    });
  } else {
    // From far off the fingers are one soft shape.
    const a = chains[1]?.[0], b = chains[1]?.[1], c = chains[2]?.[2];
    if (a && b && c) {
      // A broad section at each joint avoids tracing a ray through one
      // finger into the next. Keep the bend around the handles and phone.
      const end = canvas || grip === CUP ? b.b : grip === PHONE ? c.a : mix(c.a, c.b, 0.5);
      const line = [a.a, a.b, end].map((p) => add(p, thumb, -dot(thumb, sub(p, wrist))));
      const thick = (grip === FLAT ? 0.0085 : 0.011) * k;
      tube(line, 6, line.map((p) => ({ a: add(p, thumb, -0.026 * k), b: add(p, thumb, 0.026 * k), ra: thick, rb: thick })), true);
    }
    // A four-sided thumb takes one fan at the end, where the closer meshes have a rounded pad.
    // Keep the bend over the rim. Trace just the thumb so a ray through the gap cannot find the palm behind the glass.
    if (deep || grip === FLAT) tube([ball.b, mid, tip], 4, [ball, ...thumbChain], false);
    else tube([ball.b, tip], 4, canvas ? [ball, ...thumbChain] : [...flat, ...thumbChain], false);
  }
}

/** Skin of an arm from `from` metres below the shoulder joint to the wrist. */
export function bareArm(out: MeshBuilder, body: Body, weights: Weights, side: 0 | 1, from: number, layer: number, every: number): void {
  const upper = body.upperArm[side], lower = body.forearm[side], k = body.figure.name === 'man' ? 1 : 0.9;
  const o = side * RIGHT_ARM, elbow = body.joints.p[B.forearm + o] ?? [0, 0, 0];
  const length = Math.hypot(...sub(elbow, body.joints.p[B.arm + o] ?? [0, 0, 0])), wrist = length + Math.hypot(...sub(body.joints.p[B.hand + o] ?? [0, 0, 0], elbow));
  const end = wrist + CUFF * k, tube = bent(upper, lower, length, 0.035);
  const rows = 4 * Math.max(1, Math.round((end - from) / 0.022 / 4)), cols = 16;
  const exposed = length - from > 0.12;
  // The medium mesh skips the second ring under a short sleeve. Draw the hidden
  // end in a little farther so the long faces stay below the cloth in a reach.
  const inset = every === 2 && from < 0.115 && body.figure.name === 'woman' ? 0.012 : 0.008;
  const along = (i: number): number => {
    // The last ring lies inside the hand, a little narrower.
    if (i > rows - 1) return end + 0.01 * (i - rows + 1);
    const s = from + ((end - from) * i) / (rows - 1);
    // Draw the existing rings closer round an exposed elbow. Leave the cuff and sleeve edge alone.
    const d = s - length;
    return exposed && Math.abs(d) < 0.11 ? s - 0.61 * d * (1 - (d / 0.11) ** 2) ** 3 : s;
  };
  const at = (i: number, j: number, grow: number): V3 => {
    // Inside the sleeve's end it draws in: a rolled sleeve ends at the elbow, and an elbow that bends hard would come through it.
    const s = along(i), a = (j / cols) * 2 * Math.PI, p = tube(s, a, grow - inset * (1 - smooth(from + 0.015, from + 0.042, s)));
    // The point of the elbow behind and the soft fold in front of it.
    const t = (s - length) / 0.03, behind = Math.exp(-t * t);
    return behind < 0.01 ? p : add(p, [0, 0, 1], behind * (Math.cos(a) < 0 ? -0.004 * Math.cos(a) ** 2 : -0.002 * Math.cos(a) ** 2));
  };
  const normal = (i: number, j: number): V3 => {
    const u = sub(at(Math.min(rows, i + 0.5), j, 0), at(Math.max(0, i - 0.5), j, 0)), v = sub(at(i, j + 0.5, 0), at(i, j - 0.5, 0)), n = unit(cross(u, v));
    return side === 0 ? n : [-n[0], -n[1], -n[2]];
  };
  const hold = (i: number, j: number): Hold => {
    // Under a cap sleeve the inside of the arm turns with the shoulder crease.
    // Share only the first hidden ring. The far mesh spans the visible biceps in one face.
    if (i === 0 && every < 4 && body.figure.name === 'woman' && from <= 0.115) {
      const shoulder = 0.2 * smooth(0, 1, -Math.sin((j / cols) * 2 * Math.PI));
      if (shoulder > 0) return { bone: [B.arm + o, B.armHalf + side, 0, 0], share: [1 - shoulder, shoulder, 0, 0] };
    }
    const raw = weights.arm(at(i, j, 0), side), d = along(i) - length;
    if (!exposed || Math.abs(d) >= 0.14) return raw;
    const crease = smooth(-0.1, 0.55, Math.cos((j / cols) * 2 * Math.PI)) * (1 - smooth(0.045, 0.14, Math.abs(d)));
    if (crease === 0) return raw;
    // Ease the inside of the elbow onto each limb over roughly one arm radius.
    // An abrupt handoff lets the two sides of the crease double back in a tight bend.
    const m = new Map<number, number>(), half = 1 / (1 + (Math.abs(d) / (0.041 * k)) ** 1.4);
    if (crease < 1) raw.bone.forEach((bone, index) => {
      const share = raw.share[index] ?? 0;
      if (share > 0) m.set(bone, share * (1 - crease));
    });
    const middle = B.elbowHalf + side, limb = (d < 0 ? B.arm : B.forearm) + o;
    m.set(middle, (m.get(middle) ?? 0) + crease * half);
    m.set(limb, (m.get(limb) ?? 0) + crease * (1 - half));
    return held(m);
  };
  addGrid(out, {
    rows: rows + 1, cols, closed: true, flip: side === 1, slot: SLOT.skin, sheet: layer, position: (i, j) => at(i, j, i === rows ? -0.003 : 0), normal, hold,
    // Elbows are redder than the rest.
    flush: (i, j) => [0.08 + 0.35 * Math.exp(-(((along(i) - length) / 0.03) ** 2)) * Math.max(0, -Math.cos((j / cols) * 2 * Math.PI)), 0],
    // Under the sleeve it is dark.
    shade: (i) => Math.min(1, 0.35 + (along(i) - from) / 0.07),
  }, every);
}
