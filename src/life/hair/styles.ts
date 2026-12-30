/** Haircuts. Each says where its hair grows from, where it ends and how far it stands off the head; ./shell.ts does the rest. */
import type { V3 } from '../rig/skeleton.js';
import type { Hold } from '../rig/weights.js';
import { bell, field, step } from './locks.js';
import type { Locks } from './locks.js';
import type { Shell } from './shell.js';
import { along } from './skull.js';
import type { Skull } from './skull.js';

const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * The face's row where hair ends, by the turn (0 to 0.5) from the middle of the face: across the brow, back at the temples, down the sideburn, close over the ear and behind it to the nape.
 * The ear stands between turns 0.309 and 0.345.
 */
export function hairline(front: number, recede: number, burn: number, nape: number): Edge {
  return (t) => {
    // Unless it goes back at the corners, the line comes down in an arch to the temples.
    const arch = 3.6 * Math.max(0, 1 - 2.5 * recede) * step(0.05, 0.215, t);
    const brow = front + arch - (0.9 * (1 - step(0, 3, arch)) + 2.4 * recede) * bell((t - 0.185) / 0.05) - recede * 0.8 + 0.2 * Math.sin(t * 90);
    const side = brow + (burn - brow) * step(0.21, 0.286, t);
    const over = side + (22.4 - side) * step(0.297, 0.312, t);
    return over + (nape - over) * step(0.338, 0.385, t);
  };
}
/** A smooth edge a little outside the hairline, for the mesh; the hair's own ends are drawn on it. */
const around = (edge: Edge): Edge => (t) => {
  const low = edge(0.294), nape = edge(0.5);
  return Math.max(edge(t), t < 0.294 ? 0 : low + (nape - low) * step(0.29, 0.41, t)) + 0.7;
};
export type Edge = (turn: number) => number;

/** How much hair colour shows on the skin itself round the edge, so that no line is drawn where the shell begins. `bald` is the row above which the scalp is bare. */
export function roots(edge: Edge, soft: number, bald = -9): (row: number, turn: number) => number {
  return (row, turn) => {
    const left = row - edge(turn);
    if (bald > 0) return (1 - step(-soft, soft, left)) * 0.54 * step(bald - 3, bald + 7, row);
    // A fringe or a close cut ends a little before the mesh edge. Keep
    // the dark part of the roots inside the hair as it thins towards
    // the forehead. At the nape the edge must meet the cut all round.
    const front = 1 - step(0.24, 0.305, turn);
    return 1 - step(-soft * (1 + 0.8 * front), soft * (1 - 0.7 * front), left);
  };
}

/** What a haircut may need of the body under it, in face millimetres. */
export interface Under {
  readonly skull: Skull;
  readonly edge: Edge;
  /** Pushes a place at least so many millimetres off the neck, the shoulders and what is worn on them. */
  readonly clear: (p: V3, gap: number) => V3;
  /** Long hair goes over from the head to the back on its way down. */
  readonly drape: (place: V3) => Hold;
  /** Pushes a place off a garment that hair falls over. */
  readonly worn?: (p: V3) => V3;
}

interface Short {
  /** Where the hair turns out from, as a way from the middle of the skull. */
  readonly crown?: V3;
  /** Radians the locks turn around the crown before reaching the hairline. */
  readonly twist?: number;
  /** How far the front locks sweep across the skull in radians,
   * and the extra length at their tips, in rows of the face. */
  readonly brush?: { readonly sweep: number; readonly cut: Edge };
  /** Millimetres off the scalp on top and at the sides, and how much more over the brow. */
  readonly top: number;
  readonly sides: number;
  readonly quiff: number;
  /** 1 brings the edge down to the skin all round, 0 lets the fringe hang over the brow. */
  readonly flush: number;
  /** Millimetres the front is pushed to the wearer's left, and ahead. */
  readonly part?: number;
  readonly ahead?: number;
  readonly locks: Locks;
  readonly rough: number;
  readonly bald?: (turn: number) => number;
}

/** Comb a curve into the rows themselves so that the shine follows it too.
 * Rotate around the crown: the radial length of each lock is unchanged. */
