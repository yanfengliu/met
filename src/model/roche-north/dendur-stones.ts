/**
 * Worn stones for the Temple of Dendur, its gate and the granite they stand on (docs/research/dendur.md, The ruin).
 * Every stone is one closed loft laid to its own measured joints. Its arrises are rubbed round, chips break them, and its face stands a few millimetres
 * off its neighbours', so a course reads by light. All the stones of a monument go into one geometry, which draws as one mesh.
 * What the surface has to know travels with the points: `color` is the stone's own reflectance (linear); `uv.x` its kind of face (FACE) plus how deep the
 * point lies in a joint, from 0 on the face to JOINT at its foot; `uv.y` a whole number of the stone's own, which shifts its grain, plus how far the point lies
 * from the stone's joint (EDGE), so that the shader can draw a joint that is finer than a pixel (./dendur-surface.ts).
 * No three.js here nor in what lays the stones: ./dendur-laid.ts makes the geometry.
 */
import { seeded } from '../site/random.js';
import { JOINT, seeing, worn, type Edge, type Place, type Point } from './dendur-outline.js';

export type Colour = readonly [number, number, number];
export type Spot = readonly [x: number, y: number, z: number];

/** What a stone's face is, as the shader dresses it: carved in relief, dressed with a pick, broken, a plain modern fill, or a cavetto's ribs. */
export const FACE = { carved: 0, picked: 1, broken: 2, fill: 3, ribbed: 4 } as const;
/** On granite the last kind is a plain face of many stones, whose joints the shader draws: `uv.x` then tells their mean length, from `least` over `span` metres. */
export const PITCH = { least: 0.5, span: 2.5 } as const;
/** How `uv.y` holds the metres to the nearest joint of the face: `at` and `per` metre over the stone's number, up to `most`, which also says there is none. */
export const EDGE = { at: 0.25, per: 0.5, most: 1.4, stones: 512 } as const;
export const marked = (grain: number, edge: number): number => Math.floor(grain * EDGE.stones) + EDGE.at + EDGE.per * Math.min(EDGE.most, edge);

/**
 * The plane a wall's face lies in: `place` gives the point `a` along the wall, `y` up and `depth` behind the face. `mirror` where `a` runs to the left of
 * someone looking at the face.
 */
export interface Plane {
  readonly mirror?: boolean;
  readonly place: (a: number, y: number, depth: number) => Spot;
}

export interface Look {
  readonly tint: Colour;
  readonly face?: number;
  /** Stones with one grain share a seed. */
  readonly grain?: number;
  /** How bright its sides are beside its face: a rough side holds shade of its own that a honed top does not. As bright if left out. */
  readonly sides?: number;
}

export interface Block extends Look {
  readonly depth: number;
  /** What each edge is, from corner k to corner k + 1; all joints if left out. */
  readonly edges?: readonly Edge[];
  /** Metres the face stands proud of the wall's plane, or behind it. */
  readonly out?: number;
  /** Mean radius of the worn arris, metres: one centimetre if left out. */
  readonly wear?: number;
  /** Metres the middle of the face swells, on a stone left undressed. */
  readonly boss?: number;
  /** Metres the face goes in and out, where it is broken. */
  readonly rough?: number;
  /** Nothing sees the stone's back: its arris is left square. */
  readonly hidden?: boolean;
  /** A stone seldom seen, or from far off: no chips and no points along its edges. */
  readonly simple?: boolean;
}

/**
 * Metres between stones, less than none: they reach a hair into one another, so that no eye at the height of a joint looks through the wall. A joint is closed, its shade is
 * the worn arris's.
 */
export const GAP = -0.0006;

/** A section across a run of stone: the point (out of the wall, up), counter-clockwise with `out` to the right. */
export interface Section {
  readonly a: number;
  readonly shape: readonly Point[];
}

/** How a loft lies among its neighbours: the middles of its first and last caps, how far the first is from the joint on each point's side, which way the face looks, and whether its back shows. */
interface Among {
  readonly caps: readonly [first: Spot, last: Spot];
  readonly middle: readonly number[];
  readonly outward: Spot;
  readonly back: boolean;
}

/** A back nobody sees: the outline's corners, the edge each point of the last ring lies on, and which edges are joints. */
interface Back {
  readonly corners: readonly Spot[];
  readonly side: readonly number[];
  readonly joint: readonly boolean[];
}

