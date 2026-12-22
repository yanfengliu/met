/** The rough stone, hollow branch and tapering trunk of 2001.641. The
 * narrow plateau runs from the toes back under the whole group. */
import { bell, curve, loft, oval, place, shell, spow, sweep, turn } from './carve.js';
import type { Ring } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

function earth(out: Out): void {
  const rows: Ring[] = [
    [0, 0, -3, 264, 440], [0, 11, -3, 268, 443], [0, 21, 1, 267, 443],
    [-1, 36, -5, 261, 428], [-6, 56, -33, 252, 388], [-7, 74, -71, 237, 332],
    [-3, 90, -87, 201, 282], [4, 108, -91, 144, 229], [2, 120, -88, 50, 92],
  ];
  const r = (t: number, k: number) => curve(rows, t * (rows.length - 1), k);
  shell(out, out.far ? 28 : 76, out.far ? 8 : 22, (a, t) => {
    const u = spow(Math.sin(a), .43), v = spow(Math.cos(a), .43);
    const x = r(t, 0) + u * r(t, 3), y = r(t, 1), z = r(t, 2) + v * r(t, 4);
    const grit = 5.3 * noise(x * .04, y * .06, z * .06) + 3.7 * noise(x * .11, y * .12, z * .08);
    const roll = 11 * noise(x * .016, y * .035, z * .015);
    const strength = smooth(13, 40, y);
    const toe = bell((x + 191) / 67) * smooth(248, 401, z);
    return [x + strength * (roll + grit) * u, y + strength * (grit * .5 + roll * .54),
      z + 59 * toe * bell((y - 23) / 16) + strength * (roll + grit) * v];
  });
}

function boulder(out: Out): void {
  loft(out, [
    [4, 59, -141, 188, 219], [6, 100, -145, 212, 261], [-7, 162, -184, 227, 239],
    [-13, 216, -183, 216, 241], [-17, 277, -197, 206, 252], [-21, 358, -205, 184, 238],
    [-13, 406, -194, 181, 243], [-3, 452, -191, 183, 236], [4, 486, -198, 187, 238],
    [21, 522, -201, 195, 230], [34, 574, -203, 208, 232], [41, 606, -211, 202, 211],
    [58, 624, -219, 176, 185], [75, 640, -234, 83, 96],
  ], [17, 59], ([x, y, z], a, t) => {
    const plane = 9 * Math.cos(3 * a + y * .003) + 8 * Math.sin(5 * a + y * .005);
    const marks = 11 * noise(x / 85, y / 91, z / 84) + 5.4 * noise(x / 29, y / 34, z / 32)
      + 3.1 * noise(x / 12, y / 7, z / 14);
    const r = (plane + marks) * smooth(1, .76, t);
    return [x + r * Math.sin(a), y + marks * .38, z + r * Math.cos(a)];
  }, undefined, 3);
  // A sloping bed under the heel and instep. The toes overhang the edge.
  loft(out, [
    [-171, 24, 302, 67, 153], [-173, 40, 305, 75, 159],
    [-178, 72, 323, 69, 144], [-175, 89, 323, 61, 133],
    [-168, 99, 301, 48, 92], [-162, 106, 281, 41, 76],
    [-161, 110, 274, 26, 41], [-163, 112, 269, 12, 17],
  ], [11, 28], ([x, y, z]) => [x - (z - 300) * .264,
    y - Math.max(z - 267, 0) * .248 * (y / 79) + 2 * noise(.02 * x, .04 * y, .04 * z), z], undefined, 2);
  // The high boss between the bow and nearer calf.
  loft(out, [
    [89, 80, 63, 86, 47], [86, 131, 38, 94, 79], [80, 204, 34, 84, 89],
    [74, 304, 36, 91, 93], [74, 400, 36, 96, 84], [75, 465, 24, 75, 68],
    [73, 497, 5, 48, 46], [71, 518, -18, 34, 28],
  ], [11, 37], ([x, y, z], a) => {
    const v = 9 * noise(x * .02, y * .023, z * .02) + 4.2 * noise(x * .12, y * .08, z * .09);
    return [x + Math.sin(a) * v, y, z + Math.cos(a) * v];
  }, undefined, 3);
  for (const [x, y, z, w, h, d, a] of [
    [166, 122, 127, 66, 96, 87, -24], [201, 92, -218, 85, 84, 159, -8],
    [212, 86, 11, 99, 76, 112, 6],
    [-116, 72, 140, 65, 54, 99, 14],
  ] as const) {
    oval(out, [x, y, z], [w, h, d], turn(a, 0, a), [6, 18], ([u, v, f]) => {
      const g = 1 + .16 * noise(.05 * u, .046 * v, .04 * f);
      return [u * g, v * g, f * g];
    });
  }
}

