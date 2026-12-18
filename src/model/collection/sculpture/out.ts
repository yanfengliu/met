/**
 * Out: one sculpture's triangles as they are built. Each vertex remembers its role (marble, gilt bronze, the base's stone), a shade (the occlusion
 * the page's shadowless interior light cannot give: under a chin, between legs, in a fold) and how strongly its role's surface effect shows there.
 * `finish` gives the one mesh the sculpture is drawn from, as arrays: positions, normals, its colour (linear RGB: the role's colour times the shade)
 * and its finish (roughness and metalness), with each named part's bounds and the triangle counts as data. Like all of this kit it imports no
 * three.js, so a form's builder can run it in the page's workers (src/build/forms.ts).
 */
import { linearOfHex } from './vec.js';
import type { V3 } from './vec.js';

/** Surface effect families a role may name, and its strength (`Role`): data for a material to come; the finish carries roughness and metalness alone. */
export const EFFECT = { none: 0, vein: 2, speckle: 3, patina: 4, gilt: 5, grain: 6 } as const;

export interface Role {
  /** sRGB '#rrggbb'. */
  readonly colour: string;
  readonly roughness: number;
  readonly metalness: number;
  /** The surface effect and its strength, 0..1. */
  readonly effect?: number;
  readonly amount?: number;
  /** How much of the baked shade the role takes (1 by default; a dark bronze shows less). */
  readonly shading?: number;
}
export type Palette = Readonly<Record<string, Role>>;

export interface Built {
  /** The one mesh: positions and normals (three floats a vertex) and its triangles. */
  readonly mesh: { readonly position: Float32Array; readonly normal: Float32Array; readonly index: Uint32Array };
  /** Linear red, green and blue, three floats a vertex; roughness and metalness, two. */
  readonly colour: Float32Array;
  readonly finish: Float32Array;
  /** Each named part's bounds, in the geometry's frame. */
  readonly parts: Readonly<Record<string, { readonly min: V3; readonly max: V3 }>>;
  /** Triangles by role, by named part ('other' for those in none), and in all. */
  readonly triangles: Readonly<Record<string, number>>;
  readonly partTriangles: Readonly<Record<string, number>>;
  /** Each named part's vertices: ranges [from, to) of the geometry's vertices. */
  readonly partRanges: Readonly<Record<string, readonly (readonly [number, number])[]>>;
  readonly total: number;
  /** Field evaluations the build took and its phases' milliseconds, for the timing report. */
  readonly evals: number;
  readonly phases: Readonly<Record<string, number>>;
}

export class Out {
  /**
   * Positions and unit normals, three a vertex, each held as the form stores it, rounded to float32 as it is added or moved. Every test made on
   * them, a quad's shorter diagonal here and a wrap's dropped triangles (./wrap.ts), reads what is stored: an engine that rounds `Math.sin` and its
   * kin otherwise in the last place of a float64, as Chrome's V8 does Node's, then splits and drops alike (review 2 of work unit 35, F0).
   */
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly shade: number[] = [];
  readonly amount: number[] = [];
  readonly roleOf: number[] = [];
  readonly idx: number[] = [];
  private readonly roles: string[] = [];
  private readonly ranges = new Map<string, [number, number][]>();
  private current = 0;
  /** The far form: coarse grids and none of the small things. */
  readonly far: boolean;
  /** Scales every grid's density: 1 for a life-size figure seen from 1.5 m, less for a statuette. */
  readonly detail: number;
  evals = 0;
  readonly phases: Record<string, number> = {};

  constructor(role: string, far = false, detail = 1) {
    this.current = this.roleIndex(role);
    this.far = far;
    this.detail = detail;
  }

  get vertexCount(): number {
    return this.pos.length / 3;
  }

  get triangleCount(): number {
    return this.idx.length / 3;
  }

  private roleIndex(name: string): number {
    const found = this.roles.indexOf(name);
    if (found >= 0) return found;
    this.roles.push(name);
    return this.roles.length - 1;
  }

  /** Runs `build` with `role` as the current role. */
  as(role: string, build: () => void): this {
    const before = this.current;
    this.current = this.roleIndex(role);
    build();
    this.current = before;
    return this;
  }

  /** Runs `build` and records the vertices it adds as part `name` (a name may be used several times). */
  part(name: string, build: () => void): this {
    const from = this.vertexCount;
    build();
    const list = this.ranges.get(name) ?? [];
    list.push([from, this.vertexCount]);
    this.ranges.set(name, list);
    return this;
  }

