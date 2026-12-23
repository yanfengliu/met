/**
 * A classical head in the round: skull, brow, eyes with their lids, a straight nose, lips, jaw and ears, and hair as the works wear it. Measures are metres on a
 * head 23 cm high, about the middle between the ears, x to the figure's left. The face is no one's portrait; the works' own heads were read for hair, age and beard
 * alone. Features stand a little prouder than in life, as Roman copyists drilled them to be read from the floor. Worker-safe.
 */
import { CARVE } from '../sculpture/field.js';
import type { Disp, Field, MassOptions } from '../sculpture/field.js';
import { basisFrom, hash, mix, noise, sub } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import type { Frame } from './frame.js';

export interface Face {
  readonly hair: 'curls' | 'locks' | 'waves' | 'bun' | 'hood' | 'none';
  readonly beard?: boolean;
  readonly female?: boolean;
  /** A goddess's face: the jaw drawn in to a small chin, the hair swept back from the parting to either side of the forehead. */
  readonly oval?: boolean;
  /** 0 for a youth, 1 for an old face: sunken eyes and cheeks. */
  readonly age?: number;
  /** A band or wreath round the hair. */
  readonly band?: boolean;
  /** Small horns and pointed ears. */
  readonly goat?: boolean;
}

/**
 * Hair in locks: every lock a comma about `size` across that lies along the way hair grows from the crown, or, as `wild` goes to 1, any way at all; its strands are
 * cut in along it. `high` is how proud the locks stand.
 */
export function tufts(at: Frame, size: number, high: number, wild: number): Disp {
  const { o, m } = at;
  return (x, y, z) => {
    const dx = x - o[0], dy = y - o[1], dz = z - o[2];
    const a = m[0][0] * dx + m[0][1] * dy + m[0][2] * dz, b = m[1][0] * dx + m[1][1] * dy + m[1][2] * dz, c = m[2][0] * dx + m[2][1] * dy + m[2][2] * dz;
    const l = Math.sqrt(a * a + b * b + c * c) || 1;
    const nx = a / l, ny = b / l, nz = c / l;
    // Away from a crown a little behind the top of the head.
    let gx = 0.0 - nx, gy = 0.94 - ny, gz = -0.34 - nz;
    const lift = gx * nx + gy * ny + gz * nz;
    gx -= lift * nx; gy -= lift * ny; gz -= lift * nz;
    const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    const u = a / size, v = b / size, w = c / size;
    const i = Math.floor(u - 0.5), j = Math.floor(v - 0.5), k = Math.floor(w - 0.5);
    let best = Infinity, second = Infinity, along = 0, over = 0;
    for (let q = 0; q < 8; q += 1) {
      const p = i + (q & 1), r = j + ((q >> 1) & 1), t = k + (q >> 2);
      const h1 = hash(p, r, t), h2 = hash(r, t, p + 7), h3 = hash(t, p, r + 13);
      const ex = u - p - 0.5 - 0.95 * (h1 - 0.5), ey = v - r - 0.5 - 0.95 * (h2 - 0.5), ez = w - t - 0.5 - 0.95 * (h3 - 0.5);
      const e = ex * ex + ey * ey + ez * ez;
      // However it lies, a lock this far off is neither the nearest nor the next.
      if (0.279 * e > second) continue;
      // The lock's own way, in the scalp's plane.
      const s = (h1 * 7.1) % 1 - 0.5, turn = wild * 6.28 * s + (1 - wild) * 0.9 * s;
      const cs = -Math.cos(turn) / gl, sn = Math.sin(turn) / gl;
      const tx = gx * cs + (ny * gz - nz * gy) * sn, ty = gy * cs + (nz * gx - nx * gz) * sn, tz = gz * cs + (nx * gy - ny * gx) * sn;
      const f = ex * tx + ey * ty + ez * tz;
      const d = e - 0.72 * f * f;
      if (d < best) { second = best; best = d; along = f; over = ex * (ny * tz - nz * ty) + ey * (nz * tx - nx * tz) + ez * (nx * ty - ny * tx); } else if (d < second) second = d;
    }
    const edge = Math.min(1, (Math.sqrt(second) - Math.sqrt(best)) * 2.6);
    const strand = Math.abs(Math.cos(7.5 * (over + 0.7 * along * along) + 0.6));
    return high * (0.95 * Math.sqrt(edge) * (0.8 - 0.35 * along) + 0.3 * strand * edge - 0.55);
  };
}

