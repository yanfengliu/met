/**
 * A crown of leaf sprays on grown branches (./branches.ts), as one mesh for ./leaf-material.ts: every spray is a small folded card cut out by the leaf atlas,
 * hung where a twig ends, turned to the light. The cards come in a shuffled order, so that any first part of the mesh is the same crown, thinner; far trees
 * draw only that part, its cards larger (./leaf-layer.ts). The fine twigs, too thin for the walk or the shadows, close the mesh.
 */
import { Vector3 } from 'three';

import { seeded } from '../model/site/random.js';
import { ballOf, indexOf } from './arrays.js';
import type { Arrays } from './arrays.js';
import { limbs } from './branches.js';
import type { Branches, Clump } from './branches.js';
import { cellUv, leafSpaces } from './leaf-atlas.js';
import type { CellName, CellUv } from './leaf-atlas.js';
import { attachSprays, twig } from './twigs.js';

export type Rgb = readonly [number, number, number];

export interface Foliage {
  readonly cells: readonly CellName[];
  /** Sprays on the whole crown. */
  readonly sprays: number;
  /** A card's length along its twig and its width, metres. */
  readonly length: number;
  readonly width: number;
  /** How far a card folds along its middle and hangs at its tip, as shares of its size. */
  readonly fold: number;
  readonly droop: number;
  /** How flat the sprays lie: 1 all level, 0 every way. */
  readonly level: number;
  /** Reflectance, linear: leaves deep in the crown and in its shade, and the new growth at its edge. */
  readonly inner: Rgb;
  readonly outer: Rgb;
  /** Flower clusters in place of some sprays, from the shade to the sun. */
  readonly bloom?: { readonly inner: Rgb; readonly outer: Rgb };
  /** Joints from a twig's tip that still carry leaves. */
  readonly depth: number;
  /** Twigs thinner than this are drawn with the leaves; the rest stand in the model. */
  readonly twig: number;
  /** Fasten the sprays to the fine wood that survives pruning and simplification. */
  readonly onTwigs?: boolean;
  /** Whorls of `leaves` single stiff leaves at the shoots' ends, as a magnolia's, all over clumps `flat` times as high as they are wide; two leaves then count as one card. */
  readonly whorls?: { readonly flat: number; readonly leaves: number };
  /** A clipped crown: no spray reaches past this box, its middle over the stem. */
  readonly box?: { readonly x: number; readonly z: number; readonly low: number; readonly high: number };
}

/** The crown's mesh and how it divides: each card has 4 triangles, the cards come first. */
export interface CrownMesh extends Arrays {
  readonly cards: number;
  readonly indices: number;
}

export const CARD_INDICES = 12;
const CARD_VERTICES = 6;

/** Fills the arrays of a crown's mesh. */
export class CardWriter {
  private readonly position: Float32Array<ArrayBuffer>;
  private readonly anchor: Float32Array<ArrayBuffer>;
  private readonly normal: Int8Array<ArrayBuffer>;
  private readonly uv: Float32Array<ArrayBuffer>;
  private readonly tone: Uint8Array<ArrayBuffer>;
  private readonly tint: Uint8Array<ArrayBuffer>;
  private readonly index: Uint32Array<ArrayBuffer>;
  private v = 0;
  private i = 0;

  constructor(vertices: number, indices: number) {
    this.position = new Float32Array(vertices * 3);
    this.anchor = new Float32Array(vertices * 3);
    this.normal = new Int8Array(vertices * 4);
    this.uv = new Float32Array(vertices * 2);
    this.tone = new Uint8Array(vertices * 4);
    this.tint = new Uint8Array(vertices * 4);
    this.index = new Uint32Array(indices);
  }

