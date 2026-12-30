/**
 * Where the hands of a seated person rest: on their own thighs, wherever the treads have put those. Whatever the arms do in a seat, hands and forearms stay out of the thighs.
 * Limits: a thigh is a round bar as thick as the trousers over it, and a hand is three points. The clasp moves together, without testing individual fingers or the belly.
 */
import { arm } from './limbs.js';
import { page } from './map.js';
import { between, fromAxes, multiply, within } from './quat.js';
import { B, RIGHT_ARM, RIGHT_LEG } from './skeleton.js';
import type { V3 } from './skeleton.js';
import type { Rig } from './skin.js';
import type { Stance } from './stance-names.js';

interface Rest {
  /** Whether the wrist is measured from its own thigh, or from the middle between both. */
  readonly own: boolean;
  /** Ways the elbows point: to their own side, up, and ahead. */
  readonly elbow: V3;
  readonly left: Hand;
  readonly right: Hand;
}
interface Hand {
  /** The wrist's place: a share of the way from hip to knee, then metres to its own side and over the trousers, for someone 1.76 m tall. */
  readonly at: readonly [along: number, aside: number, over: number];
  /** Ways the fingers and the back of the hand point, as the elbow's, but tipped with the thighs. */
  readonly fingers: V3;
  readonly back: V3;
}

/** Choices, checked by eye. */
const RESTS: Readonly<Partial<Record<Stance, Rest>>> = {
  // The hand lies nearly parallel to the thigh. Its curled fingertips reach 6–7 cm below that line.
  lap: {
    own: true, elbow: [0.6, -0.35, -0.7],
    left: { at: [0.44, -0.008, 0.042], fingers: [-0.3, 0, 0.93], back: [0.08, 0.97, 0.2] }, right: { at: [0.5, -0.008, 0.042], fingers: [-0.25, 0, 0.94], back: [0.08, 0.97, 0.2] },
  },
  /** The left thumb rests on the back of the right hand. Only the right hand changes grip to hold a phone or a cup. */
  clasped: {
    own: false, elbow: [0.75, -0.45, -0.4],
    left: { at: [0.74, 0.072, 0.087], fingers: [-0.77, -0.1, 0.63], back: [0.22, 0.9, 0.2] },
    right: { at: [0.68, 0.069, 0.028], fingers: [-0.74, -0.09, 0.67], back: [0.15, 0.9, 0.25] },
  },
  /** The right forearm rests over the thigh, palm down. The left reaches past the knee and its fingers hang lower. */
  elbows: {
    own: false, elbow: [0.28, -1, 0],
    left: { at: [1.12, 0.095, 0.018], fingers: [-0.29, -0.65, 0.7], back: [0.75, 0.56, 0.38] },
    right: { at: [0.9, 0.092, 0.018], fingers: [-0.43, -0.09, 0.88], back: [0.38, 0.91, 0.2] },
  },
};

/** Metres that each point of an arm keeps from the trousers, for someone 1.76 m tall: wrist, knuckles, finger tips, the middle of the forearm. */
const KEEP = [0.03, 0.024, 0.012, 0.045] as const, SOFT = 0.014;
/** Metres over which the lift sets in halfway between leaning back and the lap. */
const ARC = 0.06;

// The lower and upper edges of the sheet above each thigh, in the
// frame of its own hand. The open map can extend beyond the knuckles.
const PAPER = [-1, 1].flatMap(v => [-1, -0.6, 0].map(u => page(u, v, 0)));

const at = (a: Float32Array | Float64Array, i: number): number => a[i] ?? 0;

/** One arm before the trousers lift it. Reused for each sitter. */
const reach = () => ({ ex: 0, ey: 0, ez: 0, x: 0, y: 0, z: 0, high: 0, clear: 0 });

export class Lap {
  /** Both knees, set by ./pose.ts as it places the legs. */
  readonly knee = new Float32Array(6);
  private readonly hip = new Float64Array(6);
  private readonly along = new Float64Array(6);
  private readonly up = new Float64Array(6);
  private readonly t = new Float32Array(4);
  private readonly arms = [reach(), reach()] as const;
  private long = 0.43;
  private near = 0.1;
  private far = 0.066;