function hollow(out: Out): void {
  // A torn-out branch projects towards the quiver. Bark and the inside
  // of its split rim form one shell, darkening towards the blind hollow.
  place(out, [331, 656, -168], turn(23, 75, -9), 1, () => {
    const ring = [[-67, 41], [-34, 58], [5, 62], [40, 52], [55, 43], [62, 37],
      [58, 31], [43, 29], [20, 23], [4, 14], [3, 6]];
    shell(out, out.far ? 10 : 37, out.far ? 10 : 24, (a, t) => {
      const h = curve(ring, t * 10, 0);
      const torn = 3.6 * Math.sin(4 * a) + 4.4 * Math.cos(7 * a + h * .021) + 3.7 * Math.cos(11 * a);
      const r = curve(ring, t * 10, 1) * (1 + torn * .014);
      return [r * Math.sin(a), h + 1.52 * torn * bell((t - .5) / .21), r * Math.cos(a) * 1.63];
    }, (a, t) => 1 - .69 * smooth(.53, .82, t) - .24 * bell(3.4 * Math.sin(a * 6 - 3 * t)));
  });
}

export const trunkRows: readonly Ring[] = [
    [142, 57, -238, 96, 136], [181, 138, -244, 101, 156], [217, 236, -247, 106, 143],
    [244, 339, -249, 97, 131], [263, 428, -248, 90, 126], [274, 534, -244, 88, 116],
    [299, 652, -238, 81, 115], [321, 777, -234, 76, 118], [355, 887, -228, 75, 112],
    [384, 962, -222, 72, 103], [395, 1015, -222, 74, 99], [394, 1045, -225, 76, 99],
    [392, 1053, -225, 69, 88],
  ];

function trunk(out: Out): void {
  loft(out, trunkRows, [13, 47], ([x, y, z], a, t) => {
    const flaw = 5.6 * noise(x / 42, y / 69, z / 39) + 1.8 * noise(x / 21, y / 6, z / 32);
    const bark = 3 * Math.cos(7 * a + y * .005) + 4.2 * Math.sin(3 * a - y * .009);
    const cut = 37 * bell((x - 336) / 43) * bell((y - 680) / 68) * smooth(-206, -119, z);
    const r = bark + flaw + 3.2 * bell(Math.sin(.057 * y + 1.4 * Math.cos(a)) * 6) - cut;
    return [x + r * Math.sin(a), y + (t > .8 ? 6 : 1.3) * Math.cos(5 * a), z + r * Math.cos(a)];
  }, (a, t) => 1 - .63 * bell((t - .532) / .046) * bell((Math.sin(a) - .42) / .37) * smooth(.36, .88, Math.cos(a)), 4);
  hollow(out);
  sweep(out, [[255, 387, -273, 57], [249, 246, -301, 64], [230, 172, -347, 53],
    [208, 98, -380, 51], [154, 34, -390, 19]], { sides: [6, 16], front: [1, 0, 0] });
}

export function hiawathaRock(out: Out): void {
  out.as('stone', () => {
    out.part('earth', () => { earth(out); });
    out.part('seat', () => { boulder(out); });
    out.part('stump', () => { trunk(out); });
  });
}
