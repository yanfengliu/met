/** The swept front of the coiffure, shallow waves over the temples and
 * coiled knot on the crown of Diana. The two sides differ markedly in
 * DP170795 and DP170796. Angles are local to the face. */
import { bell, curve, loft, oval, place, spot, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import { polish } from './nydia-polish.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { add, mix, mul, noise, smooth, X, Z } from './vec.js';
import type { V3 } from './vec.js';

const line = [[54], [53], [48], [33], [14], [6], [0], [-2], [-14], [-28], [-41], [-55], [-59], [-62]];

// The inner mass, exposed between the reliefs at the back of the ear.
// Angular stations descend from the centre parting to the nape.
function hair(x: number, y: number, z: number): number {
  const a = 4 * Math.atan2(Math.abs(x), z + 12);
  const edge = curve(line, a, 0) + 2 * Math.sin(a * 2.6 + .1 * x);
  const f = smooth(edge - 7, edge + 8, y);
  if (!f) return 0;
  const crown = smooth(69, 107, y);
  const part = 2.8 * bell(x / 3.9) * smooth(-68, 32, z);
  const front = 14.6 * spot(x / 38, (y - 58) / 21) * smooth(37, 65, z);
  const locks = smooth(16, 52, Math.abs(x)) * smooth(-100, -78, z);
  const bend = 4.2 * Math.sin(.051 * z + .066 * y + .062 * x);
  const curl = 9.6 * Math.sin(.029 * (y + z) + .036 * x);
  const phi = .31 * (y + .29 * z + bend + curl) + .84 * noise(x * .03, y * .04, z * .031);
  const waves = 2.1 * Math.sin(phi) + .74 * Math.sin(phi * 2.1 + 2)
    + .62 * Math.sin(.92 * (y + .1 * x + .37 * z) + .62 * bend + .57 * curl);
  const path = x + .31 * z + .001 * y * y;
  const grain = 1.86 * noise(x / 5, y / 4.2, z / 4.5);
  return f * (9.4 + front + 5.1 * locks - 3.1 * crown - part + grain +
    (1 - crown) * waves + crown * (.77 * Math.sin(.65 * path) + 1.4 * Math.sin(.23 * path)));
}

/** Straight Greek profile with a heavy overhanging orbital ridge, open eyes
 * in shadow and a fuller chin turning abruptly into the neck. The cheeks
 * flatten immediately below the outer canthi. */
function model([x, y, z]: V3): V3 {
  const m = Math.sqrt(x * x + 2.34), f = smooth(23, 61, z);
  if (!f || y > 64) return [x, y, z];
  const brow = spot((m - 26) / 24, (y - 13.2 + .093 * (m - 31)) / 9.4);
  const orbit = spot((m - 28) / 20, (y + 2) / 9.6);
  const plane = spot((m - 43) / 22, (y + 20) / 16);
  const temple = spot((m - 57) / 14, (y - 12) / 19);
  const chin = spot(m / 24, (y + 85) / 15);
  const cheek = spot((m - 31) / 23, (y + 45) / 28);
  let d = z + 3.6 * brow - 5.2 * orbit - .74 * plane - 1.74 * temple + 2.8 * chin - 1.4 * cheek;
  // The smooth sweep above the eyelid joins the temple without a brow line.
  const lid = (m - 29.5) / 15.2, span = Math.max(0, 1 - lid * lid);
  const arc = y + 1.27 - 1.4 * lid - 6.4 * span;
  d += 1.8 * spot(lid, (y + 2.7) / 4.8) + span * (1.49 * bell((arc - .8) / 2.2) - 1.23 * bell((arc + 1) / 1.41));
  const nose = smooth(-46, -37, y) * smooth(33, 3, y) * smooth(26, 11, m);
  if (nose) {
    const t = bell((y + 30) / 8);
    const bridge = (7.4 + 10.3 * smooth(19, -36, y) + 2.9 * t) *
      Math.exp(-Math.pow(m / (7.53 + 3.5 * t + 5.4 * bell((y - 17) / 16)), 2.32));
    const point = bridge * smooth(-43.4, -30.8, y);
    const wing = 7.4 * spot((m - 11) / 5.6, (y + 33.1) / 6.1);
    const naris = 4.4 * spot((m - 8.8) / 3.6, (y + 37 - .31 * (m - 8.8)) / 1.85);
    const sill = 4.3 * spot(m / 4, (y + 38.7) / 4.6);
    d = mix(d, 75 + point + wing - naris + sill, nose);
  }
  const mouth = smooth(-75, -66, y) * smooth(-38, -46, y) * smooth(27, 16, m);
  if (mouth) {
    const v = y + 55.86 - 1.31 * bell((m - 5) / 4.3) + 1.96 * (m / 20) ** 2;
    const width = bell(m / 20.3);
    const top = 6.18 * bell((v - 3.32) / 4.5) * bell((m - 4.8) / 12.4);
    const low = 7.1 * bell((v + 5.29) / 5.1) * bell(m / 16.5);
    const seam = 3.68 * bell(v / 1.66) * smooth(22.7, 14.3, m);
    const corner = 3.4 * spot((m - 19.3) / 4.7, v / 5);
    const under = 2.32 * spot(m / 15, (v + 13.8) / 4.39);
    d = mix(d, 70.8 + 6.1 * width + top + low - seam - corner - under, mouth);
  }
  const lift = 3.2 * brow - 4.7 * temple + .86 * plane - .84 * orbit;
  const nostril = -1.42 * spot(m / 6.8, (y + 35.7) / 6) + 1.12 * spot((m - 13) / 6.7, (y + 32.7) / 7);
  return [x, y + f * (lift + nostril), mix(z, d, f)];
}

/** Follow the turned lobe and the helix in the reverse plate. The cavity
 * and its inner fork are cut into the same surface as the rolled edge. */
function ear(o: Out, s: number): void {
  place(o, [72.3 * s, -17.6, -11.6], turn(76 * s, -5, -14 * s), 1, () => {
    loft(o, [
      [-2.9 * s, -24, .5, 2.4, 1.2], [-2.8 * s, -22.3, -.4, 5, 4.7],
      [-1.5 * s, -19, .2, 6.8, 6.2], [.7 * s, -14.1, -.2, 8.9, 7.9],
      [1.1 * s, -8, .4, 10.8, 8.9], [.8 * s, -1, 1, 12.8, 9.6],
      [.2 * s, 5.8, 1.3, 14.9, 9.8], [-.2 * s, 12.8, .5, 14.2, 9.3],
      [-.6 * s, 19.1, -.1, 11.9, 7.3], [-1.6 * s, 22.3, -.6, 7.8, 4.2],
      [-1.9 * s, 24, -.4, 3.2, 1.6],
    ], [8, 32], ([x, y, z], a) => {
      const u = x * s, f = smooth(0, .59, Math.cos(a));
      const rim = Math.hypot((u - .7) / 15, (y - 5.1) / 19.8);
      const helix = 4.24 * bell((rim - .82) / .148) * smooth(-10, 3, u + y);
      const lobe = 1.55 * spot(u / 4, (y + 18) / 4.3);
      const canal = 5.42 * spot((u + 2.1) / 6.3, (y + 3.8) / 8.7);
      const tragus = 3.32 * spot((u + 7.4) / 2.7, (y + 6) / 5.1);
      const ridge = 1.72 * spot((u - 3.1 + .03 * y * y) / 2, (y - 2) / 8.3);
      const fork = 1.52 * spot((u - 3.1 - .17 * y) / 2.1, (y - 6.8) / 4.9);
      return [x, y, z + f * (helix + lobe - canal + tragus + ridge + fork - 2.2 * bell((rim - .51) / .144))];
    }, (a, t) => .98 - .5 * spot((s * Math.sin(a) + .16) / .44, (t - .456) / .116));
  });
}

function lock(o: Out, rows: Node[], front = Z, depth = .83): void {
  const path = o.far ? rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1) : rows;
  sweep(o, path, {
    depth, sides: [6, 18], steps: 3, front,
    warp: (p, a, t) => {
      if (o.far) return p;
      const u = t * (rows.length - 1);
      const twist = 1.47 * Math.sin(13 * t) + t * 4 + .76 * Math.sin(23.5 * t);
      const b = .167 * Math.sin(4 * a + twist) + .089 * Math.sin(7 * a + t * 7) + .09 * Math.sin(17 * t);
      return add(mul(p, 1 + b), mul([curve(rows, u, 0), curve(rows, u, 1), curve(rows, u, 2)], -b));
    },
    shade: (a, t) => .88 + .118 * Math.sin(4 * a + 1.47 * Math.sin(13 * t) + t * 4 + .76 * Math.sin(23.5 * t)),
  });
}

