/** Gathered linen above the hip. Its belted edge, chiton and the deep
 * socket left by the missing head and neck share a continuous surface. */
import { bell, curve, spot, TAU } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import { rough, skin } from './draped-woman-cloth.js';

// Height above the girdle, centre X,Z and half-axes. The last stations turn
// back through the inner lip of the large tenon hole into the carved recess.
const ribs = [
  [-301, 14, 46, 181, 124], [-241, 15, 38, 183, 126], [-184, 19, 48, 191, 145],
  [-122, 16, 63, 207, 169], [-67, 12, 58, 189, 158], [-23, 9, 63, 170, 145],
  [-8, 7, 61, 171, 146], [-3, 7, 61, 178, 152], [3, 7, 61, 178, 153], [8, 7, 61, 171, 146],
  [28, 6, 60, 198, 150], [66, 12, 58, 213, 147], [108, 16, 54, 210, 146],
  [152, 22, 45, 213, 144], [201, 29, 34, 211, 136], [249, 38, 26, 205, 125],
  [292, 43, 19, 189, 111], [320, 45, 14, 168, 104], [331, 45, 11, 131, 92],
  [335, 42, 10, 106, 81], [332, 40, 10, 97, 74], [303, 39, 11, 88, 68],
  [242, 39, 12, 74, 61], [197, 40, 15, 58, 47], [185, 41, 16, 25, 22],
];

// Several shallow arcs high at the throat, then longer scoops under the
// chest. The ridges begin in the central channel and fall away on the sides.
const loops = [
  [298,6.9,141,8], [283,9.5,123,7], [267,5.8,124,6], [252,7.3,112,7],
  [233,5.2,95,10], [210,9.5,107,7], [193,7,99,7], [171,8,102,9],
  [147,9,93,9], [115,7.1,84,10], [87,7.9,89,7], [55,6.2,80,7], [25,5,73,7],
] as const;

function breast(x: number, h: number, crease: number): number {
  const u = x + 18 - .169 * h, v = Math.abs(u);
  let z = 58 * spot((x - 126) / 72, (h - 152) / 83)
    + 68 * spot((x + 105) / 70, (h - 153) / 84)
    + 5 * spot((x + 109) / 19, (h - 142) / 23)
    + 6.1 * spot((x - 128) / 17, (h - 144) / 22);
  for (const [k,tip,edge,w] of loops) {
    const d = h - k + 2.8 * Math.sin(.049 * k + .043 * u) + 1.15 * crease
      + 4 * Math.sin(.037 * k + .016 * u) - .00065 * u * u;
    const end = edge + 18 * Math.sin(.11 * k + (u > 0 ? 7 : 4));
    z += 1.42 * tip * (bell(d / w) - .73 * bell((d - w) / (.83 * w))) * smooth(end + 26, 12, v);
  }
  // The tall darts run from below the bust to the belt. Their broken
  // ends accentuate the gap between linen and thicker wool.
  const low = smooth(-3,22,h) * smooth(153,96,h);
  const side = smooth(24,76,v);
  const flank = v - .39 * h + 9 * Math.sin(h / 55) + 2.6 * crease;
  for (const k of [39,58,84,104,142]) {
    const d = flank - k + 3.4 * Math.sin(h / 39 + k);
    z += side * low * (6.5 * bell(d / 6.5) - 6.8 * bell((d - 8) / 5.6));
  }
  z -= 6.9 * spot((u + 141 - .11 * h) / 5, (h - 108) / 74);
  return z;
}