function comb(axis: V3, d: V3, turn: number): V3 {
  const c = Math.cos(turn), s = Math.sin(turn), alongAxis = (1 - c) * (axis[0] * d[0] + axis[1] * d[1] + axis[2] * d[2]);
  return [
    c * d[0] + s * (axis[1] * d[2] - axis[2] * d[1]) + axis[0] * alongAxis,
    c * d[1] + s * (axis[2] * d[0] - axis[0] * d[2]) + axis[1] * alongAxis,
    c * d[2] + s * (axis[0] * d[1] - axis[1] * d[0]) + axis[2] * alongAxis,
  ];
}

/** The first hairs of a receding cut. The hairline rises over the ear in uneven groups.
 * Its finer variations diminish at the sideburn, where the hair is only a few millimetres long. */
function ringStart(turn: number): number {
  const t = Math.abs(turn), u = turn + 0.5;
  const wave = (n: number, seed: number): number => field(seed, u * n, 0.35, n) - 0.5;
  const groups = 0.035 * wave(13, 18) + 0.039 * wave(51, 19) + 0.042 * wave(179, 20);
  // Vary the tip within each lock. This offset is fixed down the whole
  // column so the short hairs stay attached when the face turns away.
  const tip = field(83, u * 379, 0, 379) - 0.5;
  return 0.55 + 0.58 * (1 - step(0.212, 0.322, t))
    + (groups + 0.081 * tip) * step(0.255, 0.292, t) - 0.034 * step(0.35, 0.47, t);
}

/** The first sparse hairs are visible over several millimetres. Keep the half-covered
 * contour fixed, but ease the slope there so the shader can resolve individual strands.
 * Each column has a single width from its root to its tip. The short sideburn stays dense. */
function ringCover(distance: number, turn: number): number {
  const growth = step(-0.065, 0.065, distance);
  if (growth === 0 || growth === 1) return growth;
  const tuft = field(21, (turn + 0.5) * 121, 0, 121);
  const fade = step(0.275, 0.3, Math.abs(turn)) * (0.7 + 0.19 * tuft);
  // A blend of x and x³ still increases all the way from bare scalp to full coverage.
  const x = 2 * growth - 1;
  return 0.5 + 0.5 * x * (1 - fade * (1 - x * x));
}