  /** `world` and `place` are those of the shoulders and hips; the arms' own turns are read from `local` and written there. `cloth` is the trousers' height over the bone at hip and knee. */
  rest(world: Float32Array, place: Float32Array, local: Float32Array, rig: Rig, d: { readonly yaw: number; readonly sit: number; readonly seat: number; readonly stanceA: Stance | undefined; readonly holdA: number; readonly stanceB: Stance | undefined; readonly holdB: number }, size: number, cloth: readonly [number, number], round: boolean, map = false): void {
    const { hip, knee, along, up } = this;
    this.near = cloth[0];
    this.far = cloth[1];
    for (const k of [0, 1] as const) {
      const h = (B.thigh + k * RIGHT_LEG) * 3, o = k * 3;
      for (let c = 0; c < 3; c++) hip[o + c] = at(place, h + c);
      const x = at(knee, o) - at(hip, o), y = at(knee, o + 1) - at(hip, o + 1), z = at(knee, o + 2) - at(hip, o + 2), l = Math.hypot(x, y, z);
      this.long = l;
      along[o] = x / l;
      along[o + 1] = y / l;
      along[o + 2] = z / l;
      const flat = Math.sqrt(Math.max(1e-6, 1 - (y / l) ** 2));
      up[o] = -((x / l) * (y / l)) / flat;
      up[o + 1] = flat;
      up[o + 2] = -((z / l) * (y / l)) / flat;
    }
    const upper = Math.abs(at(rig.offsets, B.forearm * 3)) * size, fore = Math.abs(at(rig.offsets, B.hand * 3)) * size;
    const first = d.stanceA === undefined ? undefined : RESTS[d.stanceA], second = d.stanceB === undefined ? undefined : RESTS[d.stanceB];
    const small = rig.figure.name === 'woman', handSize = small ? 0.9 * size : size;
    // Slope of the hand over the thigh, measured against the settled cloth. Wide trousers
    // and shorts grow fuller at the knee. The two hand sizes reach different folds.
    const pitch = this.far > this.near ? (small ? 0.11 : 0.01) : (small ? -0.03 : 0.07);
    // Both hands keep hold of the paper. Only the common lift applies.
    if (!map && first !== undefined) this.lay(first, d.holdA * d.sit * (second === undefined ? 1 - d.holdB : 1), world, place, local, d.yaw, first.own ? size : handSize, upper, fore, pitch, round);
    if (!map && second !== undefined) this.lay(second, d.holdB * d.sit, world, place, local, d.yaw, second.own ? size : handSize, upper, fore, pitch, round);
    // Between the seat behind and the lap a hand goes over the thigh in a wide arc.
    const lean = d.stanceB === 'leanBack' ? d.holdB : d.stanceA === 'leanBack' ? d.holdA * (1 - d.holdB) : 0, arc = 4 * lean * (1 - lean) * ARC * size;
    for (const k of [0, 1] as const) this.clearance(k, world, place, local, size, upper, fore, d.sit, arc, d.seat, handSize, k === 1 && round, map);
    // The higher knee lifts clasped hands or a two-handed grip together. Let the hands part as the wearer lets go.
    const connected = (s: Stance | undefined): boolean => s === 'clasped' || s === 'phoneTwo' || s === 'map';
    const clasp = map ? 1 : d.sit * ((connected(d.stanceA) ? d.holdA * (1 - d.holdB) : 0) + (connected(d.stanceB) ? d.holdB : 0));
    const high = Math.max(this.arms[0].high, this.arms[1].high);
    const elbows = map ? 0 : d.stanceB === 'elbows' ? d.holdB : d.stanceA === 'elbows' ? d.holdA * (1 - d.holdB) : 0;
    for (const k of [0, 1] as const) this.lift(k, world, place, local, upper, fore, this.arms[k].high + clasp * (high - this.arms[k].high), elbows * d.sit, d.yaw);
  }

  /** How thick the trousers are over the bone, at a share of the way from hip to knee. */
  private thick(u: number): number {
    return this.near + (this.far - this.near) * Math.min(1, Math.max(0, u));
  }

