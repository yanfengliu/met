/**
 * What the Great Hall's parts are put together with: plans raised along a profile, profiles carried round an arch that need not be a circle, rows of
 * dentils, and geometry painted piece by piece. Every solid is closed, as src/model/closure.test.ts holds. Units metres, +Y up.
 */
import * as THREE from 'three';

import { MeshBuilder, type V2, type V3 } from '../lib/index.js';
import { ringOf, signedArea, type Profile } from '../lib/profile.js';
import { sweepInto } from '../lib/sweep.js';

export const lazy = <T>(make: () => T): (() => T) => {
  let value: T | undefined;
  return () => (value ??= make());
};

/** A plan outline moved out by `d` with mitred corners. The outline runs counter-clockwise seen from above, as (x, z): −X,+Z, then +X,+Z, then +X,−Z. */
export function offsetPlan(plan: readonly V2[], d: number): V2[] {
  const n = plan.length;
  return plan.map((p, i) => {
    const a = plan[(i + n - 1) % n] ?? p;
    const b = plan[(i + 1) % n] ?? p;
    const [ux, uz] = unit(p[0] - a[0], p[1] - a[1]);
    const [vx, vz] = unit(b[0] - p[0], b[1] - p[1]);
    // The outside lies at (−dz, dx) of each edge run this way round.
    const mx = -uz - vz;
    const mz = ux + vx;
    const k = d / (1 + ux * vx + uz * vz);
    return [p[0] + mx * k, p[1] + mz * k];
  });
}

function unit(x: number, y: number): [number, number] {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}

/** What `draw` builds, as a geometry of its own: a part that is made once and then added wherever it stands (`MeshBuilder.append`). */
export function part(draw: (b: MeshBuilder) => void): THREE.BufferGeometry {
  const b = new MeshBuilder();
  draw(b);
  return b.build();
}

/** A flat cap over a plan at height `y`, looking up or down. */
export function capPlan(b: MeshBuilder, plan: readonly V2[], y: number, up: boolean): void {
  const origin = new THREE.Vector3(0, y, 0);
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  if (up) b.planar(plan.map(([x, z]) => [z, x] as const), [], origin, Z, X);
  else b.planar(plan, [], origin, X, Z);
}

/** A solid standing on a closed plan: `profile` runs from its foot to its top as (projection, height), and both ends are closed. */
export function risen(b: MeshBuilder, plan: readonly V2[], profile: readonly V2[]): void {
  sweepInto(b, { points: profile, closed: false }, plan.map(([x, z]): V3 => [x, 0, z]), { closed: true });
  const foot = profile[0];
  const top = profile.at(-1);
  if (foot === undefined || top === undefined) throw new Error('risen: the profile has no points.');
  capPlan(b, offsetPlan(plan, foot[0]), foot[1], false);
  capPlan(b, offsetPlan(plan, top[0]), top[1], true);
}

