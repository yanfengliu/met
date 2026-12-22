/** The two casts share softly rounded proportions. Their expressions, hairlines
 * and larger locks differ. Coordinates here follow the head's tilt, origin
 * midway between the eyes in the portrait's section frame. */
import { bell, oval, place, spot, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { chase } from './pool-figures.js';
import { visage } from './portrait.js';
import { add, mul, noise, norm, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

function carving(x: number, y: number, z: number, laugh: boolean): number {
  const a = Math.atan2(x, z + 12);
  const s = Math.abs(x);
  let relief = 0;
  if (z > 4 && y < 8) {
    const fold = s - 18 + (y + 29) * .37;
    relief = smooth(5, 42, z) * (5.8 * spot((s - 37) / 20, (y + 21) / 18)
      + 2.3 * spot(s / 18, (y + 69) / 10)
      - (laugh ? 3.7 : 1.7) * spot((s - 25) / 4.5, (y + 36) / 4.5)
      - (laugh ? 3.2 : 1.2) * spot(fold / 2.5, (y + 30) / 12));
  }
  const front = smooth(-.55, .93, Math.cos(a));
  const hairline = -56 + front * (laugh ? 104 : 89) + 9 * Math.sin(3 * a + 1.1) + 3 * Math.sin(7 * a);
  const t = smooth(hairline - 9, hairline + 7, y);
  if (t === 0) return relief;
  const w = smooth(106, 67, y);
  const part = a * (laugh ? 9 : 12) + y * .062 + .69 * Math.sin(a * 2.6 + .85 + y * .093);
  const groove = 1.6 * Math.cos(part * 2.1) + .84 * Math.sin(part * 3.8 + y * .064);
  const crown = (laugh ? 7 : 12) + 4 * bell((y - hairline - 10) / 13);
  return relief + t * (crown + w * (3.8 * Math.cos(part) + groove) + 2.1 * noise(x / 17, y / 19, z / 16));
}

function lock(out: Out, path: readonly Node[], outward: V3, depth = .68): void {
  const first = out.vertexCount;
  const sides = 18, steps = (path.length - 1) * 3;
  sweep(out, path, {
    sides: [5, sides], steps: 3, depth, front: norm(outward),
    shade: (a, t) => 1 - .18 * bell((Math.sin(a) - .17 * Math.sin(5 * t) + .22) / .15),
  });
  if (out.far) return;
  // The outer lock and the inner curl share a tightly bent centreline. Incise
  // the secondary grooves into their normals along the actual swept section.
  for (let j = 1; j < steps; j++) {
    const index = first + j * sides, t = j / steps;
    const p = (i: number): V3 => {
      const k = (index + (i + sides) % sides) * 3;
      return [out.pos[k] ?? 0, out.pos[k + 1] ?? 0, out.pos[k + 2] ?? 0];
    };
    for (let i = 0; i < sides; i++) {
      const k = (index + i) * 3, a = i * 2 * Math.PI / sides + .28 * Math.sin(t * 6) + .25 * t;
      const wave = .38 * Math.sin(4 * a) + .24 * Math.sin(7 * a + t * 5);
      const tangent = norm(sub(p(i + 1), p(i - 1)));
      const n: V3 = [out.nor[k] ?? 0, out.nor[k + 1] ?? 0, out.nor[k + 2] ?? 0];
      const cut = norm(add(n, mul(tangent, wave * Math.sin(Math.PI * t))));
      for (let v = 0; v < 3; v++) out.nor[k + v] = cut[v] ?? 0;
    }
  }
}

// The laugh contracts the cheeks to halfway up the lower lids. The corners
// of the mouth are pulled well to either side of the wings of the nose.
function smile(out: Out, [x, y, z]: V3, i: number): V3 {
  if (z < 23 || y > 43) return [x, y, z];
  const front = smooth(23, 56, z), u = Math.abs(x);
  const lip = y + 46 - .008 * x * x;
  const open = spot(x / 17, lip / 5.6);
  const lower = spot(x / 24, (lip + 6) / 7);
  const eye = y + 4 + .01 * (u - 28) ** 2;
  const outer = y + 7.8 - .25 * (u - 34);
  const width = 1 + front * (.14 * spot(x / 34, lip / 16) + .11 * spot(x / 16, (y + 26) / 10));
  const lift = 3.7 * spot((u - 30) / 11, eye / 9) - .5 * lower;
  const pinched = 1.4 * spot((u - 32) / 14, (eye - 2) / 2.3)
    - 1.1 * spot((u - 37) / 14, (eye - 5) / 2.8);
  const cheek = pinched + 1.7 * spot((u - 35) / 23, (y + 22) / 19)
    + 1.75 * spot((u - 31) / 14, (eye + 5.1) / 5.8)
    - 1.7 * spot((u - 38) / 9, (outer + 7) / 1.65)
    - 2.4 * spot((u - 31) / 6, (y + 37) / 4.8);
  const nose = -2.2 * spot(x / 9, (y + 12) / 14) + 3.2 * spot(x / 13, (y + 24) / 6.7);
  const lips = -6.6 * open + 1.6 * lower - 3.9 * spot((u - 11) / 8, lip / 5.1)
    - 2.8 * spot(x / 7, (lip + 10) / 4) + 2.1 * spot((u - 20) / 6, (lip + 6) / 5);
  const rough = 1.05 * noise(x * .117, y * .13, z * .086) + .53 * noise(x * .059, y * .067, z * .062);
  out.shade[i] = (out.shade[i] ?? 1) * (1 - .86 * open * front)
    * (1 - .43 * spot((u - 30) / 12, eye / 1.7) * front);
  return [x * width, y + front * lift, z + front * (cheek + nose + lips + rough)];
}

function laughingHair(out: Out): void {
  lock(out, [[-56, 56, 28, 7], [-45, 65, 56, 14], [-32, 64, 74, 13], [-24, 54, 81, 13],
    [-23, 40, 83, 8], [-15, 34, 78, 2]], [0, 0, 1]);
  lock(out, [[15, 86, 42, 8], [31, 86, 59, 14], [46, 85, 56, 13], [55, 94, 48, 10], [50, 104, 45, 2.5]], [0, 1, 1]);
  for (const s of [-1, 1]) {
    if (!out.far) {
      lock(out, [[s * 57, 43, 38, 8], [s * 77, 21, 23, 16], [s * 81, 1, 20, 17],
        [s * 92, -10, 24, 16], [s * 103, -2, 32, 10], [s * 101, 11, 35, 2.1]], [s, -.3, .7]);
      lock(out, [[s * 21, 105, 3, 6], [s * 38, 101, 18, 12], [s * 58, 85, 30, 15],
        [s * 65, 62, 24, 12], [s * 72, 41, 19, 7]], [s, .69, .56]);
      lock(out, [[s * 12, 92, 31, 5], [s * 29, 83, 51, 9], [s * 43, 71, 58, 11],
        [s * 51, 56, 60, 10], [s * 58, 41, 57, 9], [s * 67, 27, 44, 6], [s * 69, 17, 30, 3]], [s * .5, .4, 1]);
      lock(out, [[s * 27, 92, -7, 5], [s * 49, 80, 23, 9], [s * 60, 66, 39, 10],
        [s * 66, 48, 42, 10], [s * 73, 29, 35, 9], [s * 75, 12, 26, 5]], [s, .43, .6]);
    }
    lock(out, [[64 * s, 55, 28, 5], [75 * s, 36, 28, 9], [78 * s, 19, 20, 10],
      [73 * s, 7, 20, 9], [69 * s, -4, 23, 4]], [s, .1, .42]);
    lock(out, [[61 * s, 41, -44, 8], [72 * s, 22, -48, 16], [75 * s, -8, -54, 17],
      [68 * s, -37, -52, 16], [75 * s, -50, -46, 11], [85 * s, -56, -38, 6], [90 * s, -50, -35, 1.9]],
    [s, .1, -.37]);
    lock(out, [[17 * s, 12, -101, 8], [34 * s, -19, -102, 16], [49 * s, -42, -88, 15],
      [50 * s, -58, -73, 14], [54 * s, -75 + s * 4, -71, 8], [63 * s, -80, -72, 2.5]], [.5 * s, 0, -1]);
  }
}

function tiedHair(out: Out): void {
  lock(out, [[-54, 53, 53, 7], [-59, 48, 61, 18], [-53, 33, 69, 17],
    [-37, 27, 78, 14], [-26, 18, 82, 9], [-23, 12, 76, 3]], [-.25, 0, 1]);
  lock(out, [[-45, 61, 51, 11], [-42, 49, 66, 18], [-23, 43, 79, 14],
    [-13, 33, 82, 9], [-15, 26, 77, 4]], [0, 0, 1]);
  lock(out, [[-12, 69, 63, 6], [4, 61, 72, 16], [17, 44, 77, 16], [15, 30, 83, 12],
    [21, 19, 82, 7], [29, 15, 76, 2]], [0, 0, 1]);
  lock(out, [[27, 68, 62, 3], [43, 55, 69, 15], [44, 41, 75, 16], [58, 20, 65, 21],
    [78, 21, 58, 19], [92, 29, 48, 10], [95, 43, 51, 4]], [.3, .24, 1]);
  for (const s of [-1, 1]) {
    const v = 8 * s;
    lock(out, [[59 * s, 55, 31, 7], [71 * s, 38, 38, 17], [74 * s, 13, 46, 23],
      [75 * s, -3, 39, 19], [92 * s, -17 + v, 33, 17], [108 * s, -9 + v, 35, 12],
      [115 * s, -3 + v, 35, 4]], [s, 0, .8]);
    lock(out, [[63 * s, 46, 0, 7], [80 * s, 25, -7, 18], [87 * s, 6, -6, 22],
      [83 * s, -17 + v, -11, 22], [91 * s, -31 + v, -21, 18], [108 * s, -31 + v, -27, 9],
      [116 * s, -24 + v, -29, 3]], [s, 0, -.17]);
    lock(out, [[48 * s, 38, -62, 6], [70 * s, 22, -56, 21], [78 * s, -11, -57, 23],
      [65 * s, -38, -58, 21], [68 * s, -53, -57, 17], [85 * s, -57 + v, -54, 10], [94 * s, -53 + v, -57, 3]],
    [s, 0, -.61]);
    if (!out.far) lock(out, [[24 * s, 21, -103, 8], [41 * s, -6, -103, 17], [44 * s, -38, -93, 17],
      [33 * s, -56, -75, 12], [21 * s, -62, -76, 4]], [.4 * s, 0, -1]);
  }
  // Woven sprigs, the folded buds over the temple, and the two trailing stems.
  const braid: Node[] = [[-94, 70, 34, 5], [-73, 80, 48, 7], [-47, 76, 67, 7], [-25, 76, 77, 7],
    [1, 89, 78, 8], [31, 82, 65, 7], [63, 67, 56, 7], [85, 50, 23, 7], [92, 20, -8, 4]];
  sweep(out, braid, { sides: [5, 10] });
  if (!out.far) sweep(out, braid.map(([x, y, z, r], i) => [x, y + 10 * Math.sin(i * 1.8), z + 4 * Math.cos(i), r * .85]));
  for (const [x, y, z, pitch] of [[-105, 91, 31, 12], [-82, 109, 17, -65], [-69, 78, 65, 5]] as const) {
    oval(out, [x, y, z], [24, 17, 17], turn(0, 0, pitch), [6, 22], ([i, j, k], a) =>
      [i, j * (1 + .17 * Math.cos(4 * a)), k + 2.8 * Math.cos(j * .53 + .06 * i)]);
  }
  sweep(out, [[-99, 95, 30, 9], [-77, 83, -30, 7], [-59, 79, -74, 6], [1, 75, -103, 6], [66, 49, -77, 6], [92, 20, -8, 6]],
    { sides: [5, 9] });
  sweep(out, [[91, 27, 7, 6], [99, -6, 7, 5], [104, -39, 7, 4.7], [109, -59, 11, 3.5]]);
  sweep(out, [[81, 11, 2, 6], [76, -24, 5, 6], [68, -66, 13, 5.6], [57, -111, 19, 4.7]]);
}

export function head(out: Out, laugh: boolean): void {
  out.part('portrait', () => {
    const cast = (): void => { visage(out, {
      young: laugh ? 1.07 : 1.14, bridge: laugh ? .97 : 1.06, width: laugh ? 1.014 : 1.067,
      jaw: laugh ? .142 : .14, smile: laugh ? 1.67 : 1.12, parted: laugh ? 7.1 : 1.35,
      brow: laugh ? .68 : .59, closed: true, polished: laugh, sampling: laugh ? .7 : .67, distant: laugh ? .65 : .42,
      hair: (x, y, z) => carving(x, y, z, laugh),
    }); };
    if (laugh) chase(out, cast, (p, i) => smile(out, p, i));
    else cast();
  });
  out.as(laugh ? 'macmonnies' : 'locks', () => out.part('hair', () => {
    if (laugh) laughingHair(out);
    else tiedHair(out);
  }));
}

export function loweredHead(out: Out): void {
  place(out, [-1, 844, 41], turn(9, 26, 15), .984, () => { head(out, false); });
}