/** Hair that stays on the head: from the crown (or a tie) out to its edge. */
function cap({ skull, edge }: Under, o: Short, share = 256): Shell {
  const from = unit(o.crown ?? [0.1, 0.93, -0.36]), outer = around(edge), angle = (d: V3): number => Math.acos(Math.min(1, Math.max(-1, from[0] * d[0] + from[1] * d[1] + from[2] * d[2])));
  interface Path { to: V3; combed: V3; way: number; end: number; start: number }
  const closePart = o.flush >= 0.9 && o.flush < 1;
  const ways = new Map<number, Path>();
  const wayOf = (turn: number): Path => {
    let w = ways.get(turn);
    if (w === undefined) {
      const t = Math.abs(turn), cut = o.brush === undefined ? 0 : o.brush.cut(turn) * (1 - step(0.14, 0.23, t));
      const to = skull.toward(outer(t) + cut, turn), way = angle(to);
      // The cut drops abruptly at the temples. Comb neighbouring locks over
      // the same rounded surface first, then separate them near their ends.
      const blend = o.flush >= 0.9 ? 0 : step(0.105, 0.185, t) * (1 - step(0.32, 0.39, t));
      const combed = blend === 0 ? to : skull.toward(outer(t) + 0.25 * blend * (outer(t - 0.06) - 2 * outer(t) + outer(t + 0.06)), turn);
      const start = o.bald === undefined ? 0 : ringStart(turn);
      ways.set(turn, (w = { to, combed, way: way * 95, start, end: Math.min(1, angle(skull.toward(edge(t) + cut, turn)) / way) }));
    }
    return w;
  };
  return {
    // Short hair is cut clean beside the ear. Ends that thinned out there would open the shell at the head's outline, where the sky would show between hair and skin.
    rows: 28, cols: 48, rough: o.rough, share, pole: from,
    locks: {
      ...o.locks, end: (turn) => wayOf(turn).end,
      // The scalp shows through the roots of a close cut. A hanging fringe has air behind it.
      edge: step(0.6, 1, o.flush),
      // As the part comes around the corner of the brow, the ends
      // meet the scalp. Cutting them short there exposes the inside.
      ...(o.flush < 0.9 ? {} : { fringe: (turn: number) => {
        const angle = Math.abs(turn);
        const side = closePart ? step(0.12, 0.214, angle) : step(0.19, 0.26, angle);
        return 1 - 0.85 * side * (1 - step(0.4, 0.46, angle));
      } }),
    },
    // One root per column, shared by the thickness of the cut and its coverage.
    ...(o.bald === undefined ? {} : { bald: o.bald, thin: (v: number, turn: number) => ringCover(v - wayOf(turn).start, turn) }),
    at: (v, turn) => {
      const { to, combed, way, start, end } = wayOf(turn), settle = step(0.48, 0.96, v);
      const aim = combed === to || settle === 1 ? to : unit([combed[0] + settle * (to[0] - combed[0]), combed[1] + settle * (to[1] - combed[1]), combed[2] + settle * (to[2] - combed[2])]);
      const plain = along(from, aim, v);
      // On the receding cut both temples brush back towards the nape.
      // Turn the rows themselves so each lock and its shine curve together.
      const twist = start === 0 ? o.twist : 0.2 - 0.88 * Math.sin(2 * Math.PI * turn);
      // A loose fringe slips sideways as it comes over the brow. Curve
      // the locks and their highlights together, then leave the hair
      // just above the ear in place.
      const front = o.flush === 1 ? 0 : 1 - step(0.113, 0.202, Math.abs(turn));
      const sweep = front * step(0.64, 1, v) * (0.22 + 0.068 * Math.sin(38 * turn));
      // Brush the locks over from one side. Return to the hairline
      // at the temples so that neither side pulls away from the skin.
      const curveAtBrow = o.brush === undefined ? 0 : o.brush.sweep * (1 - step(0.086, 0.264, Math.abs(turn)))
        * step(0.34, 0.73, v) * (1 - step(0.73, 1, v)) * (0.87 + 0.13 * Math.sin(31 * turn));
      const bend = (twist ?? 0) * ((1 - v) ** 2 + sweep) + curveAtBrow;
      const d = bend === 0 ? plain : comb(from, plain, bend);
      // High on top, close at the sides and the nape; the height of a place decides, not its row.
      const up = step(0.38, 0.96, d[1]), ahead = step(-0.15, 0.75, d[2]) * step(0.3, 0.75, d[1]), full = o.sides + (o.top - o.sides) * up + o.quiff * ahead;
      const thin = start === 0 ? 1 : step(-0.035, 0.17, v - start) * (0.3 + 0.7 * step(0.235, 0.36, Math.abs(turn)));
      const left = Math.max(0, end - v) * way, round = Math.max(9, full * 1.9);
      // A quiff arches over the forehead. Its outer locks are combed flat at the
      // temples before they tuck behind the ear. Keep the lift at the crown.
      const side = Math.abs(turn), brow = (1 - step(0.125, 0.2, side)) * (1 - step(0, 38, left));
      const temple = o.flush >= 0.9 ? 0 : step(0.13, 0.208, side) * (1 - step(0.28, 0.343, side)) * step(0.49, 0.85, v);
      const tuck = 0.78 * brow + 0.92 * temple * (1 - brow);
      const flush = Math.max(o.flush + (1 - o.flush) * tuck, 1 - step(0.15, 0.4, d[1]));
      // Hair rises out of the skin over some centimetres: an edge that curled down all at once would look like a cap's.
      const t = Math.min(1, left / round), curve = 0.35 * Math.sqrt(1 - (1 - t) ** 2) + 0.65 * t * (2 - t);
      // Ease the last bend. A tight roll under at the tips would point
      // their shiny side straight down and draw a dark line over the brow.
      const flat = o.locks.fitted === undefined ? front * (1 - 0.57 * o.flush) : 0.84 * (1 - step(0.22, 0.28, side));
      const corner = closePart ? 0.85 * step(0.122, 0.18, side) * (1 - step(0.21, 0.235, side)) : 0;
      const rim = curve + Math.max(flat, corner) * (0.4 * t + 0.6 * step(0, 1, t) - curve);
      // The visible cut precedes the edge of the mesh. At an oblique
      // view the inside of the part showed through that gap. Settle
      // the fine ends onto the temple before they turn transparent.
      const tuckIn = closePart || o.locks.fitted === 'crop' ? step(0.055, 0.132, side) * (1 - step(0.216, 0.275, side)) * (1 - step(3, 29, left)) : 0;
      const height = 0.9 + full * thin * (1 - 0.34 * temple) * (1 - flush * (1 - rim)) * (0.55 + 0.45 * step(0, 0.12, v));
      const p = skull.point(d, height - tuckIn * (height + 0.41));
      const out = ahead * step(0.45, 1, v) * (1 - flush);
      return [p[0] + (o.part ?? 0) * ahead * rim, p[1] - 0.5 * (o.ahead ?? 0) * out, p[2] + (o.ahead ?? 0) * out];
    },
  };
}