  /** Brings both arms a share of the way to where they rest. */
  private lay(r: Rest, share: number, world: Float32Array, place: Float32Array, local: Float32Array, yaw: number, size: number, upper: number, fore: number, pitch: number, round: boolean): void {
    if (share <= 0) return;
    const { hip, along, up, t } = this, s = Math.sin(yaw), c = Math.cos(yaw);
    // Ahead along both thighs in the body's own upright plane.
    const ahead = ((at(along, 0) + at(along, 3)) * s + (at(along, 2) + at(along, 5)) * c) / 2, rise = (at(along, 1) + at(along, 4)) / 2, l = Math.hypot(ahead, rise);
    // Let the elbows drop beside the knees. With one knee drawn up, open the arms to make room for it.
    // At half a thigh's difference in height the elbows point as far out as down.
    const [outward, ey, ez] = r.elbow;
    const spread = r === RESTS.elbows ? Math.min(1, 2 * Math.abs(at(along, 1) - at(along, 4))) : 0;
    // A flared hem needs more room than cloth that narrows towards the knee.
    const rest = r === RESTS.elbows && this.far > this.near ? 0.86 : outward;
    const ex = rest + spread * (1 - rest);
    for (const k of [0, 1] as const) {
      const sign = k === 0 ? 1 : -1, o = k * 3, a = B.arm + k * RIGHT_ARM, p = a * 3;
      const ax = r.own ? at(along, o) : (s * ahead) / l, ay = r.own ? at(along, o + 1) : rise / l, az = r.own ? at(along, o + 2) : (c * ahead) / l;
      const ux = r.own ? at(up, o) : (-s * rise) / l, uy = r.own ? at(up, o + 1) : ahead / l, uz = r.own ? at(up, o + 2) : (-c * rise) / l;
      // The wearer's left, square to both.
      const lx = uy * az - uz * ay, ly = uz * ax - ux * az, lz = ux * ay - uy * ax;
      // On knees drawn up high the hands lie farther out.
      // With one knee up the forearm goes round its outer edge. Only
      // that wrist follows the rise above the line between both knees.
      const high = r === RESTS.elbows ? Math.max(0, at(along, o + 1) - ay) : 0;
      const side = k === 0 ? r.left : r.right, u = side.at[0] + 0.4 * Math.max(0, ay) + 0.36 * high;
      const far = u * this.long * (r.own ? 1 : l), out = sign * (side.at[1] + 0.15 * high) * size, over = this.thick(u) + side.at[2] * size;
      const hx = r.own ? at(hip, o) : (at(hip, 0) + at(hip, 3)) / 2, hy = r.own ? at(hip, o + 1) : (at(hip, 1) + at(hip, 4)) / 2, hz = r.own ? at(hip, o + 2) : (at(hip, 2) + at(hip, 5)) / 2;
      arm(world, a * 4, (a + 1) * 4, sign, at(place, p), at(place, p + 1), at(place, p + 2), hx + ax * far + lx * out + ux * over, hy + ay * far + ly * out + uy * over, hz + az * far + lz * out + uz * over, upper, fore, c * sign * ex + s * ez, ey, -s * sign * ex + c * ez);
      // Beside a raised knee the fingers turn to lie along the top of their own thigh.
      // They sit higher there than on its inner slope. A closed grip needs a little more room.
      const inward = r.own ? 1 - Math.min(1, 3.5 * Math.max(0, at(along, 4 - o) - ay)) : 1;
      const lift = r.own ? pitch + 0.075 * (1 - inward) + (round && k === 1 ? 0.055 : 0) : 0;
      const turned = (v: V3): V3 => [lx * sign * v[0] + ux * v[1] + ax * v[2], ly * sign * v[0] + uy * v[1] + ay * v[2], lz * sign * v[0] + uz * v[1] + az * v[2]];
      hand(world, (a + 2) * 4, sign, turned([side.fingers[0] * inward, side.fingers[1] + lift, side.fingers[2]]), turned(side.back));
      for (let j = a; j < a + 3; j++) {
        within(world, (j - 1) * 4, world, j * 4, t, 0);
        between(local, j * 4, t, 0, share, local, j * 4);
      }
    }
  }

