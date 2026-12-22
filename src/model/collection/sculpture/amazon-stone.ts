/** Wounded Amazon, 32.11.4. The rectangular base and tall, narrow pier.
 * The capital belongs to the Roman stone. A thin horizontal joint marks
 * the restoration below it, with an open bridge to the draped left hip. */
import { bell, curve, shell, spow } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

// Extents are half lengths. A ring has y, x, z, half-width, half-depth.
type Section = readonly [number, number, number, number, number];
function masonry(o: Out, rows: readonly Section[], wear: number, power = .114): void {
  const end = rows.length - 1;
  const count = o.far ? end : Math.max(end, Math.ceil((curve(rows, end, 0) - curve(rows, 0, 0)) / 19));
  shell(o, o.far ? 16 : 52, count, (a, t) => {
    const s = t * end;
    const h = curve(rows, s, 0);
    const u = spow(Math.sin(a), power), v = spow(Math.cos(a), power);
    const x = curve(rows, s, 1) + curve(rows, s, 3) * u, z = curve(rows, s, 2) + curve(rows, s, 4) * v;
    const r = wear * (noise(x / 7, h / 8, z / 6) + .68 * noise(x / 19, h / 27, z / 17));
    const fade = smooth(0, .065, Math.min(t, 1 - t));
    return [x + r * u, h + fade * .41 * r, z + r * v];
  }, (a, t) => .989 - .13 * bell((curve(rows, t * end, 0) - 977) / 4.8)
    - .028 * Math.sin(a * 5.8 + t * 6.12));
}

export function amazonStone(o: Out): void {
  o.as('base', () => {
    o.part('plinth', () => {
      masonry(o, [[0, 0, 0, 306, 255], [4, 0, 0, 309, 258], [78, 0, 0, 309, 258],
        [83, 0, 0, 308, 257], [85, 0, 0, 303, 253]], 1.17, .071);
    });
    o.part('pier foot', () => {
      masonry(o, [[83, 183, 20, 89, 90], [87, 183, 20, 94, 96], [133, 183, 20, 94, 96],
        [140, 183, 20, 92, 93], [143, 183, 20, 85, 86], [146, 183, 20, 85, 86],
        [150, 183, 20, 84, 85], [154, 183, 20, 77, 77], [159, 183, 20, 75, 76],
        [169, 183, 20, 69, 70], [178, 183, 20, 66, 67], [189, 183, 20, 63, 65],
        [244, 183, 20, 62, 63], [625, 183, 20, 59.8, 62], [966, 183, 20, 58, 59],
        [975.5, 183, 20, 57.8, 58.8], [978, 183, 20, 56, 57]], .52);
    });
  });
  o.as('marble', () => {
    o.part('pier crown', () => {
      masonry(o, [[977, 183, 20, 56.7, 57], [980, 183, 20, 59, 59], [1155, 182, 20, 60, 60],
        [1178, 182, 20, 61, 61], [1183, 182, 20, 64, 64], [1186, 182, 20, 66, 66],
        [1190, 182, 20, 66, 66], [1192, 182, 20, 62, 62], [1197, 182, 20, 67, 66],
        [1203, 182, 20, 68, 68], [1207, 182, 20, 70, 71], [1224, 182, 20, 70, 71],
        [1229, 182, 20, 65, 66]], 1.26, .13);
    });
    o.part('pier bridge', () => {
      masonry(o, [[998, 89, 48, 55, 22], [1028, 89, 48, 53, 29], [1040, 89, 47, 56, 36],
        [1063, 89, 45, 76, 39], [1146, 87, 45, 80, 43], [1191, 89, 44, 66, 41],
        [1214, 93, 46, 55, 29], [1222, 128, 46, 25, 21]], 2.18, .32);
    });
  });
}
