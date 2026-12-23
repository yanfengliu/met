/**
 * Rays through the building's triangles for the light bake: a plain loop over three-mesh-bvh's tree, on arrays the workers share. Glass does not stop a ray;
 * it tints it. No imports at run time, so a worker loads it as it is.
 */

/**
 * What a triangle is, in the top byte of its word; the other three bytes are its colour, square-rooted: reflectance, or for glass what passes. A diffuser is a
 * laylight: it stops a ray, sends back `PANEL` of the light on it, and glows, its colour being that glow in shares of `GLOW_MOST`. From `glass` on, a ray may pass:
 * glazing with the day behind it, the leaves of doors, their glass, and `clear`, the glass of cases and rails, which has the same room on both its sides. `far` is a
 * house across the avenue: it hides the sky behind it, but `clear` looks past it, since the page draws no shadow of those houses.
 */
export const KIND = { solid: 0, sheet: 1, diffuser: 2, glass: 3, leaf: 4, leafGlass: 5, clear: 6, far: 7 } as const;
export const GLOW_MOST = 8;
export const PANEL = 0.6;
const { glass: GLASS, leaf: LEAVES, leafGlass: LEAF_GLASS, clear: CLEAR, far: HOUSE } = KIND;

export interface TriangleSet {
  /** Nine numbers a triangle: a corner, then the two edges from it. In the tree's leaf order. */
  readonly triangles: Float32Array;
  readonly words: Uint32Array;
  /** The tree's nodes as three-mesh-bvh lays them out, 32 bytes each. */
  readonly nodes: Float32Array;
  readonly links: Uint32Array;
}

const LEAF = 0xffff;
const MAX_PANES = 24;
/** Two crossings of glass closer than this are the two faces of one pane. */
const PANE = 0.12;

export const channel = (word: number, shift: number): number => {
  const v = ((word >>> shift) & 255) / 255;
  return v * v;
};

export class Tracer {
  /** After `first`: the distance, and which side was struck (1 the front, -1 the back). */
  t = 0;
  side = 0;
  /** After `first` or `clear`: what the glass on the way lets through, and through how many panes of glazing it went. */
  readonly tint = new Float32Array(3);
  glazed = 0;
  rays = 0;
  /** Whether door leaves stop light. */
  leaves = true;
  private readonly set: TriangleSet;
  private readonly stack = new Int32Array(128);
  private readonly near = new Float32Array(128);
  private readonly paneAt = new Float32Array(MAX_PANES);
  private readonly paneWord = new Uint32Array(MAX_PANES);
  private readonly paneHit = new Int32Array(MAX_PANES);
  private panes = 0;

  constructor(set: TriangleSet) {
    this.set = set;
  }

  /** The first opaque triangle within `far`, or -1. */
  first(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number): number {
    return this.walk(ox, oy, oz, dx, dy, dz, far, false);
  }

  /** Whether nothing opaque stands within `far`; `tint` then says what the glass lets through. */
  clear(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number): boolean {
    return this.walk(ox, oy, oz, dx, dy, dz, far, true) === -1;
  }

  private walk(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, any: boolean): number {
    this.rays += 1;
    const { triangles, words, nodes, links } = this.set;
    const { stack, near } = this;
    const ix = 1 / (dx === 0 ? 1e-12 : dx);
    const iy = 1 / (dy === 0 ? 1e-12 : dy);
    const iz = 1 / (dz === 0 ? 1e-12 : dz);
    let best = far;
    let hit = -1;
    let side = 0;
    this.panes = 0;
    let top = 1;
    stack[0] = 0;
    near[0] = 0;
    while (top > 0) {
      top -= 1;
      if ((near[top] ?? 0) > best) continue;
      let node = stack[top] ?? 0;
      for (;;) {
        const info = links[node + 7] ?? 0;
        if (info >>> 16 === LEAF) {
          const count = info & 0xffff;
          const start = links[node + 6] ?? 0;
          for (let i = start; i < start + count; i += 1) {
            const at = i * 9;
            const e1x = triangles[at + 3] ?? 0;
            const e1y = triangles[at + 4] ?? 0;
            const e1z = triangles[at + 5] ?? 0;
            const e2x = triangles[at + 6] ?? 0;
            const e2y = triangles[at + 7] ?? 0;
            const e2z = triangles[at + 8] ?? 0;
            const px = dy * e2z - dz * e2y;
            const py = dz * e2x - dx * e2z;
            const pz = dx * e2y - dy * e2x;
            const det = e1x * px + e1y * py + e1z * pz;
            if (det < 1e-12 && det > -1e-12) continue;
            const inv = 1 / det;
            const sx = ox - (triangles[at] ?? 0);
            const sy = oy - (triangles[at + 1] ?? 0);
            const sz = oz - (triangles[at + 2] ?? 0);
            const u = (sx * px + sy * py + sz * pz) * inv;
            if (u < 0 || u > 1) continue;
            const qx = sy * e1z - sz * e1y;
            const qy = sz * e1x - sx * e1z;
            const qz = sx * e1y - sy * e1x;
            const v = (dx * qx + dy * qy + dz * qz) * inv;
            if (v < 0 || u + v > 1) continue;
            const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
            if (t <= 1e-4 || t >= best) continue;
            const word = words[i] ?? 0;
            const kind = word >>> 24;
            if (kind === HOUSE) {
              if (any) continue;
            } else if (kind >= GLASS) {
              if (!this.leaves && (kind === LEAVES || kind === LEAF_GLASS)) continue;
              if (kind !== LEAVES) {
                if (this.panes < MAX_PANES) {
                  this.paneAt[this.panes] = t;
                  this.paneWord[this.panes] = word;
                  this.paneHit[this.panes] = i;
                  this.panes += 1;
                }
                continue;
              }
            }
            if (any) return i;
            best = t;
            hit = i;
            side = det > 0 ? 1 : -1;
          }
          break;
        }
        const left = node + 8;
        const right = node + (links[node + 6] ?? 0) * 8;
        const tl = this.enter(nodes, left, ox, oy, oz, ix, iy, iz, best);
        const tr = this.enter(nodes, right, ox, oy, oz, ix, iy, iz, best);
        if (tl === Infinity && tr === Infinity) break;
        if (tl <= tr) {
          if (tr !== Infinity) {
            stack[top] = right;
            near[top] = tr;
            top += 1;
          }
          node = left;
        } else {
          if (tl !== Infinity) {
            stack[top] = left;
            near[top] = tl;
            top += 1;
          }
          node = right;
        }
      }
    }
    this.t = best;
    this.side = side;
    this.passGlass(best);
    return hit;
  }

