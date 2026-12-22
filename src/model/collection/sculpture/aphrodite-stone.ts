/** The marble left on top of the black ancient base runs into a short
 * tapered bridge below the lifted heel. At the back the corners become
 * squarer than at the toes. All dimensions in mm. */
import { bell, curve, loft, shell, spow } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';

export function ground(o: Out): void {
  const n = o.far ? 40 : 85;
  shell(o, n, 4, (a, t) => {
    const s = Math.sin(a), c = Math.cos(a), rear = smooth(.1, -.54, c);
    const corner = .44 + .33 * smooth(-.79, .46, s);
    const power = mix(.88, corner, rear);
    const wear = .83 * Math.sin(11 * a) + .8 * Math.cos(14 * a + 2.4);
    const bevel = 2.2 * bell(t / .26) + (5 + wear) * bell((1 - t) / .21);
    const x = (329 - bevel) * spow(s, power);
    const z = (265 - bevel) * spow(c, power);
    const d = noise(x / 29, z / 33) + .35 * noise(x / 4.4, z / 4.1);
    const h = 13 + t * (wear + 1.42 * d + 3.2 * rear);
    return [x + s * d, t * h, z + d * c];
  }, (a, t) => .91 + .06 * Math.sin(a * 14 + 5 * t));
  loft(o, [[-99, 7, -117, 32, 35], [-101, 23, -118, 29, 28],
    [-109, 69, -128, 21, 22], [-107, 92, -129, 24, 23]], [8, 21],
  ([x, y, z], a) => [x + 3.5 * Math.sin(3 * a) + noise(z / 8, y / 5),
    y, z - 3 * Math.cos(3 * a) + .7 * noise(x / 9, y / 7)], undefined, 2);
}

// The foot flares back out under the steep sides. Keep both returns at
// the annulus, so the shadow under its projecting edge survives oblique light.
const profile = [
  [9, 44], [19, 45], [23, 43], [25, 38], [29, 38], [31, 42],
  [35, 42], [40, 38], [42, 35], [50, 29], [58, 28], [62, 30],
  [65, 34], [69, 34], [72, 32], [77, 30], [85, 32], [109, 43],
  [149, 57], [194, 68], [236, 74], [271, 77.4], [304, 78.1],
  [315, 77.7], [321, 77.3], [326, 76.6], [329, 75.8], [332, 76],
  [334, 77.8], [337, 77.9], [340, 76], [342, 76], [345, 77.5],
  [348, 77.6], [350, 75], [355, 76], [358, 75], [373, 65],
  [396, 43], [421, 35], [649, 35], [672, 45], [697, 53],
] as const;
const coarse = [0, 1, 4, 6, 9, 11, 13, 15, 18, 20, 23, 26, 29, 35, 38, 39, 42] as const;

/** Twenty upright channels on the ovoid belly close in small arches
 * immediately below the three rings at the shoulder. */
export function vessel(o: Out): void {
  const rings = o.far ? coarse.map(i => profile[i]) : profile;
  const sides = o.far ? 17 : 72;
  const columns = 20;
  shell(o, sides, rings.length - 1, (a, t) => {
    const i = Math.round(t * (rings.length - 1));
    const y = curve(rings, i, 0);
    const q = a > Math.PI ? a - 2 * Math.PI : a;
    // Concentrate the channels in the exposed semicircle of the vessel.
    const angle = o.far ? a : Math.sign(q) * (Math.abs(q) <= Math.PI * (5 / 6)
      ? Math.abs(q) * .6 : 3 * Math.abs(q) - 2 * Math.PI);
    const phase = angle * columns;
    const c = Math.cos(phase);
    const k = smooth(69, 108, y) * smooth(332, 322, y);
    const arch = o.far ? 0 : 4.6 * bell((y - 318) / 10);
    const flute = 2.82 * k * ((.5 + .5 * c) ** 3 - .52);
    const r = curve(rings, i, 1) + (o.far ? 0 : flute) - .7 * bell((y - 326) / 3);
    return [189 + r * Math.sin(angle), y - arch * c, 49 + r * Math.cos(angle)];
  }, (_a, t) => .99 - .13 * smooth(.96, 1, t));
}
