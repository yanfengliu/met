/** Facial planes from 25.78.56. Coordinates in the portrait frame, x to
 * the viewer's right and y up from the line of the eyes. The paired lids,
 * nose, lips and chips are all cuts in the same continuous marble. */
import { bell, curve, shell, spot } from './carve.js';
import type { Out } from './out.js';
import { clamp, mix, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Height, projection and half breadth. The straight bridge ends in a
// rubbed plane above the two round, widely separated wings in n02.
const profile = [
  [-46, 0, 7], [-43, 1.8, 6], [-41, 7.6, 6.2], [-39, 14.8, 7.5], [-37, 17.9, 8.31],
  [-34, 20.9, 9.1], [-31, 21.8, 9.1], [-24, 18.86, 8.7], [-14, 14.8, 8.6],
  [-1, 9.8, 9.3], [9, 5.9, 10.4], [17, 2.1, 11.9], [31, 0, 15],
] as const;

function nose(x: number, h: number): number {
  if (x > 32 || h < -53 || h > 32) return 0;
  let j = 0;
  while (j < profile.length - 2 && (profile[j + 1]?.[0] ?? 0) < h) j++;
  const y = profile[j]?.[0] ?? 0, next = profile[j + 1]?.[0] ?? 0;
  const f = j + clamp((h - y) / (next - y), 0, 1);
  const z = curve(profile, f, 1) * Math.exp(-Math.pow(x / curve(profile, f, 2), 2.48));
  const r = ((x - 12.7) / 6.29) ** 2 + ((h + 34.2 + .1 * (x - 12)) / 7.57) ** 2;
  const wings = 11.33 * Math.exp(-1.27 * r ** 1.53);
  const cap = spot(x / 7.8, (h + 37.2) / 5.6);
  const hollow = spot((x - 10.2) / 3.19, (h + 38.2 - .13 * (x - 10)) / 2.1);
  const fold = spot((x - 17 + .26 * (h + 35)) / 2.9, (h + 37.8) / 6.1);
  const septum = spot(x / 3.8, (h + 41.3) / 5.3);
  const flat = spot(x / 4.6, (h + 33.9) / 3.27);
  return z + wings + 2.4 * cap + 1.89 * septum - 5.98 * hollow - 1.67 * fold - .93 * flat;
}

function lids(x: number, h: number): number {
  if (h < -42 || h > 45) return 0;
  const t = clamp((x - 29.7) / 15.8, -1, 1);
  const span = Math.max(0, 1 - t * t) ** .73;
  const rim = smooth(17.2, 11.9, Math.abs(x - 29.7));
  const axis = -1.35 + 1.2 * t;
  const upper = axis + (6.96 - 1.58 * t) * span;
  const lower = axis - (6.16 - .26 * t) * span;
  const brow = 13.2 + 3.45 * bell((x - 34.7) / 18.3) - 3.2 * smooth(37, 56, x);
  const arch = spot((x - 28) / 24.5, (h - brow) / 8.4);
  const cusp = spot((x - 28.1) / 21, (h - brow + 1.19) / 4);
  const hollow = spot((x - 29.1) / 20.9, (h - 1.61) / 12.65);
  const inside = spot((x - 15.8) / 7.6, (h + 1) / 8.8);
  const outside = spot((x - 44) / 8, (h - 1) / 7.6);
  const globe = spot((x - 28.6) / 13.4, (h + 2.27) / 8.22);
  const roll = spot((x - 27) / 16.5, (h + 9.7 + .16 * (29 - x)) / 5.4);
  const shadow = spot((x - 25.7) / 14, (h + 15 - .2 * (x - 25)) / 3.7);
  const high = 1.71 * bell((h - upper - .91) / 2.64) -
    1.23 * bell((h - upper - 4.07) / 2.39) - .911 * bell((h - upper + 1.13) / 1.14);
  const low = 1.04 * bell((h - lower + 1.46) / 3.53) - 2.22 * bell((h - lower - .58) / 1.53);
  return 4.3 * arch + 2.1 * cusp - 9.87 * hollow - 6.9 * inside - 2.94 * outside +
    8.64 * globe + .821 * roll - .327 * shadow + rim * (high + low);
}

function lips(x: number, h: number): number {
  const u = x / 18.9, w = smooth(1.14, .75, u);
  const y = h + 56.6 + 1.45 * u * u - 1.1 * bell((x - 6.3) / 4.3);
  const philtrum = 1.47 * spot((x - 4.8) / 3.3, (h + 46.9) / 5.1) -
    1.66 * spot(x / 3.29, (h + 46.1) / 5.1);
  const upper = 2.91 * bell((y - 3.2) / 3.9) + 1.89 * bell((y - 1.9) / 2);
  const line = 2.33 * bell((y + .35) / 1.44);
  const round = 6.33 * spot(x / 15.8, (h + 62.8 + .4 * bell(x / 10.4)) / 6.7);
  const notch = 1.78 * spot((x - 19.8) / 3.2, (y + .63) / 2.67);
  return philtrum + w * (upper - line + round) - notch + 2.53 * spot(x / 22, y / 14);
}

export function planes([x, y, z]: V3): V3 {
  const u = Math.abs(x);
  const jaw = spot((u - 47) / 21, (y + 52) / 22);
  const taper = spot((u - 28) / 25, (y + 80) / 15);
  const width = 1 + .02 * jaw - .071 * taper;
  const f = smooth(23, 55, z) * smooth(65, 43, u) * smooth(52, 31, y) * smooth(-95, -76, y);
  if (f === 0) return [x * width, y, z];
  const h = y + 1.36 * bell((y + 1) / 18) * (1 - .017 * x);
  const flat = 74.42 - .00589 * u * u - .000000744 * u ** 4;
  const temple = spot((u - 47) / 19, (h - 5) / 13);
  const cheek = spot((u - 37) / 20, (h + 24) / 18);
  const moue = spot((u - 20) / 16, (h + 42) / 17);
  const chin = spot(u / 18.7, (h + 84) / 13.1);
  const hollow = spot(u / 15.1, (h + 70.2) / 4.1);
  const scar = spot((x - 23.8) / 3.46, (y - 15 - .31 * (x - 24)) / 1.73);
  const freckle = spot((x + 42) / 1.37, (y - 13.4) / 1.17);
  const plane = flat + 4.32 * smooth(-3, 30, y) - 3.89 * smooth(-27, -76, y) - 2.47 * temple +
    4.07 * cheek + 1.78 * moue + 4.17 * chin - 2.79 * hollow - 2.14 * scar - .87 * freckle;
  const shape = plane + lids(u, h) + nose(Math.abs(x - .28), y) + lips(u, y);
  const k = .031 * spot((u - 31) / 21, y / 12);
  const worn = .27 * noise(x / 2.79, y / 2.74, z / 3.47) * (scar + bell((h + 37) / 4));
  const sink = 2.73 * spot(u / 16.6, (h + 32.2) / 17.3);
  return [x * (width - f * k), y - f * sink, mix(z, shape + worn, f)];
}

/** Give most of the distant face to the eyelids, mouth and nose. The
 * sections inside the hair and neck can be much more widely spaced. */
export function distantFace(o: Out): void {
  const levels = [
    [-100, 8, 55, 43], [-97, 21, 65, 23], [-91, 33, 71, 6], [-82, 41, 73, -12],
    [-72, 48, 72, -33], [-68, 50, 72, -39], [-63, 52, 73, -46],
    [-59.5, 53, 74, -54], [-57, 54, 74, -58], [-54, 55, 74, -61], [-49, 57, 75, -68],
    [-42, 61, 75, -76], [-39, 62.5, 75, -80], [-36, 64, 75, -83], [-32, 66, 75, -86],
    [-24, 69.5, 75, -93], [-15, 71, 75, -98], [-10, 72, 74, -100],
    [-8.2, 72.5, 74, -101], [-5, 72.5, 73, -102], [-1.3, 73, 73, -103],
    [3, 73, 73, -103], [5.5, 73, 73, -104], [9, 73, 74, -104], [15, 72, 77, -104],
    [21, 72, 78, -103], [31, 72, 78, -102], [44, 72, 77, -100],
    [61, 69, 71, -91], [80, 56, 56, -77], [98, 39, 32, -58], [106, 13, 0, -30],
  ] as const;
  const shade = new Float32Array(levels.length * 38);
  shell(o, 38, levels.length - 1, (angle, t) => {
    const [y, width, front, back] = levels[Math.round(t * (levels.length - 1))] ?? levels[0];
    const a = angle - .603 * Math.sin(angle), c = Math.cos(a), x = width * Math.sin(a);
    const u = Math.abs(x), span = Math.max(0, 1 - ((u - 29.7) / 15.8) ** 2);
    const squeeze = c > 0 ? 1 - .418 * (1 - span) * smooth(9, 21, u) *
      smooth(50, 36, u) * bell(y / 11) : 1;
    const h = (y + 1.3) * squeeze - 1.3;
    const radius = (front - back) * .5;
    const base = (front + back) * .5 + radius * mix(c, Math.max(c, 0) ** .72, smooth(0, .43, c));
    const j = Math.round(t * (levels.length - 1)), i = Math.round(angle * 19 / Math.PI);
    const eye = spot((u - 29.4) / 14.71, (h - 3.44 * span) / 2.17);
    const lip = spot(u / 17.4, (h + 56.7) / 2.04);
    const socket = spot((u - 29) / 15.1, (h + 7.88 * span) / 1.81);
    shade[j * 38 + i] = c > 0 ? 1 - .52 * eye - .51 * lip - .284 * socket : 1;
    return planes([x, h, base]);
  }, (a, t) => shade[Math.round(t * (levels.length - 1)) * 38 + Math.round(a * 19 / Math.PI)] ?? 1);
}