  /** Times `build` under `name` in the phase report. */
  time(name: string, build: () => void): void {
    const t = performance.now();
    build();
    this.phases[name] = (this.phases[name] ?? 0) + performance.now() - t;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, shade = 1, amount = 1): number {
    const l = Math.hypot(nx, ny, nz);
    if (l > 1e-12) this.nor.push(Math.fround(nx / l), Math.fround(ny / l), Math.fround(nz / l));
    else this.nor.push(0, 1, 0);
    this.pos.push(Math.fround(x), Math.fround(y), Math.fround(z));
    this.shade.push(shade);
    this.amount.push(amount);
    this.roleOf.push(this.current);
    return this.vertexCount - 1;
  }

  tri(a: number, b: number, c: number): void {
    this.idx.push(a, b, c);
  }

  /** Quad a-b-c-d, counter-clockwise from the front, split along its shorter diagonal; triangles without area are left out. */
  quad(a: number, b: number, c: number, d: number): void {
    const p = this.pos;
    const d2 = (i: number, j: number): number => {
      const x = (p[i * 3] ?? 0) - (p[j * 3] ?? 0);
      const y = (p[i * 3 + 1] ?? 0) - (p[j * 3 + 1] ?? 0);
      const z = (p[i * 3 + 2] ?? 0) - (p[j * 3 + 2] ?? 0);
      return x * x + y * y + z * z;
    };
    const eps = 1e-14;
    const put = (i: number, j: number, k: number): void => {
      if (d2(i, j) > eps && d2(j, k) > eps && d2(k, i) > eps) this.idx.push(i, j, k);
    };
    if (d2(b, d) < d2(a, c)) {
      put(a, b, d);
      put(b, c, d);
    } else {
      put(a, b, c);
      put(a, c, d);
    }
  }

