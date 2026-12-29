/**
 * Bags and what else hangs from a strap: a backpack, a bag worn across, a tote, a camera, a staff lanyard and a coat's belt. Each is made for the garment it is worn over, so its straps lie on that garment's own folds.
 * Metres for a man 1.76 m tall; a woman's are 0.93 of them. Sizes are those of ordinary things: a daypack of 20 litres, a shoulder bag that takes a book.
 */
import { ACROSS, HANDLE, INWARD, handles } from '../rig/handle.js';
import { MAN, B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { held, rigid } from '../rig/weights.js';
import type { Hold, Weights } from '../rig/weights.js';
import type { Body } from '../body/form.js';
import type { Hit } from '../body/tube.js';
import { MeshBuilder, SLOT } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import type { Solid } from './cloth.js';
import { grown, smooth } from './cut.js';
import { facingsOf } from './finish.js';
import { Over, add, any, band, cross, dot, mix, onPillow, pillow, pull, rod, sub } from './strap.js';
import type { Pillow, Stop } from './strap.js';
import type { Hung } from './top.js';
import { ribbon, unit } from './trim.js';

export const BAGS = ['backpack', 'across', 'tote', 'camera', 'lanyard', 'belt'] as const;
export type BagName = (typeof BAGS)[number];

/** What a bag has to know of who wears it. */
interface Worn {
  readonly body: Body;
  readonly weights: Weights;
  readonly cloth: Solid;
  readonly jacket: boolean;
  /** Size against a man's. */
  readonly k: number;
}

const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
const X: V3 = [1, 0, 0], Y: V3 = [0, 1, 0], Z: V3 = [0, 0, 1], AWAY: V3 = [0, 0, -1];

/** Comes in from outside along `way` until the cloth is `gap` metres off. */
function meet(cloth: Solid, from: V3, way: V3, gap: number): V3 {
  for (let i = 0; i < 160; i++) {
    const p = add(from, way, i * 0.003);
    cloth.hit(p[0], p[1], p[2], hit);
    if (hit.d < gap) return p;
  }
  return from;
}
/** The top of the shoulder `out` metres from the middle, and the front of the chest. */
const shoulderAt = (w: Worn, out: number): V3 => meet(w.cloth, [out * w.k, w.body.figure.height * 0.9, -0.018 * w.k], [0, -1, 0], 0.003);
const frontAt = (w: Worn, x: number, y: number, gap = 0.004): V3 => meet(w.cloth, [x * w.k, y, 0.34], AWAY, gap);

/** A strap goes with the cloth under it, and near the bag with the bag. */
const along = (w: Worn, bag: number, ends: number) => (p: V3, t: number): Hold => {
  const own = w.weights.top(p), near = Math.max(1 - smooth(0, ends, t), smooth(1 - ends, 1, t));
  if (near <= 0) return own;
  const m = new Map<number, number>([[bag, near]]);
  own.bone.forEach((b, i) => m.set(b, (m.get(b) ?? 0) + (own.share[i] ?? 0) * (1 - near)));
  return held(m);
};

type Shape = (w: Worn) => (out: MeshBuilder, every: number) => void;

/** A dark slider round each padded strap, lying across its slope on the chest. */
function slider(out: MeshBuilder, line: readonly V3[], i: number, w: Worn): void {
  const at = line[i], a = line[i - 1], b = line[i + 1];
  if (at === undefined || a === undefined || b === undefined) return;
  w.cloth.hit(at[0], at[1], at[2], hit);
  const along = unit(sub(b, a)), across = unit(cross([hit.nx, hit.ny, hit.nz], along)), over = unit(cross(along, across));
  const c = add(at, over, 0.012), how = { slot: SLOT.bag, second: true, hold: w.weights.top(at) };
  const end = (x: number, y: number): V3 => add(add(c, along, y * 0.009 * w.k), across, x * 0.023 * w.k);
  for (const side of [-1, 1]) {
    rod(out, end(-1, side), end(1, side), 0.003, 0.003, 6, how);
    rod(out, end(side, -1), end(side, 1), 0.003, 0.003, 6, how);
  }
}

/** Project a seam or print onto the actual facets of a bag. The curved
 * ideal surface can sit a centimetre above the cloth on a coarse mesh.
 * This happens once in the worker, before the straps go on. */
function panel(out: MeshBuilder, bag: Pillow, every: number): (u: number, v: number, rise: number) => V3 {
  const first = out.count;
  pillow(out, bag, every);
  const { position, index } = out.done(), [along, up, way] = bag.axes;
  const front = dot(cross(along, up), way);
  const points = Array.from({ length: out.count - first }, (_, i): V3 => {
    const j = (first + i) * 3, p = sub([position[j] ?? 0, position[j + 1] ?? 0, position[j + 2] ?? 0], bag.c);
    return [dot(p, along) / bag.r[0], dot(p, up) / bag.r[1], dot(p, way)];
  });
  // In coordinates on the panel keep only triangles facing the viewer.
  const faces: { a: V3; b: V3; c: V3; area: number }[] = [];
  const at = (i: number): V3 | undefined => points[(index[i] ?? -1) - first];
  for (let j = 0; j < index.length; j += 3) {
    const a = at(j), p = at(j + 1), q = at(j + 2);
    if (!a || !p || !q) continue;
    const b = sub(p, a), c = sub(q, a), area = b[0] * c[1] - b[1] * c[0];
    if (front * area > 1e-8) faces.push({ a, b, c, area });
  }
  return (u, v, rise) => {
    for (const { a, b, c, area } of faces) {
      const x = u - a[0], y = v - a[1], l = (x * c[1] - y * c[0]) / area, r = (b[0] * y - b[1] * x) / area;
      if (l < -1e-6 || r < -1e-6 || l + r > 1.000001) continue;
      const depth = a[2] + b[2] * l + c[2] * r;
      return add(add(add(bag.c, along, u * bag.r[0]), up, v * bag.r[1]), way, depth + rise);
    }
    throw new Error('Seam off the bag');
  };
}

const backpack: Shape = (w) => {
  const { body, cloth, k } = w, hold = rigid(B.bag), top = body.armpit + 0.105 * k, low = top - 0.43 * k, middle = (top + low) / 2;
  // Its back lies against the shoulder blades.
  let back = 0;
  for (const x of [-0.08, 0, 0.08]) for (let i = 0; i <= 8; i++) back = Math.min(back, meet(cloth, [x * k, low + ((top - low) * (0.35 + 0.6 * i)) / 8, -0.36], Z, 0.002)[2]);
  const deep = 0.068 * k, c: V3 = [0, middle, back - deep + 0.012];
  // A jacket's folded collar goes on after the yoke settles. Ease the padded
  // strap over it at the shoulder and let it return to the cloth on either side.
  const across = ([x, y, z]: V3): number => w.jacket && y > body.armpit + 0.08 * k
    ? Math.sign(x) * 0.008 * k * smooth(0.06 * k, 0, Math.abs(z + 0.018 * k)) : 0;
  const straps = [1, -1].map((s) => {
    const over = shoulderAt(w, s * 0.093), stops: Stop[] = [
      { p: [s * 0.062 * k, top - 0.03, back + 0.006] }, { p: [s * 0.085 * k, over[1] + 0.012, over[2] - 0.06] }, { p: over, pin: true },
      // The padded part keeps its shape across the chest. A taut cord without these two bends slips off the shoulder and behind the arm.
      { p: frontAt(w, s * 0.118, body.armpit + 0.06 * k, 0.006), pin: true }, { p: frontAt(w, s * 0.143, body.armpit - 0.052 * k, 0.006), pin: true },
      { p: [s * 0.2 * k, body.armpit - 0.13, 0.05] }, { p: [s * 0.19 * k, body.armpit - 0.2, -0.08] }, { p: [s * 0.125 * k, low + 0.05, back - 0.012] },
    ];
    const line = pull(stops, cloth, 0.003, 48), buckle = line.findIndex((p) => p[2] > 0 && p[1] < body.armpit - 0.02 * k);
    return { line, buckle };
  });
  const shell: Pillow = {
    c, axes: [X, Y, AWAY], r: [0.143 * k, 0.215 * k, deep], square: [4.6, 3.6], sag: 0.16, slot: SLOT.bag, hold, rows: 16, cols: 28,
    shade: (up, out) => 1 - 0.28 * smooth(0.68, 0.98, out) * (1 - smooth(0.02, 0.22, up)),
  };
  const pocket: Pillow = {
    c: [0, middle - 0.088 * k, c[2] - deep * 0.92], axes: shell.axes, r: [0.112 * k, 0.104 * k, 0.034 * k], square: [4.4, 3.2], sag: 0.2, slot: SLOT.bag, hold,
    shade: (up, out) => 0.72 + 0.28 * smooth(0.25, 0.85, out) - 0.12 * (1 - smooth(-0.98, -0.55, up)),
  };
  return (out, every) => {
    if (every === 4) {
      pillow(out, shell, every);
      pillow(out, pocket, every);
    } else {
      const main = panel(out, shell, every), face = panel(out, pocket, every);
      const tape = (rows: V3[][]): void => {
        ribbon(out, rows, false, true, {
          slot: SLOT.bag, sheet: 0, second: true, hold: () => hold, shade: (i) => i === 1 ? 0.57 : 1,
        }, 1);
      };
      // The teeth run down a darker channel between the two edges of the zipper.
      const bend = Array.from({ length: 17 }, (_, i) => Math.PI * (i / 16 - 0.5));
      tape([1, 0, -1].map((side) => bend.map((t) => {
        const x = Math.sin(t), y = Math.cos(t);
        return main((0.845 + side * 0.033) * x, 0.13 + (0.762 + side * 0.022) * y ** 0.71, side === 0 ? 0.003 : 0.0023);
      })));
      // The smaller pocket opens lower down, with a short pull lying against the cloth.
      const across = [-0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72];
      tape([1, 0, -1].map((side) => across.map((u) => face(u, 0.65 + 0.052 * side, side === 0 ? 0.0017 : 0.0012))));
      const tab = [0.65, 0.53, 0.35].map((v, i) => [-1, 1].map((s) => face(0.54 - i * 0.04 + s * 0.055, v, i === 0 ? 0.0028 : 0.0045)));
      tape(tab);
    }
    for (const { line, buckle } of straps) {
      const end = buckle / (line.length - 1), narrow = (t: number): number => smooth(end, end + 0.04, t);
      band(out, line, cloth, { across, half: (t) => (0.0235 - 0.012 * narrow(t)) * k, thick: (t) => 0.009 - 0.006 * narrow(t), slot: SLOT.bag, hold: along(w, B.bag, 0.12) }, every);
      if (every === 1) slider(out, line, buckle, w);
    }
    if (every === 4) return;
    const free: Solid = { hit: (_x, _y, _z, into) => Object.assign(into, { d: 1 }) };
    band(out, [[-0.035, 0, 0], [-0.03, 0.022, -0.004], [-0.012, 0.034, -0.008], [0.012, 0.034, -0.008], [0.03, 0.022, -0.004], [0.035, 0, 0]].map(([x = 0, y = 0, d = 0]): V3 => [x * k, top - 0.008 + y, back + d - 0.02]), free, { half: () => 0.01, thick: () => 0.004, slot: SLOT.bag, hold: () => hold }, every);
  };
};

/** A leather bag on the left hip, its strap over the right shoulder. */
const across: Shape = (w) => {
  const { body, cloth, k } = w, hold = rigid(B.hips), turn = 1.12, way: V3 = [Math.sin(turn), 0, Math.cos(turn)], side: V3 = [Math.cos(turn), 0, -Math.sin(turn)];
  const y = body.waist - 0.17 * k, touch = meet(cloth, add([0, y + 0.05, 0], way, 0.4), [-way[0], 0, -way[2]], 0.002);
  const c: V3 = add([touch[0], y, touch[2]], way, 0.028 * k), half = 0.115 * k, over = shoulderAt(w, -0.09);
  const corner = (s: number): V3 => add(add(c, side, s * half * 0.97), Y, 0.066 * k);
  const chest = frontAt(w, -0.01, body.armpit - 0.05), blade = meet(cloth, [0, body.armpit - 0.05, -0.36], Z, 0.004);
  const line = pull([{ p: corner(-1) }, { p: add(frontAt(w, 0.1, body.waist + 0.02), Z, 0.02) }, { p: add(chest, Z, 0.01) }, { p: over, pin: true }, { p: add(blade, AWAY, 0.01) }, { p: [0.14 * k, body.waist + 0.02, -0.15] }, { p: corner(1) }], cloth, 0.003, 64);
  return (out, every) => {
    pillow(out, { c, axes: [side, Y, way], r: [half, 0.082 * k, 0.03 * k], square: [5, 3.4], sag: 0.22, slot: SLOT.bag, hold }, every);
    // Its flap comes down over the front.
    pillow(out, { c: add(add(c, way, 0.013 * k), Y, 0.026 * k), axes: [side, Y, way], r: [half * 1.02, 0.06 * k, 0.023 * k], square: [4.4, 3], sag: 0.1, slot: SLOT.bag, hold }, every);
    band(out, line, cloth, { half: () => 0.0125 * k, thick: () => 0.003, slot: SLOT.bag, hold: along(w, B.hips, 0.1) }, every);
    if (every < 4) rod(out, add(add(c, way, 0.036 * k), Y, -0.022 * k), add(add(c, way, 0.041 * k), Y, -0.022 * k), 0.008, 0.007, 8, { slot: SLOT.bag, second: true, hold, shut: true });
  };
};

/** A two-colour canvas tote with the three entrance arches and their paired piers in silhouette. */
function arcade(out: MeshBuilder, sack: Pillow, every: number): void {
  const on = panel(out, sack, every), ink = (u: number, v: number): V3 => on(u, v, 0.0012);
  const print = (rows: V3[][]): void => {
    ribbon(out, rows, false, true, { slot: SLOT.bag, sheet: 0, second: true, hold: () => sack.hold, shade: () => 1 }, 1);
  };
  const stroke = (left: number, right: number, bottom: number, top: number): void => {
    print([bottom, top].map((v) => [ink(left, v), ink(right, v)]));
  };
  for (const centre of [-0.32, 0, 0.32]) {
    const arc = Array.from({ length: 7 }, (_, i) => (i * Math.PI) / 6);
    print([false, true].map((flat) => arc.map((t) => ink(centre - 0.117 * Math.cos(t), flat ? 0.032 : -0.145 + 0.114 * Math.sin(t)))));
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.16;
    stroke(x - 0.043, x + 0.043, -0.336, 0.032);
    stroke(sign * 0.471 - 0.034, sign * 0.471 + 0.034, -0.336, 0.032);
  }
  for (const h of [-0.4, 0.056]) print([h, h + 0.045].map((v) => [-0.53, -0.27, 0, 0.27, 0.53].map((u) => ink(u, v))));
}

/** A canvas bag under the right arm, on two long handles over that shoulder. */
const tote: Shape = (w) => {
  const { body, cloth, k } = w, hold = rigid(B.hips), way: V3 = [-1, 0, 0], y = body.waist - 0.215 * k, z = -0.035 * k;
  const touch = Math.max(...[0.12, 0.17, 0.05].map((up) => -meet(cloth, [-0.42, y + up * k, z], X, 0.002)[0]));
  const c: V3 = [-(touch + 0.03 * k), y, z], half = 0.165 * k, tall = 0.185 * k;
  const sack: Pillow = { c, axes: [Z, Y, way], r: [half, tall, 0.036 * k], square: [7, 2.6], sag: 0.45, slot: SLOT.bag, hold, rows: 12, cols: 24 };
  const grip = handles(body.figure), chest = rigid(B.spine2), follow = along(w, B.hips, 0.2);
  const pinch = (p: V3): number => smooth(0.125, 0.17, p[2]);
  const lines = [0, 1].map((n) => {
    // Sewn on to the outer and the inner face, a hand's breadth below the rim.
    const over = shoulderAt(w, -(0.112 + 0.026 * n)), face: Pillow = n === 0 ? { ...sack, axes: [Z, Y, X] } : sack, sewn = (u: number): Stop[] => [0.62, 0.9].map((v) => ({ p: onPillow(face, u, v, 0.002), pin: true }));
    // The two tapes lie one behind the other inside the hand.
    const centre = add(grip, INWARD, n === 0 ? 0.0017 : -0.0017);
    // Let the tapes bunch up diagonally down to the shorter little finger.
    const through = [-0.044, 0.063].map((d) => ({ p: add(add(centre, HANDLE, d * k), ACROSS, 0.105 * d * k), pin: true }));
    return pull([...sewn(0.52), ...through, { p: over, pin: true }, { p: [-0.15 * k, body.armpit - 0.03, -0.17] }, ...sewn(-0.52).reverse()], cloth, 0.003, 56);
  });
  return (out, every) => {
    arcade(out, sack, every);
    for (const line of lines) band(out, line, cloth, {
      half: (_t, p) => (0.0135 - 0.0045 * pinch(p)) * k, thick: () => 0.0025, slot: SLOT.bag,
      facing: (p, up) => mix(up, sub([0, 0, 0], INWARD), pinch(p)),
      hold: (p, t) => p[2] > 0.08 && Math.abs(p[1] - grip[1]) < 0.092 ? chest : follow(p, t),
    }, every);
  };
};

/** Round the neck and down to a place on the chest. */
function necklace(w: Worn, low: V3, apart: number, count: number): V3[] {
  const { body, cloth, k } = w, solid = any([cloth, grown(body.neck, 0.002)]);
  const stops = (s: number): Stop[] => [{ p: add(low, X, s * apart) }, { p: add(frontAt(w, s * 0.05, body.armpit + 0.03), Z, 0.01) }, { p: add(shoulderAt(w, s * 0.082), Y, 0.002), pin: true }];
  const nape: Stop = { p: [0, body.armpit + 0.17 * k, -0.13 * k] };
  return pull([...stops(1), nape, ...stops(-1).reverse()], solid, 0.003, count);
}

const camera: Shape = (w) => {
  const { body, cloth, k } = w, hold = rigid(B.spine2), at = frontAt(w, 0, body.armpit - 0.19 * k, 0.003), c: V3 = add(at, Z, 0.024);
  // It hangs with its lens a little down.
  const ahead = unit([0, -0.3, 1]), up = unit([0, 1, 0.3]), line = necklace(w, add(c, up, 0.032), 0.062, 64);
  return (out, every) => {
    pillow(out, { c, axes: [X, up, ahead], r: [0.066, 0.043, 0.021], square: [6, 5], slot: SLOT.prop, hold, rows: 8, cols: 16 }, every);
    pillow(out, { c: add(c, up, 0.044), axes: [X, up, ahead], r: [0.024, 0.016, 0.02], square: [3.4, 3], slot: SLOT.prop, hold, rows: 8, cols: 12 }, every);
    const from = add(c, ahead, 0.015), to = add(c, ahead, 0.07);
    rod(out, from, to, 0.034, 0.032, every === 4 ? 6 : 14, { slot: SLOT.prop, hold, shut: true });
    if (every < 4) rod(out, add(to, ahead, -0.012), add(to, ahead, 0.001), 0.0335, 0.0335, 14, { slot: SLOT.prop, second: true, hold });
    band(out, line, cloth, { half: () => 0.013, thick: () => 0.0025, slot: SLOT.prop, hold: along(w, B.spine2, 0.08) }, every);
  };
};

const lanyard: Shape = (w) => {
  const { body, cloth } = w, low = add(frontAt(w, 0, body.armpit - 0.11, 0.003), Z, 0.004), line = necklace(w, low, 0.004, 64);
  // The card lies on the cloth's farthest folds and goes with them.
  const y = low[1] - 0.055, front = Math.max(...[-0.026, 0, 0.026].flatMap((x) => [-0.04, -0.013, 0.013, 0.04].map((d) => frontAt(w, x, y + d, 0.002)[2]))), hold = w.weights.top([0, y, front]);
  return (out, every) => {
    band(out, line, cloth, { half: () => 0.0075, thick: () => 0.0015, slot: SLOT.prop, hold: along(w, B.spine2, 0.06) }, every);
    pillow(out, { c: [0, y, front + 0.006], axes: [X, Y, Z], r: [0.03, 0.045, 0.0025], square: [8, 6], slot: SLOT.prop, second: true, hold, rows: 4, cols: 12 }, every);
  };
};

/** A coat's own belt, buckled in front. */
const belt: Shape = (w) => {
  const { body, cloth, k } = w, y = body.waist - 0.005, ring = Array.from({ length: 24 }, (_, i): V3 => [0.3 * Math.sin((i / 24) * 2 * Math.PI), y, 0.27 * Math.cos((i / 24) * 2 * Math.PI)]);
  const line = pull(ring.map((p) => ({ p })), { hit: (px, py, pz, into) => { cloth.hit(px, py, pz, into); into.ny = 0; return into; } }, 0.004, 64, true).map((p): V3 => [p[0], y, p[2]]);
  const front = line.reduce<V3>((a, b) => (Math.abs(b[0]) < Math.abs(a[0]) && b[2] > 0 ? b : a), [1, y, 0.1]), hold = w.weights.top(front);
  return (out, every) => {
    const free: Solid = { hit: (px, _y, pz, into) => { const l = Math.hypot(px, pz) + 1e-9; return Object.assign(into, { d: 0.015, nx: px / l, ny: 0, nz: pz / l }); } };
    band(out, line, free, { half: () => 0.02 * k, thick: () => 0.0035, slot: SLOT.outer, hold: (p) => w.weights.top(p) }, every, true);
    // The buckle, and the end that hangs from it.
    pillow(out, { c: add(front, Z, 0.0085), axes: [X, Y, Z], r: [0.024, 0.027, 0.004], square: [7, 6], slot: SLOT.outer, second: true, hold, rows: 4, cols: 12 }, every < 4 ? 1 : 2);
    const end = [0, 0.03, 0.08, 0.13, 0.17].map((s): V3 => add(mix(front, frontAt(w, -0.05 - s * 0.35, y - s, 0.006), Math.min(1, s / 0.03)), Z, s === 0 ? 0.001 : 0.004));
    band(out, end, cloth, { half: () => 0.018 * k, thick: () => 0.003, slot: SLOT.outer, hold: (p) => w.weights.top(p) }, every);
  };
};

const SHAPES: Readonly<Record<BagName, Shape>> = { backpack, across, tote, camera, lanyard, belt };

/** A bag as worn over one garment that has settled. */
export function bagPart(name: BagName, body: Body, weights: Weights, hung: Hung): Mesh[] {
  const n = facingsOf(hung.garment, hung.x), worn = new Over(hung.x, n, [...hung.yoke.ids, ...hung.trunk.ids]);
  // Below a hem that is tucked in, a bag lies on the hips and whatever covers them; between an open jacket's edges on the shirt.
  const hem = Math.min(...Array.from(hung.trunk.ids, (i) => hung.x[i * 3 + 1] ?? 0)) + 0.012, cloth = any([worn, grown(body.trunk, (_x, y) => (y < hem ? 0.02 : 0.008))]);
  const make = SHAPES[name]({ body, weights, cloth, jacket: !hung.yoke.closed, k: body.figure === MAN ? 1 : 0.93 });
  return [1, 2, 4].map((every) => {
    const out = new MeshBuilder();
    make(out, every);
    return out.done();
  });
}