  /** How much the trousers or the stone would lift a hand on its own. */
  private clearance(k: 0 | 1, world: Float32Array, place: Float32Array, local: Float32Array, size: number, upper: number, fore: number, share: number, arc: number, seat: number, handSize: number, round: boolean, map: boolean): void {
    const sign = k === 0 ? 1 : -1, a = B.arm + k * RIGHT_ARM, p = a * 3, q = (a + 2) * 4;
    for (let j = a; j < a + 3; j++) multiply(world, (j - 1) * 4, local, j * 4, world, j * 4);
    const sx = at(place, p), sy = at(place, p + 1), sz = at(place, p + 2);
    const [ax, ay, az] = axis(world, a * 4, sign), [bx, by, bz] = axis(world, (a + 1) * 4, sign), [fx, fy, fz] = axis(world, q, sign);
    const ex = sx + ax * upper, ey = sy + ay * upper, ez = sz + az * upper, x = ex + bx * fore, y = ey + by * fore, z = ez + bz * fore;
    // The back of the hand is its Y; bent fingers hang below the line of the hand.
    const qx = at(world, q), qy = at(world, q + 1), qz = at(world, q + 2), qw = at(world, q + 3), nx = 2 * (qx * qy - qw * qz), ny = 1 - 2 * (qx * qx + qz * qz), nz = 2 * (qy * qz + qw * qx);
    const by1 = 0.085 * size, by2 = 0.135 * size, hang = 0.03 * size;
    let low = Math.max(
      this.under(x, y, z, KEEP[0] * size), this.under(x + fx * by1, y + fy * by1, z + fz * by1, KEEP[1] * size),
      this.under(x + fx * by2 - nx * hang, y + fy * by2 - ny * hang, z + fz * by2 - nz * hang, KEEP[2] * size),
      // The forearm turns about the elbow: its middle rises half as much as the wrist.
      1.6 * this.under((ex + x) / 2, (ey + y) / 2, (ez + z) / 2, KEEP[3] * size));
    if (map) {
      const tx = 2 * (qx * qz + qw * qy), ty = 2 * (qy * qz - qw * qx), tz = 1 - 2 * (qx * qx + qy * qy);
      const mm = handSize / 1000;
      for (const [f, t, p] of PAPER) {
        const reach = this.under(x + mm * (f * fx + t * tx - p * nx), y + mm * (f * fy + t * ty - p * ny), z + mm * (f * fz + t * tz - p * nz), 0.004);
        low = Math.max(low, reach);
      }
    }
    // The lift sets in little by little: a straight arm that is lifted at once throws its elbow out.
    const soft = SOFT * size + arc, high = share * soft * Math.log1p(Math.exp(low / soft));
    // The hand may hang below the stone while turning over, even when both resting poses are clear.
    // The curled tips reach about 15 cm from the wrist and 7 cm below its axis (../body/hand.ts).
    // A half-closed hand can rest on the tip of the thumb. Its local centre is 66 mm along, 77 below and 54 across.
    const thumb = round ? 0.008 + 0.077 * ny - 0.066 * fy - 0.054 * 2 * (qy * qz - qw * qx) : 0;
    const lowTip = Math.max(0.022, thumb, 0.006 + 0.07 * ny - 0.15 * fy, 0.006 + 0.05 * ny - 0.18 * fy);
    const target = this.arms[k];
    target.ex = ex;
    target.ey = ey;
    target.ez = ez;
    target.x = x;
    target.y = y;
    target.z = z;
    target.high = high;
    target.clear = share * (seat + lowTip * handSize - y);
  }