interface Fall {
  /** Where the parting sits, millimetres to the wearer's left. */
  readonly part: number;
  /** Millimetres off the scalp, and how far the ends hang below the ear's top: behind, and beside the face. */
  readonly off: number;
  readonly back: number;
  readonly front: number;
  /** Turn from the middle of the face to its front edge, radians. */
  readonly open: number;
  /** Millimetres the ends stand out (or, below 0, turn in), and the swing of the waves. */
  readonly flare: number;
  readonly wave: number;
  /** How far the free strands pull back into the cut below the temple. */
  readonly inward?: number;
  /** All of it lies on the back, none in front of the shoulders. */
  readonly behind?: boolean;
  readonly locks: Locks;
  readonly rough: number;
}

/** Hair that hangs: from a parting down over the head, then straight down past the ears. */
function fall({ skull, edge, clear, drape, worn }: Under, o: Fall): Shell {
  const part = o.part * 0.0016, crown = unit([o.part * 0.004, 0.9, -0.5]), brow = skull.toward(edge(part), part);
  const locks: Locks = {
    ...o.locks,
    // A few crossing strands vary the width of the exposed scalp along the part.
    parting: (v, u) => {
      // Strands come from the same narrow strip of scalp on both sides. The
      // part meets the new growth at the brow but dies away above the cheek.
      const side = Math.abs(u), run = o.back + 145;
      const front = side > 0.447 && v < 0.2
        ? (0.45 + 0.5 * field(24, side * 259, v * run * 0.062, 259)) * step(0.447, 0.494, side) * (1 - step(0.077, 0.2, v))
        : 0;
      if (v * run >= 6) return front;
      const gap = field(25, side * 113, 0.5, 113), width = 1.8 + 3.9 * gap;
      const part = (0.32 + 0.5 * gap) * (1 - step(0, width, v * run)) * step(0.04, 0.17, side);
      return Math.max(front, part);
    },
  };
  return {
    rows: 36, cols: 56, open: true, locks, rough: o.rough, share: 256, hold: drape,
    thin: (v, u) => {
      // Keep the wisps at the part. Bring them back into the main
      // cut at the temple before a single lock can cross the cheek.
      const side = 1 - Math.abs(u) * 2, start = (o.inward ?? 0) * step(0.105, 0.31, v);
      return 1 - step(0.02, 0.106, v) * (1 - step(start, 0.076, side));
    },
    ...(worn === undefined ? {} : { worn }),
    at: (v, u) => {
      const side = u < 0 ? 1 : -1, w = Math.min(1, Math.abs(u) * 2), sweep = Math.sin(Math.PI * w);
      const turn = Math.PI - (Math.PI - o.open) * w ** 0.92 + 0.105 * Math.sin(8 * w + side) * sweep;
      const root = along(crown, brow, w ** 1.4), from = unit([root[0] + 0.019 * sweep * Math.sin(10 * w + o.part), root[1], root[2]]);
      const to = unit([side * Math.sin(turn), -0.2 + 0.05 * w, Math.cos(turn)]);
      const reach = Math.acos(Math.min(1, Math.max(-1, from[0] * to[0] + from[1] * to[1] + from[2] * to[2]))) * 100, drop = o.back + (o.front - o.back) * step(0.45, 1, w), whole = reach + drop, s = v * whole;
      const over = Math.min(1, s / reach), base = along(from, to, over), brink = step(0.8, 1, w);
      // Where it grows out of the brow it lies on the skin; farther down its front edge hangs free.
      const crest = 0.48 + 0.52 * step(0, 41 + 8 * Math.sin(18 * w + side), s) - 0.16 * bell(s / 14) * sweep;
      const lift = (0.9 + o.off * crest) * (1 - brink * (0.45 + 0.5 * (1 - step(0.5, 0.95, over))));
      // Both sides start at the same part, including at the brow. Only once
      // they separate do the front locks follow their own side of the face.
      const t = part + (side * 0.22 - part) * over, line = skull.toward(edge(Math.abs(t)) + 1.1, t);
      const near = w ** 5 * step(0, 0.18, over) * (1 - step(0.66, 1, over));
      const d = unit([base[0] + (line[0] - base[0]) * near, base[1] + (line[1] - base[1]) * near, base[2] + (line[2] - base[2]) * near]);
      const p = skull.point(d, lift), down = Math.max(0, s - reach);
      const y = p[1] - down;
      let x = p[0], z = p[2];
      if (down > 0) {
        const end = down / drop, sn = Math.sin(turn) * side, cs = Math.cos(turn);
        // No two locks swing alike: waves that kept step would show as bands across the hair.
        const phase = down / (15 + 1.65 * Math.sin(u * 12)) + 3 * Math.sin(u * 8) + 1.1 * Math.sin(u * 19 + 2);
        const sway = o.wave * step(0, 72, down) * Math.sin(phase), out = o.flare * end * end + sway * 0.7 - 10 * step(0.2, 1, -cs) * step(0, 90, down);
        x += sn * out + cs * sway * 0.6;
        z += cs * out - sn * sway * 0.6;
        if (o.behind === true) {
          const back = step(20, 150, down), far = Math.PI - 0.9 * w, wide = 86;
          x += (Math.sin(far) * side * wide - x) * back;
          z += (-20 + Math.cos(far) * wide - z) * back;
        }
      }
      // Over the ear it stands off as far as the ear does.
      if (v > 0) x += side * 11 * bell((y + 14) / 30) * bell((z + 24) / 26);
      return down > 0 ? clear([x, y, z], 13 + 0.4 * o.off) : [x, y, z];
    },
  };
}

