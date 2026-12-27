/**
 * A field's surface (../sculpture/field.ts) as one closed mesh, by surface nets: the field is read on a lattice, each cell the surface passes through gets one
 * vertex, and that vertex is moved onto the surface along the field's own slope, which also gives its normal. It needs no plan of the figure, so a pose, a cloth
 * or a broken edge is only a matter of what the field holds. Heads and hands are netted finer than the rest (`Focus`), each as a closed piece that overlaps its
 * neighbour a little, both on the same surface. Worker-safe.
 */
import type { Field } from '../sculpture/field.js';
import type { V3 } from '../sculpture/vec.js';

export interface Shell {
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly index: Uint32Array;
}

/** A ball that gets a lattice `fine` times finer; with `under`, only what lies above the plane through that point across `up`. */
export interface Focus {
  readonly c: V3;
  readonly r: number;
  readonly fine: number;
  readonly under?: V3;
  readonly up?: V3;
}

/** How far two pieces run into each other, in cells of the coarser: enough to bury the rounded rims of their cut faces. */
const OVERLAP = 1.7;
/** At its own rim each piece lies this much under the other's skin, in cells of the coarser, and rises fast from there: they cross where neither is cut. */
const SINK = 0.3;
/** The least a cell counts for in both, metres: a bust's are smaller than a figure's, but thinning (./thin.ts) moves its skin as far. */
const LEAST = 0.0125;

/** How far outside its cell the field may be read for a vertex, in cells. */
const OUT = 0.7;
/** A later mass may ask for a fillet this much wider than a mass asks for itself. */
const FILLET = 0.06;

/**
 * What a vertex's place and its slope are rounded to: about a thousandth of a millimetre, and of a degree's third. Chrome and Node round `Math.sin` and its kin
 * otherwise in the last place, and a 32-bit float keeps that place near 0. All that is made of a net is plain arithmetic, so from here on both engines build the
 * same bytes, which tests/e2e/detail.spec.ts asks of every carving.
 */
const PLACE = 2 ** -20, SLOPE = 2 ** -14;
/** To the nearest step, and never −0, whose bytes differ from 0's. */
const stored = (v: number, step: number): number => Math.round(v / step) * step + 0;

/** Less than nothing within the ball and over its plane. */
export function outside({ c, r, under, up }: Focus, x: number, y: number, z: number): number {
  const d = Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - r;
  if (!under || !up) return d;
  return Math.max(d, -((x - under[0]) * up[0] + (y - under[1]) * up[1] + (z - under[2]) * up[2]));
}

/**
 * In a far form, a point halfway between two others is not read when one of those lies this many cells from the surface. The field changes by up to twice the way gone
 * where a cloth is folded, so a nearer limit puts teeth along its edges: of the points skipped, under one in a thousand has the wrong side. A near form reads them all.
 */
const SURE = 2.2;

/** The box the solid lies in, its `low` corner on the solid's flat foot. */
export interface Extent {
  readonly low: V3;
  readonly high: V3;
}

/** The corners a cell's twelve edges run between, `x` in the first bit of a corner's number, `y` in the second and `z` in the third: four edges along each axis. */
const EDGE_FROM = Uint8Array.of(0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3), EDGE_TO = Uint8Array.of(1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7);
/**
 * Of eight cells, the lattice points that lie halfway between two corners or two such groups' middles, as x, y, z and the axis they lie along: twelve on the edges,
 * six on the faces.
 */
const BETWEEN = Uint8Array.from(Array.from({ length: 27 }, (_, r) => [r % 3, Math.floor(r / 3) % 3, Math.floor(r / 9)]).flatMap((at) => {
  const odd = at.filter((c) => c === 1).length;
  return odd === 1 || odd === 2 ? [...at, odd === 1 ? at.indexOf(1) : at.findIndex((c) => c !== 1)] : [];
}));

type Clip = (x: number, y: number, z: number) => number;
/** What a net gathers: places, slopes and the corners of triangles. */
interface Gathered {
  readonly p: number[];
  readonly n: number[];
  readonly i: number[];
}

const held = (v: number, middle: number, room: number): number => Math.max(middle - room, Math.min(middle + room, v));

/**
 * One piece: the solid within `clip` (at most 0), whose cut faces lie inside its neighbour. `seam` is the coarser piece's cell. The work is cut into short methods on
 * purpose: a browser's helper nets only a handful of works, and one long function of loops within loops would not be compiled whole before the last of them.
 */
