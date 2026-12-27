/**
 * Tools for the front's carved stone: a builder that carries soot, and the small closed solids its ornament is made of (studs, ridged bars, arch paths).
 * Soot is dirt, not shade: the black growth on tops and gutters that stay wet, the grey of stone left rough, and a little in the hollows rain does not
 * rinse (Schneider 2019, front-axis: the gutters and the uncarved blocks are dark in full sun). The light makes the shade. A builder knows its own shape,
 * so it says how much soot each vertex holds, 0 to 1. It travels in the uv, which stone finishes do not read otherwise, marked by SOOT_MARK so that
 * ordinary uv never read as soot (src/model/finishes.ts).
 * Units metres. Every solid here is closed (docs/design/spec.md, Build-step API: Solids and sheets).
 */
import * as THREE from 'three';

import { RUN_MARK } from '../finish-carving.js';
import { SOOT_MARK } from '../finishes.js';
import { MeshBuilder, type V3 } from '../lib/builder.js';
import type { ProfilePen } from '../lib/profile.js';

/** How the uv's second number names the joints a stone may show, or how its face was left rough (src/model/finish-weather.ts), and whether it bears one of the drawn runs of ornament (src/model/finish-carving.ts). */
const JOINTS = { all: 0, none: 1, upright: 2, split: 3, pecked: 3.04, drums: 4, allRun: RUN_MARK, run: 1 + RUN_MARK, uprightRun: 2 + RUN_MARK } as const;
type Joints = keyof typeof JOINTS;

/** A MeshBuilder whose vertices hold soot: `soot` is a level, or a level by position in the part's own frame. */
export class CarvedBuilder extends MeshBuilder {
  soot: number | ((x: number, y: number, z: number) => number) = 0;
  /** Dirt over the whole of what is added, under its own soot, and how much more clings to faces that look down, where rain never comes. */
  grime = 0;
  under = 0.25;
  /**
   * Which joints the finish may draw across it: all, none on carving cut from one stone, only the upright ones on a running moulding, and none on stone split
   * and left rough, whose dirt lies in patches; `drums` are the beds of the great shafts. An `allRun`, a `run` and an `uprightRun` are the first three, on a moulding
   * round which ornament is drawn. A function names them by the way a face looks.
   */
  joints: Joints | ((nx: number, ny: number, nz: number) => Joints) = 'all';
  /** More soot by the length of the line round the section that is being swept or turned (./hollow.ts); its flat ends take none of it. */
  section: ((along: number) => number) | undefined;
  /** Moves each point of what is added before anything else is made of it: a worn edge, a course that spreads. Normals stay as they were given. */
  warp: ((x: number, y: number, z: number) => readonly [number, number, number]) | undefined;
  /** While something whose cuts the finish draws is added: its mark (src/model/finish-carving.ts `leafMark`), or a mark by position. `soot` then tells how far along it a point lies, as a share of LEAF.along. */
  leaf: number | ((x: number, y: number, z: number) => number) | undefined;
  private flat = false;
  private readonly places: number[] = [];
  /** While a finished part is added, its own joints. */
  private kept: number | undefined;

