/** From a pose to the matrices the graphics card bends each person with. No allocation: this runs for everyone in every frame. */
import type { Shoe } from './gait.js';
import { B, BONES, JOINTS, PARENT, RIGHT_ARM, RIGHT_LEG, bound } from './skeleton.js';
import type { Figure } from './skeleton.js';

/** Numbers for each person: three rows of four for every bone. */
export const SKIN = BONES * 12;

/** What makes one person's build differ from the figure's. All are factors, 1 for the figure as drawn. */
export interface Build {
  readonly size: number;
  /** Girth of the trunk, across and front to back, and of the limbs. */
  readonly wide: number;
  readonly deep: number;
  readonly limb: number;
  readonly head: number;
  /** Breadth and depth of the skull relative to its height. */
  readonly skull?: readonly [number, number];
  readonly legs: number;
  readonly shoulders: number;
  /** The cloth between the forearms when they fold. */
  readonly sleeve?: 'short' | 'shirt' | 'knit' | 'coat' | 'trench';
}
export const MEDIUM: Build = { size: 1, wide: 1, deep: 1, limb: 1, head: 1, legs: 1, shoulders: 1 };

const HALVES = [
  [B.hipHalf, B.thigh], [B.hipHalf + 1, B.thigh + RIGHT_LEG], [B.kneeHalf, B.shin], [B.kneeHalf + 1, B.shin + RIGHT_LEG],
  [B.elbowHalf, B.forearm], [B.elbowHalf + 1, B.forearm + RIGHT_ARM], [B.armHalf, B.arm], [B.armHalf + 1, B.arm + RIGHT_ARM],
] as const;

/** Shares of the full corner that a bent elbow takes on its inside and at its point, and an arm's thickness from the bone, metres. */
const INSIDE = 1.3, POINT = 0.2, ARM = 0.04;

/** How far a skirt swings for a thigh that is `ahead`, radians: a little farther than that, so that the knee stays under it, and hardly back again. */
const fore = (ahead: number): number => 0.6 * ahead + 0.56 * Math.sqrt(ahead * ahead + 0.004);

/** The joints of one figure at rest, ready for quick use. */
export class Rig {
  readonly offsets = new Float32Array(JOINTS * 3);
  readonly bind = new Float32Array(JOINTS * 4);
  /** Each bone's turn and place in the build pose, undone. */
  private readonly undoTurn = new Float32Array(BONES * 4);
  private readonly undoPlace = new Float32Array(BONES * 3);
  readonly q = new Float32Array(BONES * 4);
  readonly p = new Float32Array(BONES * 3);
  /** For each thigh how far it is ahead of the hips, and how far it leans to the left. */
  private readonly lean = new Float64Array(4);
  /** A build does not change when the pose changes. Keep its lengths and girths at full precision. */
  private readonly worn = new WeakMap<Build, { readonly offsets: Float64Array; readonly girths: Float64Array }>();

  constructor(readonly figure: Figure) {
    const at = bound(figure);
    figure.offsets.forEach((o, j) => { this.offsets.set(o, j * 3); });
    figure.bind.forEach((b, j) => { this.bind.set(b, j * 4); });
    for (let b = 0; b < BONES; b++) {
      // The skirt's bones sit on the hip joints and are turned like the hips.
      const j = sourceOf(b), q = at.q[b >= B.skirtFront && b < B.skirtBack + 2 ? B.hips : j] ?? [0, 0, 0, 1], p = at.p[j] ?? [0, 0, 0];
      this.undoTurn.set([-q[0], -q[1], -q[2], q[3]], b * 4);
      this.undoPlace.set(p, b * 3);
    }
  }

  private fit(build: Build): { readonly offsets: Float64Array; readonly girths: Float64Array } {
    const known = this.worn.get(build);
    if (known !== undefined) return known;
    const offsets = new Float64Array(JOINTS * 3), girths = new Float64Array(BONES * 3);
    for (let j = 1; j < JOINTS; j++) {
      const s = build.size * lengthOf(j, build);
      for (let k = 3 * j; k < 3 * j + 3; k++) offsets[k] = (this.offsets[k] ?? 0) * s;
    }
    for (let b = 0; b < BONES; b++) girths.set(girth(b, build), b * 3);
    const fit = { offsets, girths };
    this.worn.set(build, fit);
    return fit;
  }