export function chiton(o: Out): void {
  const n = o.far ? 29 : 164, m = o.far ? 24 : 136;
  const rows = Array.from({ length: m + 1 }, (_, j) => {
    const u = o.far ? j : j < 27 ? j / 3 : j < 115 ? 9 + (j - 27) / 11 : 17 + (j - 115) / 3;
    const at = (k: number): number => curve(ribs, u, k);
    return [u, at(0), at(1), at(2), at(3), at(4)] as const;
  });
  o.part('bodice', () => {
    skin(o, n, m, (i,j) => {
      const [v, h, x0, z0, w, d] = rows[j] ?? [0,0,0,0,0,0];
      const phi = TAU * i / n, a = phi - .278 * Math.sin(phi), s = Math.sin(a), c = Math.cos(a);
      const inner = smooth(18.6,20.5,v), front = smooth(.04,.71,c), back = smooth(.04,-.63,c);
      const belt = smooth(6,6.95,v) * smooth(9,8.1,v);
      const edge = smooth(14,18.3,v), slope = smooth(10,15,v);
      const x = x0 + w * s;
      const fade = smooth(19,23,v);
      const shift = smooth(9,12,v) * smooth(18.5,14.5,v);
      const drop = (38 * bell((x + 18 - .169 * h) / 77) - 27) * front * shift;
      const y = 1341 + h + (1 - slope) * (39 * c - 13 * s) - drop
        + slope * (24 - 16 * s - 13 * c - 16 * front - 5 * x / 107) * (1 - fade)
        + edge * (6 + 8 * noise(s * 6,c * 4)) * (1 - fade);
      const z = z0 + d * c + (.106 * s * w * front - 14 * s * back) * (1 - edge);
      const f = rough(x,y,z), ripple = noise(c * 4, s * 5, h / 63);
      // Vertical crinkles run out from the girdle. The twist of each is
      // slightly different, disappearing under the bundle below the waist.
      const t = a + .102 * smooth(-185,0,h) * Math.sin(2 * a) + .028 * ripple;
      const linen = 7.1 * Math.sin(39 * t + 1.86 * Math.sin(t * 9)) + 4.35 * Math.cos(55 * t)
        - 9 * Math.pow(Math.sin(t * 22 + .74 * Math.sin(t * 6)), 6) + 1.93 * Math.cos(67 * t);
      const skirt = smooth(6.52,4.2,v) * (.58 + .42 * front);
      let r = linen * skirt + smooth(8.3,10,v) * (front * breast(x, h, ripple)
        + back * (4.1 * Math.sin(.139 * (h - .46 * x + 19 * Math.cos(x / 62))) * smooth(263,174,h) + 1.55 * Math.cos(17 * t))
        + 2.75 * smooth(.53,1,Math.abs(s)) * Math.sin(19 * t + .033 * h));
      // The cords rise under each arm, pass the shoulders and cross at the
      // back. Round and raised on one edge, with a fine cut on the other.
      const arms = smooth(8.7,10.1,v) * smooth(18.7,17.5,v);
      const across = back * Math.min(Math.abs(h - 212 + .69 * (x - 32)), Math.abs(h - 212 - .85 * (x - 32)));
      const left = Math.abs((a - .89 - .125 * smooth(230,66,h) + .011 * Math.sin(h / 35)) * w);
      const right = Math.abs((a - (TAU - .89) + .097 * smooth(187,63,h) - .016 * Math.sin(h / 43)) * w);
      const cord = c > 0 ? Math.min(left, right) : across;
      const line = bell(cord / 8.4) * 12.3 - 2.8 * bell((cord - 10) / 4);
      r = r * (1 - smooth(16.35,18.86,v)) + line * arms * (c > 0 ? 1 : back) + (2.36 - .91 * belt) * ripple;
      r += f * (1.23 + 2.3 * inner) - 8 * inner * spot((s - .35) / .182, (v - 21) / 1.23);
      const py = y + (f * .86 + 1.9 * ripple) * (1 - belt * .87) * (1 - edge * .81);
      r *= smooth(0, 1, v) * (1 - .69 * edge - .29 * fade);
      return [x + r * s * (1 - .59 * front), py, z + r * c,
        1 - .44 * inner - .092 * smooth(0,-10,r) - .048 * smooth(0,-12,linen) * skirt + .023 * belt];
    });
  });
}
