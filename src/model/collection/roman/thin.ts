/**
 * Fewer triangles for a shell: edges are drawn together one after another, the one that moves the surface least first (Garland and Heckbert's quadric error).
 * A closed mesh stays closed, no triangle turns over, and equal shells give equal results. Worker-safe.
 */
import type { Shell } from './nets.js';

/** Reads a cost's place in line: its size to a fifth, from the top of its bits. */
const COST = new Float64Array(1), BITS = new Uint32Array(COST.buffer);
const placeOf = (cost: number): number => {
  COST[0] = cost;
  return (BITS[1] ?? 0) >>> 18;
};

/** Edges in line by cost, to a fifth, the last to come first among equals; an edge's stamp tells whether its cost still holds. */
class Line {
  private readonly first = new Int32Array(8192).fill(-1);
  private next: Int32Array;
  private least = 8192;

  constructor(room: number) {
    this.next = new Int32Array(room);
  }

  push(cost: number, item: number): void {
    if (item >= this.next.length) {
      const longer = new Int32Array(2 * this.next.length);
      longer.set(this.next);
      this.next = longer;
    }
    const place = placeOf(cost);
    this.next[item] = this.first[place] ?? -1;
    this.first[place] = item;
    if (place < this.least) this.least = place;
  }

  /** The cheapest, or -1 when none is left. */
  pop(): number {
    while (this.least < 8192 && (this.first[this.least] ?? -1) < 0) this.least += 1;
    const item = this.first[this.least] ?? -1;
    if (item >= 0) this.first[this.least] = this.next[item] ?? -1;
    return item;
  }
}