  vertex(x: number, y: number, z: number, ax: number, ay: number, az: number, nx: number, ny: number, nz: number, u: number, v: number, rank: number, sky: number, phase: number, wood: number, tint: Rgb): number {
    const at = this.v;
    this.position[3 * at] = x;
    this.position[3 * at + 1] = y;
    this.position[3 * at + 2] = z;
    this.anchor[3 * at] = ax;
    this.anchor[3 * at + 1] = ay;
    this.anchor[3 * at + 2] = az;
    this.normal[4 * at] = Math.round(nx * 127);
    this.normal[4 * at + 1] = Math.round(ny * 127);
    this.normal[4 * at + 2] = Math.round(nz * 127);
    this.uv[2 * at] = u;
    this.uv[2 * at + 1] = v;
    this.tone[4 * at] = Math.round(rank * 255);
    this.tone[4 * at + 1] = Math.round(sky * 255);
    this.tone[4 * at + 2] = Math.round(phase * 255);
    this.tone[4 * at + 3] = Math.round(wood * 255);
    // The square root keeps the dark greens' steps fine in 8 bits; the shader squares it back.
    for (let c = 0; c < 3; c += 1) this.tint[4 * at + c] = Math.round(Math.sqrt(Math.min(1, Math.max(0, tint[c] ?? 0))) * 255);
    this.v += 1;
    return at;
  }

  triangle(a: number, b: number, c: number): void {
    this.index[this.i] = a;
    this.index[this.i + 1] = b;
    this.index[this.i + 2] = c;
    this.i += 3;
  }

  /**
   * One folded card from `base` along `d`, `l` long and `w` to either side, its front toward `face`: `fold` lifts its two edges, `droop` its far end, and
   * `start` sets its near edge along `d`. Far off it grows about the point `pivot` of its length from its base.
   */
  card(base: Vector3, d: Vector3, side: Vector3, face: Vector3, l: number, w: number, fold: number, droop: number, start: number, shell: Vector3, cell: CellUv, mirror: boolean, rank: number, sky: number, phase: number, tint: Rgb, pivot = 0): void {
    const first = this.v;
    const hold = pivot * l;
    for (let row = 0; row < 2; row += 1) {
      const along = start + l * row;
      for (let column = -1; column <= 1; column += 1) {
        const lift = Math.abs(column) * fold + row * droop;
        const u = 0.5 + (mirror ? -0.5 : 0.5) * column;
        this.vertex(
          base.x + d.x * along + side.x * w * column + face.x * lift, base.y + d.y * along + side.y * w * column + face.y * lift, base.z + d.z * along + side.z * w * column + face.z * lift,
          base.x + d.x * hold, base.y + d.y * hold, base.z + d.z * hold, shell.x, shell.y, shell.z, cell.u + cell.w * u, cell.v + cell.h * row, rank, sky, phase, 0, tint,
        );
      }
    }
    this.triangle(first, first + 1, first + 4);
    this.triangle(first, first + 4, first + 3);
    this.triangle(first + 1, first + 2, first + 5);
    this.triangle(first + 1, first + 5, first + 4);
  }

  /** One flat leaf from `base` along `d`, `l` long and `w` to either side, its front toward `face`: half a card's triangles. `foot` is what is left of its light at its stalk. */
  leaf(base: Vector3, d: Vector3, side: Vector3, l: number, w: number, shell: Vector3, cell: CellUv, rank: number, sky: number, phase: number, tint: Rgb, foot: number): void {
    const first = this.v;
    for (let row = 0; row < 2; row += 1) {
      const light = row === 0 ? foot : 1;
      const own: Rgb = [tint[0] * light, tint[1] * light, tint[2] * light];
      for (let end = -1; end <= 1; end += 2) {
        this.vertex(
          base.x + d.x * l * row + side.x * w * end, base.y + d.y * l * row + side.y * w * end, base.z + d.z * l * row + side.z * w * end,
          base.x, base.y, base.z, shell.x, shell.y, shell.z, cell.u + cell.w * (0.5 + 0.5 * end), cell.v + cell.h * row, rank, sky * light, phase, 0, own,
        );
      }
    }
    this.triangle(first, first + 1, first + 3);
    this.triangle(first, first + 3, first + 2);
  }

  build(cards: number): CrownMesh {
    const { position, anchor, normal, uv, tone, tint } = this;
    return {
      parts: {
        position: { array: position, size: 3 }, anchor: { array: anchor, size: 3 }, normal: { array: normal, size: 4, share: true }, uv: { array: uv, size: 2 },
        tone: { array: tone, size: 4, share: true }, tint: { array: tint, size: 4, share: true },
      },
      index: this.v > 65535 ? this.index : indexOf(this.index, this.v),
      ball: ballOf(position),
      cards,
      indices: this.i,
    };
  }
}