class Piece {
  /** Cells along a block's side, small enough that few masses reach into one; how many blocks each way, and lattice points along x and y. */
  private readonly B: number;
  private readonly blocks: V3;
  private readonly nx: number;
  private readonly ny: number;
  private readonly o: V3;
  private readonly value: Float32Array;
  /** Lattice points that have been read, not only given a side. */
  private readonly exact: Uint8Array;
  /** Each cell's vertex, and the cells that have one. */
  private readonly vertexOf: Int32Array;
  private readonly cells: number[] = [];
  private readonly list: Int32Array;
  private readonly few: Int32Array;
  private readonly distances: Float64Array;
  /**
   * Eight cells at a time: where they lie, and the masses that matter there, which their corners and their vertices are read from; and which of them lie near the
   * surface.
   */
  private readonly busy: number[] = [];
  private readonly masses: number[] = [];
  private readonly near: number[] = [];
  /** From how far a block's middle, and a group's, tells that the surface does not pass. */
  private readonly clear: number;
  private readonly around: number;
  /** The way to a cell's corners, which is the way to a group's cells too. */
  private readonly to: Int32Array;
  private readonly corner = new Float64Array(8);
  /** The vertex at hand, its slope, and what the field gives round it: its change along each axis, and the mean. */
  private x = 0;
  private y = 0;
  private z = 0;
  private gx = 0;
  private gy = 0;
  private gz = 0;
  private hx = 0;
  private hy = 0;
  private hz = 0;
  private mean = 0;

  constructor(private readonly field: Field, low: V3, high: V3, private readonly cell: number, private readonly seam: number, steep: number, private readonly coarse: boolean, private readonly clip: Clip | null, private readonly into: Gathered) {
    const B = cell > 0.018 ? 4 : 6;
    this.B = B;
    // The lattice stands a little off the box, so that no face of the solid lies on it.
    this.o = [low[0] - 1.37 * cell, low[1] - 1.41 * cell, low[2] - 1.43 * cell];
    const along = (k: 0 | 1 | 2): number => Math.ceil((high[k] + 1.5 * cell - this.o[k]) / (cell * B));
    this.blocks = [along(0), along(1), along(2)];
    this.nx = this.blocks[0] * B + 1;
    this.ny = this.blocks[1] * B + 1;
    this.value = new Float32Array(this.nx * this.ny * (this.blocks[2] * B + 1)).fill(1);
    this.exact = new Uint8Array(this.value.length);
    this.vertexOf = new Int32Array(this.value.length).fill(-1);
    this.list = new Int32Array(field.count);
    this.few = new Int32Array(field.count);
    this.distances = new Float64Array(field.count);
    // Locks of hair end in steps: a head is searched a little wider.
    const step = clip !== null && cell < 0.012 ? 0.012 : 0;
    this.clear = steep * ((cell * B) / 2) * Math.sqrt(3) + 0.2 * cell + step;
    this.around = cell * (steep * Math.sqrt(3) + 0.2) + step;
    this.to = Int32Array.from({ length: 8 }, (_, c) => (c & 1) + this.nx * ((c >> 1) & 1) + this.nx * this.ny * (c >> 2));
  }

  net(): void {
    const [bx, by, bz] = this.blocks;
    for (let b = 0; b < bx * by * bz; b += 1) this.block(b % bx, Math.floor(b / bx) % by, Math.floor(b / (bx * by)));
    for (const q of this.near) this.between(q);
    for (let q = 0; q < this.busy.length; q += 5) this.group(q);
    // Every lattice edge the surface crosses gives a quad of the four cells round it.
    const x = 1, y = this.nx, z = this.nx * this.ny;
    for (const at of this.cells) {
      this.quad(at, x, y, z);
      this.quad(at, y, z, x);
      this.quad(at, z, x, y);
    }
  }

  private block(a: number, b: number, c: number): void {
    const { field, list, cell, B, o } = this, half = (cell * B) / 2, r = half * Math.sqrt(3) + OUT * cell;
    const x = o[0] + a * B * cell + half, y = o[1] + b * B * cell + half, z = o[2] + c * B * cell + half;
    // The masses by their bounding balls, then by their distances: long ones have large balls. A vertex may be read a little outside its cell.
    const n = field.sift(list, field.cull(x, y, z, r + FILLET, list), x, y, z, r, list);
    if (n === 0) return;
    // The middle tells whether the surface can come near. If not, its side is all that matters.
    const middle = this.read(list, n, x, y, z);
    if (Math.abs(middle) >= this.clear) {
      if (middle < 0) this.fill(a * B, b * B, c * B, B, middle);
      return;
    }
    const whole = this.hold(list, n), side = B / 2;
    for (let g = 0; g < side * side * side; g += 1) this.eight(a * B + 2 * (g % side), b * B + 2 * (Math.floor(g / side) % side), c * B + 2 * Math.floor(g / (side * side)), whole, n);
  }