  /** Places every bone for local turns `local` and writes the skin's matrices to `out` at `at`. */
  pose(local: Float32Array, x: number, y: number, z: number, build: Build, out: Float32Array, at: number, shoe?: Shoe): void {
    const { q, p } = this, { offsets, girths } = this.fit(build);
    for (let j = 0; j < JOINTS; j++) {
      const up = PARENT[j] ?? -1, i = j * 4;
      if (up < 0) {
        for (let c = 0; c < 4; c++) q[i + c] = local[i + c] ?? 0;
        p[0] = x;
        p[1] = y;
        p[2] = z;
        continue;
      }
      multiply(q, up * 4, local, i, q, i);
      turn(q, up * 4, offsets[j * 3] ?? 0, offsets[j * 3 + 1] ?? 0, offsets[j * 3 + 2] ?? 0, p, j * 3, up * 3);
    }
    for (const [half, j] of HALVES) {
      const up = PARENT[j] ?? 0;
      blend(this.bind, local, j * 4, 0.5, scratch);
      multiply(q, up * 4, scratch, 0, q, half * 4);
      copy(p, j * 3, half * 3);
    }
    for (let side = 0; side < 2; side++) this.follow(side);
    for (let side = 0; side < 2; side++) this.hang(side);
    for (let b = 0; b < B.bag; b++) this.write(b, girths, out, at + b * 12);
    if (shoe !== undefined) for (let side = 0; side < 2; side++) this.roll(side, shoe, build.size, out, at);
    // These helpers share their joint's position, turn and scale, hence its matrix too.
    this.like(B.bag, B.spine2, out, at);
    this.like(B.hair, B.head, out, at);
    this.like(B.prop, B.hand + RIGHT_ARM, out, at);
    this.like(B.belly, B.spine, out, at);
    this.fill(0, build, out, at);
    this.fill(1, build, out, at);
  }

  /** The walking foot rolls on the ground, not the toe joint inside the shoe.
   * Match both matrices at that line, even on a long-legged build. The toe
   * still turns by its own angle and the sole bends across the weighted rows. */
  private roll(side: number, shoe: Shoe, size: number, skin: Float32Array, at: number): void {
    const foot = B.foot + side * RIGHT_LEG, toe = B.toe + side * RIGHT_LEG;
    const x = this.undoPlace[foot * 3] ?? 0, y = (this.undoPlace[foot * 3 + 1] ?? 0) - shoe.high / size, z = (this.undoPlace[foot * 3 + 2] ?? 0) + shoe.ball / size;
    for (let i = at; i < at + 12; i += 4) {
      const a = i + 12 * foot, b = i + 12 * toe;
      const dx = (skin[a] ?? 0) - (skin[b] ?? 0), dy = (skin[a + 1] ?? 0) - (skin[b + 1] ?? 0), dz = (skin[a + 2] ?? 0) - (skin[b + 2] ?? 0);
      skin[b + 3] = (skin[a + 3] ?? 0) + dx * x + dy * y + dz * z;
    }
  }