  override vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, _u?: number, v = 0): number {
    if (this.warp !== undefined) [x, y, z] = this.warp(x, y, z);
    const plain = typeof this.soot === 'number' ? this.soot : this.soot(x, y, z);
    const own = this.section === undefined || this.flat ? plain : 1 - (1 - plain) * (1 - this.section(v));
    const mark = this.kept ?? (typeof this.leaf === 'function' ? this.leaf(x, y, z) : this.leaf);
    const down = mark === undefined && ny < 0 ? -ny / Math.max(1e-9, Math.hypot(nx, ny, nz)) : 0;
    const level = mark === undefined ? this.grime + (1 - this.grime) * (own + this.under * down) : own;
    const joints = typeof this.joints === 'string' ? this.joints : this.joints(nx, ny, nz);
    this.places.push(x, y, z);
    return super.vertex(x, y, z, nx, ny, nz, SOOT_MARK - Math.min(1, Math.max(0, level)), mark ?? JOINTS[joints]);
  }

  override planar(...face: Parameters<MeshBuilder['planar']>): void {
    this.flat = true;
    super.planar(...face);
    this.flat = false;
  }

  private apart(i: number, j: number): boolean {
    const p = this.places;
    return p[i] !== p[j] || p[i + 1] !== p[j + 1] || p[i + 2] !== p[j + 2];
  }

  /** A triangle with two corners in one place draws nothing: the middle of a lens, the tips of a stem and the axis of a lathe leave such ones out. */
  override triangle(a: number, b: number, c: number): void {
    if (this.apart(3 * a, 3 * b) && this.apart(3 * b, 3 * c) && this.apart(3 * c, 3 * a)) super.triangle(a, b, c);
  }

  override quad(a: number, b: number, c: number, d: number): void {
    this.triangle(a, b, c);
    this.triangle(a, c, d);
  }

  /** Adds a finished part, without the empty triangles that the library's lathes and flutes leave in one. */
  override append(source: MeshBuilder | THREE.BufferGeometry, matrix?: THREE.Matrix4): void {
    const part = source instanceof MeshBuilder ? source.build() : source;
    const index = part.getIndex();
    if (index === null) {
      super.append(part, matrix);
      return;
    }
    const position = part.getAttribute('position');
    const apart = (i: number, j: number): boolean => position.getX(i) !== position.getX(j) || position.getY(i) !== position.getY(j) || position.getZ(i) !== position.getZ(j);
    const drawn: number[] = [];
    for (let k = 0; k + 2 < index.count; k += 3) {
      const [a, b, c] = [index.getX(k), index.getX(k + 1), index.getX(k + 2)];
      if (apart(a, b) && apart(b, c) && apart(c, a)) drawn.push(a, b, c);
    }
    const lean = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(part.attributes)) lean.setAttribute(name, attribute);
    super.append(lean.setIndex(drawn), matrix);
  }

  /** Adds a finished part with its own soot and joints. */
  include(part: THREE.BufferGeometry, matrix?: THREE.Matrix4): void {
    const position = part.getAttribute('position');
    const uv = part.getAttribute('uv');
    const held = this.soot;
    let k = 0;
    // `append` adds the part's vertices in order, before it moves them.
    this.soot = () => {
      this.kept = uv.getY(k);
      return (uv.getX(k++) - SOOT_MARK) * -1;
    };
    // A finished carving has already skipped coincident corners when it made its triangles.
    super.append(part, matrix);
    this.kept = undefined;
    if (k !== position.count) throw new Error(`CarvedBuilder.include: read soot for ${String(k)} of ${String(position.count)} vertices.`);
    this.soot = held;
  }
}

/** The path of a round arch of `radius` with legs down to `foot`, from the right foot over the crown to the left, about its springing's centre. */
export function archPath(radius: number, foot: number, segments: number): V3[] {
  const out: V3[] = foot < 0 ? [[radius, foot, 0]] : [];
  for (let k = 0; k <= segments; k++) {
    const a = (Math.PI * k) / segments;
    out.push([radius * Math.cos(a), radius * Math.sin(a), 0]);
  }
  if (foot < 0) out.push([-radius, foot, 0]);
  return out;
}

/**
 * A stud: a low dome over a polygon of `sides` corners, `ru` by `rv` in half-size along `u` and `v`, rising `h` along u × v from `centre`. Its rim stands
 * `sink` below, so it can sit in the surface under it, which hides its floor; `backShows` says that it does not. `lean` is how far the rim's normals lie over,
 * 0 upright to 1 flat out.
 */