  /** Eight cells of a block, whose masses are the `n` of `list`. */
  private eight(u: number, v: number, w: number, whole: number, n: number): void {
    // Only the group's middle is odd on all three axes. Read it once and keep each joined mass's distance for sift.
    const { cell, o, list, few, distances } = this;
    const x = o[0] + (u + 1) * cell, y = o[1] + (v + 1) * cell, z = o[2] + (w + 1) * cell;
    const at = ((w + 1) * this.ny + v + 1) * this.nx + u + 1;
    const d = this.read(list, n, x, y, z, distances);
    this.value[at] = d;
    this.exact[at] = 1;
    if (Math.abs(d) >= this.around) {
      // The surface is not likely to pass here, but where the field is steep a neighbour's corners may show that it does.
      this.busy.push(u, v, w, whole, n);
      if (d < 0) this.fill(u, v, w, 2, d);
      return;
    }
    const m = this.field.sift(list, n, x, y, z, (Math.sqrt(3) + OUT) * cell, few, distances);
    this.near.push(this.busy.length);
    this.busy.push(u, v, w, this.hold(few, m), m);
    for (let r = 0; r < 8; r += 1) this.point(few, m, u + 2 * (r & 1), v + (r & 2), w + ((r & 4) >> 1));
  }

  private read(from: Int32Array, n: number, x: number, y: number, z: number, distances?: Float64Array): number {
    const d = this.field.evalList(from, n, x, y, z, distances);
    return this.clip === null ? d : Math.max(d, this.clip(x, y, z));
  }

  private point(from: Int32Array, n: number, u: number, v: number, w: number): number {
    const { cell, o, value, exact } = this, at = (w * this.ny + v) * this.nx + u;
    if (exact[at] === 1) return value[at] ?? 1;
    const d = this.read(from, n, o[0] + u * cell, o[1] + v * cell, o[2] + w * cell);
    value[at] = d;
    exact[at] = 1;
    return d;
  }

  private hold(from: Int32Array, n: number): number {
    for (let q = 0; q < n; q += 1) this.masses.push(from[q] ?? 0);
    return this.masses.length - n;
  }

  private recall(into: Int32Array, first: number, n: number): void {
    for (let q = 0; q < n; q += 1) into[q] = this.masses[first + q] ?? 0;
  }

  private fill(u: number, v: number, w: number, size: number, d: number): void {
    for (let r = 0; r < (size + 1) * (size + 1); r += 1) this.row(((w + Math.floor(r / (size + 1))) * this.ny + v + (r % (size + 1))) * this.nx + u, size, d);
  }

  private row(first: number, size: number, d: number): void {
    const { value, exact } = this;
    for (let at = first; at <= first + size; at += 1) if (exact[at] === 0) value[at] = d;
  }

  /** The points between lie halfway between two that are read by now. In a far form, where either of those is well off the surface, their mean will do. */
  private between(q: number): void {
    const { busy, few } = this, u = busy[q] ?? 0, v = busy[q + 1] ?? 0, w = busy[q + 2] ?? 0, m = busy[q + 4] ?? 0;
    this.recall(few, busy[q + 3] ?? 0, m);
    for (let e = 0; e < BETWEEN.length; e += 4) this.halfway(m, u + (BETWEEN[e] ?? 0), v + (BETWEEN[e + 1] ?? 0), w + (BETWEEN[e + 2] ?? 0), BETWEEN[e + 3] ?? 0);
  }

  private halfway(m: number, u: number, v: number, w: number, axis: number): void {
    const { value, exact, nx, ny } = this, at = (w * ny + v) * nx + u, by = axis === 0 ? 1 : axis === 1 ? nx : nx * ny;
    if (exact[at] === 1) return;
    if (this.coarse && exact[at - by] === 1 && exact[at + by] === 1) {
      const a = value[at - by] ?? 1, b = value[at + by] ?? 1, sure = SURE * this.cell;
      if (Math.abs(a) > sure || Math.abs(b) > sure) {
        value[at] = (a + b) / 2;
        return;
      }
    }
    this.point(this.few, m, u, v, w);
  }