function forelocks(o: Out): void {
  // Left, seen in the reverse Met plate. The first heavy S reaches the
  // projecting point of the front, with the broken tips of a second row below.
  lock(o, [
    [4, 45, 66, 7], [9, 55, 83, 13], [13, 65, 84, 12], [23, 71, 76, 14],
    [45, 67, 64, 15], [62, 62, 53, 13], [69, 48, 39, 14], [78, 34, 18, 14],
    [84, 31, -6, 13], [80, 24, -32, 14], [68, 31, -63, 11], [50, 48, -78, 7],
  ]);
  lock(o, [
    [17, 47, 61, 6], [27, 50, 75, 13], [44, 46, 69, 13], [52, 38, 60, 12],
    [61, 35, 56, 9], [74, 32, 36, 11], [78, 23, 18, 9], [77, 20, 5, 6],
  ]);
  lock(o, [
    [45, 34, 46, 7], [56, 25, 52, 9], [65, 17, 36, 11], [74, 10, 22, 9],
    [78, 12, -1, 9], [78, 9, -23, 7], [71, 14, -44, 5],
  ], X);
  lock(o, [
    [1, 49, 66, 7], [-5, 56, 82, 11], [-13, 65, 88, 13], [-24, 69, 77, 13],
    [-37, 63, 66, 16], [-54, 48, 53, 15], [-69, 42, 41, 14], [-80, 31, 18, 14],
    [-83, 23, -12, 14], [-78, 30, -42, 14], [-66, 33, -62, 12], [-44, 56, -82, 9],
  ]);
  lock(o, [
    [-14, 49, 66, 6], [-32, 44, 74, 11], [-44, 35, 68, 10], [-53, 23, 58, 11],
    [-64, 16, 43, 10], [-71, 9, 26, 8], [-76, 9, 12, 8], [-73, 5, -8, 5],
  ]);
  if (o.far) return;
  lock(o, [
    [63, 32, 11, 3], [80, 29, -3, 9], [82, 24, -26, 9], [80, 27, -40, 7],
    [79, 32, -46, 6], [74, 25, -54, 6], [61, 22, -53, 3],
  ], X);
  lock(o, [
    [-64, 36, 24, 4], [-79, 29, 14, 8], [-85, 27, -5, 10], [-83, 23, -18, 9],
    [-79, 21, -31, 7], [-67, 27, -40, 4],
  ], X);
  lock(o, [
    [45, 35, 47, 6], [59, 36, 55, 8], [67, 33, 42, 6], [69, 31, 33, 5],
    [74, 30, 22, 4], [70, 27, 19, 2],
  ], X);
}

