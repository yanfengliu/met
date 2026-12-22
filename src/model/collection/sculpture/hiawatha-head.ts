/** The bowed face, blunt fringe, gathered hair and two very different
 * incised feathers. See the studio photograph of 2001.641 and Capdet's
 * low-angle view for the grip under the chin and the split at the crown. */
import { bell, loft, oval, place, shell, spot, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { add, basisFrom, mix, mul, noise, norm, smooth, sub, Z } from './vec.js';
import type { V3 } from './vec.js';

// The downcast lids, strong straight bridge, short upper lip and rounded
// taper of the chin distinguish this idealised face from the shared study.
function planes([x, y, z]: V3): V3 {
  const s = Math.abs(x), front = smooth(12, 50, z);
  const eye = spot((s - 30) / 20, y / 13), nose = spot(x / 18, (y + 30) / 16);
  const lip = spot(x / 23, (y + 56) / 13);
  return [
    x * (1 - .061 * nose - .045 * bell((y + 85) / 21) + .032 * lip),
    y + front * (eye * (.09 * (s - 30) - .21 * y - 1.6) - nose * 3.8 - lip * .21 * (y + 56)),
    z + front * (2.2 * spot(x / 10, (y + 31) / 12) - .18 * lip - 1.1 * eye),
  ];
}

function border(a: number): number {
  return 19.8 + 3.8 * Math.sin(6 * a) + 14.6 * bell((a - .43) / .17)
    - 76 * smooth(.67, 1.15, Math.abs(a)) - 17 * smooth(1.13, 2.57, Math.abs(a))
    + smooth(1.4, .55, Math.abs(a)) * (1.8 * Math.sin(26 * a + .66) + 1.3 * Math.sin(51 * a));
}

function grooves(a: number, y: number): number {
  // A short blunt fall over the right eye and a wide swept part over
  // the left temple. The locks meet at the binding above the forehead.
  const r = smooth(.18, .95, a) - .45 * smooth(-.26, -.97, a);
  const flow = r * (y - 34) * .0076 * smooth(2.45, 1.27, Math.abs(a));
  const turn = .052 * Math.sin(.038 * y + 4 * a) + .015 * Math.cos(.054 * y - 7 * a);
  const phase = a + flow + turn + .037 * Math.sin(7 * a + y * .01);
  const wide = phase * 12 + 2.5 * Math.sin(phase * 2 + 1.2);
  const fall = .5 + .5 * Math.cos(phase * 26 + .76 * Math.sin(phase * 5));
  const narrow = .5 + .5 * Math.cos(phase * 49 - .97 * Math.cos(7 * phase - .1));
  const lobe = .52 * (.5 + .5 * Math.cos(wide)) + .62 * fall * smooth(1.55, .71, Math.abs(a));
  return (lobe + .5 * narrow ** 2 * smooth(.87, .45, Math.abs(a))) * smooth(105, 75, y);
}

function relief(x: number, y: number, z: number): number {
  const s = Math.abs(x), a = Math.atan2(x, z + 13);
  const jaw = smooth(0, 36, z) * (
    1.2 * spot((s - 46) / 16, (y + 19) / 13) - .4 * spot((s - 44) / 18, (y + 46) / 18)
    - 1.2 * spot((s - 16) / 6, (y + 31) / 9) + 1.5 * spot(x / 11, (y + 30) / 12)
    - 1.5 * spot((s - 24) / 5, (y + 55) / 6) + .94 * spot(x / 25, (y + 82) / 12)
    - 1.2 * spot((s - 31) / 5.9, (y + 2.4) / 2.5) + 1.4 * spot((s - 32) / 12, (y - 2) / 3.6)
    - 1.9 * spot((s - 31) / 14, (y - 8) / 3.4)
  );
  const edge = border(a), roll = 7 + 15 * smooth(.65, 1.29, Math.abs(a));
  const t = smooth(edge - roll, edge + roll, y);
  if (t === 0) return jaw;
  const sweep = smooth(.62, 1.04, Math.abs(a)) * smooth(1.69, 1.18, Math.abs(a));
  const crown = 14.1 + 2.4 * bell((y - edge - 11) / 17) + .91 * noise(x / 24, y / 26, z / 26)
    + 8 * sweep * bell((y + 9) / 31);
  return jaw + t * (crown + smooth(104, 83, y) * (1.65 * Math.sin(6 * a + .017 * y) - 3.6 * grooves(a, y)));
}

function incision(out: Out, start: number): void {
  for (let i = start; i < out.vertexCount; i++) {
    const x = out.pos[i * 3] ?? 0, y = out.pos[i * 3 + 1] ?? 0, z = out.pos[i * 3 + 2] ?? 0;
    const a = Math.atan2(x, z + 13), s = Math.abs(x);
    const hair = smooth(border(a) - 3, border(a) + 9, y);
    const shade = .32 * spot((s - 30) / 17, (y + 2) / 7.7)
      + .24 * spot((s - 31) / 4.8, (y + 3.5) / 1.96)
      + .22 * spot((s - 8) / 5, (y + 39) / 2.9);
    const cut = grooves(a, y * .875);
    const channels = .49 * cut + .11 * bell((y - border(a) - 4) / 7);
    out.shade[i] = (out.shade[i] ?? 1) * (1 - hair * channels - (1 - hair) * smooth(34, 60, z) * shade);
  }
}

function tress(out: Out, path: readonly Node[], front: V3): void {
  sweep(out, path, {
    sides: [6, 14], steps: 2, depth: .61, front: norm(front),
    warp: ([x, y, z], a, t) => {
      const ridge = Math.cos(6 * a + 1.42 * Math.sin(t * 6));
      const w = (.86 * ridge + .42 * Math.sin(9 * a)) * Math.sin(t * Math.PI) * Math.cos(a);
      return add([x, y, z], mul(front, w));
    },
    shade: (a, t) => 1 - .24 * bell((Math.cos(6 * a + 1.42 * Math.sin(t * 6)) + .94) * 5),
  });
}

function cutHair(out: Out): void {
  for (const s of [-1, 1]) {
    // Shallow curved temple locks turn under and taper into the hair.
    tress(out, [[47 * s, 56, 44, 5], [60 * s, 25, 57, 10], [67 * s, 2, 56, 14],
      [71 * s, -23, 49, 11], [67 * s, -43, 34, 6], [63 * s, -49, 19, 2]], [s, .24, 1]);
    tress(out, [[66 * s, 37, 4, 8], [79 * s, 2, 7, 17], [82 * s, -32, -8, 18],
      [75 * s, -52, -15, 17], [66 * s, -72, -21, 12], [56 * s, -75, -33, 1.2]], [s, 0, .21]);
  }
}

function flowing(out: Out): void {
  loft(out, [
    [191, 1107, -267, 66, 24], [184, 1119, -256, 96, 42], [171, 1152, -237, 89, 44],
    [156, 1201, -201, 81, 50], [150, 1248, -168, 67, 44], [151, 1281, -148, 37, 34],
  ], [12, 43], ([x, y, z], a) => {
    const k = 3 * Math.cos(11 * a + y * .031) + 1.5 * Math.sin(a * 17 - .043 * y);
    return [x + k * Math.sin(a), y, z + k * Math.cos(a)];
  }, (a, t) => 1 - .23 * bell(4 * Math.cos(8.5 * a - .7 * t)));
  if (!out.far) {
    // The combed ends at the nape lift from the collar and turn back.
    for (let i = -3; i <= 3; i++) {
      const u = i / 3, wave = 7 * Math.sin(i * 4.5), drop = 7 * Math.cos(3 * i);
      tress(out, [[141 + 46 * u, 1261, -206 + 12 * u * u, 6],
        [152 + 58 * u, 1215, -251 + u * u * 21, 17],
        [165 + 74 * u, 1169, -280 + u * u * 25, 18],
        [181 + 83 * u, 1136, -304 + 27 * u * u + wave, 20],
        [192 + 88 * u, 1114 + drop, -318 + 29 * u * u, 17],
        [188 + 89 * u + wave, 1097 + drop, -321 + u * u * 26, 8],
        [183 + 90 * u + wave, 1083 + drop, -314 + u * u * 31, 1.7]], [u * .58, .08, -1]);
    }
  }
  // Longer locks fall vertically on either side of the bent neck and
  // flatten out where they rest on the slope of the shoulders.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = 153 + s * (79 - 11 * i), z = -131 - 24 * i;
      const d = (i % 2 - .5) * 12;
      tress(out, [[149 + s * (51 - i * 8), 1261, z + 13 * i, 5], [x, 1227, z + 8 * i, 18], [x + s * 6, 1195, z + d + 2 * i, 26],
        [x + 15, 1174 + 5 * s, z + d - 4, 23], [x + 27, 1162 + 10 * s, z - 8, 18],
        [x + 36 + 10 * s, 1150 + 11 * s + .37 * d, z - 22, 13],
        [x + 42 + 12 * s, 1137 + 14 * s + d, z - 58, 3.5]], [s, .15, .35 - .39 * i]);
    }
  }
}

