/**
 * Wrap: a field's surface meshed as a regular grid of rays. Each row has an origin inside the solid, a frame and a tilt; each column an angle round
 * the row's axis (rows.ts). A ray leaves its origin and the vertex is put where the ray meets the surface (cast.ts). A wrap draws the surface of the
 * masses it owns: every point of a figure's surface is nearest to one owner's mass, so the wraps of neighbouring parts divide a joint between them
 * along one line, which each follows cell by cell (a cell the line crosses is cut along it), and overlap there by a narrow band. Normals are the
 * field's gradient, so two wraps of one field shade alike where they overlap.
 */
import { cast, hit, OWN, shadeAt } from './cast.js';
import type { Occluder, Rule } from './cast.js';
import type { Field } from './field.js';
import type { Out } from './out.js';
import type { Row } from './rows.js';
import { cross } from './vec.js';
import type { V3 } from './vec.js';

export interface WrapOptions {
  readonly field: Field;
  readonly rows: readonly Row[];
  /** Column angles in radians, increasing; the last column joins the first unless `open`. */
  readonly thetas: readonly number[];
  readonly open?: boolean;
  /** 'first': where a ray first leaves the solid. 'outer': where it last leaves it through one of the wrap's own masses. */
  readonly mode?: 'first' | 'outer';
  readonly occluder?: Occluder | undefined;
  /** Moves a found vertex along its ray, in metres (a fold, a hem): (row, column, angle, distance found) → extra distance. Normals then come from the grid. */
  readonly displace?: ((j: number, i: number, theta: number, t: number, p: V3) => number) | undefined;
  /** The owners whose surface this wrap draws; all of the field's surface when absent. */
  readonly owners?: readonly number[] | undefined;
  /** Extra shade of vertex (row, column). */
  readonly shade?: ((j: number, i: number) => number) | undefined;
  /** How strongly the role's surface effect shows at vertex (row, column), 0..1. */
  readonly amount?: ((j: number, i: number, p: V3) => number) | undefined;
  /** How far past the line where the owner changes the wrap still draws, metres: two neighbours overlap by twice this. */
  readonly margin?: number;
  /** Balls the wrap draws whatever owns the surface there: centre and radius, metres. */
  readonly claims?: readonly { readonly c: V3; readonly r: number }[] | undefined;
  /** Balls the wrap leaves to another wrap that claims them. */
  readonly cedes?: readonly { readonly c: V3; readonly r: number }[] | undefined;
  /** Owners whose surface the wrap never draws, even in its claims. */
  readonly except?: readonly number[] | undefined;
  /** The gradient's step, metres. */
  readonly eps?: number;
  readonly flip?: boolean;
  /** Keeps the triangles that lie edge on to the surface's normals at their corners (a relief too fine for the grid, such as hair). */
  readonly flaps?: boolean;
  /** Prints the grid's states under this name: O own, F foreign, I inside, X outside; lower case where hidden. */
  readonly debug?: string | undefined;
}

/** The label under which a wrap prints its grid of states, when the debugging run asks for that name (or for all). */
export function debugName(out: Out, name: string): string | undefined {
  const want = (globalThis as { wrapDebug?: string }).wrapDebug;
  if (want === undefined || want === '' || out.far) return undefined;
  return want === '1' || want.split(',').includes(name) ? name : undefined;
}

const BLOCK = 6;
let occList = new Int32Array(512);
let wrapList = new Int32Array(256);
const g: [number, number, number] = [0, 0, 0];