/** Combed hair: strands that run back over the head on each side of a parting, in slow waves. `sway` is how much they wave. */
export function combed(at: Frame, strands: number, high: number, sway: number): Disp {
  const { o, m } = at;
  return (x, y, z) => {
    const dx = x - o[0], dy = y - o[1], dz = z - o[2];
    const a = m[0][0] * dx + m[0][1] * dy + m[0][2] * dz, b = m[1][0] * dx + m[1][1] * dy + m[1][2] * dz, c = m[2][0] * dx + m[2][1] * dy + m[2][2] * dz;
    // The angle round the axis from the forehead to the nape's knot, which strands follow.
    const turn = Math.atan2(Math.abs(a) + 0.004, b * 0.94 + c * 0.34 + 0.035);
    const u = turn * strands + sway * Math.sin(62 * (c - 0.4 * b) + 2.4 * turn) + 1.1 * noise(a * 26, b * 26, c * 26);
    const ridge = Math.abs(Math.cos(u));
    return high * (Math.sqrt(ridge) - 0.62) + 0.3 * high * Math.abs(Math.cos(3 * u + 1)) - (Math.abs(a) < 0.006 ? high * 0.5 : 0);
  };
}

/** Puts the head on `f`; `neck` is where the neck leaves the chest. */
export function head(f: Field, at: Frame, face: Face): void {
  const { female = false, age = 0, beard = false, oval = false } = face;
  const e = (x: number, y: number, z: number, r: V3, o: MassOptions = {}, turn: V3 = [0, 0, 0]): void => { f.ellipsoid(at.p(x, y, z), r, at.turned(...turn), o); };
  const rod = (points: readonly V3[], radii: readonly number[], o: MassOptions, s = 1): void => {
    for (let i = 1; i < points.length; i += 1) {
      const [p = [0, 0, 0], q = [0, 0, 0]] = [points[i - 1], points[i]];
      const a = at.p(s * p[0], p[1], p[2]), b = at.p(s * q[0], q[1], q[2]);
      const r0 = radii[i - 1] ?? 0.003, r1 = radii[i] ?? 0.003;
      f.cone(a, b, [r0, r0], [r1, r1], basisFrom(sub(b, a), at.m[2]), o);
    }
  };
  const soft = oval ? 0.72 : female ? 0.88 : 1, chin = oval ? 0.8 : 1;
  e(0, 0.032, -0.016, [0.0735, 0.083, 0.091], { k: 0.02 });
  e(0, 0.036, 0.03, [0.06, 0.047, 0.055], { k: 0.03 });
  e(0, -0.034, 0.021, [oval ? 0.047 : 0.055 * soft + 0.002, 0.072, 0.063], { k: 0.03 });
  e(0, -0.099, 0.0725, [0.0205 * soft, 0.0165 * chin, 0.0175 * chin], { k: 0.014 });
  for (const s of [-1, 1]) {
    rod([[0.046 * soft, -0.05, 0], [0.039 * soft, -0.08, 0.028], [0.012 * chin, -0.099, 0.064]], [0.02 * chin, 0.018 * chin, 0.015 * chin], { k: 0.024 }, s);
    e(s * 0.041 * mix(1, soft, 0.5), -0.022, 0.056, [0.022, 0.0175, 0.018], { k: 0.022 });
    e(s * 0.032, female ? -0.046 : -0.054, female ? 0.056 : 0.054, [0.024, 0.03, 0.021 - 0.012 * age], { k: 0.022 });
    // The brow's edge runs into the nose in one sweep.
    rod([[0.0062, 0.011, 0.0885], [0.02, 0.0172, female ? 0.0838 : 0.0858], [0.035, 0.0172, female ? 0.0768 : 0.0788], [0.053, 0.007, 0.061]], female ? [0.005, 0.0045, 0.0045, 0.0045] : [0.0064, 0.0058, 0.0057, 0.0053], { k: 0.018 }, s);
    e(s * 0.0325, -0.002, 0.0868, [0.0205, 0.0118 + 0.002 * age, 0.0125 + 0.005 * age], { op: CARVE, k: 0.008 });
    e(s * 0.0318, -0.0035, 0.0668 - 0.002 * age, [0.0165, 0.0112, 0.0146], { k: 0.002 });
    rod([[0.0152, -0.0062, 0.0738], [0.0225, 0.0028, 0.0796], [0.032, 0.0055, 0.0806], [0.042, 0.002, 0.0755], [0.0505, -0.0068, 0.0655]], [0.0024, 0.0033, 0.0036, 0.0033, 0.0026], { k: 0.004 }, s);
    rod([[0.0152, -0.0062, 0.0738], [0.0245, -0.0135, 0.0774], [0.035, -0.0142, 0.0764], [0.0505, -0.0068, 0.0655]], [0.0022, 0.0026, 0.0026, 0.0022], { k: 0.004 }, s);
    // The cheek rises to the lid, so that no groove is left under it narrower than the net's cells.
    if (age < 0.4) e(s * 0.0325, -0.0168, 0.0687, [0.017, 0.0064, 0.0116], { k: 0.0035 }, [0, s * 13, s * -8]);
    e(s * 0.0108, -0.0372, 0.0895, [0.0068, 0.0068, 0.0115], { k: 0.0055 });
    if (age > 0.4) rod([[0.017, -0.036, 0.087], [0.03, -0.062, 0.075]], [0.004, 0.003], { op: CARVE, k: 0.012 }, s);
    if (face.hair !== 'hood') {
      const lean = face.goat ? s * -18 : 0;
      e(s * 0.0715, -0.012, -0.009, face.goat ? [0.0085, 0.036, 0.016] : [0.0085, oval ? 0.022 : 0.0285, 0.0165], { k: 0.005 }, [-12, s * 24, lean]);
      e(s * 0.0805, -0.005, -0.004, [0.0055, 0.0135, 0.0075], { op: CARVE, k: 0.004 }, [-12, s * 24, 0]);
      e(s * 0.069, oval ? -0.03 : -0.037, -0.002, [0.007, 0.0085, 0.0075], { k: 0.006 });
    }
  }
  // The nose: a wedge from the brow, deep enough to stand in the face.
  const nose = (a: V3, b: V3, ra: readonly [number, number], rb: readonly [number, number], k: number): void => { f.cone(at.p(...a), at.p(...b), ra, rb, basisFrom(sub(at.p(...b), at.p(...a)), at.m[2]), { k }); };
  nose([0, 0.016, 0.082], [0, -0.012, 0.086], [0.0085, 0.0105], [0.009, 0.0135], 0.009);
  nose([0, -0.012, 0.086], [0, -0.034, 0.0925], [0.009, 0.0135], [0.0105, 0.0185], 0.006);
  e(0, -0.037, 0.1025, [0.0092, 0.0078, 0.0098], { k: 0.006 });
  // Lips and chin.
  e(0, -0.062, 0.063, [0.0295, 0.024, 0.0265], { k: 0.014 });
  for (const s of [-1, 1]) {
    e(s * 0.0058, -0.0445, 0.0965, [0.0032, 0.0028, 0.0055], { op: CARVE, k: 0.002 });
    rod([[0, -0.0578, 0.0898], [0.011, -0.0592, 0.0867], [0.022, -0.0648, 0.0772]], [0.0052, 0.0046, 0.0022], { k: 0.005 }, s);
    rod([[0, -0.0714, 0.0884], [0.01, -0.0706, 0.0857], [0.0205, -0.0664, 0.0776]], [0.0061, 0.0053, 0.0022], { k: 0.005 }, s);
    rod([[0, -0.0646, 0.0972], [0.011, -0.0648, 0.0931], [0.0215, -0.0662, 0.0835]], [0.0021, 0.0021, 0.0017], { op: CARVE, k: 0.004 }, s);
  }
  e(0, -0.0825, 0.0905, [0.013, 0.0038, 0.0055], { op: CARVE, k: 0.009 });
  if (beard) {
    // Its curls hang from the cheeks and gather under the chin; the lips stay free.
    const o: MassOptions = { k: 0.004, disp: tufts(at, 0.027, 0.0095, 0.55), reach: 0.013 };
    for (const s of [-1, 1]) {
      e(s * 0.054, -0.052, 0.018, [0.02, 0.043, 0.032], o);
      e(s * 0.036, -0.09, 0.052, [0.026, 0.028, 0.028], o);
      rod([[0.004, -0.0525, 0.0965], [0.02, -0.057, 0.09], [0.033, -0.071, 0.077]], [0.0052, 0.006, 0.004], { k: 0.003 }, s);
    }
    e(0, -0.116, 0.066, [0.033, 0.036, 0.031], o);
    e(0, -0.092, 0.086, [0.016, 0.011, 0.012], o);
  }
  hair(f, at, face, e);
}

