/** Leaves out the vertices of a finished form whose loss no one can see from where it is
 * looked at. Worker-safe, and only + - * / and square roots on the numbers as they are
 * stored, so that Node and every browser leave out the same ones.
 *
 * A vertex goes by being drawn onto a neighbour along an edge of the surface, its two
 * triangles with it. Nothing else moves and no new point is made: each vertex that stays keeps
 * its normal, colour and finish, and a closed shell stays closed. What the surface loses is
 * measured where the vertex was, on the triangle that takes its place: how far it passes from
 * it, how far the blended normal is turned from its own, and how colour and finish differ.
 * What a vertex has already stood in for is counted on, as lengths at right angles add up; where
 * all losses go one way, as on a ball, the furthest vertex ends 1.7 limits off (./thin.test.ts). */
import { buried } from './buried.js';

export interface Limits {
  /** Metres between a vertex that goes and the surface left there. */
  readonly move: number;
  /** Length between its unit normal and the blended one there. */
  readonly turn: number;
  /** Difference in its tone, a number for its colour and finish together. */
  readonly tint: number;
  /** Metres across a triangle for which `turn` and `tint` hold: less for a larger one, which shows a wrong shade more. */
  readonly size: number;
  /** Metres where neither it nor any neighbour can be seen, for being inside another part; 0 for a sheet, which has no inside. */
  readonly under: number;
  /** How many times `size` a triangle may be across for `turn` and `tint` to go on shrinking: twice unless given. */
  readonly large?: number;
  /** Metres that every part of the form is known to be thicker than, if any. */
  readonly stout?: number;
}

export interface Surface {
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly index: ArrayLike<number>;
}

/** Metres that one pixel of a 900 pixel high picture spans at a metre (45 degrees high, src/viewer/presets.ts). */
export const PIXEL = 1 / 1086;

/** Most neighbours a vertex may have to go, or to take another in. */
const MOST = 24;
/** The parts of the limits allowed in turn, so that the flattest places are thinned first. */
const ROUNDS = [.5, 1] as const;
/** Least cosine, squared, between a triangle and the one that takes its place, and between that one and the normal at each of its corners: no fold is made, and no thin part pressed flat. */
const TILT = .25, FACING = .01;
/** Least height of a new triangle over its long side, squared: a sliver has no side to speak of. */
const SLIM = 4e-4;
/** The least that a triangle's size counts for, squared. */
const LEAST = .04;
/** Metres of stone over a vertex that is inside another part. */
const DEPTH = .003;
/** The whole of the limits, squared, and a little to spare for rounding. */
const OVER = 1.00001;
/** What counts of a loss at such a vertex with a neighbour in sight: only part of the triangles between them shows. */
const HALF = .5;

/** An upright face's normal has at most this part of it upward, squared. */
const UPRIGHT = 1e-8;

/** Whether one corner stands right over or under the middle of the side between the two others: a plumb line through the face's middle would then run along the edge
 * of its neighbours there, and could not tell inside from outside (src/model/closure.test.ts). Evenly spaced points along an arch make such faces. */
const over = (x: number, x1: number, x2: number, z: number, z1: number, z2: number): boolean => Math.abs(2 * x - x1 - x2) + Math.abs(2 * z - z1 - z2) < 1e-5;

const after = (c: number): number => c % 3 === 2 ? c - 2 : c + 1;
const before = (c: number): number => c % 3 === 0 ? c + 2 : c - 1;

/** The first vertex at each vertex's place. Several stand at one place along a hard edge. */
function placesOf(p: Float32Array): Uint32Array {
  const n = p.length / 3;
  let size = 16;
  while (size < n * 2) size *= 2;
  const table = new Int32Array(size).fill(-1), place = new Uint32Array(n);
  const value = new Float32Array(3), bits = new Int32Array(value.buffer);
  for (let i = 0; i < n; i++) {
    // Adding zero makes one of the two zeros.
    const x = value[0] = (p[3 * i] ?? 0) + 0, y = value[1] = (p[3 * i + 1] ?? 0) + 0, z = value[2] = (p[3 * i + 2] ?? 0) + 0;
    let h = Math.imul(bits[0] ?? 0, 73856093) ^ Math.imul(bits[1] ?? 0, 19349663) ^ Math.imul(bits[2] ?? 0, 83492791);
    h = (h ^ (h >>> 15)) & (size - 1);
    for (;;) {
      const j = table[h] ?? -1;
      if (j < 0) {
        table[h] = i;
        place[i] = i;
        break;
      }
      if (p[3 * j] === x && p[3 * j + 1] === y && p[3 * j + 2] === z) {
        place[i] = j;
        break;
      }
      h = (h + 1) & (size - 1);
    }
  }
  return place;
}