  private group(q: number): void {
    const { busy, to } = this, u = busy[q] ?? 0, v = busy[q + 1] ?? 0, w = busy[q + 2] ?? 0, n = busy[q + 4] ?? 0;
    const base = (w * this.ny + v) * this.nx + u;
    let read = false;
    for (let own = 0; own < 8; own += 1) {
      const at = base + (to[own] ?? 0), inside = this.corners(at);
      if (inside === 0 || inside === 8) continue;
      if (!read) this.recall(this.list, busy[q + 3] ?? 0, n);
      read = true;
      this.vertex(at, u + (own & 1), v + ((own >> 1) & 1), w + (own >> 2), n);
    }
  }

  /** Reads a cell's corners, and tells how many lie inside. */
  private corners(at: number): number {
    const { value, to, corner } = this;
    let inside = 0;
    for (let v = 0; v < 8; v += 1) {
      const d = value[at + (to[v] ?? 0)] ?? 1;
      corner[v] = d;
      if (d < 0) inside += 1;
    }
    return inside;
  }

  /** Puts the vertex in the middle of where the surface crosses the cell's edges. */
  private crossing(i: number, j: number, k: number): void {
    const { corner, cell, o } = this;
    let x = 0, y = 0, z = 0, crossings = 0;
    for (let e = 0; e < 12; e += 1) {
      const u = EDGE_FROM[e] ?? 0, du = corner[u] ?? 0, dv = corner[EDGE_TO[e] ?? 0] ?? 0;
      if (du < 0 === dv < 0) continue;
      const t = du / (du - dv);
      x += e < 4 ? t : u & 1;
      y += e >= 4 && e < 8 ? t : (u >> 1) & 1;
      z += e >= 8 ? t : u >> 2;
      crossings += 1;
    }
    this.x = o[0] + (i + x / crossings) * cell;
    this.y = o[1] + (j + y / crossings) * cell;
    this.z = o[2] + (k + z / crossings) * cell;
  }

  private vertex(at: number, i: number, j: number, k: number, n: number): void {
    const { cell, coarse, clip, into } = this;
    this.crossing(i, j, k);
    // On the cut face the slope is the cut's, anywhere else the figure's alone, so that the seam does not show.
    const off = clip === null ? -Infinity : clip(this.x, this.y, this.z);
    const cut = off > -1.5 * cell && off > (coarse ? 0.5 * cell : this.field.evalList(this.list, n, this.x, this.y, this.z)) ? clip : null;
    // A vertex goes onto the surface by its corners' slope, which is good enough a normal for a coarse form. A fine one's slope is read again there.
    if (!coarse || cut === null) {
      const l = this.cornersSlope();
      this.onto(this.look(cut, n, this.x, this.y, this.z), l, i, j, k);
    }
    if (!coarse || cut !== null) {
      this.four(cut, n);
      const l = Math.sqrt(this.hx * this.hx + this.hy * this.hy + this.hz * this.hz), flat = l < 1e-12;
      this.gx = flat ? 0 : this.hx / l;
      this.gy = flat ? 1 : this.hy / l;
      this.gz = flat ? 0 : this.hz / l;
      if (coarse) this.onto(this.mean, l / (1.6 * cell), i, j, k);
    }
    if (clip !== null) this.sink(clip(this.x, this.y, this.z), cut !== null, n);
    this.vertexOf[at] = into.p.length / 3;
    this.cells.push(at);
    into.p.push(stored(this.x, PLACE), stored(this.y, PLACE), stored(this.z, PLACE));
    into.n.push(stored(this.gx, SLOPE), stored(this.gy, SLOPE), stored(this.gz, SLOPE));
  }

  private look(cut: Clip | null, n: number, x: number, y: number, z: number): number {
    return cut === null ? this.field.evalList(this.list, n, x, y, z) : cut(x, y, z);
  }

  /** Reads the field, or the cut, at four corners round the vertex. */
  private four(cut: Clip | null, n: number): void {
    const { x, y, z } = this, eps = 0.4 * this.cell;
    const a = this.look(cut, n, x + eps, y - eps, z - eps), b = this.look(cut, n, x - eps, y - eps, z + eps);
    const c = this.look(cut, n, x - eps, y + eps, z - eps), d = this.look(cut, n, x + eps, y + eps, z + eps);
    this.hx = a - b - c + d;
    this.hy = -a - b + c + d;
    this.hz = -a + b - c + d;
    this.mean = (a + b + c + d) / 4;
  }

