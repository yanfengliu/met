/**
 * Rays through a field. `cast` walks one ray out from inside the solid and says where the surface a wrap draws is on it: the first place the ray
 * leaves the solid, or ('outer') the last place it leaves it through one of the wrap's own masses, which is single-valued where the solid has a
 * hollow or a gap along the ray (an eye in its socket, an ear off the skull, a nostril) and when another part stands in front. `shadeAt` is the
 * shade a vertex gets from what stands over it, which the page's shadowless interior light cannot give.
 */
import type { Field } from './field.js';

export const OWN = 0;
export const FOREIGN = 1;
export const INSIDE = 2;
export const OUTSIDE = 3;

/** The last cast's answer: the distance along the ray and what was found there. */
export const hit = { t: 0, state: OWN };

/** What a wrap draws: the surface of the owners marked in `mine` (all of it when null) and `margin` past it, and all that lies in a claim. */
export interface Rule {
  readonly mine: Uint8Array | null;
  readonly outer: boolean;
  readonly margin: number;
  /** Balls the wrap draws whatever owns the surface there, as x, y, z, radius: a shoulder's top, seen best from the arm. */
  readonly claims: readonly number[];
  /** Balls the wrap leaves to another, likewise: nothing in them is its own. */
  readonly cedes?: readonly number[];
  /** Owners whose surface is never the wrap's, even in a claim: an eyeball inside the claim of the socket round it. */
  readonly except?: Uint8Array | undefined;
}

function isOwn(field: Field, idx: Int32Array, n: number, x: number, y: number, z: number, rule: Rule): boolean {
  const e = rule.cedes;
  if (e !== undefined) {
    for (let q = 0; q < e.length; q += 4) {
      const ex = x - (e[q] ?? 0);
      const ey = y - (e[q + 1] ?? 0);
      const ez = z - (e[q + 2] ?? 0);
      const r = e[q + 3] ?? 0;
      if (ex * ex + ey * ey + ez * ez < r * r) return false;
    }
  }
  if (rule.except !== undefined && field.ownGap(idx, n, x, y, z, rule.except) > 0) return false;
  const c = rule.claims;
  for (let q = 0; q < c.length; q += 4) {
    const ex = x - (c[q] ?? 0);
    const ey = y - (c[q + 1] ?? 0);
    const ez = z - (c[q + 2] ?? 0);
    const r = c[q + 3] ?? 0;
    if (ex * ex + ey * ey + ez * ez < r * r) return true;
  }
  return rule.mine === null || field.ownGap(idx, n, x, y, z, rule.mine) >= -rule.margin;
}

/**
 * Walks the ray o + t·d from `t0` to `reach`. OWN: `hit.t` is on the surface of a mass whose owner is marked in `mine` (any mass when `mine` is null), or within `margin` of it. FOREIGN: the ray
 * leaves the solid only through other masses, first at `hit.t`. INSIDE: it never leaves. OUTSIDE: it starts outside.
 */
export function cast(field: Field, idx: Int32Array, n: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, t0: number, reach: number, rule: Rule): void {
  const { mine, outer } = rule;
  let lo = t0;
  let dlo = field.evalList(idx, n, ox + dx * lo, oy + dy * lo, oz + dz * lo);
  if (dlo >= 0) {
    hit.t = t0;
    hit.state = OUTSIDE;
    return;
  }
  let inside = true;
  let foreign = -1;
  let own = -1;
  for (let step = 0; step < 96 && lo < reach; step++) {
    let t = lo + Math.max(Math.abs(dlo) * 0.9, 0.0004);
    if (t > reach) t = reach;
    const d = field.evalList(idx, n, ox + dx * t, oy + dy * t, oz + dz * t);
    if (inside && d >= 0) {
      // The crossing, by false position with a bisection guard.
      let a = lo;
      let da = dlo;
      let b = t;
      let db = d;
      for (let it = 0; it < 5 && b - a > 0.00015; it++) {
        let m = a + ((b - a) * -da) / (db - da);
        const edge = (b - a) * 0.1;
        if (m < a + edge) m = a + edge;
        else if (m > b - edge) m = b - edge;
        const dm = field.evalList(idx, n, ox + dx * m, oy + dy * m, oz + dz * m);
        if (dm >= 0) {
          b = m;
          db = dm;
        } else {
          a = m;
          da = dm;
        }
      }
      const te = a + ((b - a) * -da) / (db - da || 1);
      if ((mine === null && rule.cedes === undefined) || isOwn(field, idx, n, ox + dx * te, oy + dy * te, oz + dz * te, rule)) own = te;
      else if (foreign < 0) foreign = te;
      if (!outer) break;
      inside = false;
    } else if (!inside && d < 0) inside = true;
    lo = t;
    dlo = d;
  }
  if (own >= 0) {
    hit.t = own;
    hit.state = OWN;
  } else if (foreign >= 0) {
    hit.t = foreign;
    hit.state = FOREIGN;
  } else {
    hit.t = reach;
    hit.state = INSIDE;
  }
}