/** The edges of the triangles. Corner c starts the edge to the next corner of its triangle:
 * `spin[c]` starts the next edge out of the same place, leftward, and `some` an edge out of each
 * place. `odd` are the places without one closed fan of triangles round them. */
function edgesOf(at: Uint32Array, count: number): { spin: Int32Array; some: Int32Array; odd: Uint8Array } {
  const corners = at.length, spin = new Int32Array(corners).fill(-1);
  const some = new Int32Array(count).fill(-1), odd = new Uint8Array(count);
  const first = new Uint32Array(count + 2), out = new Uint32Array(corners);
  for (let c = 0; c < corners; c++) {
    const i = (at[c] ?? 0) + 2;
    first[i] = (first[i] ?? 0) + 1;
  }
  for (let i = 1; i <= count; i++) first[i + 1] = (first[i + 1] ?? 0) + (first[i] ?? 0);
  for (let c = 0; c < corners; c++) {
    const i = at[c] ?? 0, k = first[i + 1] ?? 0;
    out[k] = c;
    first[i + 1] = k + 1;
    some[i] = c;
  }
  for (let c = 0; c < corners; c++) {
    const a = at[c] ?? 0, next = after(c), b = at[next] ?? 0;
    if (a > b) continue;
    let back = -1, more = a === b;
    for (let k = first[b] ?? 0, end = first[b + 1] ?? 0; k < end; k++) {
      const d = out[k] ?? 0;
      if (at[after(d)] !== a) continue;
      if (back >= 0) more = true;
      back = d;
    }
    if (back < 0 || more || (spin[after(back)] ?? 0) >= 0) odd[a] = odd[b] = 1;
    else {
      spin[next] = back;
      spin[after(back)] = c;
    }
  }
  for (let i = 0; i < count; i++) {
    const start = some[i] ?? -1, k = (first[i + 1] ?? 0) - (first[i] ?? 0);
    if (start < 0 || odd[i]) continue;
    let c = start, steps = 0;
    do {
      c = spin[c] ?? -1;
      steps++;
    } while (c >= 0 && c !== start && steps <= k);
    if (c !== start || steps !== k) odd[i] = 1;
  }
  return { spin, some, odd };
}

/** The sides of the box each place is on, a bit for each. */
function sidesOf(p: Float32Array, place: Uint32Array): Uint8Array {
  const sides = new Uint8Array(place.length);
  for (let j = 0; j < 3; j++) {
    let low = Infinity, high = -Infinity;
    for (let i = j; i < p.length; i += 3) {
      const v = p[i] ?? 0;
      if (v < low) low = v;
      if (v > high) high = v;
    }
    for (let i = 0; i < place.length; i++) {
      const v = p[3 * i + j], q = place[i] ?? 0;
      if (v === low || v === high) sides[q] = (sides[q] ?? 0) | (v === low ? 1 : 2) << 2 * j;
    }
  }
  return sides;
}

/** The triangles left, as numbers of the given vertices. `tone` is a number for each vertex's
 * colour and finish, and `away` how many times `move` and `size` hold there, for a form whose
 * parts are looked at from different distances: the least of those given at one place. */