// The swept hair folds into a compact elliptical knot. The crossing coils
// remain within its silhouette rather than hanging down the back of the neck.
function knot(o: Out): void {
  oval(o, [-5, 60, -100], [49, 32, 36], turn(-7, -14, 9), [9, 18],
    ([x, y, z]) => [x, y, z + 2.9 * Math.cos(.21 * x - .17 * y) * smooth(0, -26, z)]);
  lock(o, [
    [-44, 36, -64, 7], [-53, 49, -81, 14], [-43, 67, -97, 16], [-23, 74, -109, 14],
    [-4, 66, -127, 17], [14, 52, -131, 15], [26, 40, -120, 17], [42, 39, -92, 16],
    [49, 47, -75, 10],
  ], X);
  lock(o, [
    [38, 38, -72, 9], [40, 60, -91, 15], [30, 79, -101, 16], [10, 84, -108, 14],
    [-10, 78, -124, 13], [-28, 63, -128, 15], [-41, 49, -116, 15],
    [-48, 39, -98, 11], [-42, 21, -83, 7],
  ], X);
  lock(o, [
    [-32, 52, -74, 7], [-47, 43, -81, 11], [-41, 28, -97, 13], [-25, 29, -112, 13],
    [-6, 34, -119, 12], [17, 41, -117, 11], [29, 46, -99, 8],
  ], X);
  if (o.far) return;
  lock(o, [
    [-19, 69, -110, 4], [-16, 67, -125, 10], [-7, 62, -135, 11],
    [6, 51, -138, 11], [17, 46, -127, 9], [24, 45, -110, 5],
  ], X);
  lock(o, [
    [-48, 59, -76, 3], [-48, 66, -87, 10], [-40, 78, -92, 10], [-31, 82, -95, 11],
    [-21, 80, -94, 8], [-19, 73, -88, 5], [-24, 71, -80, 3],
  ], X);
  lock(o, [
    [11, 78, -92, 4], [11, 88, -92, 9], [3, 92, -97, 7], [-5, 91, -97, 9],
    [-12, 88, -95, 8], [-15, 76, -87, 5],
  ], X);
}

export function head(o: Out): void {
  place(o, [86, 1883, 65], turn(74, -2.2, -2.4), 1.041, () => {
    o.part('face', () => {
      const first = o.vertexCount, index = o.idx.length;
      visage(o, {
        polished: true, trace: true, coveredEars: true, sampling: .838, distant: .78,
        width: 1.03, jaw: .031, brow: .92, smile: -.1, bridge: 1.03, bow: 1.03,
        parted: .57, planes: model, hair,
      });
      polish(o, first, index, (x, y, z) => {
        const cheek = smooth(25, 58, z) * smooth(58, 24, y);
        const eye = spot((Math.abs(x) - 29) / 19, y / 6);
        const lip = spot(x / 24, (y + 55) / 4);
        return .29 + cheek * (.47 - .53 * eye - .33 * lip);
      });
      ear(o, -1);
      ear(o, 1);
    });
    o.part('waves', () => { forelocks(o); });
    o.part('knot', () => { knot(o); });
  });
}