  /**
   * How many solids hold (x, y, z): the faces of solids over it that a line straight up leaves by, less those it enters by. Every piece of the model is closed
   * along vertical lines (src/model/closure.test.ts), so the count is right wherever pieces are let into one another or rest on each other.
   */
  round(x: number, y: number, z: number): number {
    const { triangles, words, nodes, links } = this.set;
    const { stack } = this;
    let sum = 0;
    let top = 1;
    stack[0] = 0;
    while (top > 0) {
      top -= 1;
      const node = stack[top] ?? 0;
      if (x < (nodes[node] ?? 0) || x > (nodes[node + 3] ?? 0) || z < (nodes[node + 2] ?? 0) || z > (nodes[node + 5] ?? 0) || y > (nodes[node + 4] ?? 0)) continue;
      const info = links[node + 7] ?? 0;
      const first = links[node + 6] ?? 0;
      if (info >>> 16 !== LEAF) {
        stack[top] = node + 8;
        stack[top + 1] = node + first * 8;
        top += 2;
        continue;
      }
      for (let i = first; i < first + (info & 0xffff); i += 1) {
        if ((words[i] ?? 0) >>> 24 !== KIND.solid) continue;
        const at = i * 9;
        const [ax, ay, az] = [triangles[at + 3] ?? 0, triangles[at + 4] ?? 0, triangles[at + 5] ?? 0];
        const [bx, by, bz] = [triangles[at + 6] ?? 0, triangles[at + 7] ?? 0, triangles[at + 8] ?? 0];
        const det = az * bx - ax * bz;
        if (det < 1e-12 && det > -1e-12) continue;
        const [px, pz] = [x - (triangles[at] ?? 0), z - (triangles[at + 2] ?? 0)];
        const u = (pz * bx - px * bz) / det;
        const v = (px * az - pz * ax) / det;
        // The triangle's height over the point; `det` is its normal's upward part.
        if (u >= 0 && v >= 0 && u + v <= 1 && (triangles[at + 1] ?? 0) + u * ay + v * by > y) sum += det > 0 ? 1 : -1;
      }
    }
    return sum;
  }

  private enter(nodes: Float32Array, n: number, ox: number, oy: number, oz: number, ix: number, iy: number, iz: number, best: number): number {
    const x0 = ((nodes[n] ?? 0) - ox) * ix;
    const x1 = ((nodes[n + 3] ?? 0) - ox) * ix;
    let lo = x0 < x1 ? x0 : x1;
    let hi = x0 < x1 ? x1 : x0;
    const y0 = ((nodes[n + 1] ?? 0) - oy) * iy;
    const y1 = ((nodes[n + 4] ?? 0) - oy) * iy;
    const yl = y0 < y1 ? y0 : y1;
    const yh = y0 < y1 ? y1 : y0;
    if (yl > lo) lo = yl;
    if (yh < hi) hi = yh;
    const z0 = ((nodes[n + 2] ?? 0) - oz) * iz;
    const z1 = ((nodes[n + 5] ?? 0) - oz) * iz;
    const zl = z0 < z1 ? z0 : z1;
    const zh = z0 < z1 ? z1 : z0;
    if (zl > lo) lo = zl;
    if (zh < hi) hi = zh;
    if (lo < 0) lo = 0;
    return hi * 1.0000004 >= lo && lo < best ? lo : Infinity;
  }

  /** After `first` or `clear`: hands over every triangle of glass passed on the way, in no order, with its distance. */
  passed(each: (triangle: number, t: number) => void): void {
    for (let i = 0; i < this.panes; i += 1) if ((this.paneAt[i] ?? 0) < this.t) each(this.paneHit[i] ?? 0, this.paneAt[i] ?? 0);
  }

  private passGlass(before: number): void {
    const { tint, paneAt, paneWord } = this;
    tint[0] = 1;
    tint[1] = 1;
    tint[2] = 1;
    this.glazed = 0;
    for (let i = 0; i < this.panes; i += 1) {
      const t = paneAt[i] ?? 0;
      if (t >= before) continue;
      const word = paneWord[i] ?? 0;
      let twin = false;
      for (let j = 0; j < i; j += 1) if (paneWord[j] === word && Math.abs((paneAt[j] ?? 0) - t) < PANE && (paneAt[j] ?? 0) < before) twin = true;
      if (twin) continue;
      if (word >>> 24 !== CLEAR) this.glazed += 1;
      tint[0] = tint[0] * channel(word, 16);
      tint[1] = tint[1] * channel(word, 8);
      tint[2] = tint[2] * channel(word, 0);
    }
  }
}