  /** The slope that the cell's corners give, and how steep it is, a metre. */
  private cornersSlope(): number {
    const { corner, cell } = this;
    const a = corner[0] ?? 0, b = corner[1] ?? 0, c = corner[2] ?? 0, d = corner[3] ?? 0, e = corner[4] ?? 0, f = corner[5] ?? 0, g = corner[6] ?? 0, h = corner[7] ?? 0;
    const x = (b - a + d - c + f - e + h - g) / (4 * cell), y = (c - a + d - b + g - e + h - f) / (4 * cell), z = (e - a + f - b + g - c + h - d) / (4 * cell);
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    this.gx = x / l;
    this.gy = y / l;
    this.gz = z / l;
    return l;
  }

  /** Moves the vertex by the field's value there, along a slope `l` a metre; within its cell, so that neighbours never cross. */
  private onto(d: number, l: number, i: number, j: number, k: number): void {
    const { cell, o } = this, by = held(d / Math.max(0.5, l), 0, 0.5 * cell), room = 0.49 * cell;
    this.x = held(this.x - this.gx * by, o[0] + (i + 0.5) * cell, room);
    this.y = held(this.y - this.gy * by, o[1] + (j + 0.5) * cell, room);
    this.z = held(this.z - this.gz * by, o[2] + (k + 0.5) * cell, room);
  }

  /** Lets the vertex down under the neighbour's skin, `off` from the piece's rim. */
  private sink(off: number, cut: boolean, n: number): void {
    const { seam } = this, rise = Math.max(0, 1 + off / (0.95 * OVERLAP * seam)), under = SINK * seam * rise * rise * rise;
    let short = under, x = this.gx, y = this.gy, z = this.gz;
    // The edge of the cut face goes down with the skin round it, along the skin's slope: on its own it would show as a dark tooth.
    if (cut) {
      short = this.look(null, n, this.x, this.y, this.z) + under;
      if (short > 0) {
        this.four(null, n);
        x = this.hx;
        y = this.hy;
        z = this.hz;
        short /= Math.sqrt(x * x + y * y + z * z) || 1;
      }
    }
    if (short <= 0) return;
    this.x -= x * short;
    this.y -= y * short;
    this.z -= z * short;
  }

  /** The quad round a lattice edge that runs `along` one axis, if the surface crosses it; `u` and `v` are steps along the other two. */
  private quad(at: number, along: number, u: number, v: number): void {
    const { value, vertexOf, into: { i } } = this, inner = (value[at] ?? 1) < 0;
    if (inner === (value[at + along] ?? 1) < 0) return;
    const a = vertexOf[at] ?? -1, b = vertexOf[at - u] ?? -1, c = vertexOf[at - u - v] ?? -1, d = vertexOf[at - v] ?? -1;
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    const f = inner ? b : d, h = inner ? d : b;
    if (this.apart(a, c) <= this.apart(f, h)) i.push(a, f, c, a, c, h);
    else i.push(a, f, h, f, c, h);
  }

  private apart(u: number, v: number): number {
    const { p } = this.into, x = (p[3 * u] ?? 0) - (p[3 * v] ?? 0), y = (p[3 * u + 1] ?? 0) - (p[3 * v + 1] ?? 0), z = (p[3 * u + 2] ?? 0) - (p[3 * v + 2] ?? 0);
    return x * x + y * y + z * z;
  }
}

/**
 * The whole solid at `cell` metres a cell, and finer where a focus says so. Foci must not touch each other. `steep` is how much faster than a true distance the field
 * may change: a little for a nude, more where hems and manes cut into a mass; too little leaves holes, too much costs time.
 */
export function net(field: Field, { low, high }: Extent, cell: number, foci: readonly Focus[], steep: number, coarse: boolean): Shell {
  const seam = Math.max(cell, LEAST);
  const into = { p: [] as number[], n: [] as number[], i: [] as number[] };
  new Piece(field, low, high, cell, seam, steep, coarse, foci.length === 0 ? null : (x, y, z) => {
    let d = -1;
    for (const f of foci) d = Math.max(d, -OVERLAP * seam - outside(f, x, y, z));
    return d;
  }, into).net();
  for (const f of foci) {
    const at = (s: number): V3 => [0, 1, 2].map((k) => (s < 0 ? Math.max : Math.min)((f.c[k] ?? 0) + s * f.r, (s < 0 ? low : high)[k] ?? 0)) as unknown as V3;
    new Piece(field, at(-1), at(1), cell / f.fine, seam, steep, coarse, (x, y, z) => outside(f, x, y, z), into).net();
  }
  return { position: Float32Array.from(into.p), normal: Float32Array.from(into.n), index: Uint32Array.from(into.i) };
}
