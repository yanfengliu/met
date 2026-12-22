/** The strongly pleated mantle runs across the left shoulder. Following
 * the high and low ridges separately keeps the long crossing folds in
 * front and the irregular turned-under edge below the left hip. */
import { bell, curve, loft, TAU } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Centre line from hem over shoulder to the back, half width, fall on
// the arm side, depth change across the fold and wrap around the flank.
const path = [
  [-126, 1004, 134, 101, 23,   9, 24], [-126, 1010, 136, 101, 23,  9, 24],
  [-126, 1024, 137, 100, 22,   8, 24], [-129, 1068, 134, 95, 17,  4, 21],
  [-141, 1122, 125, 85,   9,  -6, 20], [-153, 1183, 103, 72,  1, -14, 21],
  [-151, 1238, 82, 66,    4, -26, 26], [-140, 1290, 63, 70, -5, -29, 23],
  [-127, 1353, 46, 65,   -9, -36, 18], [-118, 1415, 11, 61, -15, -47, 19],
  [-112, 1486, -12, 65, -13, -52, 18], [-103, 1554, -21, 63, -13, -54, 20],
  [-94, 1620, -23, 65,   -8, -48, 19], [-80, 1678, -32, 59, -11, -49, 19],
  [-86, 1743, -39, 57,  -15, -41, 24], [-89, 1804, -61, 67, -14, -45, 21],
  [-80, 1854, -95, 71, -17, -36, 23], [-79, 1883, -132, 76, -16, -25, 18],
  [-77, 1899, -175, 77, -18, -16, 11], [-74, 1889, -219, 76, -19, -11, 11],
  [-79, 1853, -257, 71, -22, -2, -7], [-89, 1797, -293, 72, -20, 8, -15],
  [-96, 1741, -312, 76, -15, 19, -22], [-115, 1670, -308, 79, -12, 23, -24],
  [-127, 1589, -302, 82, -8, 23, -24], [-131, 1498, -287, 92, 13, 21, -30],
  [-137, 1456, -279, 96, 32, 24, -34], [-138, 1447, -274, 94, 34, 24, -34],
] as const;

// Each series follows one deep channel. Two of the ridges divide above
// the chest, then draw tightly together on the inner upper thigh.
const tracks = [
  [-.75, -.52, -.19, .33, .68],
  [-.74, -.56, -.18, .23, .74],
  [-.84, -.59, -.25, .033, .57],
  [-.78, -.59, -.28, -.04, .39],
  [-.66, -.49, -.17, -.014, .51],
  [-.72, -.43, -.09, .34, .82],
  [-.69, -.37, -.24, .31, .64],
  [-.61, -.15, -.04, .29, .53],
  [-.62, -.19, .08, .34, .63],
  [-.69, -.21, .13, .37, .68],
  [-.58, -.32, .01, .45, .64],
  [-.77, -.41, -.06, .37, .56],
  [-.64, -.39, .09, .47, .74],
  [-.72, -.42, .16, .35, .64],
  [-.6, -.39, .18, .34, .59],
] as const;

function cap(o: Out, row: number, n: number, reverse: boolean): void {
  const at = (i: number): V3 => {
    const j = 3 * (row + (i + n) % n);
    return [o.pos[j] ?? 0, o.pos[j + 1] ?? 0, o.pos[j + 2] ?? 0];
  };
  // Sew across the short span between corresponding points of the two
  // faces so even the deepest folds need no long triangles at the hem.
  const q = n / 4;
  for (let i = -q; i < q; i++) {
    const p = [at(i), at(i + 1)];
    if (i + 1 < q) p.push(at(2 * q - i - 1));
    if (i > -q) p.push(at(2 * q - i));
    o.polygon(reverse ? p.reverse() : p);
  }
}

