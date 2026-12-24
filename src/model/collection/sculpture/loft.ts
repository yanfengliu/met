/**
 * How far a point is from a loft (./field.ts): sections along a spine, each a superellipse with a half width, a depth to the front and one to the back and an
 * exponent for each. `loftAt` measures along the section's radius, which does for limbs and trunks; `sheetAt` measures to the surface itself, as true near it on a
 * wide flat section or a flaring one as on a round one, and is shut at both ends: for a sheet of cloth, a belt, whatever shows an end. Worker-safe.
 */

/** A station: centre, tangent, side axis, front axis, half width, front depth, back depth, front exponent, back exponent. */
export const STATION = 17;

export function loftAt(s: Float64Array, n: number, grow: number, x: number, y: number, z: number): number {
  const last = n - 1;
  const e = last * STATION;
  const ax = s[0] ?? 0;
  const ay = s[1] ?? 0;
  const az = s[2] ?? 0;
  const bx = (s[e] ?? 0) - ax;
  const by = (s[e + 1] ?? 0) - ay;
  const bz = (s[e + 2] ?? 0) - az;
  // The station whose plane holds the point: from the chord, then two steps along the spine itself.
  let u = (((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz)) * last;
  let a = 0;
  let f = 0;
  let px = 0;
  let py = 0;
  let pz = 0;
  let along = 0;
  for (let it = 0; it < 3; it++) {
    if (u < 0) u = 0;
    else if (u > last) u = last;
    const i = u >= last ? last - 1 : Math.floor(u);
    f = u - i;
    a = i * STATION;
    const b = a + STATION;
    const sx = (s[b] ?? 0) - (s[a] ?? 0);
    const sy = (s[b + 1] ?? 0) - (s[a + 1] ?? 0);
    const sz = (s[b + 2] ?? 0) - (s[a + 2] ?? 0);
    px = x - ((s[a] ?? 0) + sx * f);
    py = y - ((s[a + 1] ?? 0) + sy * f);
    pz = z - ((s[a + 2] ?? 0) + sz * f);
    along = px * ((s[a + 3] ?? 0) + ((s[b + 3] ?? 0) - (s[a + 3] ?? 0)) * f) + py * ((s[a + 4] ?? 0) + ((s[b + 4] ?? 0) - (s[a + 4] ?? 0)) * f) + pz * ((s[a + 5] ?? 0) + ((s[b + 5] ?? 0) - (s[a + 5] ?? 0)) * f);
    if (it < 2) u += along / Math.sqrt(sx * sx + sy * sy + sz * sz);
  }
  const b = a + STATION;
  const at = (k: number): number => (s[a + k] ?? 0) + ((s[b + k] ?? 0) - (s[a + k] ?? 0)) * f;
  const qx = px * at(6) + py * at(7) + pz * at(8);
  const qz = px * at(9) + py * at(10) + pz * at(11);
  const front = qz >= 0;
  const w = at(12) + grow;
  const depth = (front ? at(13) : at(14)) + grow;
  const nn = front ? at(15) : at(16);
  const rho = (Math.abs(qx / w) ** nn + Math.abs(qz / depth) ** nn) ** (1 / nn);
  const dr = rho > 1e-6 ? Math.sqrt(qx * qx + qz * qz) * (1 - 1 / rho) : -Math.min(w, depth);
  // Past either end the loft is closed flat.
  const over = u <= 0 ? -along : u >= last ? along : 0;
  return over > 0 ? (dr > 0 ? Math.sqrt(dr * dr + over * over) : over) : dr;
}

/** As `loftAt`, but true to first order all over the surface, and closed flat by the planes of its first station and its last. */
export function sheetAt(s: Float64Array, n: number, x: number, y: number, z: number): number {
  const last = n - 1, e = last * STATION;
  const g = (k: number): number => s[k] ?? 0;
  const bx = g(e) - g(0), by = g(e + 1) - g(1), bz = g(e + 2) - g(2);
  let u = (((x - g(0)) * bx + (y - g(1)) * by + (z - g(2)) * bz) / (bx * bx + by * by + bz * bz)) * last;
  let a = 0, f = 0, px = 0, py = 0, pz = 0, long = 1;
  // The station whose plane holds the point: from the chord, then along the spine until it stays, for stations may stand close at one end and far apart at the other.
  for (let it = 0; it < 9; it++) {
    u = u < 0 ? 0 : u > last ? last : u;
    const i = u >= last ? last - 1 : Math.floor(u);
    f = u - i;
    a = i * STATION;
    const sx = g(a + STATION) - g(a), sy = g(a + STATION + 1) - g(a + 1), sz = g(a + STATION + 2) - g(a + 2);
    long = Math.sqrt(sx * sx + sy * sy + sz * sz);
    px = x - (g(a) + sx * f);
    py = y - (g(a + 1) + sy * f);
    pz = z - (g(a + 2) + sz * f);
    const t = (k: number): number => g(a + k) + (g(a + STATION + k) - g(a + k)) * f;
    const step = (px * t(3) + py * t(4) + pz * t(5)) / long;
    if (Math.abs(step) < 1e-4 || it === 8 || (step < 0 ? u <= 0 : u >= last)) break;
    u += step;
  }
  const at = (k: number): number => g(a + k) + (g(a + STATION + k) - g(a + k)) * f;
  const qx = px * at(6) + py * at(7) + pz * at(8), qz = px * at(9) + py * at(10) + pz * at(11);
  const front = qz >= 0, side = front ? 13 : 14, w = at(12), depth = at(side), nn = at(side + 2);
  const X = Math.abs(qx / w), Z = Math.abs(qz / depth), rho = (X ** nn + Z ** nn) ** (1 / nn);
  let d = -Math.min(w, depth);
  if (rho > 1e-3) {
    // The slope of the section's measure: across it, to its front, and along the spine, where the section widens or narrows.
    const c = rho ** (1 - nn), gx = (c * X ** (nn - 1)) / w, gz = (c * Z ** (nn - 1)) / depth;
    const gs = (c * ((X ** nn * (g(a + STATION + 12) - g(a + 12))) / w + (Z ** nn * (g(a + STATION + side) - g(a + side))) / depth)) / long;
    // No point in a sheet is further from its skin than the sheet is thick.
    d = Math.max(d, (rho - 1) / Math.sqrt(gx * gx + gz * gz + gs * gs));
  }
  const over = Math.max((g(0) - x) * g(3) + (g(1) - y) * g(4) + (g(2) - z) * g(5), (x - g(e)) * g(e + 3) + (y - g(e + 1)) * g(e + 4) + (z - g(e + 2)) * g(e + 5));
  return over > 0 ? (d > 0 ? Math.sqrt(d * d + over * over) : over) : Math.max(d, over);
}