/** A rectangle in plan, wound for `risen`. */
export function rectPlan(x0: number, z0: number, x1: number, z1: number): V2[] {
  return [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
}

/**
 * A moulded block against a wall: `profile` as for `risen`, round its left, front and right side out to `z`, from `wall`, a hair inside the wall's face at 0.
 * It has no back, so that the light's tracer finds one solid there and not one within another.
 */
export function against(b: MeshBuilder, x0: number, x1: number, z: number, profile: readonly V2[], wall = -0.01): void {
  sweepInto(b, { points: profile, closed: false }, [[x0, 0, wall], [x0, 0, z], [x1, 0, z], [x1, 0, wall]]);
  for (const [end, up] of [[profile[0], false], [profile.at(-1), true]] as const) {
    if (end !== undefined) capPlan(b, rectPlan(x0 - end[0], wall, x1 + end[0], z + end[0]), end[1], up);
  }
}

/** An arch's inner and outer lines, each a half ellipse on one centre: half span and rise. */
export interface ArchLines {
  readonly inner: V2;
  readonly outer: V2;
}

/** The point of an arch at angle `t` (0 at the right springing, π at the left), `d` of its band out from the inner line. */
export function archPoint(arch: ArchLines, band: number, t: number, d: number): V2 {
  const k = d / band;
  const a = arch.inner[0] + (arch.outer[0] - arch.inner[0]) * k;
  const c = arch.inner[1] + (arch.outer[1] - arch.inner[1]) * k;
  return [a * Math.cos(t), c * Math.sin(t)];
}

/** What part of an arch `archSweep` turns, how far its feet run straight down from its centres, how many stones it counts round the half of it, and what `v` a point of the profile takes if not its d. */
export interface ArchRun {
  readonly from?: number;
  readonly to?: number;
  readonly stilt?: number;
  readonly stones?: number;
  readonly v?: (d: number, y: number) => number;
}

/**
 * Carries a profile round an arch in the XY plane, springing at y = 0 with its front toward +Z. The profile's d runs out from the arch's inner line,
 * measured on the full `band`, and its y runs toward the front; one left open has no back, for an arch that stands on a wall. A foot that lies on the
 * springing goes on straight down by the run's `stilt`. `u` counts the arch's stones and `v` is d, for the joints ./hall-finish.ts draws.
 */
export function archSweep(b: MeshBuilder, profile: Profile, arch: ArchLines, band: number, segments: number, run: ArchRun = {}): void {
  const from = run.from ?? 0;
  const to = run.to ?? Math.PI;
  const stones = run.stones ?? 41;
  const ring = ringOf(profile);
  const down = (t: number): number => (Math.abs(Math.sin(t)) < 1e-9 ? run.stilt ?? 0 : 0);
  // Stones to a metre of the band's middle, for the straight feet.
  const pace = stones / ((Math.PI * (arch.inner[1] + arch.outer[1])) / 2);
  const stations = Array.from({ length: segments + 1 }, (_, k) => {
    const t = from + ((to - from) * k) / segments;
    return { t, drop: 0, u: (t / Math.PI) * stones };
  });
  if (down(from) > 0) stations.unshift({ t: from, drop: down(from), u: (from / Math.PI) * stones - down(from) * pace });
  if (down(to) > 0) stations.push({ t: to, drop: down(to), u: (to / Math.PI) * stones + down(to) * pace });
  // Each point of the profile keeps its half span and rise all the way round. This is the hall's longest loop, so it makes no arrays.
  const points = ring.verts.map((v) => {
    const k = v.d / band;
    const [a, c] = [arch.inner[0] + (arch.outer[0] - arch.inner[0]) * k, arch.inner[1] + (arch.outer[1] - arch.inner[1]) * k];
    return { a, c, y: v.y, nd: v.nd, ny: v.ny, v: run.v === undefined ? v.d : run.v(v.d, v.y) };
  });
  const first = b.vertexCount;
  for (const { t, drop, u } of stations) {
    const cos = Math.cos(t);
    const sin = Math.sin(t);
    for (const p of points) {
      const nx = cos / p.a;
      const ny = sin / p.c;
      const k = p.nd / Math.sqrt(nx * nx + ny * ny);
      b.vertex(p.a * cos, p.c * sin - drop, p.y, nx * k, ny * k, p.ny, u, p.v);
    }
  }
  for (let r0 = first; r0 + points.length < b.vertexCount; r0 += points.length) {
    for (const [i, j] of ring.edges) b.quad(r0 + i, r0 + points.length + i, r0 + points.length + j, r0 + j);
  }
  // A full round has no ends.
  if (to - from > 2 * Math.PI - 1e-9) return;
  // The ends: every point at one angle lies on one line through the arch's centre, so each end is flat.
  for (const [t, sign] of [[from, 1], [to, -1]] as const) {
    const [x0, y0] = archPoint(arch, band, t, 0);
    const [x1, y1] = archPoint(arch, band, t, 1);
    const reach = Math.hypot(x1 - x0, y1 - y0);
    const out = new THREE.Vector3((x1 - x0) / reach, (y1 - y0) / reach, 0);
    b.planar(profile.points.map(([d, z]) => [d * reach, sign * z] as const), [], new THREE.Vector3(x0, y0 - down(t), 0), out, new THREE.Vector3(0, 0, sign));
  }
}

/** A solid between two half ellipses, from z0 to z1: vaults, plaster rings and the like. One that stands on a wall may leave out its back; `stilt` as in `archSweep`. */
export function archRing(b: MeshBuilder, inner: V2, outer: V2, z0: number, z1: number, segments: number, back = true, stilt = 0): void {
  archSweep(b, { points: [[1, z0], [1, z1], [0, z1], [0, z0]], closed: back }, { inner, outer }, 1, segments, { stilt });
}

/** The half circle of radius `r` itself, filled: a lunette's field from z0 to z1, its foot `stilt` under its centre, on a wall and so without a back. */
export function archFill(b: MeshBuilder, r: number, stilt: number, z0: number, z1: number, segments: number): void {
  plate(b, [[r, -stilt], ...arc(0, 0, r, r, 0, Math.PI, segments), [-r, -stilt]], [], z0, z1, false);
}

/** The cosine of the sharpest turn that `plate` takes for part of a curve. */
const ROUND = 0.9;
/**
 * A flat plate in the XY plane from z0 to z1 with holes cut through it. The outline and the holes may be concave; a curve given in short pieces is shaded
 * round, and any sharper turn is an edge. One that stands on a wall may leave out its back, and one that ends in stone at both sides its outline's upright `ends`.
 */
export function plate(b: MeshBuilder, outline: readonly V2[], holes: readonly (readonly V2[])[], z0: number, z1: number, back = true, ends = true): void {
  const X = new THREE.Vector3(1, 0, 0);
  const Y = new THREE.Vector3(0, 1, 0);
  const flip = (loop: readonly V2[]): V2[] => loop.map(([x, y]) => [-x, y]);
  b.planar(outline, holes, new THREE.Vector3(0, 0, z1), X, Y);
  if (back) b.planar(flip(outline), holes.map(flip), new THREE.Vector3(0, 0, z0), X.clone().negate(), Y);
  const rim = (loop: readonly V2[], hole: boolean): void => {
    // Run the outline counter-clockwise and the holes clockwise, so the plate lies on the left of every edge and the outside on its right.
    const turned = signedArea(loop) > 0 !== hole ? loop : [...loop].reverse();
    const run = turned.filter(([x, y], i) => { const [u, v] = turned.at(i - 1) ?? [x, y]; return Math.hypot(u - x, v - y) > 1e-6; });
    const outs = run.map(([x, y], i): V2 => { const [u, v] = run[(i + 1) % run.length] ?? [x, y]; return unit(v - y, x - u); });
    const out = (i: number, near: number): V2 => {
      const p: V2 = outs[i] ?? [0, 0];
      const q: V2 = outs.at((i + near) % outs.length) ?? [0, 0];
      return p[0] * q[0] + p[1] * q[1] > ROUND ? unit(p[0] + q[0], p[1] + q[1]) : p;
    };
    run.forEach(([x, y], i) => {
      const [u, v] = run[(i + 1) % run.length] ?? [x, y];
      if (!ends && !hole && u === x) return;
      const [n0, n1] = [out(i, -1), out(i, 1)];
      const l = Math.hypot(u - x, v - y);
      b.quad(b.vertex(x, y, z1, n0[0], n0[1], 0, 0, z1), b.vertex(x, y, z0, n0[0], n0[1], 0, 0, z0), b.vertex(u, v, z0, n1[0], n1[1], 0, l, z0), b.vertex(u, v, z1, n1[0], n1[1], 0, l, z1));
    });
  };
  rim(outline, false);
  for (const hole of holes) rim(hole, true);
}

/** Points of a circle's or an ellipse's arc about (cx, cy), from angle `from` to `to`. */
export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, segments: number): V2[] {
  return Array.from({ length: segments + 1 }, (_, k): V2 => {
    const t = from + ((to - from) * k) / segments;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  });
}