export class Stones {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly mark: number[] = [];
  private readonly colour: number[] = [];
  private readonly index: number[] = [];
  /** The loft at hand, ring after ring: its points and their summed normals (x, y, z), then how deep each lies in a joint, how freshly it broke and how far its joint is. */
  private points = new Float64Array(3072);
  private sums = new Float64Array(3072);
  private deep = new Float64Array(1024);
  private broke = new Float64Array(1024);
  private far = new Float64Array(1024);

  private room(count: number): void {
    if (count <= this.deep.length) return;
    this.points = new Float64Array(6 * count);
    this.sums = new Float64Array(6 * count);
    this.deep = new Float64Array(2 * count);
    this.broke = new Float64Array(2 * count);
    this.far = new Float64Array(2 * count);
  }

  /** One face of the loft at hand, counted into its three points' normals by its area. A face with no area is left out, which it tells. */
  private face(base: number, a: number, b: number, c: number): boolean {
    const p = this.points, s = this.sums;
    const i = 3 * a, j = 3 * b, k = 3 * c;
    const ax = p[i] ?? 0, ay = p[i + 1] ?? 0, az = p[i + 2] ?? 0;
    const ux = (p[j] ?? 0) - ax, uy = (p[j + 1] ?? 0) - ay, uz = (p[j + 2] ?? 0) - az;
    const vx = (p[k] ?? 0) - ax, vy = (p[k + 1] ?? 0) - ay, vz = (p[k + 2] ?? 0) - az;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-20) return false;
    this.index.push(base + a, base + b, base + c);
    s[i] = (s[i] ?? 0) + x; s[i + 1] = (s[i + 1] ?? 0) + y; s[i + 2] = (s[i + 2] ?? 0) + z;
    s[j] = (s[j] ?? 0) + x; s[j + 1] = (s[j + 1] ?? 0) + y; s[j + 2] = (s[j + 2] ?? 0) + z;
    s[k] = (s[k] ?? 0) + x; s[k + 1] = (s[k + 1] ?? 0) + y; s[k + 2] = (s[k + 2] ?? 0) + z;
    return true;
  }

  private set(p: number, spot: Spot): void {
    this.points[3 * p] = spot[0];
    this.points[3 * p + 1] = spot[1];
    this.points[3 * p + 2] = spot[2];
  }

  /** Point `to` of the loft at hand: the middle of the `n` from point `from` on. */
  private centre(to: number, from: number, n: number): void {
    const p = this.points;
    let x = 0, y = 0, z = 0;
    for (let i = 3 * from; i < 3 * (from + n); i += 3) {
      x += p[i] ?? 0;
      y += p[i + 1] ?? 0;
      z += p[i + 2] ?? 0;
    }
    p[3 * to] = x / n;
    p[3 * to + 1] = y / n;
    p[3 * to + 2] = z / n;
  }

  /** Point `p` of the loft at hand goes into the geometry, its normal leaning by `lean` of itself the way the face looks. */
  private send(p: number, lean: number, outward: Spot | undefined, red: number, green: number, blue: number, kind: number, mark: number): void {
    const { points, sums } = this;
    const i = 3 * p;
    let x = sums[i] ?? 0, y = sums[i + 1] ?? 0, z = sums[i + 2] ?? 0;
    if (lean !== 0 && outward) {
      const by = lean * Math.sqrt(x * x + y * y + z * z);
      x += by * outward[0];
      y += by * outward[1];
      z += by * outward[2];
    }
    this.point(points[i] ?? 0, points[i + 1] ?? 0, points[i + 2] ?? 0, x, y, z, red, green, blue, kind, mark);
  }

  /**
   * Closes the loft at hand, `rows` rings of `n` points. Seen from before the first ring, each ring runs counter-clockwise (clockwise if `mirror`). Normals average the
   * faces round a point by their area, so a wide face stays flat and a narrow bevel between two rounds the arris. Under its skin the stone is paler and more yellow, so
   * points on a fresh break are. The first `faces` rings lie on the stone's face, the others on its arris and its sides. The first cap's middle is a point of its own
   * for each side whose joint lies at another distance. Down in a joint the normals lean outward, as the face looks, so that the shader can tell which way that is; if
   * the stone's back shows too, as a pier's stones do in the doorway, those of its arris lean the other way.
   */
  private close(n: number, rows: number, look: Look, mirror: boolean, faces = 1, among?: Among, back?: Back): void {
    const count = n * rows, end = count - n, first = count, last = count + 1;
    const { deep, broke, far, index } = this;
    const corners = back?.corners.length ?? 0;
    this.sums.fill(0, 0, 3 * (count + 2 + 3 * corners));
    if (among) {
      this.set(first, among.caps[0]);
      this.set(last, among.caps[1]);
    } else {
      this.centre(first, 0, n);
      this.centre(last, end, n);
    }
    const base = this.count;
    /** Where in the index each face of the first cap names the cap's middle, and the side it looks to, by turns. */
    const fan: number[] = [];
    for (let i = 0; i < n; i++) {
      const next = i + 1 === n ? 0 : i + 1;
      const cap = index.length;
      // Each quad between two rings, wound to face outward; the other way about in a mirrored plane.
      if ((mirror ? this.face(base, first, next, i) : this.face(base, first, i, next)) && among) fan.push(cap, i);
      if (!back) {
        if (mirror) this.face(base, last, end + i, end + next);
        else this.face(base, last, end + next, end + i);
      }
      for (let a = i, b = next; a < end; a += n, b += n) {
        if (mirror) {
          this.face(base, a, b, a + n);
          this.face(base, b, b + n, a + n);
        } else {
          this.face(base, a, a + n, b);
          this.face(base, b, a + n, b + n);
        }
      }
    }
    if (back) this.shut(base, n, end, last, back, mirror);
    const kind = look.face ?? FACE.carved;
    const stone = marked(look.grain ?? 0, 0);
    const sides = look.sides ?? 1;
    const [red, green, blue] = look.tint;
    for (let j = 0, p = 0; j < rows; j++) {
      // The arris goes over from the face's tone to the sides'.
      const s = sides + (1 - sides) * Math.max(0, 1 - 0.7 * Math.max(0, j + 1 - faces));
      const lean = among === undefined || j < faces ? 0 : among.back && j === rows - 2 ? -1.3 : 1.3;
      for (let i = 0; i < n; i++, p++) {
        const e = far[p] ?? 0, f = broke[p] ?? 0;
        this.send(p, e < 0 ? lean : 0, among?.outward, red * s * (1 + 0.3 * f), green * s * (1 + 0.2 * f), blue * s * (1 + 0.02 * f), kind + (deep[p] ?? 0), stone + EDGE.per * Math.min(EDGE.most, e));
      }
    }
    const none = stone + EDGE.per * EDGE.most;
    this.send(first, 0, undefined, red, green, blue, kind + (deep[0] ?? 0), among ? stone + EDGE.per * Math.min(EDGE.most, among.middle[0] ?? EDGE.most) : none);
    const [r, g, u] = [red * sides, green * sides, blue * sides];
    this.send(last, 0, undefined, r, g, u, kind + (back ? JOINT : deep[end] ?? 0), among?.back === true ? stone + EDGE.per * Math.min(EDGE.most, ...among.middle) : none);
    for (let k = 0; k < 2 * corners; k++) {
      const joint = back?.joint[k >> 1] === true;
      this.send(last + 1 + k, joint ? 1.3 : 0, among?.outward, r, g, u, kind + (joint ? JOINT : 0), joint ? stone - EDGE.per * 0.012 : none);
    }
    for (let k = 0; k < corners; k++) this.send(last + 1 + 2 * corners + k, 0, undefined, r, g, u, kind + JOINT, none);
    if (!among) return;
    // The first cap's middle once more for each side whose joint is not as far from it as the one before.
    let own = base + first;
    let held = among.middle[0] ?? 0;
    for (let at = 0; at < fan.length; at += 2) {
      const away = among.middle[fan[at + 1] ?? 0] ?? 0;
      if (away !== held) {
        held = away;
        own = this.count;
        this.send(first, 0, undefined, red, green, blue, kind + (deep[0] ?? 0), stone + EDGE.per * Math.min(EDGE.most, away));
      }
      index[fan[at] ?? 0] = own;
    }
  }

  /** The back of a stone that nobody sees: the last ring's points on each edge fan out to the two corners behind that edge, and the corners make the back. */
  private shut(base: number, n: number, end: number, last: number, back: Back, mirror: boolean): void {
    const m = back.corners.length;
    const face = (a: number, b: number, c: number): void => { if (mirror) this.face(base, a, c, b); else this.face(base, a, b, c); };
    const cap = last + 1 + 2 * m;
    back.corners.forEach((spot, k) => {
      this.set(last + 1 + 2 * k, spot);
      this.set(last + 2 + 2 * ((k + m - 1) % m), spot);
      this.set(cap + k, spot);
    });
    for (let k = 0, from = 0; k < m; k++) {
      let to = from;
      while (to + 1 < n && back.side[to + 1] === k) to++;
      const half = (from + to) >> 1;
      const [left, right] = [last + 1 + 2 * k, last + 2 + 2 * k];
      for (let i = from; i <= to; i++) {
        face(end + i, i < half ? left : right, end + (i + 1 === n ? 0 : i + 1));
        if (i === half) face(end + i, left, right);
      }
      face(last, cap + ((k + 1) % m), cap + k);
      from = to + 1;
    }
  }

  /** A closed solid through rings of equally many points, first to last; `depths` tells of each ring how deep it lies in a joint. */
  loft(rings: readonly (readonly Spot[])[], depths: readonly number[], look: Look, mirror = false): void {
    const n = rings[0]?.length ?? 0;
    this.room(n * rings.length + 2);
    let p = 0;
    rings.forEach((ring, j) => {
      const deep = depths[j] ?? 0;
      for (const spot of ring) {
        this.set(p, spot);
        this.deep[p] = deep;
        this.broke[p] = 0;
        this.far[p++] = EDGE.most;
      }
    });
    this.close(n, rings.length, look, mirror);
  }

  /** One stone: `outline` is its face in the wall's plane, corners counter-clockwise with `a` to the right. */
  block(plane: Plane, outline: readonly Point[], look: Block): void {
    const [a0, y0] = outline[0] ?? [0, 0];
    const seed = Math.round(Math.abs(a0) * 1009 + y0 * 9176 + look.depth * 353) + outline.length;
    let rand = seeded(seed);
    const { wear = 0.01, depth, boss = 0, rough = 0 } = look;
    const m = outline.length;
    const edge = (k: number): Edge => look.edges?.[(k + m) % m] ?? 'joint';
    /** Where the face's rim runs, and the back's: worn alike, but the back is never torn. */
    const rim = ({ a, y, ia, iy, round }: Place): Point => [a + ia * (GAP + round), y + iy * (GAP + round)];
    const behind = ({ a, y, ba, by, la, ly, ia, iy, round }: Place): Point => [la + a - ba + ia * (GAP + 0.9 * round), ly + y - by + iy * (GAP + 0.9 * round)];
    let along = worn(outline, wear, look.simple === true, edge, rand);
    let sees = seeing(along.map(rim));
    // On a narrow stone the bites can hide one another from every place on its face: it has lost less.
    for (let kept = 0.6; sees === undefined && kept > 0.01; kept *= 0.6) {
      rand = seeded(seed);
      along = worn(outline, wear, look.simple === true, edge, rand, kept);
      sees = seeing(along.map(rim));
    }
    const [ca, cy] = sees ?? [a0, y0];
    const n = along.length;
    const out = (look.out ?? 0) + 0.0035 * (rand() - 0.5) * (look.edges?.includes('seam') ? 0 : 2);
    // A torn edge is torn at the face; a hand behind it the side is as it was dressed.
    const tornAt = look.edges?.includes('torn') === true && depth > 0.3 ? 0.13 : 0;
    const hidden = look.hidden === true, uneven = boss !== 0 || rough !== 0;
    const lead = uneven ? 2 : 0;
    const rows = lead + 3 + (tornAt > 0 ? 1 : 0) + (hidden ? 0 : 2);
    this.room(n * rows + 2 + (hidden ? 3 * m : 0));
    const { deep, broke, far } = this;
    const put = (row: number, i: number, [a, y]: Point, back: number, d: number, f: number, e: number): void => {
      const p = row * n + i;
      this.set(p, plane.place(a, y, back));
      deep[p] = d;
      broke[p] = f;
      far[p] = e;
    };
    // How far each point lies from the joint on its side: none on the face's edge, a little past it on the arris, and more toward the middle.
    const middle = along.map((q) => (q.joint ? Math.max(0.02, (ca - q.a) * q.ia + (cy - q.y) * q.iy) : EDGE.most));
    along.forEach((q, i) => {
      const { ia, iy, round, deep: d, fresh, joint } = q;
      const wide = round > 0.012;
      const e = joint ? -Math.min(0.012, round) : EDGE.most;
      const side: Point = [q.la + ia * GAP, q.ly + iy * GAP];
      put(lead, i, rim(q), -out + rough * 0.5 * rand(), 0, fresh, joint ? 0 : EDGE.most);
      put(lead + 1, i, [q.ba + ia * (GAP + 0.3 * round), q.by + iy * (GAP + 0.3 * round)], 0.3 * round - out, d > 0 ? d * (wide ? 0.25 : 0.5) : 0, fresh, joint ? 0.6 * e : e);
      put(lead + 2, i, [q.ba + ia * GAP, q.by + iy * GAP], round - out, wide ? 0.6 * d : d, fresh, e);
      if (tornAt > 0) put(lead + 3, i, side, tornAt, d, 0, e);
      if (hidden) return;
      put(rows - 2, i, side, depth - 0.012, d, 0, e);
      put(rows - 1, i, behind(q), depth, 0, 0, joint ? 0 : EDGE.most);
    });
    let high = out;
    if (uneven) {
      // Two rings more toward the middle of the face: a stone left bossed swells quickly from its edge, a broken one goes in and out at every point.
      for (const [row, scale, rise] of [[1, 0.8, 0.75], [0, 0.42, 1]] as const) {
        high = 0;
        along.forEach((q, i) => {
          const s = scale * (0.92 + 0.16 * rand());
          const [a, y] = rim(q);
          const stands = out + boss * rise * (0.7 + 0.6 * rand()) - rough * (rand() - 0.5);
          put(row, i, [ca + (a - ca) * s, cy + (y - cy) * s], -stands, 0, 0, q.joint ? (1 - scale) * (middle[i] ?? 0) : EDGE.most);
          high += stands / n;
        });
      }
    }
    const [front, inner] = [plane.place(ca, cy, 0), plane.place(ca, cy, 1)];
    const outward: Spot = [front[0] - inner[0], front[1] - inner[1], front[2] - inner[2]];
    const [ba, by] = (hidden ? undefined : seeing(along.map(behind))) ?? [ca, cy];
    const caps = [plane.place(ca, cy, -high - boss * 0.15 - 0.002 * (rand() - 0.4)), plane.place(ba, by, depth)] as const;
    this.close(n, rows, { grain: seeded(seed + 7)(), ...look }, plane.mirror ?? false, uneven ? 3 : 1, { caps, middle, outward, back: !hidden }, hidden ? {
      corners: outline.map(([a, y]) => plane.place(a, y, depth)), side: along.map((q) => q.side), joint: outline.map((_, k) => edge(k) === 'joint'),
    } : undefined);
  }

  /** A moulded stone: its section carried along the wall from the first section to the last, `a` rising, its two ends worn like a block's arrises. */
  run(plane: Plane, sections: readonly Section[], look: Look & { readonly wear?: number; readonly ends?: readonly [Edge, Edge] }): void {
    const wear = look.wear ?? 0.01;
    const seed = Math.round(Math.abs(sections[0]?.a ?? 0) * 1009 + (sections[0]?.shape[0]?.[1] ?? 0) * 9176);
    const rings: Spot[][] = [];
    const depths: number[] = [];
    const add = ({ a, shape }: Section, shift: number, shrink: number, deep: number): void => {
      const n = shape.length;
      const c = shape.reduce(([x, y], p) => [x + p[0] / n, y + p[1] / n], [0, 0]);
      rings.push(shape.map(([out, y]) => {
        const [dx, dy] = [c[0] - out, c[1] - y];
        const s = Math.min(1, shrink / (Math.hypot(dx, dy) || 1));
        return plane.place(a + shift, y + dy * s, -(out + dx * s));
      }));
      depths.push(deep);
    };
    sections.forEach((section, k) => {
      const first = k === 0;
      if (!first && k !== sections.length - 1) {
        add(section, 0, 0, 0);
        return;
      }
      const deep = (look.ends?.[first ? 0 : 1] ?? 'joint') === 'joint' ? JOINT : 0;
      const way = first ? 1 : -1;
      const steps: readonly (readonly [number, number, number])[] = [[GAP * way, wear, deep], [GAP * way + way * wear * 0.4, wear * 0.3, deep * 0.5], [GAP * way + way * wear, 0, 0]];
      for (const [shift, shrink, d] of first ? steps : [...steps].reverse()) add(section, shift, shrink, d);
    });
    this.loft(rings, depths, { grain: seeded(seed)(), ...look }, plane.mirror ?? false);
  }

  /** A plain box between two corners, square at every edge: a body behind the stones, or a smooth face whose joints the shader draws (./dendur-surface.ts). */
  box(min: Spot, max: Spot, look: Look & { readonly pitch?: number }): void {
    const [x0, y0, z0] = min, [x1, y1, z1] = max;
    this.solid([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], look);
  }

  /** A block with six flat faces: its front's four corners counter-clockwise from the lower left, then the four behind them. */
  solid(corners: readonly Spot[], look: Look & { readonly pitch?: number }): void {
    const deep = look.pitch === undefined ? 0 : (look.pitch - PITCH.least) / PITCH.span;
    const kind = look.face ?? FACE.carved;
    for (const face of [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]] as const) {
      const [p, q, r, s] = face.map((k): Spot => corners[k] ?? [0, 0, 0]);
      if (!p || !q || !r || !s) continue;
      // Square to its two diagonals.
      const [ux, uy, uz] = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const [vx, vy, vz] = [s[0] - q[0], s[1] - q[1], s[2] - q[2]];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const length = Math.hypot(nx, ny, nz);
      const base = this.position.length / 3;
      for (const spot of [p, q, r, s]) {
        this.position.push(...spot);
        this.normal.push(nx / length, ny / length, nz / length);
        const [red, green, blue] = look.tint;
        const by = ny > 0.7 * length ? 1 : look.sides ?? 1;
        this.colour.push(red * by, green * by, blue * by);
        this.mark.push(kind + deep, marked(look.grain ?? 0, EDGE.most));
      }
      this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  /** One point, its normal at any length. */
  point(x: number, y: number, z: number, nx: number, ny: number, nz: number, red: number, green: number, blue: number, kind: number, mark: number): void {
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    this.position.push(x, y, z);
    this.normal.push(nx / length, ny / length, nz / length);
    this.colour.push(red, green, blue);
    this.mark.push(kind, mark);
  }

  triangle(a: number, b: number, c: number): void {
    this.index.push(a, b, c);
  }

  /** How many points there are. */
  get count(): number {
    return this.position.length / 3;
  }

  get triangles(): number {
    return this.index.length / 3;
  }

  /**
   * All of them in one run of bytes, which a helper can hand over whole (./dendur-work.ts): HEAD numbers, the arrays of ARRAYS one after another, and the triangles'
   * corners. The head holds how many points there are and how many corners, the least and the most of x, y and z, and how far the farthest point is from their middle.
   */
  packed(): Uint8Array {
    const [points, corners] = [this.count, this.index.length];
    const bytes = new ArrayBuffer(8 * HEAD + 4 * (11 * points + corners));
    const floats = new Float32Array(bytes, 8 * HEAD, 11 * points);
    let at = 0;
    for (const array of [this.position, this.normal, this.mark, this.colour]) {
      floats.set(array, at);
      at += array.length;
    }
    new Uint32Array(bytes, 8 * HEAD + 44 * points, corners).set(this.index);
    const least = [Infinity, Infinity, Infinity], most = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 3 * points; i++) {
      const k = i % 3, v = floats[i] ?? 0;
      if (v < (least[k] ?? 0)) least[k] = v;
      if (v > (most[k] ?? 0)) most[k] = v;
    }
    const [x = 0, y = 0, z = 0] = least.map((v, k) => (v + (most[k] ?? 0)) * 0.5);
    let far = 0;
    for (let i = 0; i < 3 * points; i += 3) far = Math.max(far, ((floats[i] ?? 0) - x) ** 2 + ((floats[i + 1] ?? 0) - y) ** 2 + ((floats[i + 2] ?? 0) - z) ** 2);
    new Float64Array(bytes, 0, HEAD).set([points, corners, ...least, ...most, Math.sqrt(far)]);
    return new Uint8Array(bytes);
  }
}

/** The numbers ahead of packed stones, and their arrays in order: the attribute each becomes, and its numbers to a point. */
export const HEAD = 9;
export const ARRAYS = [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const;

/** What `lay` lays, packed. */
export function packedStones(lay: (b: Stones) => void): Uint8Array {
  const b = new Stones();
  lay(b);
  return b.packed();
}