function hair(f: Field, at: Frame, face: Face, e: (x: number, y: number, z: number, r: V3, o?: MassOptions, turn?: V3) => void): void {
  switch (face.hair) {
    case 'curls': {
      const o: MassOptions = { k: 0.003, disp: tufts(at, 0.031, 0.0125, 1), reach: 0.016 };
      e(0, 0.044, -0.024, [0.0815, 0.084, 0.0905], o);
      e(0, 0.082, 0.04, [0.054, 0.029, 0.041], o);
      for (const s of [-1, 1]) e(s * 0.064, 0.03, 0.012, [0.0185, 0.038, 0.03], o);
      e(0, -0.018, -0.07, [0.06, 0.048, 0.032], o);
      break;
    }
    case 'locks': {
      const o: MassOptions = { k: 0.003, disp: tufts(at, 0.03, 0.0075, 0.12), reach: 0.011 };
      e(0, 0.042, -0.022, [0.0785, 0.0815, 0.0895], o);
      e(0, 0.07, 0.034, [0.061, 0.032, 0.055], o, [16, 0, 0]);
      for (const s of [-1, 1]) e(s * 0.068, 0.014, 0.018, [0.0095, 0.034, 0.02], o);
      e(0, -0.018, -0.066, [0.058, 0.045, 0.032], o);
      break;
    }
    case 'waves':
    case 'bun': {
      const o: MassOptions = { k: 0.003, disp: combed(at, 9, 0.0085, 0.9), reach: 0.013 };
      e(0, 0.042, -0.02, [0.082, 0.079, 0.0925], o);
      if (face.oval) {
        for (const s of [-1, 1]) {
          e(s * 0.032, 0.078, 0.041, [0.042, 0.02, 0.036], o, [22, s * 14, s * -38]);
          e(s * 0.059, 0.026, 0.026, [0.024, 0.044, 0.044], o, [0, s * 16, s * -14]);
        }
      } else {
        e(0, 0.078, 0.036, [0.054, 0.024, 0.045], o, [18, 0, 0]);
        for (const s of [-1, 1]) e(s * 0.052, 0.034, 0.03, [0.027, 0.034, 0.044], o, [0, s * 20, s * -24]);
      }
      if (face.hair === 'bun') {
        const knot: MassOptions = { k: 0.006, disp: tufts(at, 0.03, 0.007, 0.8), reach: 0.012 };
        e(0, 0.012, -0.122, [0.04, 0.034, 0.034], knot);
        e(0, -0.022, -0.09, [0.042, 0.03, 0.03], o);
      } else e(0, -0.02, -0.07, [0.058, 0.046, 0.032], o);
      break;
    }
    case 'hood':
    case 'none':
  }
  if (face.band) {
    // A ring round the head, leaning back.
    for (let i = 0; i < 16; i += 1) {
      const [a, b] = [i, i + 1].map((j) => (j * Math.PI) / 8) as [number, number];
      const p = (t: number): V3 => at.p(0.084 * Math.sin(t), 0.052 + 0.02 * Math.cos(t), -0.018 + 0.098 * Math.cos(t));
      f.cone(p(a), p(b), [0.0065, 0.0065], [0.0065, 0.0065], basisFrom(sub(p(b), p(a)), at.m[1]), { k: 0.003 });
    }
  }
  if (face.goat) {
    for (const s of [-1, 1]) f.cone(at.p(s * 0.028, 0.1, 0.05), at.p(s * 0.034, 0.142, 0.022), [0.011, 0.011], [0.006, 0.006], basisFrom(at.d(s * 0.2, 1, -0.6), at.m[2]), { k: 0.004 });
  }
}