const SIDE = 14;
/** The directions the sky's light is gathered from: up, two rings above the horizon and one below it, where only the ground sends any. */
const SKY: readonly Vector3[] = [new Vector3(0, 1, 0), ...[0.8, 0.25, -0.35].flatMap((up, ring) => Array.from({ length: 6 }, (_, k) => {
  const a = ((k + ring / 2) * Math.PI) / 3;
  const side = Math.sqrt(1 - up * up);
  return new Vector3(Math.cos(a) * side, up, Math.sin(a) * side);
}))];
const SKY_WEIGHT = SKY.map((d) => (d.y > 0 ? 0.35 + d.y : 0.22));

/** How thick the leaves stand in each cell of a grid round the crown, and what light still reaches a point through them. */
export class Shade {
  private readonly cells = new Float32Array(SIDE ** 3);
  private readonly low: Vector3;
  private readonly step: Vector3;

  constructor(points: Float32Array, count: number, area: number) {
    const low = new Vector3(Infinity, Infinity, Infinity);
    const high = new Vector3(-Infinity, -Infinity, -Infinity);
    const p = new Vector3();
    for (let k = 0; k < count; k += 1) {
      p.fromArray(points, 3 * k);
      low.min(p);
      high.max(p);
    }
    low.subScalar(0.4);
    high.addScalar(0.4);
    this.low = low;
    this.step = high.sub(low).divideScalar(SIDE);
    const volume = this.step.x * this.step.y * this.step.z;
    for (let k = 0; k < count; k += 1) {
      const at = this.cell(points[3 * k] ?? 0, points[3 * k + 1] ?? 0, points[3 * k + 2] ?? 0);
      // Half a leaf's area blocks a ray, whichever way it runs.
      if (at >= 0) this.cells[at] = (this.cells[at] ?? 0) + (0.5 * area) / volume;
    }
  }

  private cell(x: number, y: number, z: number): number {
    const i = Math.floor((x - this.low.x) / this.step.x);
    const j = Math.floor((y - this.low.y) / this.step.y);
    const k = Math.floor((z - this.low.z) / this.step.z);
    return i < 0 || j < 0 || k < 0 || i >= SIDE || j >= SIDE || k >= SIDE ? -1 : i + SIDE * (j + SIDE * k);
  }

  /** The share of the sky's light that reaches (x, y, z), and into `lean` the way most of it comes from. */
  at(x: number, y: number, z: number, lean: Vector3): number {
    lean.set(0, 0, 0);
    let light = 0;
    let all = 0;
    const stride = Math.min(this.step.x, this.step.y, this.step.z);
    SKY.forEach((d, s) => {
      let thick = 0;
      for (let k = 1; k <= 12; k += 1) {
        const r = stride * (k - 0.35);
        const at = this.cell(x + d.x * r, y + d.y * r, z + d.z * r);
        if (at < 0) break;
        thick += (this.cells[at] ?? 0) * stride;
      }
      const w = SKY_WEIGHT[s] ?? 0;
      const through = Math.exp(-thick);
      light += through * w;
      all += w;
      lean.addScaledVector(d, through * w);
    });
    if (lean.lengthSq() < 1e-6) lean.set(0, 1, 0);
    lean.normalize();
    return light / all;
  }
}

interface Shoot {
  readonly joint: number;
  /** Steps from the farthest tip that grew from it. */
  readonly back: number;
}

/** The joints that carry leaves: a twig's last few. */
function shoots(tree: Branches, depth: number): Shoot[] {
  const back = new Int32Array(tree.count);
  for (let n = tree.count - 1; n > 0; n -= 1) {
    const parent = tree.from[n] ?? 0;
    back[parent] = Math.max(back[parent] ?? 0, (back[n] ?? 0) + 1);
  }
  const out: Shoot[] = [];
  for (let n = 1; n < tree.count; n += 1) if ((back[n] ?? 0) < depth && (tree.from[n] ?? -1) > 0) out.push({ joint: n, back: back[n] ?? 0 });
  return out;
}

/**
 * A clipped crown: no spray reaches past its box, but for a few shoots grown out since the last cut. Half of them crowd the box's faces, where the shears
 * make a tree thicken, and lie along them.
 */