/** A tail from a tie: `tie` is where it starts, `long` its length in millimetres. */
function tail({ clear, drape, worn }: Under, tie: V3, long: number, thick: number, locks: Locks): Shell {
  return {
    rows: 20, cols: 20, locks, rough: 2.5, share: 80, hold: drape, ...(worn === undefined ? {} : { worn, whole: true }),
    at: (v, turn) => {
      const s = v * long, out = 30 * step(0, 55, s), a = turn * 2 * Math.PI, r = 8 + (thick - 8) * step(0, 75, s) * (1 - 0.7 * step(0.45, 1, v));
      const middle = clear([tie[0], tie[1] + 6 * bell((s - 18) / 18) - Math.max(0, s - 16), tie[2] - out], thick + 9);
      return [middle[0] + Math.sin(a) * r, middle[1] + (s < 30 ? Math.cos(a) * r * (1 - s / 30) : 0), middle[2] + Math.cos(a) * r * 0.72];
    },
  };
}

/** A knot of hair. */
function knot(at: V3, r: V3, locks: Locks): Shell {
  return {
    rows: 14, cols: 24, locks, rough: 2.4, share: 80, pole: [0, 0.35, -0.94],
    at: (v, turn) => {
      const a = v * Math.PI * 0.86, b = turn * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a);
      // Its pole points back and up; the last rows go into the head.
      const x = Math.sin(b) * s, y = Math.cos(b) * s;
      return [at[0] + x * r[0], at[1] + (y * 0.94 + c * 0.35) * r[1], at[2] + (y * 0.35 - c * 0.94) * r[2]];
    },
  };
}

export interface Style {
  /** The face whose skull it is cut on; it fits every face of that figure. */
  readonly on: 'even' | 'elder' | 'soft' | 'child';
  readonly seed: number;
  readonly shells: (under: Under) => readonly Shell[];
}

const SHORT: Locks = { wide: 9, long: 46, lift: 0.8, fray: 13 }, STRAIGHT: Locks = { wide: 10, long: 170, lift: 0.6, fray: 26 };
/** Longer groups sweep down at different places on the brow. The cut stays
 * close around the ears, where a gap would show the scalp in profile. */