/** What shades a vertex: every joined mass of the whole sculpture, in one field, and the lengths its taps use. */
export interface Occluder {
  readonly field: Field;
  /** The figure's scale: 1 for a body 1.75 m tall. */
  readonly scale: number;
  readonly strength: number;
  /** A ball in which the shading is gentler (a face's small forms shade one another less than a body's limbs do): centre, the radius the gentler strength holds to, the radius it has gone by, and that strength. */
  readonly soft?: readonly number[];
}

/** Shade at a point with normal n: 1 in the open, less under an overhang or in a hollow; −1 where the point is buried in the solid. */
export function shadeAt(occ: Occluder, idx: Int32Array, n: number, px: number, py: number, pz: number, nx: number, ny: number, nz: number): number {
  const f = occ.field;
  const s = occ.scale;
  if (f.solidList(idx, n, px, py, pz) < -0.02 * s) return -1;
  // Hollows: how much nearer the solid is than a flat wall would be, at three heights over the surface.
  let hollow = 0;
  const h1 = 0.012 * s;
  const h2 = 0.034 * s;
  const h3 = 0.08 * s;
  let d = f.solidList(idx, n, px + nx * h1, py + ny * h1, pz + nz * h1);
  hollow += 0.45 * Math.min(1, Math.max(0, (h1 - d) / h1));
  d = f.solidList(idx, n, px + nx * h2, py + ny * h2, pz + nz * h2);
  hollow += 0.3 * Math.min(1, Math.max(0, (h2 - d) / h2));
  d = f.solidList(idx, n, px + nx * h3, py + ny * h3, pz + nz * h3);
  hollow += 0.3 * Math.min(1, Math.max(0, (h3 - d) / h3));
  // Overhangs: what stands between the vertex and the light from above, along a ray leaning out from the surface.
  let lx = nx * 0.7;
  let ly = ny * 0.7 + 1;
  let lz = nz * 0.7;
  const ll = Math.hypot(lx, ly, lz) || 1;
  lx /= ll;
  ly /= ll;
  lz /= ll;
  let open = 1;
  const bx = px + nx * 0.006 * s;
  const by = py + ny * 0.006 * s;
  const bz = pz + nz * 0.006 * s;
  for (let k = 0; k < 4; k++) {
    const t = (k === 0 ? 0.03 : k === 1 ? 0.07 : k === 2 ? 0.14 : 0.26) * s;
    const c = (2.6 * f.solidList(idx, n, bx + lx * t, by + ly * t, bz + lz * t)) / t;
    if (c < open) open = c;
  }
  if (open < 0) open = 0;
  const facing = Math.min(1, Math.max(0, (ny + 0.6) / 0.9));
  const over = 1 - 0.62 * (1 - open) * facing;
  let strength = occ.strength;
  const so = occ.soft;
  if (so !== undefined) {
    const r = Math.hypot(px - (so[0] ?? 0), py - (so[1] ?? 0), pz - (so[2] ?? 0));
    const t = Math.min(1, Math.max(0, (r - (so[3] ?? 0)) / ((so[4] ?? 1) - (so[3] ?? 0))));
    strength = (so[5] ?? strength) + (strength - (so[5] ?? strength)) * t * t * (3 - 2 * t);
  }
  return 1 - strength * (1 - (1 - 0.8 * Math.min(1, hollow)) * over);
}
