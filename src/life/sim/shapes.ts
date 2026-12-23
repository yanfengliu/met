/** Things people walk round: upright boxes square to the world and round columns, seen from above. Metres. */
export interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

export interface Round {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

export type Solid = Box | Round;

export const isRound = (s: Solid): s is Round => 'r' in s;

export interface Away {
  /** Distance to the solid's edge, negative inside, and the way out. */
  d: number;
  nx: number;
  nz: number;
}

/** The nearest edge of a solid. */
export function away(s: Solid, x: number, z: number, into: Away): Away {
  if (isRound(s)) {
    const dx = x - s.x, dz = z - s.z, l = Math.sqrt(dx * dx + dz * dz);
    into.d = l - s.r;
    into.nx = l > 1e-9 ? dx / l : 1;
    into.nz = l > 1e-9 ? dz / l : 0;
    return into;
  }
  const cx = Math.min(s.x1, Math.max(s.x0, x)), cz = Math.min(s.z1, Math.max(s.z0, z)), dx = x - cx, dz = z - cz;
  if (dx !== 0 || dz !== 0) {
    const l = Math.sqrt(dx * dx + dz * dz);
    into.d = l;
    into.nx = dx / l;
    into.nz = dz / l;
    return into;
  }
  // Inside: out by the nearest side.
  const w = x - s.x0, e = s.x1 - x, n = z - s.z0, f = s.z1 - z, least = Math.min(w, e, n, f);
  into.d = -least;
  into.nx = least === w ? -1 : least === e ? 1 : 0;
  into.nz = into.nx !== 0 ? 0 : least === n ? -1 : 1;
  return into;
}

/** Whether a straight walk from a to b passes nearer than `room` to the solid. A box is taken with square corners. */
export function blocks(s: Solid, ax: number, az: number, bx: number, bz: number, room: number): boolean {
  const dx = bx - ax, dz = bz - az;
  if (isRound(s)) {
    const l2 = dx * dx + dz * dz, t = l2 > 0 ? Math.min(1, Math.max(0, ((s.x - ax) * dx + (s.z - az) * dz) / l2)) : 0;
    const px = ax + dx * t - s.x, pz = az + dz * t - s.z, r = s.r + room;
    return px * px + pz * pz < r * r;
  }
  const x0 = s.x0 - room, x1 = s.x1 + room, z0 = s.z0 - room, z1 = s.z1 + room;
  if ((ax <= x0 && bx <= x0) || (ax >= x1 && bx >= x1) || (az <= z0 && bz <= z0) || (az >= z1 && bz >= z1)) return false;
  let t0 = 0, t1 = 1;
  if (Math.abs(dx) > 1e-12) {
    const u = (x0 - ax) / dx, v = (x1 - ax) / dx;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
  }
  if (Math.abs(dz) > 1e-12) {
    const u = (z0 - az) / dz, v = (z1 - az) / dz;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
  }
  return t0 < t1;
}
