/** The uphill edge under the back foot is almost twice as high as the
 * front edge. Scarred platform, forked support and sheathed sword. */
import { bell, loft, place, spot, spow, sweep, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

function block(o: Out): void {
  const n = o.far ? 10 : 44, levels = o.far ? 5 : 15;
  const point = (u: number, v: number, j: number): V3 => {
    const upper = j === levels;
    const scale = upper || j === 0 ? .969 : 1;
    const x = 323 * u * scale, z = 340 * v * scale;
    const cap = 204 - .187 * z + 3 * noise(x / 68, z / 72);
    const y = j === 0 ? 0 : upper ? cap : 10 + (cap - 24) * (j - 1) / (levels - 2);
    const bruise = 9 * noise(x / 52, y / 39, z / 55) + 5.6 * noise(x / 15, y / 17, z / 13);
    const split = smooth(206, 321, z) * (18 * bell((x + 162 - .056 * y) / 10) + 9 * bell((x - 47) / 9));
    const chip = smooth(220, 341, z) * (14 * spot((x + 158) / 26, y / 66)
      + 51 * spot((x - 298) / 77, y / 59) + 9 * spot((x + 302) / 43, y / 19));
    const rasp = 4.2 * Math.cos(y * .243 + x * .16) * Math.sin(x * .22 - .02 * y) * smooth(-103, -196, x);
    const d = bruise - split - chip + rasp;
    return [x + .51 * d * u, y + (j === 0 ? 0 : .36 * bruise - (upper ? .2 * split : 0)), z + .86 * v * d];
  };
  // A rectangular grid keeps all the chisel marks the same size across
  // the top. Index the four arrises with the same lattice as that face.
  const top = (i: number, j: number, k = levels): V3 => point(2 * i / n - 1, 1 - 2 * j / n, k);
  const edge = (i: number, j: number): V3 => {
    if (i < n) return top(i, 0, j);
    if (i < 2 * n) return top(n, i - n, j);
    if (i < 3 * n) return top(3 * n - i, n, j);
    return top(0, 4 * n - i, j);
  };
  o.grid(n + 1, n + 1, top);
  o.grid(n * 4, levels + 1, edge, {
    wrap: true, shade: (i, j) => .93 - .21 * bell((j / levels - .23) / .41) + .097 * noise(.72 * i, .91 * j),
  });
  const centre = o.vertex(0, 0, 0, 0, -1, 0);
  for (let i = 0; i < n * 4; i++) o.vertex(...edge(i, 0), 0, -1, 0);
  for (let i = 0; i < n * 4; i++) o.tri(centre, centre + 1 + (i + 1) % (n * 4), centre + 1 + i);
}

function stump(o: Out): void {
  loft(o, [
    [149, 166, -150, 164, 152], [154, 210, -152, 166, 150],
    [162, 241, -152, 151, 144], [171, 277, -153, 139, 136],
    [165, 322, -152, 130, 137], [152, 393, -148, 135, 136],
    [136, 465, -145, 127, 126], [115, 556, -141, 124, 124],
    [97, 647, -136, 129, 123], [72, 714, -128, 126, 133],
    [51, 784, -110, 132, 131], [44, 835, -98, 129, 134],
    [31, 893, -85, 136, 137], [2, 937, -74, 123, 125],
    [-43, 970, -57, 104, 101], [-74, 992, -45, 67, 87],
  ], [17, 64], ([x, y, z], a) => {
    const rasp = Math.sin(.247 * y + x * .12 + z * .046);
    const scar = 2.6 * rasp + 7.3 * noise(x / 26, y / 31, z / 24)
      + 7 * noise(x / 37, y / 98, z / 38) + 5 * Math.sin(a * 7 + y * .01);
    return [x + Math.sin(a) * scar, y + .41 * scar, z + Math.cos(a) * scar];
  }, (a, t) => .997 + .055 * Math.sin(11 * a + 14 * t), 4);
  sweep(o, [[84, 795, -155, 67], [128, 860, -177, 68], [162, 911, -187, 64],
    [174, 928, -194, 58], [177, 935, -196, 46]], {
    sides: [10, 40], steps: 3, depth: .91,
    warp: ([x, y, z], a) => [x + 4 * Math.sin(6 * a), y + 4 * noise(y / 14, x / 18, z / 19), z],
  });
}

function scabbard(o: Out): void {
  // Wider, rounded chape, long straight sheath and a narrow raised hilt.
  place(o, [275, 262, -29], turn(14, 1, 18.2), 1, () => {
    loft(o, [
      [1, -9, 0, 18, 17], [1, -5, 0, 32, 19], [0, 2, 0, 41, 22],
      [0, 23, 0, 46, 21], [0, 38, 0, 44, 19], [1, 46, 0, 35, 18],
      [2, 62, 0, 34, 18], [0, 173, -4, 37, 18], [-2, 305, -5, 37, 19],
      [-2, 412, -3, 38, 20], [-2, 489, -2, 39, 22], [-1, 494, 0, 44, 25],
      [0, 498, 0, 48, 26], [0, 536, 0, 48, 26], [0, 540, 0, 43, 25],
      [0, 548, 0, 32, 23], [0, 552, 0, 23, 21], [-2, 589, 0, 23, 20],
      [-4, 642, 0, 24, 19], [-6, 654, 0, 21, 19], [-8, 659, 0, 13, 14],
    ], [10, 40], ([x, y, z], a, t) => {
      const raised = smooth(.06, .36, Math.cos(a)) * smooth(.09, .36, t) * smooth(.61, .55, t);
      const rough = 3 * noise(x / 8, y / 16, z / 12);
      const flute = 3 * bell((Math.abs(x) - 28) / 3.2);
      return [x * (1 + .23 * Math.cos(a) ** 2), y, z + rough + 35 * smooth(.61, .99, t) + 4 * spow(Math.cos(a), .56)
        + raised * (5 * Math.sin(a) ** 2 - flute)];
    }, undefined, 2);
  });
}

export function support(o: Out): void {
  o.as('rock', () => {
    o.part('block', () => { block(o); });
    o.part('tree', () => { stump(o); });
  });
  o.as('cut', () => { o.part('sword', () => { scabbard(o); }); });
}