function clip(place: Float32Array, way: Float32Array, count: number, length: number, box: NonNullable<Foliage['box']>, random: () => number): void {
  const low = [-box.x / 2, box.low, -box.z / 2];
  const high = [box.x / 2, box.high, box.z / 2];
  const span = [box.x, box.high - box.low, box.z];
  const areas = [(span[1] ?? 0) * (span[2] ?? 0) * 2, (span[0] ?? 0) * (span[2] ?? 0) * 1.6, (span[0] ?? 0) * (span[1] ?? 0) * 2];
  const all = areas.reduce((a, b) => a + b, 0);
  for (let k = 0; k < count; k += 1) {
    if (random() < 0.5) {
      let left = random() * all;
      const normal = Math.max(0, areas.findIndex((a) => (left -= a) <= 0));
      // The underside is left open: little light reaches it.
      const top = normal === 1 ? random() < 0.8 : random() < 0.5;
      for (let axis = 0; axis < 3; axis += 1) {
        const at = 3 * k + axis;
        place[at] = axis === normal ? (top ? (high[axis] ?? 0) - 0.1 - 0.16 * random() : (low[axis] ?? 0) + 0.1 + 0.16 * random()) : (low[axis] ?? 0) + (span[axis] ?? 0) * random();
        way[at] = axis === normal ? (top ? 0.35 : -0.35) * random() : 2 * random() - 1;
      }
    }
    const slack = random() < 0.05 ? 0.18 * random() : 0.05 * random();
    for (let axis = 0; axis < 3; axis += 1) {
      const at = 3 * k + axis;
      const a = (low[axis] ?? 0) + 0.06;
      const b = (high[axis] ?? 0) - 0.06;
      const p = Math.min(b, Math.max(a, place[at] ?? 0));
      place[at] = p;
      const end = p + (way[at] ?? 0) * length;
      if (end > b + 0.06 + slack) way[at] = (b + 0.06 + slack - p) / length;
      else if (end < a - 0.06 - slack) way[at] = (a - 0.06 - slack - p) / length;
    }
    const l = Math.hypot(way[3 * k] ?? 0, way[3 * k + 1] ?? 0, way[3 * k + 2] ?? 0) || 1;
    for (let axis = 0; axis < 3; axis += 1) way[3 * k + axis] = (way[3 * k + axis] ?? 0) / l;
  }
}

/** How shoots stand on the outsides of the clumps: their depth in one, from and to, as shares of its radius; its height against its width; how much each strays from straight out; the share of those turned in to the crown's middle that are left out. */
interface Coat {
  readonly deep: readonly [number, number];
  readonly flat: number;
  readonly stray: number;
  readonly bare?: number;
}

/** An open crown's outer shoots. */
const OPEN_COAT: Coat = { deep: [0.42, 0.86], flat: 0.74, stray: 1.3 };

/** Puts the chosen shoots on the clumps' outsides, where the light is, leaving none inside a neighbour. */
function cover(place: Float32Array, way: Float32Array, chosen: readonly number[], clumps: readonly Clump[], { deep, flat, stray, bare = 0 }: Coat, random: () => number): void {
  const middle = [clumps.reduce((sum, c) => sum + c.x, 0) / clumps.length, clumps.reduce((sum, c) => sum + c.z, 0) / clumps.length] as const;
  const total = clumps.reduce((sum, c) => sum + c.r * c.r, 0);
  const share = clumps.map((c) => (c.r * c.r) / total);
  for (const k of chosen) {
    for (let tries = 0; tries < 12; tries += 1) {
      let left = random();
      const at = Math.max(0, share.findIndex((s) => (left -= s) <= 0));
      const c = clumps[at];
      if (c === undefined) break;
      const up = 1.75 * random() - 0.75;
      const turn = random() * Math.PI * 2;
      const side = Math.sqrt(Math.max(0, 1 - up * up));
      const r = c.r * (deep[0] + (deep[1] - deep[0]) * random());
      const x = c.x + side * Math.cos(turn) * r;
      const y = c.y + up * r * flat;
      const z = c.z + side * Math.sin(turn) * r;
      if (tries < 11 && bare > 0 && (x - middle[0]) * Math.cos(turn) + (z - middle[1]) * Math.sin(turn) < 0 && random() < bare) continue;
      if (tries < 11 && clumps.some((o, i) => i !== at && Math.hypot(o.x - x, (o.y - y) / flat, o.z - z) < o.r * 0.82)) continue;
      place[3 * k] = x;
      place[3 * k + 1] = y;
      place[3 * k + 2] = z;
      const d = new Vector3(side * Math.cos(turn) + (random() - 0.5) * stray, up + 0.3 + (random() - 0.5) * stray, side * Math.sin(turn) + (random() - 0.5) * stray).normalize();
      d.toArray(way, 3 * k);
      break;
    }
  }
}