/** `shell` with at most `most` triangles, or as few as its form allows, with no new edge over `longest`. `worth` weighs a vertex's error: more where the eye looks closest. */
export function thin(shell: Shell, most: number, worth: (x: number, y: number, z: number) => number = () => 1, longest = Infinity): Shell {
  const count = shell.position.length / 3, all = shell.index.length / 3, limit = longest * longest;
  let faces = all;
  if (faces <= most) return shell;
  const p = Float64Array.from(shell.position), n = Float64Array.from(shell.normal);
  const tri = Int32Array.from(shell.index);
  const dead = new Uint8Array(all);
  const around: number[][] = Array.from({ length: count }, () => []);
  for (let t = 0; t < all; t += 1) for (let k = 0; k < 3; k += 1) around[tri[3 * t + k] ?? 0]?.push(t);

  // Ten numbers a vertex: the sum of its triangles' squared distances, weighed by their size.
  const Q = new Float64Array(count * 10);
  // Adds the plane through a triangle, as its unit slope and its offset, to one corner's.
  const add = (v: number, w: number, px: number, py: number, pz: number, pd: number): void => {
    const q = 10 * v;
    Q[q] = (Q[q] ?? 0) + w * px * px;
    Q[q + 1] = (Q[q + 1] ?? 0) + w * px * py;
    Q[q + 2] = (Q[q + 2] ?? 0) + w * px * pz;
    Q[q + 3] = (Q[q + 3] ?? 0) + w * px * pd;
    Q[q + 4] = (Q[q + 4] ?? 0) + w * py * py;
    Q[q + 5] = (Q[q + 5] ?? 0) + w * py * pz;
    Q[q + 6] = (Q[q + 6] ?? 0) + w * py * pd;
    Q[q + 7] = (Q[q + 7] ?? 0) + w * pz * pz;
    Q[q + 8] = (Q[q + 8] ?? 0) + w * pz * pd;
    Q[q + 9] = (Q[q + 9] ?? 0) + w * pd * pd;
  };
  const weight = new Float64Array(count);
  for (let v = 0; v < count; v += 1) weight[v] = worth(p[3 * v] ?? 0, p[3 * v + 1] ?? 0, p[3 * v + 2] ?? 0);
  const weigh = (a: number, b: number, c: number): void => {
    const ax = p[3 * a] ?? 0, ay = p[3 * a + 1] ?? 0, az = p[3 * a + 2] ?? 0;
    const ux = (p[3 * b] ?? 0) - ax, uy = (p[3 * b + 1] ?? 0) - ay, uz = (p[3 * b + 2] ?? 0) - az;
    const vx = (p[3 * c] ?? 0) - ax, vy = (p[3 * c + 1] ?? 0) - ay, vz = (p[3 * c + 2] ?? 0) - az;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, area = Math.sqrt(x * x + y * y + z * z), l = area > 0 ? 1 / area : 0;
    const d = -(x * ax + y * ay + z * az) * l;
    add(a, area * (weight[a] ?? 1), x * l, y * l, z * l, d);
    add(b, area * (weight[b] ?? 1), x * l, y * l, z * l, d);
    add(c, area * (weight[c] ?? 1), x * l, y * l, z * l, d);
  };
  for (let t = 0; t < all; t += 1) weigh(tri[3 * t] ?? 0, tri[3 * t + 1] ?? 0, tri[3 * t + 2] ?? 0);
  // What drawing an edge together costs, and where on it the vertex is best put: 0 at `a`, 1 at `b`.
  const best = Float64Array.of(0, 0);
  const price = (a: number, b: number): void => {
    const c = 10 * a, d = 10 * b;
    const q0 = (Q[c] ?? 0) + (Q[d] ?? 0), q1 = (Q[c + 1] ?? 0) + (Q[d + 1] ?? 0), q2 = (Q[c + 2] ?? 0) + (Q[d + 2] ?? 0), q3 = (Q[c + 3] ?? 0) + (Q[d + 3] ?? 0);
    const q4 = (Q[c + 4] ?? 0) + (Q[d + 4] ?? 0), q5 = (Q[c + 5] ?? 0) + (Q[d + 5] ?? 0), q6 = (Q[c + 6] ?? 0) + (Q[d + 6] ?? 0);
    const q7 = (Q[c + 7] ?? 0) + (Q[d + 7] ?? 0), q8 = (Q[c + 8] ?? 0) + (Q[d + 8] ?? 0), q9 = (Q[c + 9] ?? 0) + (Q[d + 9] ?? 0) + 1e-15;
    const ax = p[3 * a] ?? 0, ay = p[3 * a + 1] ?? 0, az = p[3 * a + 2] ?? 0, bx = p[3 * b] ?? 0, by = p[3 * b + 1] ?? 0, bz = p[3 * b + 2] ?? 0;
    const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2;
    const m = mx * (q0 * mx + 2 * (q1 * my + q2 * mz + q3)) + my * (q4 * my + 2 * (q5 * mz + q6)) + mz * (q7 * mz + 2 * q8) + q9;
    const e = ax * (q0 * ax + 2 * (q1 * ay + q2 * az + q3)) + ay * (q4 * ay + 2 * (q5 * az + q6)) + az * (q7 * az + 2 * q8) + q9;
    const f = bx * (q0 * bx + 2 * (q1 * by + q2 * bz + q3)) + by * (q4 * by + 2 * (q5 * bz + q6)) + bz * (q7 * bz + 2 * q8) + q9;
    const least = Math.min(m, e, f), l = (bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az);
    best[1] = least === m ? 0.5 : least === e ? 0 : 1;
    // A very short edge first, where the surface is as good as flat.
    best[0] = Math.max(0, least) + 1e-7 * l * l;
  };
  let room = 3 * all;
  let ea = new Int32Array(room), eb = new Int32Array(room), est = new Int32Array(room), edges = 0;
  const line = new Line(room);
  const stamp = new Int32Array(count);
  const put = (a: number, b: number): void => {
    if (edges === room) {
      room *= 2;
      const grown = (from: Int32Array): Int32Array<ArrayBuffer> => { const to = new Int32Array(room); to.set(from); return to; };
      ea = grown(ea);
      eb = grown(eb);
      est = grown(est);
    }
    ea[edges] = a;
    eb[edges] = b;
    est[edges] = (stamp[a] ?? 0) + (stamp[b] ?? 0);
    price(a, b);
    line.push(best[0] ?? 0, edges);
    edges += 1;
  };
  // A vertex's neighbours, each once: `seen` holds the number of the last asking.
  const seen = new Int32Array(count);
  let asking = 0;
  const ring = (v: number, out: number[]): void => {
    asking += 1;
    out.length = 0;
    seen[v] = asking;
    for (const t of around[v] ?? []) {
      if (dead[t] !== 0) continue;
      for (let k = 0; k < 3; k += 1) {
        const u = tri[3 * t + k] ?? 0;
        if (seen[u] !== asking) { seen[u] = asking; out.push(u); }
      }
    }
  };
  const mine: number[] = [], theirs: number[] = [];
  // A closed skin runs along each edge once each way.
  for (let t = 0; t < all; t += 1) for (let k = 0; k < 3; k += 1) {
    const u = tri[3 * t + k] ?? 0, v = tri[3 * t + ((k + 1) % 3)] ?? 0;
    if (u < v) put(u, v);
  }
  // Whether the triangle that `v` makes with `i` and `j` would turn over or grow too long, were `v` moved to the point.
  const turns = (v: number, i: number, j: number, x: number, y: number, z: number): boolean => {
    const ix = p[3 * i] ?? 0, iy = p[3 * i + 1] ?? 0, iz = p[3 * i + 2] ?? 0, jx = p[3 * j] ?? 0, jy = p[3 * j + 1] ?? 0, jz = p[3 * j + 2] ?? 0;
    const ax = ix - x, ay = iy - y, az = iz - z, bx = jx - x, by = jy - y, bz = jz - z;
    if (ax * ax + ay * ay + az * az > limit || bx * bx + by * by + bz * bz > limit) return true;
    const vx = p[3 * v] ?? 0, vy = p[3 * v + 1] ?? 0, vz = p[3 * v + 2] ?? 0;
    const cx = ix - vx, cy = iy - vy, cz = iz - vz, dx = jx - vx, dy = jy - vy, dz = jz - vz;
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, ox = cy * dz - cz * dy, oy = cz * dx - cx * dz, oz = cx * dy - cy * dx;
    const n2 = nx * nx + ny * ny + nz * nz, same = nx * ox + ny * oy + nz * oz;
    // By more than 75 degrees, that is.
    return n2 < 1e-24 || same <= 0 || same * same < 0.0625 * n2 * (ox * ox + oy * oy + oz * oz);
  };
  // The triangles with the edge's other end too are drawn together, and do not count.
  const spoils = (v: number, other: number, x: number, y: number, z: number): boolean => {
    for (const t of around[v] ?? []) {
      if (dead[t] !== 0) continue;
      const i = tri[3 * t] ?? 0, j = tri[3 * t + 1] ?? 0, k = tri[3 * t + 2] ?? 0;
      if (i === other || j === other || k === other) continue;
      if (i === v ? turns(v, j, k, x, y, z) : j === v ? turns(v, k, i, x, y, z) : turns(v, i, j, x, y, z)) return true;
    }
    return false;
  };
  while (faces > most) {
    const item = line.pop();
    if (item < 0) break;
    const a = ea[item] ?? 0, b = eb[item] ?? 0;
    if ((stamp[a] ?? 0) < 0 || (stamp[b] ?? 0) < 0 || est[item] !== (stamp[a] ?? 0) + (stamp[b] ?? 0)) continue;
    // Only the two triangles on the edge may join its ends, or the skin would pinch.
    ring(b, theirs);
    ring(a, mine);
    let common = 0;
    for (const u of theirs) if (u !== a && seen[u] === asking) common += 1;
    if (common !== 2) continue;
    price(a, b);
    const s = best[1] ?? 0;
    const x = (p[3 * a] ?? 0) + ((p[3 * b] ?? 0) - (p[3 * a] ?? 0)) * s;
    const y = (p[3 * a + 1] ?? 0) + ((p[3 * b + 1] ?? 0) - (p[3 * a + 1] ?? 0)) * s;
    const z = (p[3 * a + 2] ?? 0) + ((p[3 * b + 2] ?? 0) - (p[3 * a + 2] ?? 0)) * s;
    if (spoils(a, b, x, y, z) || spoils(b, a, x, y, z)) continue;
    const own = around[a] ?? [];
    for (const t of around[b] ?? []) {
      if (dead[t] !== 0) continue;
      if (tri[3 * t] === a || tri[3 * t + 1] === a || tri[3 * t + 2] === a) {
        dead[t] = 1;
        faces -= 1;
        continue;
      }
      for (let k = 0; k < 3; k += 1) if (tri[3 * t + k] === b) tri[3 * t + k] = a;
      own.push(t);
    }
    around[a] = own.filter((t) => dead[t] === 0);
    around[b] = [];
    p[3 * a] = x;
    p[3 * a + 1] = y;
    p[3 * a + 2] = z;
    for (let k = 0; k < 3; k += 1) n[3 * a + k] = (n[3 * a + k] ?? 0) * (1 - s) + (n[3 * b + k] ?? 0) * s;
    for (let k = 0; k < 10; k += 1) Q[10 * a + k] = (Q[10 * a + k] ?? 0) + (Q[10 * b + k] ?? 0);
    stamp[b] = -1e9;
    stamp[a] = (stamp[a] ?? 0) + 1;
    for (const u of mine) if (u !== b) put(a, u);
    for (const u of theirs) if (u !== a && seen[u] !== asking) put(a, u);
  }
  const slot = new Int32Array(count).fill(-1);
  const index = new Uint32Array(3 * faces);
  let vertices = 0, corner = 0;
  for (let t = 0; t < all; t += 1) {
    if (dead[t] !== 0) continue;
    for (let k = 0; k < 3; k += 1) {
      const v = tri[3 * t + k] ?? 0;
      if ((slot[v] ?? -1) < 0) slot[v] = vertices++;
      index[corner++] = slot[v] ?? 0;
    }
  }
  const position = new Float32Array(3 * vertices), normal = new Float32Array(3 * vertices);
  for (let v = 0; v < count; v += 1) {
    const to = slot[v] ?? -1;
    if (to < 0) continue;
    const x = n[3 * v] ?? 0, y = n[3 * v + 1] ?? 0, z = n[3 * v + 2] ?? 0, l = Math.sqrt(x * x + y * y + z * z) || 1;
    position.set([p[3 * v] ?? 0, p[3 * v + 1] ?? 0, p[3 * v + 2] ?? 0], 3 * to);
    normal.set([x / l, y / l, z / l], 3 * to);
  }
  return { position, normal, index };
}