  /** The inside of a bent elbow fills up to where the skins of the two halves of the arm would meet; its point stays rounder. Stretches the elbow's half bone along the line that halves the bend. */
  private fill(side: number, build: Build, out: Float32Array, start: number): void {
    const { p } = this, o = side * RIGHT_ARM, a = (B.arm + o) * 3, e = (B.forearm + o) * 3, h = (B.hand + o) * 3;
    let ux = (p[a] ?? 0) - (p[e] ?? 0), uy = (p[a + 1] ?? 0) - (p[e + 1] ?? 0), uz = (p[a + 2] ?? 0) - (p[e + 2] ?? 0);
    let vx = (p[h] ?? 0) - (p[e] ?? 0), vy = (p[h + 1] ?? 0) - (p[e + 1] ?? 0), vz = (p[h + 2] ?? 0) - (p[e + 2] ?? 0);
    const lu = 1 / Math.hypot(ux, uy, uz), lv = 1 / Math.hypot(vx, vy, vz);
    ux = ux * lu + vx * lv;
    uy = uy * lu + vy * lv;
    uz = uz * lu + vz * lv;
    // The sum of the two directions is twice the sine of half the bend.
    const twice = Math.hypot(ux, uy, uz), sine = Math.min(0.95, twice / 2), corner = Math.min(0.75, 1 / Math.sqrt(1 - sine * sine) - 1);
    if (corner < 0.01) return;
    vx = ux / twice;
    vy = uy / twice;
    vz = uz / twice;
    const grow = (corner * (INSIDE + POINT)) / 2, ahead = ((corner * (INSIDE - POINT)) / 2) * ARM * build.limb * build.size, at = start + (B.elbowHalf + side) * 12;
    for (let c = 0; c < 4; c++) {
      const place = c === 3 ? 1 : 0;
      const along = vx * ((out[at + c] ?? 0) - place * (p[e] ?? 0)) + vy * ((out[at + 4 + c] ?? 0) - place * (p[e + 1] ?? 0)) + vz * ((out[at + 8 + c] ?? 0) - place * (p[e + 2] ?? 0));
      const by = along * grow + place * ahead;
      out[at + c] = (out[at + c] ?? 0) + vx * by;
      out[at + 4 + c] = (out[at + 4 + c] ?? 0) + vy * by;
      out[at + 8 + c] = (out[at + 8 + c] ?? 0) + vz * by;
    }
  }

  private like(bone: number, joint: number, out: Float32Array, at: number): void {
    for (let c = 0; c < 4; c++) this.q[bone * 4 + c] = this.q[joint * 4 + c] ?? 0;
    copy(this.p, joint * 3, bone * 3);
    out.copyWithin(at + bone * 12, at + joint * 12, at + (joint + 1) * 12);
  }

  /** Half of the hand's roll goes to the forearm. */
  private follow(side: number): void {
    const { q } = this, arm = (B.forearm + side * RIGHT_ARM) * 4, hand = (B.hand + side * RIGHT_ARM) * 4, twist = (B.twist + side) * 4;
    // The hand's turn seen from the forearm; only its roll about the bone (X) counts.
    conjugate(q, arm, scratch);
    multiply(scratch, 0, q, hand, scratch, 4);
    // The same turn can come with all four signs changed.
    const way = (scratch[7] ?? 1) < 0 ? -1 : 1, roll = Math.atan2(way * (scratch[4] ?? 0), way * (scratch[7] ?? 1));
    scratch[0] = Math.sin(roll / 2);
    scratch[1] = scratch[2] = 0;
    scratch[3] = Math.cos(roll / 2);
    multiply(q, arm, scratch, 0, q, twist);
    copy(this.p, (B.forearm + side * RIGHT_ARM) * 3, (B.twist + side) * 3);
    // How far the thigh has swung ahead of the hips, and how far it leans to the left, beyond the build pose.
    const i = (B.thigh + side * RIGHT_LEG) * 4, b = this.bind;
    conjugate(q, 0, scratch);
    multiply(scratch, 0, q, i, scratch, 4);
    const x = scratch[4] ?? 0, y = scratch[5] ?? 0, z = scratch[6] ?? 0, w = scratch[7] ?? 1;
    this.lean[side * 2] = -Math.atan2(2 * (y * z + w * x), 1 - 2 * (x * x + z * z));
    this.lean[side * 2 + 1] = (w * z - x * y - ((b[i + 3] ?? 1) * (b[i + 2] ?? 0) - (b[i] ?? 0) * (b[i + 1] ?? 0))) * 2;
  }