/** The sprays that stand alone: those with fewer than a third of the usual company within one and a half times their length. */
function alone(place: Float32Array, way: Float32Array, count: number, length: number): number[] {
  const near = new Uint16Array(count);
  const mid = Float64Array.from({ length: 3 * count }, (_, n) => (place[n] ?? 0) + 0.5 * length * (way[n] ?? 0));
  const reach = (1.5 * length) ** 2;
  for (let a = 0; a < count; a += 1) {
    const [x, y, z] = [mid[3 * a] ?? 0, mid[3 * a + 1] ?? 0, mid[3 * a + 2] ?? 0];
    for (let b = a + 1; b < count; b += 1) {
      const u = (mid[3 * b] ?? 0) - x;
      const v = (mid[3 * b + 1] ?? 0) - y;
      const w = (mid[3 * b + 2] ?? 0) - z;
      if (u * u + v * v + w * w > reach) continue;
      near[a] = (near[a] ?? 0) + 1;
      near[b] = (near[b] ?? 0) + 1;
    }
  }
  const usual = near.slice().sort()[count >> 1] ?? 0;
  return [...near.keys()].filter((k) => (near[k] ?? 0) < usual / 3);
}

/** The angle from one leaf of a shoot to the next, round it: a shoot sets each where it shades those before it least. */
const NEXT = 2.39996;

/**
 * A whorl at a shoot's end: `leaves` single blades in a spiral down its last hand's breadth, the youngest at its tip, small and nearly along it, the oldest spread
 * wide and hanging a little. Each turns its upper face in along the shoot and up to the light, and is dark at its foot, among the others.
 */
function whorl(writer: CardWriter, f: Foliage, leaves: number, base: Vector3, way: Vector3, heart: Vector3, shade: Shade, rank: number, random: () => number): void {
  const lean = new Vector3();
  const sky = shade.at(base.x, base.y, base.z, lean);
  // Shoots turn a little to the light.
  const axis = way.clone().addScaledVector(lean, 0.25).normalize();
  const shell = base.clone().sub(heart);
  shell.y *= 0.6;
  shell.normalize().multiplyScalar(0.6).addScaledVector(lean, 0.7).addScaledVector(axis, 0.4).normalize();
  const spaces = f.cells.flatMap(leafSpaces);
  const u = new Vector3().crossVectors(axis, Math.abs(axis.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)).normalize();
  const v = new Vector3().crossVectors(axis, u);
  const turn = random() * Math.PI * 2;
  const size = 0.84 + 0.32 * random();
  const lit = (sky - 0.3) * 1.5 + (random() - 0.5) * 0.4;
  const [out, along, side, face, foot] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  for (let k = 0; k < leaves; k += 1) {
    const old = (k + random()) / leaves;
    const a = turn + k * NEXT + (random() - 0.5) * 0.5;
    out.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    const tilt = 0.45 + 1.15 * old + (random() - 0.5) * 0.4;
    along.copy(axis).multiplyScalar(Math.cos(tilt)).addScaledVector(out, Math.sin(tilt));
    along.y -= 0.08 + 0.3 * old * random();
    along.normalize();
    face.copy(axis).multiplyScalar(Math.sin(tilt)).addScaledVector(out, -Math.cos(tilt));
    face.y += 0.3;
    face.addScaledVector(along, -face.dot(along)).normalize();
    side.crossVectors(along, face);
    foot.copy(base).addScaledVector(axis, -0.09 * old).addScaledVector(out, 0.006);
    const long = f.length * size * (0.6 + 0.4 * Math.sqrt(old)) * (0.84 + 0.26 * random());
    // New leaves are the lighter ones.
    const fresh = Math.min(1, Math.max(0, lit + 0.35 * (0.5 - old) + (random() - 0.5) * 0.3));
    const space = spaces[Math.floor(random() * spaces.length)];
    if (space === undefined) continue;
    const wide = (0.5 * long * f.width) / f.length;
    writer.leaf(foot, along, side, long, wide * (0.88 + 0.24 * random()), shell, space, rank, sky, random(), mix(f.inner, f.outer, fresh, 0.76 + 0.48 * random()), 0.45);
  }
}

