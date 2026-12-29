/** Two overlapping layers for a long, shallow carving. The reliefs, the ochre and the
 * surface of the limestone are drawn here. The larger steps between fragments are geometry. */
import { fragments } from './fragments.js';
import { boats } from './boats.js';
import { Stone } from './incisions.js';
import { ochre } from './ochre.js';
import { offerings } from './offerings.js';

export const OVERLAP = 18;

function mottling(i: number): number {
  const h = Math.imul(i ^ (i >>> 16), 0x21f0aaad);
  const k = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  return ((k ^ (k >>> 15)) >>> 0) / 4294967296;
}

/** Light falling from the upper left. Short cuts have a darker upper lip and a bright
 * lower return. Only this fine relief is fixed to the drawing as a visitor moves. */
export function procession(side: number): Uint8Array {
  const w = 2 * side - OVERLAP;
  const stone = new Stone(w, side), { lime, cut, ochre: red } = stone;
  fragments.forEach((part, i) => { stone.block(part, .93 + mottling(i + 57) * .13); });
  const p = stone.pen();
  p.line([[337, 440], [649, 439], [798, 440]], 5, .62);
  p.line([[88, 470], [390, 468], [602, 471], [798, 469], [1074, 466]], 3.5, .66);
  p.line([[92, 699], [628, 696], [987, 692], [1125, 690]], 4, .72);
  p.red([[1150, 690], [1317, 685], [1681, 685]], 3, .39);
  boats(p);
  offerings(p);
  ochre(stone.pen(([x, y]) => [(x - 52) * 1.102 - 450, (y - 94) * 1.148 + 254]));

  const stride = side * side * 4;
  const data = new Uint8Array(2 * stride);
  const start = side - OVERLAP;
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < w; x++) {
      const i = x + y * w;
      const grain = mottling(i), stain = mottling((x >> 3) + (y >> 3) * w + 9765);
      const limeTone = lime[i] ?? 0;
      let r: number, g: number, b: number;
      // Keep the mount's grain and the shadow below each fragment separate
      // from the paint. A visitor passing the work sees behind the stones.
      const shade = (lime[i - 2 * w - 1] ? 23 : 0) + (lime[i - w] ? 17 : 0) + (lime[i - 1] ? 11 : 0);
      if (limeTone === 0) {
        r = 125 - shade + 4 * grain;
        g = r - 8;
        b = r - 19;
      } else {
        const depth = cut[i] ?? 0;
        const slope = .64 * ((cut[i - w] ?? 0) - (cut[i + w] ?? 0)) + .36 * ((cut[i - 1] ?? 0) - (cut[i + 1] ?? 0));
        const az = Math.max(.4, 1 - .32 * depth + .29 * slope);
        const erosion = grain < .022 ? -27 : (grain - .5) * 18;
        const value = (191 + erosion + 7 * (stain - .5)) * limeTone * az;
        const pigment = (red[i] ?? 0) * (.66 + .34 * grain);
        r = value * (1 - .22 * pigment);
        g = value * (.925 - .57 * pigment);
        b = value * (.808 - .61 * pigment);
      }
      const at = x >= side ? stride + 4 * (y * side + x - start) : 4 * (y * side + x);
      data[at] = Math.min(255, r);
      data[at + 1] = Math.min(255, g);
      data[at + 2] = Math.min(255, b);
      data[at + 3] = 206 + 16 * grain - 2 * shade;
    }
    data.copyWithin(stride + y * side * 4, (y * side + start) * 4, (y + 1) * side * 4);
  }
  return data;
}