function tie(out: Out): void {
  place(out, [118, 1334, -50], turn(-9, 9, 8), 1, () => {
    loft(out, [[0, -35, 0, 36, 32], [0, -19, 0, 43, 39], [0, -12, 0, 40, 40],
      [0, 4, 0, 42, 39], [0, 11, 0, 36, 33], [0, 16, 0, 25, 26]], [11, 26],
    ([x, y, z], a) => [x, y + 1.4 * Math.cos(a * 3.6), z]);
    sweep(out, [[-35, -4, 18, 5], [-14, -1, 39, 7], [9, 5, 38, 6], [32, 8, 28, 7],
      [46, 8, 3, 7], [43, 11, -17, 5]], { sides: [5, 10] });
    sweep(out, [[7, 7, 37, 4], [21, -2, 39, 6], [42, -9, 24, 7], [45, -15, 9, 6],
      [42, -22, 2, 4]], { sides: [5, 9] });
    oval(out, [12, 3, 38], [12, 10, 7], undefined, [5, 12]);
  });
  sweep(out, [[33, 1331, -55, 8.4], [35, 1331, -55, 11.2], [71, 1337, -54, 10.5],
    [99, 1341, -53, 9.4]], { sides: [7, 14], steps: 2 });
}

function feather(out: Out, start: V3, end: V3, half: number, phase: number): void {
  const axis = sub(end, start), [u, , v] = basisFrom(axis, Z);
  // Carved barbs on both faces, alternately scored up to the raised shaft.
  shell(out, out.far ? 8 : 22, out.far ? 9 : 34, (a, t) => {
    const s = Math.sin(a), c = Math.cos(a);
    const edge = Math.max(0, 1 - .46 * t ** 12 - .42 * t ** 34) * (.29 + .77 * smooth(0, .16, t));
    const f = t - .116 * Math.abs(s) + .012 * Math.sin(phase + 31 * t);
    const mark = bell(Math.sin(39 * f + phase) * 3.6) * smooth(.09, .74, Math.abs(s));
    const width = half * edge * (1 + .15 * s) * (1 - .047 * mark);
    const depth = c * (3.9 + 4.7 * bell(s * 5.2) - 1.94 * mark) * mix(1, .42, t);
    const p = add(start, mul(axis, t));
    return add(add(p, mul(u, s * width - 5 * Math.sin(Math.PI * t))), mul(v, depth + 4 * t * s));
  }, (a, t) => 1 - .51 * Math.sin(39 * (t - .116 * Math.abs(Math.sin(a))) + phase) ** 4
    * smooth(.042, .54, Math.abs(Math.sin(a))));
  if (!out.far) {
    const shaft: Node[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = .025 + i * .093;
      const base = add(add(start, mul(axis, t)), mul(u, -5 * Math.sin(Math.PI * t)));
      shaft.push([...add(base, mul(v, 8.2 * mix(1, .42, t))), 1.92 - .87 * t]);
    }
    sweep(out, shaft, { sides: [4, 7], steps: 2, front: v });
  }
}

export function hiawathaHead(out: Out): void {
  place(out, [155, 1229, -112], turn(8, 33, 19), 1.021, () => {
    out.part('face', () => {
      const start = out.vertexCount;
      visage(out, {
        width: .961, jaw: .019, brow: .92, bridge: 1.13, young: .08, smile: -.03, parted: .54, bow: .64,
        sampling: .735, distant: .58, polished: true, trace: true, planes, hair: relief,
      });
      incision(out, start);
    });
    out.part('fringe', () => { cutHair(out); });
  });
  out.part('hair', () => { flowing(out); });
  out.part('binding', () => { tie(out); });
  out.part('shortFeather', () => { feather(out, [95, 1335, -49], [10, 1455, 50], 12, .4); });
  out.part('longFeather', () => { feather(out, [117, 1341, -49], [55, 1523, -6], 15, 1.2); });
}
