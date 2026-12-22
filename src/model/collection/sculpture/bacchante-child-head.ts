/** The faun in DT251834. Measurements in millimetres, eye height is zero.
 * Broad forehead above a short face. The lower jaw almost meets the collar. */
import { bell, curve, oval, place, shell, spot, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

// Height, temple radius, leading plane, occiput.
const skull = [
  [-61, 7, 30, 18], [-59, 18, 42, 7], [-54, 31, 49, -15],
  [-49, 39, 53, -34], [-45, 44, 55, -45], [-39, 50, 56, -56],
  [-36, 52.5, 57, -60], [-33, 54, 58, -63], [-30, 55.5, 59, -66],
  [-27, 57, 60, -68], [-23, 58.5, 61, -71], [-19, 60, 62, -73],
  [-16, 61, 62.5, -74.5], [-12, 62, 62.5, -76], [-8, 62.7, 62.5, -77.5],
  [-5, 63, 62.5, -78.5], [-2, 63.2, 62.6, -79.5], [1, 63.3, 63, -80.3],
  [4, 63.4, 64, -81], [8, 63.5, 65, -81.5], [13, 63.6, 67, -82],
  [21, 63, 69, -82], [32, 61, 69, -80], [43, 57, 67, -75],
  [53, 51, 62, -68], [62, 43, 54, -59], [70, 33, 42, -45],
  [75, 23, 30, -32], [79, 12, 15, -16], [80, 4, 6, -5],
] as const;

function childProfile(x: number, y: number): number {
  const u = Math.abs(x), orbital = u - 23;
  const span = Math.max(0, 1 - (orbital / 12) ** 2);
  const bow = .27 * orbital + 5.4 * Math.sqrt(span);
  const rim = 1 - smooth(8, 13, Math.abs(orbital));
  const eye = -6.2 * spot(orbital / 16, y / 10) + 8.6 * spot(orbital / 9, y / 5.5)
    + rim * (2.4 * bell((y - bow - .2) / 1.9) - 1.3 * bell((y - bow + 1.64) / 1.13)
    + 1.72 * bell((y + 4.8 * span) / 1.8));
  const brow = 3 * spot(orbital / 15, (y - 11 + .18 * orbital) / 7);
  const cheek = 5.9 * spot((u - 29) / 20, (y + 19) / 22);
  const nose = 6.2 * spot(u / 10.4, (y + 5) / 14) + 9.1 * spot(u / 10.9, (y + 15.8) / 7.4)
    + 3.8 * spot((u - 8.4) / 4, (y + 18) / 4.4) - 3 * spot((u - 6.9) / 3.4, (y + 20.4) / 2.1);
  const lip = y + 31.4 - .09 * u, inside = bell(u / 13.4);
  const mouth = 5.4 * spot(u / 17, (y + 32) / 9)
    + inside * (3.25 * bell((lip - 5.2) / 2.54) + 3.42 * bell((lip + 5.4) / 2.82)
    - 5.5 * bell(lip / 3.8));
  return eye + brow + cheek + nose + mouth + 1.7 * spot(u / 21, (y + 46) / 9);
}

function ear(o: Out, side: number): void {
  place(o, [59 * side, -15, -16], turn(78 * side, -11, -7 * side), 1, () => {
    oval(o, [0, 0, 0], [14.8, 19.2, 10.8], turn(), [7, 28], ([x, y, z]) => {
      const h = (y - 1) / 12.1, u = side * x / 9;
      const concha = 8.4 * spot(u / .79, h / .88);
      const helix = 2.6 * bell((Math.hypot(u, h) - 1.04) / .25);
      const antihelix = 3.8 * spot((u - .26 + .36 * h ** 2) / .29, h / .76);
      const tragus = 3.3 * spot((u + .59) / .37, (h + .44) / .47);
      return [x + side * .13 * y, y, z + (helix + antihelix + tragus - concha) * smooth(0, 5, z)];
    });
  });
}

export function childHead(o: Out): void {
  place(o, [281, 1612, 180], turn(-69, -19, -9), 1, () => {
    const steps = (skull.length - 1) * (o.far ? 1 : 2);
    const rings = Array.from({ length: steps + 1 }, (_, k) => {
      const value = (i: number): number => {
        const u = (skull.length - 1) * k / steps;
        const r = Math.min(.89, u, skull.length - 1 - u);
        return (.25 * curve(skull, u - r, i) + .5 * curve(skull, u, i) + .25 * curve(skull, u + r, i));
      };
      return [value(0), value(1), value(2), value(3)] as const;
    });
    shell(o, o.far ? 17 : 75, steps, (a, t) => {
      const [y, w, f, b] = rings[Math.round(t * steps)] ?? [0, 0, 0, 0];
      const angle = a - .46 * Math.sin(a);
      const s = Math.sin(angle), c = Math.cos(angle);
      const x = w * s;
      const z = (f + b + (f - b) * c) * .5;
      const face = c > 0 ? (childProfile(x, y) + (f - b) * .11 * (Math.pow(c, .68) - c))
        * smooth(0, .44, c) * smooth(-61, -48, y) : 0;
      const temple = smooth(-4, 18, y - 13 - .47 * z);
      const wave = Math.sin(x * .21 + y * .39 - z * .18 + 1.6 * Math.sin(z * .08 + .19 * y))
        + 2.2 * noise(x / 11, y / 17, z / 14);
      const lock = temple * (1.58 + wave) * smooth(-64, -8, z)
        + 3 * spot((x - 59) / 12, (y - 9 + 8 * Math.cos(z * .16)) / 6.4);
      return [x + lock * s, y, z + face + lock * c];
    }, (a, t) => {
      const [y, w] = rings[Math.round(t * steps)] ?? [0, 0];
      const x = w * Math.abs(Math.sin(a - .46 * Math.sin(a)));
      return 1 - smooth(0, .6, Math.cos(a)) * (.46 * spot(x / 10.1, (y + 31) / 3.2)
        + .22 * spot((x - 23) / 9, (y - 3) / 2.82));
    });
    ear(o, 1);
    ear(o, -1);
  });
}