const mix = (a: Rgb, b: Rgb, t: number, gain: number): Rgb => [(a[0] + (b[0] - a[0]) * t) * gain, (a[1] + (b[1] - a[1]) * t) * gain, (a[2] + (b[2] - a[2]) * t) * gain];

export function crown(tree: Branches, f: Foliage, seed: number): CrownMesh {
  const random = seeded(seed * 104729 + 7);
  const ends = shoots(tree, f.depth);
  const { at, from } = tree;
  // Where each spray grows, and which way.
  const place = new Float32Array(f.sprays * 3);
  const way = new Float32Array(f.sprays * 3);
  const heart = new Vector3();
  for (const { joint } of ends) heart.add(new Vector3(at[3 * joint] ?? 0, at[3 * joint + 1] ?? 0, at[3 * joint + 2] ?? 0));
  heart.divideScalar(Math.max(1, ends.length));
  const d = new Vector3();
  const out = new Vector3();
  const across = new Vector3();
  // Every shoot in turn, in a shuffled order, so that any first part of the sprays lies evenly over the crown.
  const order = ends.map((shoot) => ({ shoot, key: random() })).sort((a, b) => a.key - b.key).map((e) => e.shoot);
  for (let k = 0; k < f.sprays; k += 1) {
    const shoot = order[k % order.length];
    if (shoot === undefined) break;
    const n = shoot.joint;
    const p = from[n] ?? 0;
    d.set((at[3 * n] ?? 0) - (at[3 * p] ?? 0), (at[3 * n + 1] ?? 0) - (at[3 * p + 1] ?? 0), (at[3 * n + 2] ?? 0) - (at[3 * p + 2] ?? 0));
    const t = shoot.back === 0 && random() < 0.4 ? 1 : random();
    place[3 * k] = (at[3 * p] ?? 0) + d.x * t;
    place[3 * k + 1] = (at[3 * p + 1] ?? 0) + d.y * t;
    place[3 * k + 2] = (at[3 * p + 2] ?? 0) + d.z * t;
    d.normalize();
    // To one side of the twig, the more the farther from its tip, and outward.
    across.crossVectors(d, new Vector3(0, 1, 0));
    if (across.lengthSq() < 0.01) across.set(random() - 0.5, 0, random() - 0.5);
    across.normalize().multiplyScalar(random() < 0.5 ? 1 : -1);
    out.set((at[3 * n] ?? 0) - heart.x, ((at[3 * n + 1] ?? 0) - heart.y) * 0.6, (at[3 * n + 2] ?? 0) - heart.z).normalize();
    const side = t > 0.95 ? (random() - 0.5) * 1.1 : 0.55 + 0.75 * random();
    d.addScaledVector(across, side).addScaledVector(out, 0.45);
    d.x += (random() - 0.5) * 0.5;
    d.y += (random() - 0.5) * 0.5 - 0.12;
    d.z += (random() - 0.5) * 0.5;
    d.normalize().toArray(way, 3 * k);
  }
  const all = Array.from({ length: f.sprays }, (_, k) => k);
  if (f.whorls) cover(place, way, all, tree.clumps, { deep: [0.72, 1.14], flat: f.whorls.flat, stray: 0.7, bare: 0.75 }, random);
  else if (f.box) clip(place, way, f.sprays, f.length, f.box, random);
  else {
    // A third crowd the clumps' outsides, and no sprig is left hanging by itself against the sky.
    cover(place, way, all.filter(() => random() < 0.34), tree.clumps, OPEN_COAT, random);
    if (!f.onTwigs) cover(place, way, alone(place, way, f.sprays, f.length), tree.clumps, OPEN_COAT, random);
  }
  const leafy = (n: number): boolean => {
    const [x, y, z] = [at[3 * n] ?? 0, at[3 * n + 1] ?? 0, at[3 * n + 2] ?? 0];
    return all.some((k) => ((place[3 * k] ?? 0) - x) ** 2 + ((place[3 * k + 1] ?? 0) - y) ** 2 + ((place[3 * k + 2] ?? 0) - z) ** 2 < (f.length * 0.6) ** 2);
  };
  // A shoot of one joint, or a short one deep in a clipped crown, shows only as the stalk drawn on its sprays; one left bare is not drawn.
  const wood = limbs(tree).filter((limb) => limb.joints.length > (f.box ? 4 : 2) && (tree.radius[limb.joints[1] ?? 0] ?? 0) < f.twig * 1.6 && leafy(limb.joints[limb.joints.length - 1] ?? 0));
  if (f.onTwigs) attachSprays(tree, wood, place, way, f.length);
  // A leaf covers half of its card, and the mean one is a fifth shorter than the longest.
  const shade = new Shade(place, f.sprays, f.length * f.width * (f.whorls ? 0.32 * f.whorls.leaves : 0.62));
  const pieces = wood.reduce((sum, limb) => sum + limb.joints.length, 0);
  const each = (f.whorls?.leaves ?? 2) / 2;
  const writer = new CardWriter(f.sprays * each * (f.whorls ? 8 : CARD_VERTICES) + pieces * 3, f.sprays * each * CARD_INDICES + (pieces - wood.length) * 18);
  const cells = f.cells.map(cellUv);
  const bloom = f.bloom && { ...f.bloom, cell: cellUv('flowers') };
  const face = new Vector3();
  const side = new Vector3();
  const lean = new Vector3();
  const base = new Vector3();
  const shell = new Vector3();
  for (let k = 0; k < f.sprays; k += 1) {
    base.fromArray(place, 3 * k);
    d.fromArray(way, 3 * k);
    if (f.whorls) {
      whorl(writer, f, f.whorls.leaves, base, d, heart, shade, (k + 0.5) / f.sprays, random);
      continue;
    }
    const sky = shade.at(base.x + d.x * f.length * 0.5, base.y + d.y * f.length * 0.5, base.z + d.z * f.length * 0.5, lean);
    // The blade turns its face to the light it gets.
    face.set((random() - 0.5) * 2, (random() - 0.5) * 2, (random() - 0.5) * 2).multiplyScalar(1 - f.level).addScaledVector(lean, 0.55);
    face.y += 0.25 + f.level;
    face.addScaledVector(d, -face.dot(d)).normalize();
    side.crossVectors(d, face);
    shell.copy(base).sub(heart);
    shell.y *= 0.8;
    shell.normalize().multiplyScalar(0.6).addScaledVector(lean, 0.75).addScaledVector(face, 0.25).normalize();
    // Shorter sprays of blossom, most on the brighter side of the crown.
    const flower = bloom && random() < 0.36 + 0.56 * sky ? bloom : undefined;
    const size = (0.78 + 0.44 * random()) * (flower ? 0.7 : 1);
    const l = f.length * size;
    const w = (f.width * size) / 2;
    const rank = (k + 0.5) / f.sprays;
    const phase = random();
    const fresh = Math.min(1, Math.max(0, (sky - 0.25) * 1.5 + (random() - 0.5) * 0.5));
    const { inner, outer } = flower ?? f;
    const tint = mix(inner, outer, fresh, 0.86 + 0.28 * random());
    const cell = flower?.cell ?? cells[Math.floor(random() * cells.length)] ?? { u: 0, v: 0, w: 0, h: 0 };
    // Grown about its outer part, a far crown keeps its outline.
    writer.card(base, d, side, face, l, w, -f.fold * w, -f.droop * l, 0, shell, cell, random() < 0.5, rank, sky, phase, tint, 0.62);
  }
  for (const limb of wood) twig(writer, tree, limb, f.twig, (x, y, z) => shade.at(x, y, z, lean));
  return writer.build(f.sprays * each);
}