export function thin(mesh: Surface, limits: Limits, tone?: Float32Array, away?: Float32Array): Uint32Array {
  const p = mesh.position, n = mesh.normal;
  const count = p.length / 3, corners = mesh.index.length;
  const place = placesOf(p), corner = new Uint32Array(mesh.index), at = new Uint32Array(corners);
  for (let c = 0; c < corners; c++) at[c] = place[corner[c] ?? 0] ?? 0;
  const { spin, some, odd } = edgesOf(at, count);
  // A vertex on a side of the box may only go to another on that side, so that the box
  // stays as it is, and the feet on the ground.
  const sides = sidesOf(p, place);
  const near = away?.slice();
  if (near) {
    for (let i = 0; i < count; i++) {
      const u = place[i] ?? 0;
      if ((near[i] ?? 0) < (near[u] ?? 0)) near[u] = near[i] ?? 0;
    }
  }
  const like = limits.under > 0 ? buried(mesh, place, DEPTH, limits.move, near, limits.stout) : new Uint8Array(count);
  /** What each place has stood in for so far, as a part of the limits. */
  const spent = new Float32Array(count);
  /** The least part of the limits its going was last found to take, and the edge to go along. */
  const price = new Float32Array(count), along = new Int32Array(count);
  const fresh = new Uint8Array(count).fill(1), gone = new Uint8Array(corners / 3);
  const underScale = 1 / (limits.under * limits.under), turnScale = 1 / (limits.turn * limits.turn), toneScale = 1 / (limits.tint * limits.tint);
  const broad = (limits.large ?? 2) ** 2;
  let moveScale = 1 / (limits.move * limits.move), sizeScale = 1 / (limits.size * limits.size);

  /** Each vertex's normal and tone. */
  const look = new Float32Array(4 * count);
  for (let i = 0; i < count; i++) {
    look[4 * i] = n[3 * i] ?? 0;
    look[4 * i + 1] = n[3 * i + 1] ?? 0;
    look[4 * i + 2] = n[3 * i + 2] ?? 0;
    if (tone) look[4 * i + 3] = tone[i] ?? 0;
  }

  // The fan being looked at: its edges, their vertices' places in `look` at the middle and at the rim on either
  // hand, the way to each neighbour, and the cross product of each triangle.
  const ring = new Int32Array(MOST), mine = new Int32Array(MOST), left = new Int32Array(MOST), right = new Int32Array(MOST);
  const gx = new Float64Array(MOST + 1), gy = new Float64Array(MOST + 1), gz = new Float64Array(MOST + 1);
  const mx = new Float64Array(MOST), my = new Float64Array(MOST), mz = new Float64Array(MOST), mm = new Float64Array(MOST);
  const marks = new Int32Array(count);
  /** Whether nobody sees any of the fan, and whether one vertex stands in the middle of it, with no hard edge there. */
  let hidden = false, whole = true, mark = 0;

  /** How far, squared, the point of a tip or a corner stands off the nearest of the edges left there, when it goes to the j-th neighbour. */
  function tip(j: number, h: number, k: number): number {
    const vx = gx[j] ?? 0, vy = gy[j] ?? 0, vz = gz[j] ?? 0;
    let least = vx * vx + vy * vy + vz * vz;
    for (let i = 0; i < k; i++) {
      if (i === j) continue;
      const ax = gx[i] ?? 0, ay = gy[i] ?? 0, az = gz[i] ?? 0;
      for (let end = 0; end < 2; end++) {
        // From this neighbour to the one that takes the point in, and to the next one round.
        if (end === 1 && i === h) break;
        const ex = (end === 0 ? vx : gx[i + 1] ?? 0) - ax, ey = (end === 0 ? vy : gy[i + 1] ?? 0) - ay, ez = (end === 0 ? vz : gz[i + 1] ?? 0) - az;
        const t = Math.max(0, Math.min(1, -(ax * ex + ay * ey + az * ez) / (ex * ex + ey * ey + ez * ez)));
        const x = ax + t * ex, y = ay + t * ey, z = az + t * ez;
        least = Math.min(least, x * x + y * y + z * z);
      }
    }
    return least;
  }

  /** What going to the j-th neighbour would take, or Infinity where it cannot, or for more than `most`, squared. */
  function cost(j: number, k: number, most: number): number {
    const h = j === 0 ? k - 1 : j - 1;
    // Each vertex at the place goes to the one across the edge on its own side.
    const u1 = mine[j] ?? 0, v1 = right[j] ?? 0, u2 = mine[h] ?? 0, v2 = left[h] ?? 0;
    if (u1 === u2 && v1 !== v2) return Infinity;
    const vx = gx[j] ?? 0, vy = gy[j] ?? 0, vz = gz[j] ?? 0;
    const reach = most / (hidden ? underScale : moveScale), most2 = most / Math.min(broad, Math.max(LEAST, (vx * vx + vy * vy + vz * vz) * sizeScale));
    let far = 0, turn = 0, shift = 0, size = vx * vx + vy * vy + vz * vz, covered = false;
    // All but the two triangles that go, from the middle on: the vertex lies over the ones across from that neighbour, which show soonest that it cannot.
    for (let s = 2; s < k; s++) {
      let i = j + s - 1 + (k >> 1) - 1;
      if (i >= j + k - 1) i -= k - 2;
      if (i >= k) i -= k;
      const u = mine[i] ?? 0;
      if (u !== u1 && u !== u2) return Infinity;
      const ax = gx[i] ?? 0, ay = gy[i] ?? 0, az = gz[i] ?? 0, bx = gx[i + 1] ?? 0, by = gy[i + 1] ?? 0, bz = gz[i + 1] ?? 0;
      const ex = ax - vx, ey = ay - vy, ez = az - vz, fx = bx - vx, fy = by - vy, fz = bz - vz;
      const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
      const nn = nx * nx + ny * ny + nz * nz, nm = nx * (mx[i] ?? 0) + ny * (my[i] ?? 0) + nz * (mz[i] ?? 0);
      if (nm <= 0 || !hidden && nm * nm < TILT * nn * (mm[i] ?? 0)) return Infinity;
      const e = ex * ex + ey * ey + ez * ez, long = Math.max(e, fx * fx + fy * fy + fz * fz);
      if (nn < SLIM * long * long || ny * ny < UPRIGHT * nn && (over(ax, bx, vx, az, bz, vz) || over(bx, vx, ax, bz, vz, az) || over(vx, ax, bx, vz, az, bz))) return Infinity;
      const a = right[i] ?? 0, b = left[i] ?? 0, v = u === u1 ? v1 : v2;
      const vnx = look[v] ?? 0, vny = look[v + 1] ?? 0, vnz = look[v + 2] ?? 0, anx = look[a] ?? 0, any = look[a + 1] ?? 0, anz = look[a + 2] ?? 0, bnx = look[b] ?? 0, bny = look[b + 1] ?? 0, bnz = look[b + 2] ?? 0;
      const dv = nx * vnx + ny * vny + nz * vnz, da = nx * anx + ny * any + nz * anz, db = nx * bnx + ny * bny + nz * bnz;
      const least = FACING * nn;
      if (dv <= 0 || da <= 0 || db <= 0 || dv * dv < least || da * da < least || db * db < least) return Infinity;
      // The place the vertex was, over this triangle: parts of its three corners. Where it is
      // outside, over the edge that the old edge to the corner beyond crosses, look at the crossing.
      let wa = ((vz * fy - vy * fz) * nx + (vx * fz - vz * fx) * ny + (vy * fx - vx * fy) * nz) / nn;
      let wb = ((ez * vy - ey * vz) * nx + (ex * vz - ez * vx) * ny + (ey * vx - ex * vy) * nz) / nn;
      let wv = 1 - wa - wb, sa = 0, sb = 0;
      if (wv < 0 || wa < 0 && wb < 0) continue;
      if (wa < 0) {
        const s = 1 / (1 - wa);
        sa = -wa * s;
        wa = 0;
        wb *= s;
        wv *= s;
      } else if (wb < 0) {
        const s = 1 / (1 - wb);
        sb = -wb * s;
        wb = 0;
        wa *= s;
        wv *= s;
      } else covered = true;
      const pa = wa - sa, pb = wb - sb, su = 1 - sa - sb;
      const x = wv * vx + pa * ax + pb * bx, y = wv * vy + pa * ay + pb * by, z = wv * vz + pa * az + pb * bz;
      const d = x * x + y * y + z * z;
      if (d > far) far = d;
      if (far > reach) return Infinity;
      if (hidden) continue;
      const qx = wv * vnx + pa * anx + pb * bnx - su * (look[u] ?? 0);
      const qy = wv * vny + pa * any + pb * bny - su * (look[u + 1] ?? 0);
      const qz = wv * vnz + pa * anz + pb * bnz - su * (look[u + 2] ?? 0);
      const q = qx * qx + qy * qy + qz * qz;
      if (q > turn) turn = q;
      const t = wv * (look[v + 3] ?? 0) + pa * (look[a + 3] ?? 0) + pb * (look[b + 3] ?? 0) - su * (look[u + 3] ?? 0);
      if (t * t > shift) shift = t * t;
      if (Math.max(turn * turnScale, shift * toneScale) > most2) return Infinity;
      if (e > size) size = e;
    }
    if (!covered) far = Math.max(far, tip(j, h, k));
    if (hidden) return Math.sqrt(far * underScale);
    return Math.sqrt(Math.max(far * moveScale, Math.max(LEAST, Math.min(broad, size * sizeScale)) * Math.max(turn * turnScale, shift * toneScale)));
  }

  /** The fan of a place into the scratch arrays: how many edges, or 0 if they are too many. */
  function fan(u: number): number {
    const start = some[u] ?? 0, x = p[3 * u] ?? 0, y = p[3 * u + 1] ?? 0, z = p[3 * u + 2] ?? 0, one = corner[start] ?? 0;
    let c = start, k = 0, ax = 0, ay = 0, az = 0;
    hidden = like[u] === 1;
    whole = true;
    for (;;) {
      const a = after(c), r = at[a] ?? 0, m = corner[c] ?? 0;
      const bx = gx[k] = (p[3 * r] ?? 0) - x, by = gy[k] = (p[3 * r + 1] ?? 0) - y, bz = gz[k] = (p[3 * r + 2] ?? 0) - z;
      if (k > 0) {
        const nx = mx[k - 1] = ay * bz - az * by, ny = my[k - 1] = az * bx - ax * bz, nz = mz[k - 1] = ax * by - ay * bx;
        mm[k - 1] = nx * nx + ny * ny + nz * nz;
        // Round again: the last triangle ends at the first neighbour.
        if (c === start) return k;
        if (k === MOST) return 0;
      }
      ax = bx;
      ay = by;
      az = bz;
      ring[k] = c;
      mine[k] = 4 * m;
      right[k] = 4 * (corner[a] ?? 0);
      left[k] = 4 * (corner[before(c)] ?? 0);
      if (m !== one) whole = false;
      if (like[r] !== 1) hidden = false;
      k++;
      c = spin[c] ?? 0;
    }
  }

  /** Its cheapest way out, of the two neighbours whose normals are nearest its own, the nearer ones on a flat face. */
  function appraise(u: number, enough: number): void {
    fresh[u] = 0;
    price[u] = Infinity;
    const part = like[u] === 1 ? HALF : 1, had = spent[u] ?? 0, most = (OVER - had * had) / (part * part);
    // A part no thicker than the surface may move there keeps its two sides, which could else pass through each other.
    if (like[u] === 2 || most <= 0) return;
    const k = fan(u), bound = sides[u] ?? 0;
    if (k < 3) return;
    if (near) {
      const s = 1 / (near[u] ?? 1);
      moveScale = s * s / (limits.move * limits.move);
      sizeScale = s * s / (limits.size * limits.size);
    }
    let j1 = -1, j2 = -1, s1 = Infinity, s2 = Infinity, l1 = Infinity, l2 = Infinity;
    for (let j = 0; j < k; j++) {
      const cu = mine[j] ?? 0, cv = right[j] ?? 0, v = place[cv >> 2] ?? 0;
      // Along a hard edge only: across it lies one side alone.
      if (!whole && cu === mine[j === 0 ? k - 1 : j - 1] || odd[v] || bound & ~(sides[v] ?? 0)) continue;
      const x = (look[cu] ?? 0) - (look[cv] ?? 0), y = (look[cu + 1] ?? 0) - (look[cv + 1] ?? 0), z = (look[cu + 2] ?? 0) - (look[cv + 2] ?? 0);
      const s = x * x + y * y + z * z, l = (gx[j] ?? 0) * (gx[j] ?? 0) + (gy[j] ?? 0) * (gy[j] ?? 0) + (gz[j] ?? 0) * (gz[j] ?? 0);
      if (s < s1 || s === s1 && l < l1) {
        s2 = s1;
        l2 = l1;
        j2 = j1;
        s1 = s;
        l1 = l;
        j1 = j;
      } else if (s < s2 || s === s2 && l < l2) {
        s2 = s;
        l2 = l;
        j2 = j;
      }
    }
    if (j1 < 0) return;
    let best = cost(j1, k, most), j = j1;
    if (j2 >= 0 && best > enough) {
      const other = cost(j2, k, Math.min(most, best * best * OVER));
      if (other < best) {
        best = other;
        j = j2;
      }
    }
    // Losses that have nothing to do with one another add up as lengths at right angles do.
    price[u] = Math.sqrt(part * part * best * best + had * had);
    along[u] = ring[j] ?? 0;
  }

  /** Whether two triangles meet along the edge and nothing else joins its ends, so that no fold or pinch is made. */
  function free(u: number, v: number): boolean {
    mark++;
    let c = some[u] ?? 0, k = 0, shared = 0;
    const start = c, other = some[v] ?? 0;
    do {
      marks[at[after(c)] ?? 0] = mark;
      k++;
      c = spin[c] ?? 0;
    } while (c !== start);
    c = other;
    do {
      if (marks[at[after(c)] ?? 0] === mark) shared++;
      k++;
      c = spin[c] ?? 0;
    } while (c !== other && k <= 2 * MOST);
    return shared === 2 && k >= 7 && k <= MOST + 4;
  }

  function go(u: number, e: number): void {
    const e1 = after(e), e2 = before(e), back = spin[e1] ?? 0, b1 = after(back), b2 = before(back);
    const v = at[e1] ?? 0, u1 = corner[e] ?? 0, v1 = corner[e1] ?? 0, v2 = corner[back] ?? 0;
    let c = e;
    do {
      fresh[at[after(c)] ?? 0] = 1;
      corner[c] = corner[c] === u1 ? v1 : v2;
      at[c] = v;
      c = spin[c] ?? 0;
    } while (c !== e);
    // The edges on either side of the two triangles meet: from the far corner to the neighbour and back.
    const x1 = spin[e2] ?? 0, x2 = spin[e] ?? 0, y1 = spin[b2] ?? 0, y2 = spin[back] ?? 0;
    spin[after(x1)] = x2;
    spin[after(x2)] = x1;
    spin[after(y1)] = y2;
    spin[after(y2)] = y1;
    some[at[e2] ?? 0] = x1;
    some[at[b2] ?? 0] = y1;
    some[v] = y2;
    some[u] = -1;
    gone[(e - e % 3) / 3] = gone[(b1 - b1 % 3) / 3] = 1;
    if ((price[u] ?? 0) > (spent[v] ?? 0)) spent[v] = price[u] ?? 0;
  }

  for (const [round, part] of ROUNDS.entries()) {
    for (let u = 0; u < count; u++) {
      // One that could not go is asked again once a neighbour has.
      if ((some[u] ?? -1) < 0 || odd[u] || (price[u] ?? 0) > part && !(round > 0 && fresh[u])) continue;
      if (fresh[u]) appraise(u, part);
      if ((price[u] ?? 0) > part) continue;
      const e = along[u] ?? 0;
      if (free(u, at[after(e)] ?? 0)) go(u, e);
      else price[u] = Infinity;
    }
  }

  let last = 0;
  for (let t = 0; t < gone.length; t++) {
    if (gone[t]) continue;
    for (let c = 3 * t; c < 3 * t + 3; c++) corner[last++] = corner[c] ?? 0;
  }
  return corner.slice(0, last);
}

/** What is still used of a form's vertices, in their order: the triangles by their new numbers, and `pick`, which takes a list's entries for them. */
export function kept(index: Uint32Array, count: number): { index: Uint32Array; pick: (from: ArrayLike<number>, width: number) => Float32Array } {
  const name = new Int32Array(count).fill(-1);
  for (const v of index) name[v] = 0;
  let used = 0;
  for (let i = 0; i < count; i++) if (name[i] === 0) name[i] = used++;
  return {
    index: index.map(v => name[v] ?? 0),
    pick(from, width) {
      const to = new Float32Array(used * width);
      for (let i = 0; i < count; i++) {
        const k = name[i] ?? -1;
        if (k >= 0) for (let j = 0; j < width; j++) to[k * width + j] = from[i * width + j] ?? 0;
      }
      return to;
    },
  };
}