  /** Lifts a hand and a forearm over the thighs where they would sink in. */
  private lift(k: 0 | 1, world: Float32Array, place: Float32Array, local: Float32Array, upper: number, fore: number, high: number, elbows: number, yaw: number): void {
    const { ex, ey, ez, x, y, z, clear } = this.arms[k];
    if (high < 1e-4 && clear < 1e-4) return;
    const { t, up } = this, sign = k === 0 ? 1 : -1, a = B.arm + k * RIGHT_ARM, p = a * 3;
    const sx = at(place, p), sy = at(place, p + 1), sz = at(place, p + 2);
    const ux = (at(up, 0) + at(up, 3)) / 2, uy = (at(up, 1) + at(up, 4)) / 2, uz = (at(up, 2) + at(up, 5)) / 2;
    let wx = x + ux * high, wy = y + Math.max(uy * high, clear), wz = z + uz * high, drop = 0;
    if (elbows > 0) {
      // Lifting straight over a high knee can fold the wrist back into the shoulder.
      // Ease in across a wrist's width either side of half an arm's reach (about 120 degrees).
      const short = (upper + fore) / 2 - Math.hypot(wx - sx, wy - sy, wz - sz), width = 0.1 * (upper + fore);
      const room = short >= width ? short : Math.max(0, short + width) ** 2 / (4 * width);
      const here = at(this.along, 3 * k + 1), other = at(this.along, 4 - 3 * k);
      // Pass a single high knee on its outer slope as the hand swings off the seat.
      // With both knees up, reach over the top and let the forearm settle on them.
      const out = room * Math.max(0, Math.min(1, 2 * (here - other), 2 * high / fore - 1, 4 * elbows));
      const over = Math.min(high, room) * Math.max(0, Math.min(1, 2 * here, 2 * other)) * elbows * elbows;
      // Reach diagonally past the knee. Guide the elbow down a little so it stays clear of the next seat.
      const ahead = over + out, s = Math.sin(yaw), c = Math.cos(yaw);
      drop = 0.2 * out;
      wx += sign * c * out + s * ahead;
      wy = Math.max(y + clear, wy - 0.2 * over * Math.max(0, 2 * elbows - 1));
      wz += c * ahead - sign * s * out;
    }
    arm(world, a * 4, (a + 1) * 4, sign, sx, sy, sz, wx, wy, wz, upper, fore, ex - (sx + x) / 2, ey - (sy + y) / 2 - drop, ez - (sz + z) / 2);
    for (let j = a; j < a + 3; j++) {
      within(world, (j - 1) * 4, world, j * 4, t, 0);
      for (let c = 0; c < 4; c++) local[j * 4 + c] = at(t, c);
    }
  }

  /**
   * How far a point lies under the upper side of the thighs, `keep` more than their cloth: at most 0 for one that is clear of them.
   * That side falls off beyond the thigh's own width and past its ends, ever more steeply, so a hand that goes from the lap to the seat beside it passes over the thigh and never jumps.
   */
  private under(x: number, y: number, z: number, keep: number): number {
    const { hip, along, up, long } = this;
    let most = -1;
    for (const o of [0, 3]) {
      const dx = x - at(hip, o), dy = y - at(hip, o + 1), dz = z - at(hip, o + 2), u = (dx * at(along, o) + dy * at(along, o + 1) + dz * at(along, o + 2)) / long;
      const h = dx * at(up, o) + dy * at(up, o + 1) + dz * at(up, o + 2), r = this.thick(u) + keep;
      const aside = Math.max(0, dx * dx + dy * dy + dz * dz - (u * long) ** 2 - h * h) / (1.25 * r) ** 2, past = Math.max(0, u - 1) * 4, before = Math.max(0, 0.15 - u) * 3;
      most = Math.max(most, r * (1 - aside - past * past - before * before) - h);
    }
    return most;
  }
}

/** Which way an arm's bone points, from joint to joint. */
function axis(q: Float32Array, i: number, sign: number): V3 {
  const x = at(q, i), y = at(q, i + 1), z = at(q, i + 2), w = at(q, i + 3);
  return [sign * (1 - 2 * (y * y + z * z)), sign * 2 * (x * y + w * z), sign * 2 * (x * z - w * y)];
}

/** Turns a hand so that its fingers point along `f` and its back along `b`, as near as may be. The hand's X runs along the fingers (away from them on the right), its Y out of the back. */
export function hand(out: Float32Array, i: number, sign: number, f: V3, b: V3): void {
  const fl = Math.hypot(...f), x: V3 = [(sign * f[0]) / fl, (sign * f[1]) / fl, (sign * f[2]) / fl], d = b[0] * x[0] + b[1] * x[1] + b[2] * x[2];
  const v: V3 = [b[0] - x[0] * d, b[1] - x[1] * d, b[2] - x[2] * d], l = Math.hypot(...v), y: V3 = [v[0] / l, v[1] / l, v[2] / l];
  fromAxes(out, i, x[0], x[1], x[2], y[0], y[1], y[2], x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]);
}