  /**
   * A grid of points `at(i, j)` (i across, 0..nu−1; j along, 0..nv−1) as one smooth surface, its normals averaged from its faces; its front is the
   * side ∂i × ∂j points to, unless `flip`. `wrap` joins the last column to the first. Returns the index of the first vertex.
   */
  grid(nu: number, nv: number, at: (i: number, j: number) => V3, o: { wrap?: boolean; flip?: boolean; shade?: (i: number, j: number) => number } = {}): number {
    const first = this.vertexCount;
    const pts: V3[] = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) pts.push(at(i, j));
    const sums = new Float64Array(nu * nv * 3);
    const wrap = o.wrap === true;
    const cells = wrap ? nu : nu - 1;
    const key = (i: number, j: number): number => j * nu + (i % nu);
    const face = (ka: number, kb: number, kc: number): void => {
      const a = pts[ka] ?? [0, 0, 0];
      const b = pts[kb] ?? a;
      const c = pts[kc] ?? a;
      const ux = b[0] - a[0];
      const uy = b[1] - a[1];
      const uz = b[2] - a[2];
      const vx = c[0] - a[0];
      const vy = c[1] - a[1];
      const vz = c[2] - a[2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      for (const k of [ka, kb, kc]) {
        sums[k * 3] = (sums[k * 3] ?? 0) + nx;
        sums[k * 3 + 1] = (sums[k * 3 + 1] ?? 0) + ny;
        sums[k * 3 + 2] = (sums[k * 3 + 2] ?? 0) + nz;
      }
    };
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        face(key(i, j), key(i + 1, j), key(i + 1, j + 1));
        face(key(i, j), key(i + 1, j + 1), key(i, j + 1));
      }
    }
    const s = o.flip === true ? -1 : 1;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const k = key(i, j);
        const p = pts[k] ?? [0, 0, 0];
        this.vertex(p[0], p[1], p[2], s * (sums[k * 3] ?? 0), s * (sums[k * 3 + 1] ?? 0), s * (sums[k * 3 + 2] ?? 0), o.shade?.(i, j) ?? 1);
      }
    }
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        const [a, b, c, d] = [first + key(i, j), first + key(i + 1, j), first + key(i + 1, j + 1), first + key(i, j + 1)];
        if (s > 0) this.quad(a, b, c, d);
        else this.quad(a, d, c, b);
      }
    }
    return first;
  }

  /** A flat convex polygon, counter-clockwise from its front, with one normal. */
  polygon(points: readonly V3[], shade = 1): void {
    if (points.length < 3) return;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let i = 0; i < points.length; i++) {
      const a = points[i] ?? [0, 0, 0];
      const b = points[(i + 1) % points.length] ?? a;
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const ids = points.map((p) => this.vertex(p[0], p[1], p[2], nx, ny, nz, shade));
    for (let i = 1; i < ids.length - 1; i++) this.tri(ids[0] ?? 0, ids[i] ?? 0, ids[i + 1] ?? 0);
  }

  /** Transforms the vertices added since `from` by a rotation (columns `m`) about the origin and then a translation. */
  transform(from: number, m: readonly [V3, V3, V3], t: V3): void {
    for (let k = from; k < this.vertexCount; k++) {
      for (const a of [this.pos, this.nor]) {
        const x = a[k * 3] ?? 0;
        const y = a[k * 3 + 1] ?? 0;
        const z = a[k * 3 + 2] ?? 0;
        const move: V3 = a === this.pos ? t : [0, 0, 0];
        a[k * 3] = Math.fround(m[0][0] * x + m[1][0] * y + m[2][0] * z + move[0]);
        a[k * 3 + 1] = Math.fround(m[0][1] * x + m[1][1] * y + m[2][1] * z + move[1]);
        a[k * 3 + 2] = Math.fround(m[0][2] * x + m[1][2] * y + m[2][2] * z + move[2]);
      }
    }
  }

  /** The one geometry of the sculpture, coloured and finished by `palette`, with its parts' bounds and its triangle counts. */
  finish(palette: Palette): Built {
    const count = this.vertexCount;
    const colour = new Float32Array(count * 3);
    const finish = new Float32Array(count * 2);
    const table = this.roles.map((name) => {
      const f = palette[name];
      if (f === undefined) throw new Error(`Out.finish: the palette has no role "${name}"; it has ${Object.keys(palette).join(', ')}.`);
      const [r, g, b] = linearOfHex(f.colour);
      return { r, g, b, roughness: f.roughness, metalness: f.metalness, shading: f.shading ?? 1 };
    });
    for (let k = 0; k < count; k++) {
      const f = table[this.roleOf[k] ?? 0];
      if (f === undefined) continue;
      const shade = 1 - (1 - (this.shade[k] ?? 1)) * f.shading;
      colour[k * 3] = f.r * shade;
      colour[k * 3 + 1] = f.g * shade;
      colour[k * 3 + 2] = f.b * shade;
      finish[k * 2] = f.roughness;
      finish[k * 2 + 1] = f.metalness;
    }
    const position = new Float32Array(this.pos);
    const parts: Record<string, { min: V3; max: V3 }> = {};
    for (const [name, list] of this.ranges) {
      const min: [number, number, number] = [Infinity, Infinity, Infinity];
      const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
      for (const [from, to] of list) {
        for (let k = from; k < to; k++) {
          for (let i = 0; i < 3; i++) {
            const c = position[k * 3 + i] ?? 0;
            min[i] = Math.min(min[i] ?? c, c);
            max[i] = Math.max(max[i] ?? c, c);
          }
        }
      }
      if (min[0] <= max[0]) parts[name] = { min, max };
    }
    const triangles: Record<string, number> = {};
    for (let t = 0; t < this.idx.length; t += 3) {
      const name = this.roles[this.roleOf[this.idx[t] ?? 0] ?? 0] ?? '?';
      triangles[name] = (triangles[name] ?? 0) + 1;
    }
    const owner = new Int32Array(count).fill(-1);
    const names = [...this.ranges.keys()];
    names.forEach((name, n) => {
      for (const [from, to] of this.ranges.get(name) ?? []) owner.fill(n, from, to);
    });
    const partTriangles: Record<string, number> = {};
    for (let t = 0; t < this.idx.length; t += 3) {
      const name = names[owner[this.idx[t] ?? 0] ?? -1] ?? 'other';
      partTriangles[name] = (partTriangles[name] ?? 0) + 1;
    }
    return {
      mesh: { position, normal: new Float32Array(this.nor), index: new Uint32Array(this.idx) },
      colour,
      finish,
      parts,
      triangles,
      partTriangles,
      partRanges: Object.fromEntries(this.ranges),
      total: this.idx.length / 3,
      evals: this.evals,
      phases: this.phases,
    };
  }
}

/** A grid's count: `n` scaled by the build's detail, or `far` on the far form. */
export function density(out: Out, n: number, far: number): number {
  return out.far ? far : Math.max(far, Math.round(n * out.detail));
}