export function studInto(b: MeshBuilder, centre: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, ru: number, rv: number, h: number, sides: number, options: { sink?: number; turn?: number; lean?: number; backShows?: boolean } = {}): void {
  const n = new THREE.Vector3().crossVectors(u, v);
  const sink = options.sink ?? 0.01;
  const lean = options.lean ?? 0.75;
  const rim: number[] = [];
  const floor: number[] = [];
  const p = new THREE.Vector3();
  const m = new THREE.Vector3();
  for (let k = 0; k < sides; k++) {
    const a = (options.turn ?? 0) + (2 * Math.PI * k) / sides;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    p.copy(centre).addScaledVector(u, ru * c).addScaledVector(v, rv * s).addScaledVector(n, -sink);
    m.copy(n).multiplyScalar(1 - lean).addScaledVector(u, (lean * c * rv) / Math.max(ru, rv)).addScaledVector(v, (lean * s * ru) / Math.max(ru, rv));
    rim.push(b.vertexAt(p, m));
    m.copy(n).negate();
    floor.push(b.vertexAt(p, m));
  }
  p.copy(centre).addScaledVector(n, h);
  const top = b.vertexAt(p, n);
  for (let k = 0; k < sides; k++) b.triangle(rim[k] ?? 0, rim[(k + 1) % sides] ?? 0, top);
  const back = (): void => {
    for (let k = 1; k < sides - 1; k++) b.triangle(floor[0] ?? 0, floor[k + 1] ?? 0, floor[k] ?? 0);
  };
  if (options.backShows === true) back();
  else b.back(back);
}

/** A bar from `a` to `c`, both in one plane of constant z, `width` wide with a ridge `h` proud of that plane toward +Z: three flanks and two ends. */
export function ridgeInto(b: MeshBuilder, a: readonly [number, number], c: readonly [number, number], z: number, width: number, h: number): void {
  const length = Math.hypot(c[0] - a[0], c[1] - a[1]);
  if (length < 1e-6) return;
  const [sx, sy] = [(-(c[1] - a[1]) / length) * (width / 2), ((c[0] - a[0]) / length) * (width / 2)];
  const at = (p: readonly [number, number], s: number, dz: number): THREE.Vector3 => new THREE.Vector3(p[0] + s * sx, p[1] + s * sy, z + dz);
  const [al, ar, at0] = [at(a, 1, 0), at(a, -1, 0), at(a, 0, h)];
  const [cl, cr, ct] = [at(c, 1, 0), at(c, -1, 0), at(c, 0, h)];
  b.polygon([ar, cr, ct, at0]);
  b.polygon([at0, ct, cl, al]);
  b.polygon([al, cl, cr, ar]);
  b.polygon([al, ar, at0]);
  b.polygon([cr, cl, ct]);
}

/** The part of the line through `p` along the unit direction `d` inside a convex, counter-clockwise outline, or null where it misses it. */
export function clipToConvex(p: readonly [number, number], d: readonly [number, number], outline: readonly (readonly [number, number])[]): [[number, number], [number, number]] | null {
  let lo = -Infinity;
  let hi = Infinity;
  for (let k = 0; k < outline.length; k++) {
    const a = outline[k] ?? [0, 0];
    const c = outline[(k + 1) % outline.length] ?? [0, 0];
    // Inside is left of each edge.
    const [nx, ny] = [-(c[1] - a[1]), c[0] - a[0]];
    const off = nx * (p[0] - a[0]) + ny * (p[1] - a[1]);
    const rate = nx * d[0] + ny * d[1];
    if (Math.abs(rate) < 1e-12) {
      if (off < 0) return null;
    } else if (rate > 0) lo = Math.max(lo, -off / rate);
    else hi = Math.min(hi, -off / rate);
  }
  if (!(hi - lo > 1e-6)) return null;
  return [
    [p[0] + d[0] * lo, p[1] + d[1] * lo],
    [p[0] + d[0] * hi, p[1] + d[1] * hi],
  ];
}

/** The rest of an ogee that leans out and back without ever lying flat, from where the pen stands: `run` metres along the moulding's own height while it leans over by `lean`; along d and y, or for a moulding swept round an opening the other way about. */
export function ogee(pen: ProfilePen, run: number, lean: number, round = false, steps = 5): ProfilePen {
  const [d, y] = [pen.d, pen.y];
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    const [along, over] = [run * t, lean * t * t * (3 - 2 * t)];
    if (round) pen.to(d + along, y + over);
    else pen.to(d + over, y + along);
  }
  return pen;
}