function fringe(t: number): number {
  const groups = 0.72 * bell((t - 0.051) / 0.037) + 0.31 * bell((t + 0.028) / 0.022) + 0.62 * bell((t + 0.124) / 0.041);
  const temple = step(0.155, 0.225, Math.abs(t)) * (1 - step(0.27, 0.305, Math.abs(t)));
  return 1 - groups - 0.33 * step(0.145, 0.23, Math.abs(t)) - 0.23 * temple;
}

/** On the short bob a lock on the parting side tucks up towards the
 * ear. The finer ends below it separate by a few millimetres. */
function bobEnd(u: number): number {
  const side = step(0.29, 0.435, Math.abs(u));
  const tuck = 0.029 * step(0.3, 0.46, -u);
  return 1 - tuck - 0.04 * field(37, (u + 0.5) * 19, 0.18, 19) - 0.016 * side * field(39, (u + 0.5) * 79, 0.15, 79);
}

/** The outer locks are shorter over the shoulders. Stagger them so only
 * some reach the flat of the collar and none turn up together as a lip. */
function collarEnd(u: number): number {
  const w = 2 * Math.abs(u), shoulder = step(0.12, 0.5, w) * (1 - step(0.8, 0.99, w));
  return 1 - (0.018 + 0.072 * shoulder) * (0.14 + 0.86 * field(37, (u + 0.5) * 19, 0.18, 19));
}
/** Brushed over from a parting on the wearer's left, which is no straight line, and hairs lie across it. */
const swept = (slope: number, at: number): Locks => ({ ...SHORT, lean: (v, turn) => slope * 60 * v * (1 - step(0.13, 0.24, Math.abs(turn))), parting: (v, turn) => (0.45 + 0.3 * Math.sin(v * 47 + 4 * Math.sin(v * 19))) * bell((turn - at - 0.02 * (1 - v) - 0.0025 * Math.sin(v * 31)) / 0.0042) * step(0.35, 0.5, v) * (1 - step(0.9, 1, v)) });
/** The hairline of longer hair: down over the brow and the tops of the ears. */
const lower = (by: number, edge: Edge): Edge => (t) => edge(t) + by * (1 - step(0.16, 0.26, t)) + 7.5 * step(0.295, 0.31, t) * (1 - step(0.34, 0.385, t)) + 2 * step(0.385, 0.45, t);
const TIE: V3 = [0, 34, -108], KNOT: V3 = [0, 62, -112];