  /** The skirt's bones of one side lean out with its thigh. In front the cloth goes along with a thigh that comes forward and hangs when it goes back; behind it is the other way round. A leg that crosses to this side pushes it too. */
  private hang(side: number): void {
    const { q, lean } = this, ahead = lean[side * 2] ?? 0, aside = lean[side * 2 + 1] ?? 0, other = lean[2 - side * 2] ?? 0, leans = lean[3 - side * 2] ?? 0, sn = Math.sin(aside / 2), cs = Math.cos(aside / 2);
    const cross = Math.min(1, Math.max(0, (side === 0 ? leans : -leans) - 0.05) / 0.2);
    for (let behind = 0; behind < 2; behind++) {
      const way = 1 - 2 * behind, own = fore(ahead * way), by = way * (own + cross * Math.max(0, fore(other * way) - own)), bone = (behind === 0 ? B.skirtFront : B.skirtBack) + side, a = Math.sin(-by / 2), c = Math.cos(by / 2);
      scratch[0] = a * cs;
      scratch[1] = -a * sn;
      scratch[2] = c * sn;
      scratch[3] = c * cs;
      multiply(q, 0, scratch, 0, q, bone * 4);
      copy(this.p, (B.thigh + side * RIGHT_LEG) * 3, bone * 3);
    }
  }

  private write(b: number, girths: Float64Array, out: Float32Array, at: number): void {
    const { q, p, undoTurn, undoPlace } = this, i = b * 4;
    multiply(q, i, undoTurn, i, scratch, 0);
    const x = scratch[0] ?? 0, y = scratch[1] ?? 0, z = scratch[2] ?? 0, w = scratch[3] ?? 1;
    const sx = girths[b * 3] ?? 1, sy = girths[b * 3 + 1] ?? 1, sz = girths[b * 3 + 2] ?? 1;
    const m00 = (1 - 2 * (y * y + z * z)) * sx, m01 = 2 * (x * y - w * z) * sy, m02 = 2 * (x * z + w * y) * sz;
    const m10 = 2 * (x * y + w * z) * sx, m11 = (1 - 2 * (x * x + z * z)) * sy, m12 = 2 * (y * z - w * x) * sz;
    const m20 = 2 * (x * z - w * y) * sx, m21 = 2 * (y * z + w * x) * sy, m22 = (1 - 2 * (x * x + y * y)) * sz;
    const ux = undoPlace[b * 3] ?? 0, uy = undoPlace[b * 3 + 1] ?? 0, uz = undoPlace[b * 3 + 2] ?? 0;
    out[at] = m00;
    out[at + 1] = m01;
    out[at + 2] = m02;
    out[at + 3] = (p[b * 3] ?? 0) - (m00 * ux + m01 * uy + m02 * uz);
    out[at + 4] = m10;
    out[at + 5] = m11;
    out[at + 6] = m12;
    out[at + 7] = (p[b * 3 + 1] ?? 0) - (m10 * ux + m11 * uy + m12 * uz);
    out[at + 8] = m20;
    out[at + 9] = m21;
    out[at + 10] = m22;
    out[at + 11] = (p[b * 3 + 2] ?? 0) - (m20 * ux + m21 * uy + m22 * uz);
  }
}

/** The joint a helper bone sits on. */
function sourceOf(b: number): number {
  if (b < JOINTS) return b;
  for (const [half, j] of HALVES) if (half === b) return j;
  if (b === B.twist || b === B.twist + 1) return B.forearm + (b - B.twist) * RIGHT_ARM;
  if (b >= B.skirtFront && b < B.skirtBack + 2) return B.thigh + ((b - B.skirtFront) % 2) * RIGHT_LEG;
  return b === B.bag ? B.spine2 : b === B.hair ? B.head : b === B.prop ? B.hand + RIGHT_ARM : B.spine;
}

const isLeg = (j: number): boolean => j >= B.thigh && j < B.thigh + 8;
function lengthOf(j: number, b: Build): number {
  if (j === B.thigh || j === B.thigh + RIGHT_LEG) return b.wide;
  if (isLeg(j)) return b.legs;
  if (j === B.arm || j === B.arm + RIGHT_ARM) return b.shoulders;
  return 1;
}

