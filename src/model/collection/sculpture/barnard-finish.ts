/** Narrow modelling on a continuous surface. The hands and feet use the same
 * skin as the torso, so these passes cannot leave detached nails or toe pads. */
import { bell, spot } from './carve.js';
import type { Out } from './out.js';
import { basisFrom, cross, dot, mad, mul, norm, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

/** Recalculate just this net's area-weighted normals after moving its points. */
export function dressSurface(out: Out, first: number, from: number): void {
  out.nor.fill(0, 3 * first);
  const p = out.pos, n = out.nor, indices = out.idx;
  for (let k = from; k < indices.length; k += 3) {
    const a = 3 * (indices[k] ?? 0), b = 3 * (indices[k + 1] ?? 0), c = 3 * (indices[k + 2] ?? 0);
    const x = p[a] ?? 0, y = p[a + 1] ?? 0, z = p[a + 2] ?? 0;
    const ux = (p[b] ?? 0) - x, uy = (p[b + 1] ?? 0) - y, uz = (p[b + 2] ?? 0) - z;
    const vx = (p[c] ?? 0) - x, vy = (p[c + 1] ?? 0) - y, vz = (p[c + 2] ?? 0) - z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (let j = k; j < k + 3; j++) {
      const i = 3 * (indices[j] ?? 0);
      n[i] = (n[i] ?? 0) + nx;
      n[i + 1] = (n[i + 1] ?? 0) + ny;
      n[i + 2] = (n[i + 2] ?? 0) + nz;
    }
  }
  for (let i = 3 * first; i < p.length; i += 3) {
    const nx = n[i] ?? 0, ny = n[i + 1] ?? 0, nz = n[i + 2] ?? 0;
    const scale = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
    n[i] = nx * scale;
    n[i + 1] = ny * scale;
    n[i + 2] = nz * scale;
  }
}

function point(o: Out, j: number): V3 {
  return [o.pos[j] ?? 0, o.pos[j + 1] ?? 0, o.pos[j + 2] ?? 0];
}

function put(o: Out, j: number, v: V3): void {
  o.pos[j] = v[0];
  o.pos[j + 1] = v[1];
  o.pos[j + 2] = v[2];
}

/** The nails cut into the ends of the spreading fingers. The visible
 * surface flattens across a rounded square, then dips into its margin. */
type Nail = readonly [tip: V3, axis: V3, dorsal: V3, radius: number];
const spread: Nail[] = [
  [[90, 1431, 212], [33, -14, -24], [.18, .56, 1], 16],
  [[76, 1375, 257], [23, -18, -23], [.29, .41, 1], 18],
  [[35, 1336, 286], [10, -19, -7], [.3, .3, 1], 16],
  [[-11, 1317, 264], [11, -9, -11], [.06, .1, 1], 15],
  [[662, 1300, -118], [-11, -15, 19], [.74, .1, .46], 17],
  [[635, 1176, -164], [-6, -26, 13], [.56, -.31, -.9], 15],
  [[524, 1220, -143], [-32, 2, 15], [.1, -.9, -.4], 17],
];

function nail(o: Out, first: number, [tip, axis, dorsal, radius]: Nail): void {
  const [side, along, back] = basisFrom(axis, dorsal);
  for (let i = first * 3; i < o.pos.length; i += 3) {
    if (Math.abs((o.pos[i + 1] ?? 0) - tip[1]) > radius * 2.5) continue;
    const p = point(o, i), d = mul(sub(p, tip), 1 / radius);
    const z = dot(d, back);
    if (z <= .28 || z > 1.37) continue;
    const x = dot(d, side), y = dot(d, along);
    if (Math.abs(x) > .88 || y < -2.25 || y > .91) continue;
    const t = ((y + .11 - .17 * x * x) / .77) ** 4 + (x / .645) ** 4;
    const edge = Math.exp(-1.46 * (.93 - t) ** 2) * smooth(1.25, .55, y);
    const plate = smooth(1.24, .23, t);
    const mask = smooth(.27, .64, z) * smooth(1.37, 1.1, z);
    const joint = spot(x / .66, (y + 1.73) / .25);
    const cap = .5 * (1 - z) * plate + .077 * plate - .12 * edge - .092 * joint;
    put(o, i, mad(p, back, radius * mask * cap));
    o.shade[i / 3] = 1 - mask * (.27 * edge + .16 * joint);
  }
}

/** The lifted feet curl back against the ball, with the smaller toes
 * tightly pressed together. Coordinates are in the ankle frames. */
function sole(o: Out, first: number, left: boolean): void {
  const heel: V3 = left ? [-731, 486, -38] : [-1001, 202, 538];
  const f = norm(left ? [-.65, -.74, -.16] : [-.88, .45, .18]);
  const side = norm(cross(left ? [.26, .17, -1] : [.33, .25, -1], f));
  const up = cross(f, side);
  const scale = left ? 2.92 : 3.23, s = left ? 1 : -1;
  for (let i = first * 3; i < o.pos.length; i += 3) {
    const px = o.pos[i] ?? 0, pz = o.pos[i + 2] ?? 0;
    if (left ? px > -716 || pz > 95 : px > -973 || pz < 303) continue;
    const p = point(o, i), d = mul(sub(p, heel), 1 / scale);
    const x = s * dot(d, side), y = dot(d, up), z = dot(d, f);
    if (z < 9 || Math.abs(x) > 34 || Math.abs(y) > 50) continue;
    const pad = spot((z - 71) / 18, (x + 8) / 28);
    const ball = smooth(44, 79, z), curl = smooth(79, 105, z);
    let turn = 0;
    for (const edge of [-15.25, -2.2, 8.95, 18.95]) {
      const v = x - edge;
      turn -= v * bell(v / 3.73);
    }
    const back = smooth(27, 16, y);
    const small = smooth(-28, 6, x);
    const compressed = left && o.far;
    const forward = compressed ? -1.6 * ball : 4.7 * ball - curl * (4.5 + 1.3 * small);
    const raise = compressed ? 3.4 * small * curl : 5.4 * small * curl - 4.8 * pad * back;
    const spread = (o.far ? .59 : .77) * smooth(81, 90, z) * turn - ball * x * .036;
    const next = mad(mad(mad(p, side, s * spread * scale), f, forward * scale), up, raise * scale);
    put(o, i, next);
  }
}

export function extremities(o: Out, first: number, from: number, lying: boolean): void {
  if (lying) {
    sole(o, first, true);
    sole(o, first, false);
  } else if (!o.far) {
    for (const shape of spread) nail(o, first, shape);
  } else return;
  dressSurface(o, first, from);
}