export const HAIR = {
  /** Men. */
  parted: { on: 'even', seed: 4, shells: (u) => [cap(u, {
    top: 20, sides: 5, quiff: 7, flush: 0.9, part: -4, twist: -0.27, locks: swept(-0.8, 0.105), rough: 1.8,
    brush: { sweep: 0.232, cut: (t) => 1.16 + 0.84 * bell((t + 0.052) / 0.077) - 0.64 * bell((t - 0.096) / 0.047) + 0.19 * Math.sin(73 * t) },
  })] },
  crew: { on: 'even', seed: 5, shells: (u) => [cap(u, {
    top: 8, sides: 2.2, quiff: 2, flush: 1, locks: { wide: 5, long: 13, lift: 0.9, fray: 6, fitted: 'crop' }, rough: 0.8,
    brush: { sweep: 0.132, cut: (t) => 0.32 + 1.55 * bell((t + 0.014) / 0.067) + 0.43 * bell((t - 0.105) / 0.042) + 0.17 * Math.sin(91 * t) },
  })] },
  curls: { on: 'even', seed: 6, shells: (u) => [cap(u, { top: 27, sides: 11, quiff: 3, flush: 1, locks: { wide: 9, long: 9, lift: 3.4, fray: 5, curl: 7.5 }, rough: 4.5 })] },
  tousled: { on: 'even', seed: 7, shells: (u) => [cap({ ...u, edge: lower(3.2, u.edge) }, { top: 25, sides: 12, quiff: 5, flush: 0.35, part: 5, ahead: 6, twist: 0.53, locks: { wide: 11, long: 61, lift: 1.1, fray: 25, fringe, lean: (v, t) => 16 * Math.sin(v * 4.7 + t * 4 * Math.PI) }, rough: 3.3 })] },
  ring: { on: 'elder', seed: 8, shells: (u) => {
    // Clip the corners behind the ears. The centre reaches farther down the neck.
    const edge: Edge = (t) => u.edge(t) - step(0.33, 0.39, t) * (3.7 - 2.8 * step(0.39, 0.49, t));
    return [cap({ ...u, edge }, {
      top: 2.2, sides: 2.8, quiff: 0, flush: 1, rough: 0.38,
      // Short locks travel back from both temples. Their tips still end at the same cut.
      locks: {
        wide: 4, long: 13, lift: 0.23, fray: 15,
        lean: (v, t) => 2.1 * Math.sin(9 * v + 12 * Math.PI * t) - 9 * Math.sin(2 * Math.PI * t) * step(0.43, 0.78, v),
      },
      bald: (t) => 0.35 + 0.9 * (1 - step(0.19, 0.3, Math.abs(t))),
    })];
  } },
  /** Lies flat under a cap or a hat. */
  pressed: { on: 'even', seed: 9, shells: (u) => [cap(u, { top: 3, sides: 5, quiff: 0, flush: 1, locks: SHORT, rough: 1 })] },
  /** Women. */
  bob: { on: 'soft', seed: 11, shells: (u) => [fall(u, { part: 18, off: 13, back: 96, front: 112, open: 0.8, flare: -7, wave: 4, inward: 0.032, locks: { ...STRAIGHT, wide: 12, long: 105, lift: 0.9, fray: 17, end: bobEnd }, rough: 2.4 })] },
  long: { on: 'soft', seed: 12, shells: (u) => [fall(u, { part: 6, off: 10, back: 330, front: 290, open: 0.86, flare: 0, wave: 0, behind: true, locks: { ...STRAIGHT, fray: 46 }, rough: 1.5 })] },
  wavy: { on: 'soft', seed: 13, shells: (u) => [fall(u, { part: 22, off: 17, back: 235, front: 215, open: 0.78, flare: 9, wave: 7, locks: { wide: 13, long: 80, lift: 1.4, fray: 43, end: collarEnd }, rough: 3.5 })] },
  ponytail: { on: 'soft', seed: 14, shells: (u) => [cap(u, { crown: [0, 0.1, -0.99], twist: -0.45, top: 11, sides: 7, quiff: 3, flush: 1, locks: { ...STRAIGHT, wide: 9, fray: 5, fitted: 'tied' }, rough: 2 }, 176), tail(u, TIE, 260, 25, { ...STRAIGHT, wide: 9, fray: 60 })] },
  bun: { on: 'soft', seed: 15, shells: (u) => [cap(u, { crown: [0, 0.38, -0.92], twist: 0.41, top: 10, sides: 7, quiff: 3, flush: 1, locks: { ...STRAIGHT, wide: 9, fray: 5, fitted: 'tied' }, rough: 1.4 }, 176), knot(KNOT, [30, 30, 25], { wide: 9, long: 60, lift: 2.2, fray: 0, lean: (v) => 70 * v })] },
  pixie: { on: 'soft', seed: 16, shells: (u) => [cap({ ...u, edge: lower(1.6, u.edge) }, { top: 19, sides: 8, quiff: 4, flush: 0.6, part: 6, ahead: 3, twist: 0.42, locks: { ...swept(0.9, -0.1), wide: 10, fray: 16 }, rough: 3 })] },
  /** A child's. */
  mop: { on: 'child', seed: 17, shells: (u) => [cap({ ...u, edge: lower(3.4, u.edge) }, {
    top: 17, sides: 11, quiff: 3, flush: 0.35, part: 4, ahead: 4, twist: -0.36, locks: { wide: 11, long: 60, lift: 1.3, fray: 16, fringe: (t) => fringe(-t) }, rough: 3,
    brush: { sweep: 0.144, cut: (t) => 0.85 + 1.3 * bell((t + 0.065) / 0.058) + 0.79 * bell((t - 0.048) / 0.029) + 0.29 * Math.sin(79 * t) },
  })] },
  plaits: { on: 'child', seed: 18, shells: (u) => [cap(u, { crown: [0, 0.2, -0.98], twist: 0.32, top: 7, sides: 5, quiff: 1, flush: 1, locks: { ...STRAIGHT, wide: 9, fray: 5, fitted: 'tied' }, rough: 1.2 }, 176), tail(u, [0, 42, -108], 190, 20, { ...STRAIGHT, wide: 9, fray: 46 })] },
} as const satisfies Record<string, Style>;
export type HairName = keyof typeof HAIR;