const size: [number, number, number] = [1, 1, 1];
/** Scale across, along and front to back, in the build pose's axes: people differ in girth more than in length. */
function girth(b: number, g: Build): readonly [number, number, number] {
  const j = sourceOf(b), s = g.size;
  if (j === B.head) {
    size[1] = s * g.head;
    size[0] = size[1] * (g.skull?.[0] ?? 1);
    size[2] = size[1] * (g.skull?.[1] ?? 1);
  } else if (j === B.neck) {
    size[0] = size[2] = s * (g.head + g.limb) * 0.5;
    size[1] = s * (1 + g.head) * 0.5;
  } else if (isLeg(j)) {
    const foot = j === B.foot || j === B.toe || j === B.foot + RIGHT_LEG || j === B.toe + RIGHT_LEG;
    size[0] = size[2] = s * (foot ? 1 : g.limb);
    size[1] = s * (foot ? 1 : g.legs);
  } else if (j >= B.arm && j < B.thigh && j !== B.shoulder + RIGHT_ARM) {
    const hand = j === B.hand || j === B.hand + RIGHT_ARM;
    size[0] = size[2] = s * (hand ? 1 : g.limb);
    size[1] = s;
  } else {
    size[0] = s * (j === B.shoulder || j === B.shoulder + RIGHT_ARM || j === B.spine2 ? (g.wide + g.shoulders) * 0.5 : g.wide);
    size[1] = s;
    size[2] = s * g.deep;
  }
  return size;
}

const scratch = new Float32Array(8);

function multiply(a: Float32Array, i: number, b: Float32Array, j: number, out: Float32Array, k: number): void {
  const ax = a[i] ?? 0, ay = a[i + 1] ?? 0, az = a[i + 2] ?? 0, aw = a[i + 3] ?? 0, bx = b[j] ?? 0, by = b[j + 1] ?? 0, bz = b[j + 2] ?? 0, bw = b[j + 3] ?? 0;
  out[k] = aw * bx + ax * bw + ay * bz - az * by;
  out[k + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[k + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

function conjugate(a: Float32Array, i: number, out: Float32Array): void {
  out[0] = -(a[i] ?? 0);
  out[1] = -(a[i + 1] ?? 0);
  out[2] = -(a[i + 2] ?? 0);
  out[3] = a[i + 3] ?? 1;
}

/** `p[k]` = `p[from]` + the vector turned by `q[i]`. */
function turn(q: Float32Array, i: number, x: number, y: number, z: number, p: Float32Array, k: number, from: number): void {
  const qx = q[i] ?? 0, qy = q[i + 1] ?? 0, qz = q[i + 2] ?? 0, w = q[i + 3] ?? 1;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  p[k] = (p[from] ?? 0) + x + w * tx + qy * tz - qz * ty;
  p[k + 1] = (p[from + 1] ?? 0) + y + w * ty + qz * tx - qx * tz;
  p[k + 2] = (p[from + 2] ?? 0) + z + w * tz + qx * ty - qy * tx;
}

const copy = (p: Float32Array, from: number, to: number): void => {
  for (let c = 0; c < 3; c++) p[to + c] = p[from + c] ?? 0;
};

/** Between two turns, the short way round. */
function blend(a: Float32Array, b: Float32Array, i: number, t: number, out: Float32Array): void {
  let dot = 0;
  for (let c = 0; c < 4; c++) dot += (a[i + c] ?? 0) * (b[i + c] ?? 0);
  const s = dot < 0 ? -t : t;
  let l = 0;
  for (let c = 0; c < 4; c++) {
    const v = (a[i + c] ?? 0) * (1 - t) + (b[i + c] ?? 0) * s;
    out[c] = v;
    l += v * v;
  }
  l = 1 / Math.sqrt(l);
  for (let c = 0; c < 4; c++) out[c] = (out[c] ?? 0) * l;
}
