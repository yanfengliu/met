/** Flared palm at the planted shin. Alternate courses of leaf bases, a
 * narrow incised rib with spreading leaflets and the two bunches of dates. */
import { bell, oval, shell, spot, TAU, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

const axes = (y: number): readonly [number, number] => [-254 - 54 * y / 701, -69 + 27 * y / 701];

/** Five staggered courses of leaf bases. The exposed ridges taper towards
 * their upper edges. Three adjoining scales have lost much of their relief.
 * The fracture crosses the gap from the scale above, ending in a high lip. */
function bark(a: number, h: number, t: number, course: number, g: number): readonly [number, number] {
  const s = Math.sin(a), c = Math.cos(a);
  const k = 8 * a / TAU - .5 * course + .066 - .024 * Math.sin(course + 3 * a);
  const u = 2 * (k - Math.round(k));
  const v = Math.abs(u), edge = .987 - .402 * t + g * .04;
  const rim = bell((v - edge + .071) / .131);
  const plate = smooth(edge + .17, edge - .073, v);
  const rise = smooth(0, .72, t);
  const corner = smooth(.908, .991, t);
  const body = 7.81 + 6.63 * rise + 1.48 * rim - 1.2 * u * u - 2.71 * corner;
  const x = 80 * s;
  const split = smooth(.56, .95, c) * Math.min(1, 1.71 * (
    spot((x + 4 + .026 * (h - 221)) / 20, (h - 224 - .29 * x) / 35) +
    spot((x - 16 - .211 * (h - 287)) / 12.6, (h - 282) / 41) +
    spot((x + 41 + .541 * (h - 151)) / 10, (h - 152) / 12)));
  const nick = spot((h - 92) / 9, (s - .17) / .082) + spot((h - 391) / 16, (s + .108) / .16);
  const line = bell((h - 194 - .358 * x) / 6.4);
  const loss = split * (7.41 + 4.14 * line + 3.49 * g) + 5.14 * nick;
  const r = 82.6 - 15.3 * Math.min(h / 278, 1) + plate * body * (1 - .731 * split) +
    1.31 * g - loss + 1.3 * Math.sin(4 * a + .02 * h);
  const shade = .867 + .127 * plate + .119 * rim + g * (.093 + .135 * split)
    - .069 * (1 - rise) - .13 * split * line;
  return [r, shade];
}

function fronds(a: number, u: number, g: number): readonly [number, number, number] {
  // The incisions rise to a point on either side of the narrow midrib.
  // They peter out in the stone behind each fruit cluster.
  const turns = a * 3 / TAU;
  const s = 2 * (turns - Math.round(turns)), b = Math.abs(s);
  const rise = (1 - Math.exp(-2.81 * b)) * smooth(.967, .76, b);
  const height = u + .237 * rise * smooth(0, .239, u) * smooth(1, .55, u);
  const y = 418 + 283 * height;
  const rib = 8.91 * bell(s / (.075 - .038 * u)) - 3.53 * bell((b - .069) / .031);
  const phase = 7.43 * u - .081 * s - .102 * Math.sin(a * 3 + 2.2 * u)
    - .588 * rise * smooth(.52, 1, u) + .024 * g;
  const t = phase - Math.floor(phase);
  const cut = bell((t - .193) / .105);
  const mask = smooth(.031, .166, b) * smooth(.944, .65, b) * smooth(.119, .334, u);
  const fan = (3.03 * Math.sin(Math.PI * t) - 3.84 * cut) * mask;
  const crown = smooth(.91, 1, u);
  const depth = (rib + fan) * smooth(0, .112, u) * smooth(1.024, .94, u);
  const r = 67.6 + 49.7 * height ** 1.06 + depth + 1.62 * g + 1.93 * Math.sin(3 * a + 1.03);
  return [r - 3.63 * crown, y, .931 + .01 * depth + .064 * g - .179 * mask * cut - .031 * crown];
}

function trunk(o: Out): void {
  const tick = o.far ? [0, .411, .8, .927] : [0, .095, .34, .571, .785, .921, .965];
  const n = o.far ? 40 : 112, lower = tick.length * 5, upper = o.far ? 18 : 43;
  const steps = lower + upper + (o.far ? 1 : 3);
  const shade = new Float32Array(n * (steps + 1));
  shell(o, n, steps, (a, t) => {
    const j = Math.round(t * steps), s = Math.sin(a), c = Math.cos(a);
    const g = noise(14 * s, j * .977, 14 * c);
    const chisel = noise(4 * s, j * .251, 5 * c);
    let y: number, r: number, light: number;
    if (j < lower) {
      const course = Math.floor(j / tick.length), k = tick[j % tick.length] ?? 0;
      const h = 83.6 * (course + k);
      const ripple = 2.44 * noise(6 * s, h / 21, 5 * c) + 1.22 * Math.sin(6 * a + .0065 * h) + 1.16 * noise(16 * c, h / 17, 12 * s);
      y = h + ripple * smooth(0, 28, h) * smooth(419, 373, h);
      [r, light] = bark(a, h, k, course, g);
    } else {
      const u = Math.min(1, (j - lower) / upper);
      [r, y, light] = fronds(a, u, g);
      const k = Math.max(0, j - upper - lower) / (steps - lower - upper);
      r *= 1 - .97 * k;
      y += (1.24 * g + 1.42 * chisel - 3.72 * c * u) * smooth(0, .18, u) * (1 - k) + 1.68 * k;
      light += k * (.983 - light);
    }
    const [x, z] = axes(y);
    shade[j * n + Math.round(a * n / TAU)] = light;
    return [x + r * s, y, z + 1.014 * r * c];
  }, (a, t) => shade[Math.round(t * steps) * n + Math.round(a * n / TAU)] ?? 1);
}

function cluster(o: Out, side: number): void {
  const s = side < 0 ? -.781 : .778, c = Math.sqrt(1 - s * s);
  const w = -295 + s * 86, h = side > 0 ? 520 : 501, d = -48 + c * 88;
  const basis = turn(50 * side, 4, -4 * side);
  if (o.far) {
    // Keep all the courses of fruit on the distant silhouette. Alternate
    // their phase, as in the individual stones in the closer model.
    oval(o, [w, h, d], [49, 75, 46], basis, [19, 21], ([x, y, z], a, t) => {
      const row = Math.cos(10 * Math.PI * t);
      const dimple = Math.cos(7 * a + 1.53 * row);
      const r = 1 + .092 * dimple + .061 * row;
      return [x * r, y, z * r];
    });
    return;
  }
  oval(o, [w, h, d], [43, 70, 40], basis, [9, 15]);
  const sizes = [3, 4, 5, 5, 4, 3];
  for (const [j, count] of sizes.entries()) {
    const lat = ((j - 2.5) * .44);
    const q = Math.cos(lat);
    for (let i = 0; i < count; i++) {
      const a = .91 * side + (i - (count - 1) / 2) * .742 + .14 * Math.sin(j * 2.95);
      const x = w + 37 * Math.sin(a) * q, y = h + 59 * Math.sin(lat);
      const z = d + 36 * Math.cos(a) * q;
      const irregular = noise(i * 1.87, j * 1.12, side * .51);
      const depth = 12.61 + 2.6 * irregular;
      oval(o, [x, y + 3.3 * irregular, z], [16.7, 20.4 + 2.66 * irregular, depth],
        turn(a * 57.3, -21 * lat, -9 + 16 * irregular), [5, 10], ([u, v, f]) => {
          const wear = noise((u + x) / 9, (v + y) / 11, (f + z) / 13);
          return [u * (1 + .012 * v) + wear * 1.39, v + wear * 1.77, f * (1 + .009 * v) + 2.13 * wear];
        });
    }
  }
}

export function palm(o: Out): void {
  o.part('palm', () => { trunk(o); });
  o.part('dates', () => {
    cluster(o, -1);
    cluster(o, 1);
  });
}