function fabric(o: Out): void {
  const n = o.far ? 48 : 116, count = (path.length - 1) * (o.far ? 1 : 4);
  const rows = Array.from({ length: count + 1 }, (_, i) => {
    const t = i * (path.length - 1) / count;
    const at = (j: number): number => curve(path, t, j);
    const delta = (j: number): number => curve(path, t + .25, j) - curve(path, t - .25, j);
    const dy = delta(1), dz = delta(2), k = Math.hypot(dy, dz);
    const line = Array.from({ length: 5 }, (_, j) => curve(tracks, t / 2, j));
    return { x: at(0), y: at(1), z: at(2), w: at(3), fall: at(4), bend: at(5), wrap: at(6),
      ny: -dz / k * smooth(12, 16, t) * smooth(25, 22, t),
      nz: t <= 12 ? 1 : t >= 24 ? -1 : dy / k, line, t };
  });
  const shade = new Float32Array(n * rows.length);
  const start = o.grid(n, rows.length, (i, j) => {
    const r = rows[j] ?? rows[0];
    if (!r) throw new Error('Missing mantle station');
    const a = TAU * i / n, c = Math.cos(a);
    const s = .36 * Math.sin(a) + .64 * 2 * Math.asin(Math.sin(a)) / Math.PI;
    const returns = c < 0;
    const t = r.t;
    const turn = smooth(11.1, 14.7, t) * smooth(17.1, 14.4, t);
    const end = Math.max(smooth(4.8, .18, t), smooth(24, 26, t));
    const p = s + .013 * Math.sin(t * 2 + s * 7) + .028 * Math.sin(11 * s + t * .52);
    let cut = 0;
    for (let f = 0; f < r.line.length; f++) {
      const u = p - (r.line[f] ?? 0);
      const width = .135 + .034 * Math.cos(t * .7 + f * 4.8);
      const strength = .83 + .28 * Math.sin(t * .52 + f * 2.3);
      cut = Math.max(cut, strength * (.51 * bell(u / width) + .62 * bell(u / (width * .65))));
    }
    const cross = bell((t - 12.3 + 3.4 * s) / .35) * bell((s + .55) / .47);
    const pinch = bell((t - 7.2 - .98 * s) / .58) * bell((s - .51) / .22);
    const thin = 2.6 * Math.sin(35 * s + Math.cos(s * 11 - t * .36) * 2.7);
    const edge = 8.2 * bell((Math.abs(s) - .92) / .053);
    const grain = noise(s * 25, 37 * t);
    const worn = smooth(18, 12, t) * (1 - .56 * end);
    const pit = noise(s * 9, t * 2.7);
    const gouge = worn * (4.6 * pit - 3.6 * smooth(.24, .82, .5 * grain + .5 * pit));
    const carving = (o.far ? .79 : 1) * (1 - .26 * end - .18 * smooth(19, 22, t));
    const fold = 33 - carving * (21 * cut + 12 * cross + 10 * pinch) + .63 * thin + .43 * edge + .23 * gouge;
    const h = (returns ? -24 + .19 * fold : Math.max(3.5, fold)) * Math.sqrt(Math.min(1, Math.abs(c) * 2.1));
    const hem = (4.5 * Math.sin(s * 9) - 6 * Math.cos(21 * s + .26) - 17 * bell((s + .78) / .15) - 3 * bell((s - .44) / .16)) * end;
    const rough = .97 * grain * (1 - .84 * end);
    const depth = h + rough;
    shade[j * n + i] = 1 - (returns ? .14 : .52 * cut + .25 * cross + .16 * pinch - .012 * gouge);
    return [
      r.x + s * r.w + 7 * turn * Math.sin(s * 2.1 + t * .84),
      r.y + r.ny * depth + r.fall * s + hem,
      r.z + r.nz * depth + r.bend * s - r.wrap * s * s,
    ];
  }, { wrap: true, shade: (i, j) => shade[j * n + i] ?? 1 });
  cap(o, start, n, true);
  cap(o, start + count * n, n, false);
}

