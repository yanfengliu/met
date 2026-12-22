/** Flared palm at the planted shin. Alternate courses of leaf bases, a
 * narrow incised rib with spreading leaflets and the two bunches of dates. */
import { bell, oval, shell, spot, spow, TAU, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

const axes = (y: number): readonly [number, number] => [-254 - 54 * y / 701, -69 + 27 * y / 701];

function bark(o: Out): void {
  // Each overlapping leaf base has its own broad, tapering face, narrow
  // shoulder and bevel. The rows lean one way and then the other.
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
    const tick = o.far ? [0, .872, 1] : [0, .068, .48, .90, .969, 1];
    const base = (i + .5 * j - .1) * TAU / 8;
    const chip = 1 + 3 * spot((j - 2) / .8, (i - 7) / .83);
    shell(o, o.far ? 6 : 14, tick.length - 1, (a, t) => {
      const v = tick[Math.round(t * (tick.length - 1))] ?? t;
      const u = spow(Math.sin(a), .266);
      const f = spow(Math.cos(a), .27);
      const turn = base + (j % 2 ? .03 : -.03) * v;
      const width = .415 - .196 * v - .013 * bell((v - 1) / .04);
      const phi = turn + width * u;
      const upper = 83.5 * (j + v);
      const h = j ? upper - 7 * (1 - v) - 2.3 + 1.9 * u : 1 + v * (79 + 1.8 * u);
      const g = noise(12 * Math.sin(phi), h / 17, 14 * Math.cos(phi));
      const y = h + smooth(6, 35, h) * g * chip * .62;
      const [x, z] = axes(y);
      const core = 80 - 16 * Math.min(1, (j + v) / 3);
      const loss = spot((h - 238 + u * 26) / 45, Math.sin(phi) / .248);
      const r = core + 12.8 * f + 8 * v - 1.5 * u * u +
        g * chip * (.68 + .67 * Math.sin(Math.PI * t)) - 2 * bell((v - 1) / .047)
        - 4.4 * (1 - v) ** 2 - 7.8 * loss;
      return [x + r * Math.sin(phi), y, z + r * Math.cos(phi)];
    }, (a, t) => .913 + .076 * Math.cos(a) - .083 * bell(t / .19));
  }
}

function trunk(o: Out): void {
  const n = o.far ? 36 : 105, segments = o.far ? 17 : 46;
  const m = 7 + segments;
  const shade = new Float32Array(n * (m + 1));
  shell(o, n, m, (a, t) => {
    const j = Math.round(t * m);
    const u = Math.max(0, (j - 7) / segments);
    const q = a * 3 / TAU;
    const s = 2 * (q - Math.round(q)), b = Math.abs(s);
    const spread = (1 - Math.exp(-3.41 * b)) * smooth(1.01, .62, b);
    const displacement = .197 * spread * smooth(0, .27, u) * smooth(1, .644, u);
    const v = u + displacement;
    const y = Math.min(j, 7) * 59 + 288 * v;
    const [x, z] = axes(y);
    const r0 = 82.6 - 16 * Math.min(1, y / 235) + 50.4 * v ** 1.13;
    const g = noise(11 * Math.sin(a), y / 14, 13 * Math.cos(a));
    const rib = 10.2 * bell(s / (.078 - .036 * v)) - 3.2 * bell((b - .071) / .032);
    const phase = 7.46 * u - .092 * s - .14 * Math.sin(a * 3 + 2.2 * u);
    const k = phase - Math.floor(phase);
    const cut = bell((k - .181) / .112);
    const fan = 4.83 * Math.sin(Math.PI * k) - 5.1 * cut;
    const mask = smooth(.029, .119, b) * smooth(1.01, .67, b) * smooth(.12, .26, u);
    const relief = smooth(0, .071, u) * (rib + mask * fan);
    const r = r0 + relief + 1.1 * g + 1.93 * Math.sin(3 * a + 1.03);
    shade[j * n + Math.round(a / TAU * n)] = .901 + .01 * relief + .075 * g - .136 * mask * cut;
    return [x + r * Math.sin(a), y + smooth(0, 34, y) * (1.81 * g - 3.72 * Math.cos(a) * v),
      z + 1.014 * r * Math.cos(a)];
  }, (a, t) => shade[Math.round(t * m) * n + Math.round(a * n / TAU)] ?? 1);
  bark(o);
}

function cluster(o: Out, side: number): void {
  const s = side < 0 ? -.781 : .778, c = Math.sqrt(1 - s * s);
  const w = -295 + s * 92, h = side > 0 ? 523 : 504, d = -48 + c * 92;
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
  oval(o, [w, h, d], [43, 70, 40], basis, [9, 21]);
  const sizes = [3, 4, 5, 5, 4, 3];
  for (const [j, count] of sizes.entries()) {
    const lat = ((j - 2.5) * .44);
    const q = Math.cos(lat);
    for (let i = 0; i < count; i++) {
      const a = .91 * side + (i - (count - 1) / 2) * .742 + .14 * Math.sin(j * 2.95);
      const x = w + 37 * Math.sin(a) * q, y = h + 59 * Math.sin(lat);
      const z = d + 36 * Math.cos(a) * q;
      const irregular = noise(i * 1.87, j * 1.12, side * .51);
      const depth = 13.1 + 1.61 * irregular;
      oval(o, [x, y + 3.3 * irregular, z], [16.7, 21.1 + irregular, depth],
        turn(a * 57.3, -21 * lat, -9 + 16 * irregular), [5, 10], ([u, v, f]) => {
          const wear = noise((u + x) / 9, (v + y) / 11, (f + z) / 13);
          return [u * (1 + .01 * v) + wear, v + wear * 1.62, f * (1 + .007 * v) + 1.64 * wear];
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