/** The field's gradient at a point, from four looks at the corners of a tetrahedron, into `g`; false where it has no direction. */
function gradient(field: Field, sub: Int32Array, n: number, px: number, py: number, pz: number, eps: number): boolean {
  const e1 = field.evalList(sub, n, px + eps, py - eps, pz - eps);
  const e2 = field.evalList(sub, n, px - eps, py - eps, pz + eps);
  const e3 = field.evalList(sub, n, px - eps, py + eps, pz - eps);
  const e4 = field.evalList(sub, n, px + eps, py + eps, pz + eps);
  const nx = e1 - e2 - e3 + e4;
  const ny = -e1 - e2 + e3 + e4;
  const nz = -e1 + e2 - e3 + e4;
  const nl = Math.hypot(nx, ny, nz);
  if (!(nl > 1e-12)) return false;
  g[0] = nx / nl;
  g[1] = ny / nl;
  g[2] = nz / nl;
  return true;
}

/** Adds the wrap's triangles to `out`. With `owners`, only the surface those owners are nearest to is drawn, and the margin past it. */
export function wrap(out: Out, o: WrapOptions): void {
  const { field, rows, thetas } = o;
  const nu = thetas.length;
  const nv = rows.length;
  if (nu < 2 || nv < 2) return;
  const outer = o.mode === 'outer';
  const evals0 = field.evals;
  const count = nu * nv;
  const P = new Float64Array(count * 3);
  const N = new Float64Array(count * 3);
  const D = new Float64Array(count * 3);
  const T = new Float64Array(count);
  const state = new Uint8Array(count);
  const shadeOf = new Float32Array(count).fill(1);
  const cs = thetas.map((a) => Math.cos(a));
  const sn = thetas.map((a) => Math.sin(a));
  const eps = o.eps ?? 0.0012;
  const margin = o.margin ?? 0.005 * (o.occluder?.scale ?? 1);
  let mine: Uint8Array | null = null;
  if (o.owners !== undefined) {
    mine = new Uint8Array(256);
    for (const id of o.owners) mine[id] = 1;
  }
  let except: Uint8Array | undefined;
  if (o.except !== undefined) {
    except = new Uint8Array(256);
    for (const id of o.except) except[id] = 1;
  }
  const rule: Rule = { mine, outer, margin, claims: (o.claims ?? []).flatMap((c) => [c.c[0], c.c[1], c.c[2], c.r]), cedes: (o.cedes ?? []).flatMap((c) => [c.c[0], c.c[1], c.c[2], c.r]), except };

  // The masses that can matter to the whole wrap, and to the occlusion of it.
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const r of rows) {
    cx += r.o[0] / nv;
    cy += r.o[1] / nv;
    cz += r.o[2] / nv;
  }
  let rad = 0;
  for (const r of rows) rad = Math.max(rad, Math.hypot(r.o[0] - cx, r.o[1] - cy, r.o[2] - cz) + r.reach);
  if (wrapList.length < field.count) wrapList = new Int32Array(field.count * 2);
  const nWrap = field.cull(cx, cy, cz, rad, wrapList);
  const occ = o.occluder;
  let nOcc = 0;
  if (occ !== undefined) {
    if (occList.length < occ.field.count) occList = new Int32Array(occ.field.count * 2);
    nOcc = occ.field.cull(cx, cy, cz, rad + 0.3 * occ.scale, occList);
  }
  // Each block of columns of each row keeps the list of the masses that reach it.
  const blocks = Math.ceil(nu / BLOCK);
  const subPool = new Int32Array(Math.max(1, nWrap) * nv * blocks);
  const subAt = new Int32Array(nv * blocks + 1);
  const occPool = new Int32Array(Math.max(1, nOcc) * nv * blocks);
  const occAt = new Int32Array(nv * blocks + 1);
  let subEnd = 0;
  let occEnd = 0;
  const bs = field.bs;
  const ks = field.k;
  const owner = field.owner;

  for (let j = 0; j < nv; j++) {
    const row = rows[j];
    if (row === undefined) continue;
    const [ox, oy, oz] = row.o;
    const a = row.axis;
    const f = row.front;
    const s = cross(a, f);
    const ct = Math.cos(row.tilt);
    const st = Math.sin(row.tilt);
    const t0 = row.from ?? 0;
    const pole = Math.abs(ct) < 1e-6;
    for (let b0 = 0, block = 0; b0 < nu; b0 += BLOCK, block++) {
      const b1 = Math.min(nu, b0 + BLOCK);
      // The block's rays, from t0 to reach, inside one sphere: only the masses that reach it are looked at.
      const mid = (b0 + b1 - 1) >> 1;
      const mdx = ct * ((cs[mid] ?? 1) * f[0] + (sn[mid] ?? 0) * s[0]) + st * a[0];
      const mdy = ct * ((cs[mid] ?? 1) * f[1] + (sn[mid] ?? 0) * s[1]) + st * a[1];
      const mdz = ct * ((cs[mid] ?? 1) * f[2] + (sn[mid] ?? 0) * s[2]) + st * a[2];
      const tm = (t0 + row.reach) / 2;
      const bcx = ox + mdx * tm;
      const bcy = oy + mdy * tm;
      const bcz = oz + mdz * tm;
      let br = 0;
      for (const i of [b0, b1 - 1]) {
        const dx = ct * ((cs[i] ?? 1) * f[0] + (sn[i] ?? 0) * s[0]) + st * a[0];
        const dy = ct * ((cs[i] ?? 1) * f[1] + (sn[i] ?? 0) * s[1]) + st * a[1];
        const dz = ct * ((cs[i] ?? 1) * f[2] + (sn[i] ?? 0) * s[2]) + st * a[2];
        for (const t of [t0, row.reach]) br = Math.max(br, Math.hypot(ox + dx * t - bcx, oy + dy * t - bcy, oz + dz * t - bcz));
      }
      const start = subEnd;
      // How far the wrap's own masses go along these rays: an outer ray need look no farther.
      let far = outer && mine !== null ? 0 : row.reach;
      for (let q = 0; q < nWrap; q++) {
        const m = wrapList[q] ?? 0;
        const ex = (bs[m * 4] ?? 0) - bcx;
        const ey = (bs[m * 4 + 1] ?? 0) - bcy;
        const ez = (bs[m * 4 + 2] ?? 0) - bcz;
        const r = bs[m * 4 + 3] ?? 0;
        const reach = br + r + (ks[m] ?? 0) + 0.012;
        if (ex * ex + ey * ey + ez * ez > reach * reach) continue;
        subPool[subEnd++] = m;
        if (outer && mine !== null && mine[owner[m] ?? 0] === 1) far = Math.max(far, Math.hypot((bs[m * 4] ?? 0) - ox, (bs[m * 4 + 1] ?? 0) - oy, (bs[m * 4 + 2] ?? 0) - oz) + r + 0.004);
      }
      if (far > row.reach) far = row.reach;
      if (far < t0) far = t0;
      subAt[j * blocks + block + 1] = subEnd;
      const sub = subPool.subarray(start, subEnd);
      const n = subEnd - start;
      if (occ !== undefined) {
        const obs = occ.field.bs;
        const beyond = br + 0.3 * occ.scale;
        for (let q = 0; q < nOcc; q++) {
          const m = occList[q] ?? 0;
          const ex = (obs[m * 4] ?? 0) - bcx;
          const ey = (obs[m * 4 + 1] ?? 0) - bcy;
          const ez = (obs[m * 4 + 2] ?? 0) - bcz;
          const reach = beyond + (obs[m * 4 + 3] ?? 0);
          if (ex * ex + ey * ey + ez * ez <= reach * reach) occPool[occEnd++] = m;
        }
      }
      occAt[j * blocks + block + 1] = occEnd;
      for (let i = b0; i < b1; i++) {
        const k = j * nu + i;
        const dx = ct * ((cs[i] ?? 1) * f[0] + (sn[i] ?? 0) * s[0]) + st * a[0];
        const dy = ct * ((cs[i] ?? 1) * f[1] + (sn[i] ?? 0) * s[1]) + st * a[1];
        const dz = ct * ((cs[i] ?? 1) * f[2] + (sn[i] ?? 0) * s[2]) + st * a[2];
        D[k * 3] = dx;
        D[k * 3 + 1] = dy;
        D[k * 3 + 2] = dz;
        if (pole && i > 0) {
          // A pole: every column is the one point.
          T[k] = T[j * nu] ?? 0;
          state[k] = state[j * nu] ?? 0;
        } else {
          cast(field, sub, n, ox, oy, oz, dx, dy, dz, t0, far, rule);
          T[k] = hit.t;
          state[k] = hit.state;
        }
        const t = T[k] ?? 0;
        P[k * 3] = ox + dx * t;
        P[k * 3 + 1] = oy + dy * t;
        P[k * 3 + 2] = oz + dz * t;
      }
    }
  }

  // Normals and shade of the wrap's own corners.
  const open = o.open === true;
  const cells = open ? nu - 1 : nu;
  const hidden = new Uint8Array(count);
  for (let k = 0; k < count; k++) {
    N[k * 3] = D[k * 3] ?? 0;
    N[k * 3 + 1] = D[k * 3 + 1] ?? 0;
    N[k * 3 + 2] = D[k * 3 + 2] ?? 0;
    if (state[k] !== OWN) continue;
    const block = Math.floor(k / nu) * blocks + Math.floor((k % nu) / BLOCK);
    const sub = subPool.subarray(subAt[block], subAt[block + 1]);
    const px = P[k * 3] ?? 0;
    const py = P[k * 3 + 1] ?? 0;
    const pz = P[k * 3 + 2] ?? 0;
    if (gradient(field, sub, sub.length, px, py, pz, eps)) {
      N[k * 3] = g[0];
      N[k * 3 + 1] = g[1];
      N[k * 3 + 2] = g[2];
    }
    if (occ !== undefined) {
      const osub = occPool.subarray(occAt[block], occAt[block + 1]);
      const sh = shadeAt(occ, osub, osub.length, px, py, pz, N[k * 3] ?? 0, N[k * 3 + 1] ?? 0, N[k * 3 + 2] ?? 0);
      if (sh < 0) hidden[k] = 1;
      else shadeOf[k] = sh;
    }
  }

  const displace = o.displace;
  if (displace !== undefined) {
    const lifted = new Uint8Array(count);
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const k = j * nu + i;
        const extra = displace(j, i, thetas[i] ?? 0, T[k] ?? 0, [P[k * 3] ?? 0, P[k * 3 + 1] ?? 0, P[k * 3 + 2] ?? 0]);
        if (extra === 0) continue;
        lifted[k] = 1;
        P[k * 3] = (P[k * 3] ?? 0) + (D[k * 3] ?? 0) * extra;
        P[k * 3 + 1] = (P[k * 3 + 1] ?? 0) + (D[k * 3 + 1] ?? 0) * extra;
        P[k * 3 + 2] = (P[k * 3 + 2] ?? 0) + (D[k * 3 + 2] ?? 0) * extra;
      }
    }
    // Where the surface was moved, normals come from the grid itself: the cross product of the differences along it.
    const at = (i: number, j: number): number => {
      const jj = j < 0 ? 0 : j >= nv ? nv - 1 : j;
      const ii = open ? (i < 0 ? 0 : i >= nu ? nu - 1 : i) : (i + nu) % nu;
      return jj * nu + ii;
    };
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = at(i + 1, j);
        const b = at(i - 1, j);
        const c = at(i, j + 1);
        const d = at(i, j - 1);
        const k = j * nu + i;
        if (lifted[k] === 0 && lifted[a] === 0 && lifted[b] === 0 && lifted[c] === 0 && lifted[d] === 0) continue;
        const ux = (P[a * 3] ?? 0) - (P[b * 3] ?? 0);
        const uy = (P[a * 3 + 1] ?? 0) - (P[b * 3 + 1] ?? 0);
        const uz = (P[a * 3 + 2] ?? 0) - (P[b * 3 + 2] ?? 0);
        const vx = (P[c * 3] ?? 0) - (P[d * 3] ?? 0);
        const vy = (P[c * 3 + 1] ?? 0) - (P[d * 3 + 1] ?? 0);
        const vz = (P[c * 3 + 2] ?? 0) - (P[d * 3 + 2] ?? 0);
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        if (Math.hypot(nx, ny, nz) > 1e-14) {
          N[k * 3] = nx;
          N[k * 3 + 1] = ny;
          N[k * 3 + 2] = nz;
        }
      }
    }
  }

  if (o.debug !== undefined) {
    const lines: string[] = [];
    for (let j = nv - 1; j >= 0; j--) {
      let line = '';
      for (let i = 0; i < nu; i++) {
        const c = 'OFIX'[state[j * nu + i] ?? 0] ?? '?';
        line += hidden[j * nu + i] === 1 ? c.toLowerCase() : c;
      }
      const r = rows[j];
      lines.push(`${String(j).padStart(3)} ${line}  o ${(r?.o ?? [0, 0, 0]).map((c) => c.toFixed(3)).join(',')} f ${(r?.front ?? [0, 0, 0]).map((c) => c.toFixed(2)).join(',')} tilt ${(((r?.tilt ?? 0) * 180) / Math.PI).toFixed(0)} reach ${(r?.reach ?? 0).toFixed(3)} t0 ${(T[j * nu] ?? 0).toFixed(3)}`);
    }
    console.log(`${o.debug}\n${lines.join('\n')}`);
  }

  const flip = o.flip === true ? -1 : 1;
  const index = new Int32Array(count).fill(-1);
  const put = (k: number): number => {
    let v = index[k] ?? -1;
    if (v < 0) {
      const j = Math.floor(k / nu);
      const i = k - j * nu;
      const p: V3 = [P[k * 3] ?? 0, P[k * 3 + 1] ?? 0, P[k * 3 + 2] ?? 0];
      const shade = (shadeOf[k] ?? 1) * (o.shade?.(j, i) ?? 1);
      v = out.vertex(p[0], p[1], p[2], flip * (N[k * 3] ?? 0), flip * (N[k * 3 + 1] ?? 0), flip * (N[k * 3 + 2] ?? 0), shade, o.amount?.(j, i, p) ?? 1);
      index[k] = v;
    }
    return v;
  };

  // Where the wrap's own surface ends along the grid edge between an own corner and another: found by halving the way between their two rays.
  // It is where the owner changes and the margin past it, or where the rays stop finding the surface.
  const merged = new Int32Array(nWrap * 2 + 2);
  const crossing = new Int32Array(count * 2).fill(-1);
  const edge = (ka: number, kb: number, slot: number): number => {
    let v = crossing[slot] ?? -1;
    if (v >= 0) return v;
    const q = state[ka] === OWN ? ka : kb;
    const k = q === ka ? kb : ka;
    const qj = Math.floor(q / nu);
    const qi = q - qj * nu;
    const kj = Math.floor(k / nu);
    const rq = rows[qj];
    const rk = rows[kj];
    if (rq === undefined || rk === undefined) return put(q);
    const bq = qj * blocks + Math.floor(qi / BLOCK);
    const bk = kj * blocks + Math.floor((k - kj * nu) / BLOCK);
    let n = 0;
    let a = subAt[bq] ?? 0;
    const ae = subAt[bq + 1] ?? 0;
    let b = subAt[bk] ?? 0;
    const be = subAt[bk + 1] ?? 0;
    while (a < ae || b < be) {
      const va = a < ae ? (subPool[a] ?? 0) : Infinity;
      const vb = b < be ? (subPool[b] ?? 0) : Infinity;
      if (va <= vb) {
        merged[n++] = va;
        a++;
        if (va === vb) b++;
      } else {
        merged[n++] = vb;
        b++;
      }
    }
    let lo = 0;
    let hi = 1;
    let px = P[q * 3] ?? 0;
    let py = P[q * 3 + 1] ?? 0;
    let pz = P[q * 3 + 2] ?? 0;
    const reach = Math.max(rq.reach, rk.reach);
    for (let it = 0; it < 5; it++) {
      const w = (lo + hi) / 2;
      const sx = rq.o[0] + (rk.o[0] - rq.o[0]) * w;
      const sy = rq.o[1] + (rk.o[1] - rq.o[1]) * w;
      const sz = rq.o[2] + (rk.o[2] - rq.o[2]) * w;
      let ux = (D[q * 3] ?? 0) + ((D[k * 3] ?? 0) - (D[q * 3] ?? 0)) * w;
      let uy = (D[q * 3 + 1] ?? 0) + ((D[k * 3 + 1] ?? 0) - (D[q * 3 + 1] ?? 0)) * w;
      let uz = (D[q * 3 + 2] ?? 0) + ((D[k * 3 + 2] ?? 0) - (D[q * 3 + 2] ?? 0)) * w;
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul;
      uy /= ul;
      uz /= ul;
      const t0 = (rq.from ?? 0) + ((rk.from ?? 0) - (rq.from ?? 0)) * w;
      cast(field, merged, n, sx, sy, sz, ux, uy, uz, t0, reach, rule);
      if (hit.state === OWN) {
        lo = w;
        px = sx + ux * hit.t;
        py = sy + uy * hit.t;
        pz = sz + uz * hit.t;
      } else hi = w;
    }
    let nx = N[q * 3] ?? 0;
    let ny = N[q * 3 + 1] ?? 0;
    let nz = N[q * 3 + 2] ?? 0;
    if (lo > 0 && gradient(field, merged, n, px, py, pz, eps)) {
      nx = g[0];
      ny = g[1];
      nz = g[2];
    }
    let shade = shadeOf[q] ?? 1;
    if (occ !== undefined && lo > 0) {
      const osub = occPool.subarray(occAt[bq], occAt[bq + 1]);
      const sh = shadeAt(occ, osub, osub.length, px, py, pz, nx, ny, nz);
      shade = sh < 0 ? Math.min(shade, 0.4) : sh;
    }
    v = out.vertex(px, py, pz, flip * nx, flip * ny, flip * nz, shade * (o.shade?.(qj, qi) ?? 1), o.amount?.(qj, qi, [px, py, pz]) ?? 1);
    crossing[slot] = v;
    return v;
  };

  // A cell wholly the wrap's own is a quad; one the owner's line crosses is the polygon of its own corners and the line's crossings of its edges.
  const poly = new Int32Array(8);
  // The positions and normals as the form stores them, float32 (./out.ts `Out.pos`): the triangles dropped here and the diagonals chosen below are
  // the same in every engine that rounds its sines and cosines otherwise in the last place.
  const pos = out.pos;
  const apart = (a: number, b: number): boolean => Math.hypot((pos[a * 3] ?? 0) - (pos[b * 3] ?? 0), (pos[a * 3 + 1] ?? 0) - (pos[b * 3 + 1] ?? 0), (pos[a * 3 + 2] ?? 0) - (pos[b * 3 + 2] ?? 0)) > 1e-7;
  // A triangle that bridges two surfaces, one behind the other along the rays, lies edge on to the rays, and to the surface's normals at its
  // corners: a flap, not a surface. It is left out, and the wrap that sees that place square draws what is there.
  const nor = out.nor;
  const edgeOn = (fx: number, fy: number, fz: number, v: number): number => (Math.abs(fx * (nor[v * 3] ?? 0) + fy * (nor[v * 3 + 1] ?? 0) + fz * (nor[v * 3 + 2] ?? 0)) < 0.28 ? 1 : 0);
  let cell = 0;
  const tri = (a: number, b: number, c: number): void => {
    if (!apart(a, b) || !apart(b, c) || !apart(c, a)) return;
    const ax = pos[a * 3] ?? 0;
    const ay = pos[a * 3 + 1] ?? 0;
    const az = pos[a * 3 + 2] ?? 0;
    const ux = (pos[b * 3] ?? 0) - ax;
    const uy = (pos[b * 3 + 1] ?? 0) - ay;
    const uz = (pos[b * 3 + 2] ?? 0) - az;
    const vx = (pos[c * 3] ?? 0) - ax;
    const vy = (pos[c * 3 + 1] ?? 0) - ay;
    const vz = (pos[c * 3 + 2] ?? 0) - az;
    let fx = uy * vz - uz * vy;
    let fy = uz * vx - ux * vz;
    let fz = ux * vy - uy * vx;
    const l = Math.hypot(fx, fy, fz);
    if (l < 1e-14) return;
    fx /= l;
    fy /= l;
    fz /= l;
    if (Math.abs(fx * (D[cell * 3] ?? 0) + fy * (D[cell * 3 + 1] ?? 0) + fz * (D[cell * 3 + 2] ?? 0)) < 0.16) return;
    if (o.flaps !== true && edgeOn(fx, fy, fz, a) + edgeOn(fx, fy, fz, b) + edgeOn(fx, fy, fz, c) >= 2) return;
    if (flip > 0) out.tri(a, b, c);
    else out.tri(a, c, b);
  };
  const d2 = (a: number, b: number): number => ((pos[a * 3] ?? 0) - (pos[b * 3] ?? 0)) ** 2 + ((pos[a * 3 + 1] ?? 0) - (pos[b * 3 + 1] ?? 0)) ** 2 + ((pos[a * 3 + 2] ?? 0) - (pos[b * 3 + 2] ?? 0)) ** 2;
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < cells; i++) {
      const i1 = (i + 1) % nu;
      const ka = j * nu + i;
      const kb = j * nu + i1;
      const kc = (j + 1) * nu + i1;
      const kd = (j + 1) * nu + i;
      const oa = state[ka] === OWN;
      const ob = state[kb] === OWN;
      const oc = state[kc] === OWN;
      const od = state[kd] === OWN;
      // Drawn when a corner is the wrap's own and in the open.
      cell = oa ? ka : ob ? kb : oc ? kc : kd;
      if (!((oa && hidden[ka] === 0) || (ob && hidden[kb] === 0) || (oc && hidden[kc] === 0) || (od && hidden[kd] === 0))) continue;
      if (oa && ob && oc && od) {
        const a = put(ka);
        const b = put(kb);
        const c = put(kc);
        const d = put(kd);
        if (d2(b, d) < d2(a, c)) {
          tri(a, b, d);
          tri(b, c, d);
        } else {
          tri(a, b, c);
          tri(a, c, d);
        }
        continue;
      }
      let n = 0;
      if (oa) poly[n++] = put(ka);
      if (oa !== ob) poly[n++] = edge(ka, kb, ka);
      if (ob) poly[n++] = put(kb);
      if (ob !== oc) poly[n++] = edge(kb, kc, count + kb);
      if (oc) poly[n++] = put(kc);
      if (oc !== od) poly[n++] = edge(kc, kd, kd);
      if (od) poly[n++] = put(kd);
      if (od !== oa) poly[n++] = edge(kd, ka, count + ka);
      const p0 = poly[0] ?? 0;
      for (let t = 1; t + 1 < n; t++) {
        const p1 = poly[t] ?? 0;
        const p2 = poly[t + 1] ?? 0;
        tri(p0, p1, p2);
      }
    }
  }
  out.evals += field.evals - evals0;
}
