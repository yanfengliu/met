/** 28.101 has pierced eyes and a double row of vanes. The line crossing
 * the bow hand is the shaft. Neither Met plate shows a string running to
 * the eyes, unlike the smaller versions of the subject. */
import { bell, curve, shell, sweep, TAU } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { cross, mix, sub } from './vec.js';
import type { V3 } from './vec.js';

// Upper and lower limbs are not mirrors. A slight rotation out of the plane
// of the plate brings the lower tip forward by more than a hand's breadth.
const upper: Node[] = [
  [824, 1814, 97, 11.6], [822, 1822, 97, 12.1],
  [821, 1840, 96, 16.4], [831, 1851, 95, 14.9],
  [847, 1876, 94, 11.7], [864, 1915, 91, 10.7],
  [872, 1961, 90, 10.4], [870, 2016, 87, 10.2],
  [857, 2068, 83, 9.8], [835, 2120, 81, 9.4],
  [806, 2164, 78, 9.1], [758, 2217, 76, 8.6],
  [687, 2277, 73, 8.1], [606, 2330, 71, 7.7],
  [538, 2379, 69, 7.1], [489, 2427, 67, 6.8],
  [454, 2481, 65, 6.2], [439, 2520, 64, 5.5],
  [434, 2548, 63, 4.7], [435, 2566, 63, 3.6],
  [439, 2583.7, 63, 1.22],
];
const lower: Node[] = [
  [834, 1704, 104, 11.9], [836, 1686, 105, 14.1],
  [838, 1680, 106, 16.7], [850, 1672, 107, 15.8],
  [871, 1656, 108, 13.5], [900, 1611, 115, 11.1],
  [916, 1557, 122, 10.5], [919, 1483, 131, 9.9],
  [905, 1418, 138, 9.6], [879, 1356, 146, 9.4],
  [839, 1297, 153, 9], [781, 1231, 159, 8.6],
  [706, 1150, 166, 8], [653, 1088, 172, 7.2],
  [624, 1039, 178, 6.9], [603, 991, 183, 6.4],
  [597, 953, 186, 5.7], [599, 924, 189, 5.2],
  [603, 907, 190, 3.7], [611, 887, 192, 1.19],
];

function stave(o: Out, stations: readonly Node[]): void {
  sweep(o, stations, {
    sides: [8, 18], steps: 3, depth: 1.12,
    warp: ([x, y, z], a, t) => {
      // The flattened outer surfaces catch a long highlight rather than
      // rolling the reflection uniformly around a cylindrical rod.
      if (t < .045) return [x, y, z];
      const flat = Math.cos(4 * a);
      return [x, y, z + (1 - t) * .89 * (1 - flat) * Math.cos(a)];
    },
  });
}

/** Closed annular profile. A rolled lip on either face turns into the bore. */
function eye(o: Out, cx: number, cy: number, cz: number): void {
  const stations = o.far ? [[13, -4], [13, 4], [3.9, 4], [3.9, -4]] : [
    [13.2, -2.9], [13.2, 2.9], [12.1, 4.6], [9, 5.3], [6.1, 5.1], [4.2, 4.3],
    [3.6, 3.1], [3.6, -3.1], [4.2, -4.3], [6.1, -5.1], [9, -5.3], [12.1, -4.6],
  ];
  const n = o.far ? 11 : 30, m = stations.length;
  const at = (i: number, j: number): V3 => {
    const a = TAU * ((i + n) % n) / n, [r = 1, z = 0] = stations[(j + m) % m] ?? [];
    return [cx + r * Math.cos(a), cy + r * 1.09 * Math.sin(a), cz + z];
  };
  const base = o.vertexCount;
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const u = sub(at(i + 1, j), at(i - 1, j)), v = sub(at(i, j + 1), at(i, j - 1));
      o.vertex(...at(i, j), ...cross(u, v), (stations[j]?.[0] ?? 0) < 5 ? .57 : .97);
    }
  }
  const id = (i: number, j: number) => base + i % n + n * (j % m);
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) o.quad(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
  }
}

