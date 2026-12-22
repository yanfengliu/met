/** The tunic is secured at the lower shoulder. Over the other shoulder it
 * pulls into two deep pockets with a fluted return above the belted waist. */
import { bell, curve, oval, shell, spot, turn } from './carve.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { mix, smooth } from './vec.js';

// A cut around the waist dips below the arm and rises at the far side.
// The folds fan out from a narrow high band and turn at the lower edge.
// Only the lowest part of this gathered cloth is visible at the front.
function waist(o: Out): void {
  // Height, radii facing out, forward and to the back. The final two
  // columns control the amplitude and the sideways travel of the flutes.
  const sections = [
    [23, 132, 107, 114, 0, 0], [6, 153, 136, 138, 6, 0], [0, 163, 148, 147, 10, .06],
    [4, 170, 161, 157, 13, .14], [16, 176, 169, 162, 15, .32], [34, 176, 172, 156, 14, .78],
    [52, 175, 174, 147, 13, 1.71], [69, 167, 166, 137, 9, 2.34], [89, 157, 153, 110, 5, 2.71],
    [103, 144, 128, 97, 0, 2.85],
  ];
  const steps = o.far ? 8 : 24;
  const profile = Array.from({ length: steps + 1 }, (_, i) => [0,1,2,3,4,5].map(j => curve(sections, 9 * i / steps, j)));
  shell(o, o.far ? 68 : 186, steps, (a, t) => {
    const [h = 0, w = 0, front = 0, rear = 0, depth = 0, shift = 0] = profile[Math.round(t * steps)] ?? [];
    const s = Math.sin(a), c = Math.cos(a);
    const f = 21 * a + 4 * Math.sin(a) + .92 * Math.sin(5 * a - t) + .63 * Math.cos(9 * a - t) + .17 + shift;
    const fold = Math.cos(f) - .24 * Math.cos(2 * f + .64);
    const rib = depth * (o.far ? .71 : 1) * fold;
    const flare = smooth(.32, .94, t);
    const x = -18 + s * (w + rib) + flare * (9 * s + 23 * s * c);
    const y = 939 - 68 * c + 17 * s + h - .31 * rib + 4 * Math.sin(6 * a);
    const z = 136 + c * ((c > 0 ? front - 22 : rear) + rib) - 10 * flare * s
      + 44 * flare * smooth(.04, -.93, c);
    const shelf = 13 * smooth(.36, .91, s) * bell((t - .48 - .18 * c) / .18);
    return [x + shelf, y, z];
  });
}

function high(o: Out): void {
  const folds = [
    [44, 932, 196, 77, 81], [55, 948, 206, 90, 99], [62, 967, 224, 97, 111],
    [75, 991, 239, 94, 122], [81, 1029, 267, 99, 126], [83, 1055, 292, 91, 118],
    [85, 1088, 318, 89, 102], [87, 1112, 337, 90, 93], [87, 1136, 349, 88, 72],
    [71, 1158, 350, 84, 55], [60, 1172, 349, 60, 32], [49, 1178, 349, 30, 23],
  ];
  const steps = o.far ? 11 : 36;
  const profile = Array.from({ length: steps + 1 }, (_, i) => [0,1,2,3,4].map(j => curve(folds, 11 * i / steps, j)));
  shell(o, o.far ? 37 : 90, steps, (a, t) => {
    const [x = 0, h = 0, z = 0, w = 0, d = 0] = profile[Math.round(steps * t)] ?? [];
    const s = Math.sin(a), c = Math.cos(a);
    const fade = smooth(.01, .26, t) * smooth(.97, .77, t);
    const drop = smooth(.83, .34, t);
    const wave = Math.cos(16 * a + .71 * Math.sin(4 * a) + 1.6 * t + 1.23 * Math.sin(5 * t + 2 * s));
    const furrow = fade * ((10 + 5 * s) * (wave - .18 * wave * wave) + 4 * Math.sin(8 * a - t * 3));
    // The fold under the arm turns down into a shelf. The lower pleat
    // curves away from it and meets the loop on the opposite shoulder.
    const level = t - .218 - .085 * c + .084 * s;
    const free = smooth(-.32, .38, s) * smooth(-.01, .085, t) * smooth(-.82, .14, c);
    const roll = free * (23 * bell(level / .043) - 11 * bell((level - .058) / .052)
      + 13 * bell((level + .104) / .043) - 14 * bell((level + .062) / .037));
    const dip = 14 * spot((s + 1.73 * t - .73) / .39, (t - .3) / .21);
    const inner = smooth(.11, -.65, s) * smooth(.51, .22, t) * smooth(-.18, .62, c);
    const arch = smooth(-.04, .74, s) * smooth(.69, .29, t);
    const relief = furrow + roll + 18 * arch;
    return [x + (w + relief) * s - dip + 17 * inner, h - c * (14 + 13 * drop) * smooth(1, .77, t) + 10 * s * fade,
      z + c * (d + relief - 10 * smooth(.52, .84, t) - 18 * inner)];
  });
}