// Return edges picked out in silhouette and in the oblique views. A
// single height field would fill in the gap beneath each folded lip.
const edges: (readonly Node[])[] = [
  // The two long, diverging edges above and across the chest.
  [[-130, 1879, -78, 7], [-132, 1836, -26, 12], [-125, 1787, -2, 10],
    [-121, 1730, 8, 11], [-115, 1688, 10, 12], [-96, 1648, 9, 13],
    [-88, 1615, 0, 10], [-93, 1576, -3, 6]],
  [[-91, 1902, -127, 6], [-75, 1841, -54, 11], [-65, 1783, -39, 12],
    [-71, 1734, -22, 10], [-62, 1682, -21, 7], [-77, 1614, -30, 3]],
  [[-44, 1724, -49, 7], [-46, 1669, -39, 10], [-50, 1619, -29, 13],
    [-64, 1573, -18, 14], [-90, 1547, 2, 13], [-103, 1519, 16, 8],
    [-107, 1477, 13, 3.2]],
  // Turned flap near the wrist and chipped edge across the hip.
  [[-97, 1538, -3, 5], [-89, 1491, 10, 9], [-83, 1450, 15, 12],
    [-80, 1410, 15, 18], [-89, 1374, 28, 10]],
  [[-82, 1436, 10, 7], [-99, 1400, 32, 11], [-122, 1379, 58, 13],
    [-131, 1345, 73, 8], [-145, 1306, 80, 5]],
  [[-130, 1365, 65, 8], [-122, 1320, 73, 13], [-108, 1296, 78, 15],
    [-99, 1271, 67, 13], [-95, 1251, 62, 8]],
  // The long return folds meet at the pinched area over the thigh.
  [[-157, 1438, 45, 6], [-166, 1387, 68, 11], [-183, 1336, 88, 12],
    [-202, 1294, 94, 13], [-201, 1268, 97, 17], [-202, 1235, 112, 10]],
  [[-175, 1262, 98, 6], [-170, 1217, 118, 9], [-158, 1178, 131, 9],
    [-129, 1132, 151, 11], [-92, 1092, 164, 16], [-78, 1053, 164, 12],
    [-68, 1023, 146, 6]],
  [[-137, 1246, 92, 6], [-123, 1200, 114, 10], [-105, 1162, 131, 10],
    [-73, 1130, 138, 14], [-55, 1104, 148, 12], [-44, 1070, 131, 7]],
  // Broken returning points at the bottom of the cloth.
  [[-205, 1200, 113, 9], [-196, 1149, 135, 13], [-197, 1095, 148, 15],
    [-186, 1053, 159, 19], [-177, 1016, 165, 13], [-181, 989, 144, 8]],
  [[-171, 1120, 145, 6], [-160, 1085, 153, 9], [-147, 1049, 170, 11],
    [-133, 1024, 177, 12], [-119, 1004, 164, 8]],
];

function borders(o: Out): void {
  for (const [i, edge] of edges.entries()) {
    const sections = [...edge].reverse().map(([x, y, z, w], j) => {
      const depth = 15 + w * .63;
      const end = j === 0 || j + 1 === edge.length;
      const lip = end ? (i < 7 ? -10 : -2) : .61 * w;
      return [x, y, z - depth + lip, 1.44 * w, depth] as const;
    });
    // The back of each turn goes several centimetres into the slab.
    // Shear its two faces together, then rough out the projecting arris.
    const side = i % 2 ? -1 : 1;
    loft(o, sections, [6, 14], ([x, y, z], a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const worn = .56 + .54 * smooth(1640, 1150, y);
      const chip = worn * (3.6 * noise(x / 11, y / 12, z / 12) + 1.4 * Math.sin(y * .24 + i));
      const lip = 5.6 * Math.sin(2 * a) * side - 4.9 * Math.abs(s) + chip;
      const crease = -6.2 * bell((s + .31 * side) / .32) * c;
      return [x + side * 1.4 * c, y, z + side * 4.7 * s
        + (lip + crease) * smooth(.01, .49, c) * smooth(.0, .13, t) * smooth(1, .87, t)];
    }, (a, t) => .89 - .33 * bell((Math.sin(a) + .31 * side) / .32)
      - .21 * smooth(.47, -.12, Math.cos(a)) - .17 * smooth(.18, 0, t));
  }
}

export function cloak(o: Out): void {
  o.as('mantle', () => { o.part('cloak', () => { fabric(o); borders(o); }); });
}