function grip(o: Out): void {
  const rings = [
    [1692, 14.6], [1692.8, 16.4], [1695, 16.8], [1697, 16.1],
    [1702, 16.3], [1733, 16.7], [1768, 16.5], [1798, 16.1],
    [1817, 16.2], [1819, 16.8], [1821, 16.2], [1822, 14.4],
  ];
  const m = rings.length - 1;
  shell(o, o.far ? 10 : 24, m, (a, t) => {
    const y = curve(rings, m * t, 0), r = curve(rings, m * t, 1);
    return [835 - .099 * (y - 1692) + r * Math.sin(a), y, 105 - .063 * (y - 1692) + r * Math.cos(a)];
  }, (_a, t) => .98 - .32 * Math.max(bell((m * t - 3) / .46), bell((m * t - 8) / .4)));
}

const shaftPosition = (x: number, h: number, z: number): V3 =>
  [x, 1771 + .0395 * (x + 69) + h, 135 - .0197 * (x + 69) + z];

// Stations of the shaft, including the bindings at the nock and the boss
// between the ferrule and the leaf-shaped head.
const shaft = [
  [-107, 5.9], [-76, 6.5], [-68, 7.9], [-64, 9.1], [-60, 9.2],
  [-57, 8.5], [-52, 9.1], [-48, 8.6], [-44, 8.5], [55, 8.6],
  [58, 9.1], [62, 9.2], [65, 8.1], [69, 8.9], [73, 8.3], [76, 6.6],
  [84, 6.1], [300, 6], [540, 6.1], [790, 6.1], [851, 6.1],
  [860, 7.2], [865, 7.5], [870, 8.7], [877, 9.2], [880, 11.1],
  [883, 12.6], [887, 12.9], [891, 11.7], [896, 8.2], [902, 7.8],
  [906, 8.8], [909, 8.7], [912, 7.1], [921, 5.8],
];

function arrow(o: Out): void {
  const m = shaft.length - 1;
  shell(o, o.far ? 7 : 18, m, (a, t) => {
    const r = curve(shaft, t * m, 1);
    return shaftPosition(curve(shaft, t * m, 0), -r * Math.sin(a), r * Math.cos(a));
  }, (_a, t) => .98 - .3 * Math.max(bell((t * m - 5) / .5), bell((t * m - 12) / .52)));
  const leaf = [
    [901, 3.6, 4.4], [905, 11, 6.4], [909, 14.1, 7.2], [915, 15.8, 7.6],
    [925, 16.1, 8], [943, 15.2, 7.6], [967, 12.4, 6.8], [992, 8.1, 5.1],
    [1008, 4.1, 3.4], [1012, 2.9, 2.4], [1014, 1.1, 1.1],
  ];
  const k = (leaf.length - 1) * (o.far ? 1 : 3);
  shell(o, o.far ? 8 : 24, k, (a, t) => {
    const u = (leaf.length - 1) * t;
    const x = curve(leaf, u, 0), h = -curve(leaf, u, 1) * Math.sin(a);
    const z = curve(leaf, u, 2) * Math.cos(a) * (1 - .47 * Math.abs(Math.sin(a)));
    return shaftPosition(x, h, z);
  }, (a, t) => .88 + .09 * Math.cos(a * 2) - .1 * bell((t - .17) / .071));
}

function vane(o: Out, s: number): void {
  const nx = o.far ? 8 : 37;
  shell(o, o.far ? 6 : 12, nx, (a, t) => {
    const b = Math.sin(a), c = Math.cos(a);
    const h = s * 15 - 12.5 * b * (1 + .18 * c * c);
    const x = mix(-43, 59, t) - .51 * (Math.abs(h) - 5);
    const grooves = .5 * (1 + Math.cos(TAU * (6.9 * t + .05)));
    const z = c * (1 + .87 * b * b) * (3.3 - 1.7 * grooves ** 3);
    return shaftPosition(x, h, z);
  }, (_a, t) => .92 - .29 * (.5 + .5 * Math.cos(TAU * (6.9 * t + .05))) ** 3);
}

export function bow(o: Out): void {
  o.part('bow', () => {
    stave(o, upper);
    stave(o, lower);
    grip(o);
  });
  o.part('eyes', () => {
    eye(o, 444.3, 2548, 63);
    eye(o, 609.4, 923, 189);
  });
  o.part('arrow', () => { arrow(o); });
  o.part('vanes', () => {
    vane(o, 1);
    vane(o, -1);
  });
}
