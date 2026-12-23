/** Three visibly different lengths hang from the forearm, with abrupt returns
 * underneath each. The short outer panel falls away beyond the elbow. */
import { bell, curve, spot, spow, TAU } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import { rough, skin } from './draped-woman-cloth.js';

const tails = [
  [
    [274,409,151,51,61], [275,449,151,52,62], [279,672,160,42,51],
    [273,979,196,37,50], [264,1195,220,42,41], [269,1303,208,46,37],
  ],
  [
    [299,584,232,49,40], [300,637,232,52,46], [292,909,233,43,36],
    [282,1128,241,36,34], [272,1241,248,36,29], [273,1301,234,43,36],
    [283,1354,214,46,36], [287,1378,191,36,23], [295,1385,179,23,14],
  ],
  [
    [351,888,87,39,87], [351,931,85,42,86], [353,1074,102,33,81],
    [349,1221,106,30,76], [349,1302,118,29,73], [334,1359,129,34,72],
    [308,1397,133,33,63], [293,1411,140,18,37],
  ],
];

export function ends(o: Out): void {
  for (const [side, row] of tails.entries()) {
    const n = o.far ? 18 : 79, m = o.far ? 8 : 44;
    const rows = Array.from({length:m + 1},(_,i) => {
      const at = (k: number): number => curve(row,i * (row.length - 1) / m,k);
      return [at(0),at(1),at(2),at(3),at(4)] as const;
    });
    o.part(['long','middle','outer'][side] ?? 'end', () => {
      skin(o,n,m,(i,j) => {
        const [x,y,z,w,d] = rows[j] ?? [0,0,0,0,0];
        const a = TAU * i / n, s = Math.sin(a), c = Math.cos(a);
        const b = a + .145 * Math.sin(y / 156 + side) + .45 * (j / m) ** 3;
        const f = Math.sin(b * (side === 2 ? 8 : 7) + 1.64 * Math.cos(2 * b));
        const r = 4.9 * f - 7.21 * Math.pow(.54 - .46 * f, 4) + 1.85 * Math.cos(b * 4);
        const chip = side === 1 ? spot((s + .18) / .66,(y - 692) / 76) * smooth(.2,.64,c) : 0;
        const end = smooth(.39,0,j / m);
        const depth = r * (o.far ? .62 : side === 2 ? .81 : 1) * smooth(.96,.68,j / m) * (1 - chip);
        const draw = side === 2 ? smooth(1154,1351,y) : 0;
        const u = x + spow(s,.81) * w * (1 + depth / 52) - 11 * draw * Math.min(0,c);
        const v = z + spow(c,.79) * d * (1 + depth / 52) + 17 * draw - 9 * chip;
        const grit = rough(u,y,v);
        const mottle = noise(s * 4,c * 3,y / 93);
        const shadow = .13 * smooth(-2,-11,depth) + .068 * end;
        const notch = 5 * Math.cos(7 * a) + 9 * s - 4 * c + 2.17 * grit;
        const lip = 9.8 * bell((j / m - .048) / .052) * (side === 1 ? 1 : .47);
        return [u + s * ( .79 * grit + 1.47 * mottle + lip), y + end * notch + .61 * grit,
          v + c * (.76 * grit + 1.03 * mottle + lip),1 - shadow];
      });
    });
  }
}