/** A block's five faces, its back left out: the way each looks, along the path, up and out from it, and its corners as ends of the block along, up and out. */
const BLOCK: readonly { readonly faces: V3; readonly corners: readonly V3[] }[] = [
  { faces: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { faces: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { faces: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, { faces: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { faces: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
];
/**
 * A row of blocks along a level path, evenly spaced on each straight run and centred on it, standing out from the path's right (as a swept profile
 * does): dentils, and the pitch of anything carved. `d0`..`d1` out from the path, `y0`..`y1` high.
 */
export function blocks(b: MeshBuilder, path: readonly V2[], closed: boolean, pitch: number, width: number, d0: number, d1: number, y0: number, y1: number): void {
  const n = path.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = path[i] ?? [0, 0];
    const q = path[(i + 1) % n] ?? [0, 0];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const count = Math.floor(length / pitch);
    if (count < 1) continue;
    const [ox, oz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const [dx, dz] = [(q[0] - p[0]) / length, (q[1] - p[1]) / length];
    for (let k = 0; k < count; k++) {
      const x = (k - (count - 1) / 2) * pitch;
      for (const { faces: [nx, ny, nz], corners } of BLOCK) {
        const id = b.vertexCount;
        for (const c of corners) {
          const u = x + (c[0] - 0.5) * width;
          const y = c[1] === 0 ? y0 : y1;
          const w = c[2] === 0 ? d0 : d1;
          b.vertex(ox + u * dx - w * dz, y, oz + u * dz + w * dx, nx * dx - nz * dz, ny, nx * dz + nz * dx, ny === 0 ? u * nz - w * nx : w * ny, ny === 0 ? y : u);
        }
        b.quad(id, id + 1, id + 2, id + 3);
      }
    }
  }
}

/** The share of light a carved ground keeps under a century's dust, as a tint for `Painted`: browner as it darkens. */
export const dust = (share: number): THREE.Color => new THREE.Color(share, share * (0.96 + 0.04 * share), share * (0.88 + 0.12 * share));
export const CLEAN = new THREE.Color(1, 1, 1);

/** A geometry without its triangles that have no area, such as a grid leaves where a row closes to a point. */
export function pruned(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const { index } = g;
  if (index === null) return g;
  const at = g.getAttribute('position').array;
  const same = (i: number, j: number): boolean => at[3 * i] === at[3 * j] && at[3 * i + 1] === at[3 * j + 1] && at[3 * i + 2] === at[3 * j + 2];
  const kept = index.array.slice();
  let n = 0;
  for (let t = 0; t < index.count; t += 3) {
    const i = kept[t] ?? 0;
    const j = kept[t + 1] ?? 0;
    const k = kept[t + 2] ?? 0;
    if (same(i, j) || same(j, k) || same(k, i)) continue;
    kept[n] = i;
    kept[n + 1] = j;
    kept[n + 2] = k;
    n += 3;
  }
  if (n < index.count) g.setIndex(new THREE.BufferAttribute(kept.slice(0, n), 1));
  return g;
}

/** Geometry whose parts each have a colour of their own, for a material with `vertexColors`. */
export class Painted {
  private readonly builder = new MeshBuilder();
  private readonly colours: number[] = [];

  /** Adds what `draw` builds, in one colour. */
  paint(colour: THREE.ColorRepresentation, draw: (b: MeshBuilder) => void): this {
    const c = new THREE.Color(colour);
    const mark = this.builder.vertexCount;
    draw(this.builder);
    for (let k = mark; k < this.builder.vertexCount; k++) this.colours.push(c.r, c.g, c.b);
    return this;
  }

  /** Runs `add` and moves everything it paints by `matrix`. */
  turned(matrix: THREE.Matrix4, add: () => void): this {
    const mark = this.builder.vertexCount;
    add();
    this.builder.transform(mark, matrix);
    return this;
  }

  build(): THREE.BufferGeometry {
    const g = pruned(this.builder.build());
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colours, 3));
    return g;
  }
}