// The lower edge hangs below the shoulder. A button lies on the fastening.
function low(o: Out): void {
  drape(o, [
    [-225,1055,163, -237,1015,169, -1,0,0, 0,7],
    [-231,1069,196, -247,1026,216, -.97,.16,.2, 7,10],
    [-224,1060,248, -243,1007,242, -.59,-.32,.75, 11,14],
    [-192,1017,278, -209,951,246, -.38,-.27,.89, 9,11],
    [-164,979,302, -174,898,281, -.32,-.27,.91, 12,15],
    [-116,945,315, -127,877,303, -.1,-.34,.94, 11,16],
    [-73,925,317, -86,870,317, 0,-.26,.97, 16,17],
    [-44,925,303, -38,865,320, 0,-.24,.99, 18,13],
    [-28,951,353, 3,870,317, .16,-.18,.99, 20,12],
    [19,995,394, 61,884,314, .08,-.29,.96, 17,11],
    [65,1052,376, 121,942,263, .14,-.22,.94, 10,13],
  ], {
    sides: [18, 32], density: 6,
    fold: (u, k) => {
      const fan = smooth(2.6, 5.3, k) * smooth(.07, .78, u);
      const drawn = 4.9 * Math.sin(18 * u + k * .41) * (1 - .43 * Math.cos(k * 2.3));
      const phase = k * 5.43 + .89 * Math.sin(k * .78) + 2.96 * u;
      const spill = (o.far ? 4 : 11.5) * (Math.cos(phase) - .26 * Math.cos(2 * phase - .77));
      return smooth(0, 1.8, k) * mix(drawn, spill, fan);
    },
    shift: ([x,y,z], u, k) => {
      const lip = smooth(.36, .97, u) * smooth(3, 5, k) * smooth(10, 9, k);
      return [x - 6 * lip, y + 4.31 * lip * Math.sin(5.63 * k + .42), z + 7 * lip];
    },
  });
  oval(o, [-247, 1045, 223], [7, 10, 10], turn(16, 0, -8), [6, 13]);
  drape(o, [
    [-232,1063,229, -249,1023,175, -.91,.27,-.22, 0,9],
    [-220,1066,211, -223,1018,131, -.51,.56,-.63, 14,17],
    [-164,1074,181, -178,997,76, -.36,.49,-.81, 12,18],
    [-91,1116,163, -120,1001,38, -.29,.38,-.88, 29,23],
    [-48,1133,164, -65,1006,31, -.19,.44,-.92, 31,25],
    [9,1142,195, -16,1018,33, .22,.44,-.83, 16,17],
    [63,1114,193, 63,1006,71, .31,.31,-.91, 1,14],
  ], {
    reverse: true, sides: [22, 58], density: 3,
    fold: (u, k) => 12 * Math.sin(16 * u - 1.45 * k) * smooth(0, .17, u) - 8 * bell((u - .58) / .15),
  });
}

export function tunic(o: Out): void {
  o.part('waist', () => { waist(o); });
  o.part('strap', () => { high(o); });
  o.part('pin', () => { low(o); });
}
