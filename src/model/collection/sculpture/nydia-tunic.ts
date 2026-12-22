/** The tunic is secured at the lower shoulder. Over the other shoulder it
 * pulls into two deep pockets with a fluted return above the belted waist. */
import { bell, curve, oval, shell, spot, turn } from './carve.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { mix, smooth } from './vec.js';

function waist(o: Out): void {
  shell(o, o.far ? 68 : 172, o.far ? 8 : 24, (a, t) => {
    const s = Math.sin(a), c = Math.cos(a);
    const f = 17 * a + 1.07 * Math.sin(5 * a - 2.8 * t) + 1.1 * Math.cos(9 * a - t) + .17;
    const k = Math.cos(f - 1.34 * t);
    const fold = 1.03 * k - .19 * k * k + .35 * Math.sin(2 * f + 1.09);
    const ridge = smooth(0, .22, t) * smooth(.92, .48, t);
    const front = smooth(.26, .93, c);
    const turnIn = smooth(.43, .92, t);
    const overhang = 9 * bell((t - .17) / .127) - 8 * bell((t - .51) / .18);
    const fluting = (o.far ? .74 : 1) * (1 - .17 * t) * fold * (.25 + .75 * ridge);
    const relief = 16 * fluting + 23 * ridge + overhang - 19 * smooth(.19, 0, t)
      - (39 + 29 * front) * turnIn;
    const x = -18 + s * (168 + relief) + t * (9 * s + 23 * s * c) + 3 * k * ridge;
    const y = 936 + mix(-68, -70, t) * c + 17 * s + 108 * t + fluting * (7 - t * 3)
      + 6 * Math.sin(6 * a) + 2 * k * smooth(.5, .22, t);
    const z = 136 + t * 42 + c * (138 + relief + 10 * t)
      - 9 * t * s + turnIn * smooth(.04, -.93, c) * 26;
    const left = smooth(.47, .97, s);
    const wave = 9 * Math.sin(12 * t + 2.9 * c + .47 * Math.sin(3 * a));
    const pleat = left * ridge * (wave + 18);
    return [x + pleat, y, z];
  });
}

function high(o: Out): void {
  const folds = [
    [50, 930, 186, 92, 93], [57, 956, 208, 109, 123], [65, 983, 231, 115, 132],
    [77, 1009, 254, 103, 137], [81, 1031, 270, 106, 140], [83, 1055, 292, 90, 125],
    [85, 1088, 318, 92, 110], [87, 1112, 337, 94, 92], [87, 1136, 349, 88, 72],
    [71, 1158, 350, 84, 55], [60, 1172, 349, 60, 32], [49, 1178, 349, 30, 23],
  ];
  const steps = o.far ? 11 : 36;
  const profile = Array.from({ length: steps + 1 }, (_, i) => [0,1,2,3,4].map(j => curve(folds, 11 * i / steps, j)));
  shell(o, o.far ? 37 : 93, steps, (a, t) => {
    const [x = 0, h = 0, z = 0, w = 0, d = 0] = profile[Math.round(steps * t)] ?? [];
    const s = Math.sin(a), c = Math.cos(a);
    const fade = smooth(.02, .25, t) * smooth(.97, .77, t);
    const drop = smooth(.83, .34, t);
    const across = s + 1.73 * t;
    const wave = Math.cos(14 * a + .73 * Math.sin(4 * a) + 3.4 * t + Math.sin(6 * t + 2 * s));
    const furrow = fade * ((11 + 4 * s) * (wave - .26 * wave * wave) + 5 * Math.sin(8 * a - t * 3));
    const roll = smooth(.28, .95, s) * smooth(.62, .34, t)
      * (21 * bell((t - .29 - .08 * c) / .051) - 8 * bell((t - .23 - .08 * c) / .07));
    const dip = 11 * spot((across - .73) / .39, (t - .3) / .21);
    const inner = smooth(.11, -.65, s) * smooth(.51, .22, t) * smooth(-.18, .62, c);
    return [x + (w + furrow + roll) * s - dip + 17 * inner, h - c * (15 + 19 * drop) * smooth(1, .77, t) + 10 * s * fade,
      z + c * (d + furrow - 10 * smooth(.52, .84, t) - 23 * inner)];
  });
}

// The lower edge hangs below the shoulder. A button lies on the fastening.
function low(o: Out): void {
  drape(o, [
    [-225,1055,163, -237,1015,169, -1,0,0, 0,7],
    [-231,1069,196, -247,1026,216, -.97,.16,.2, 7,10],
    [-224,1060,248, -243,1007,242, -.59,-.32,.75, 14,15],
    [-192,1017,287, -208,981,269, -.38,-.27,.89, 9,10],
    [-159,979,311, -173,944,282, -.32,-.27,.91, 8,9],
    [-107,946,321, -135,906,292, -.1,-.34,.94, 8,11],
    [-61,923,320, -88,884,307, 0,-.26,.97, 9,13],
    [-37,915,332, -53,874,306, 0,-.24,.99, 24,16],
    [-18,928,317, -11,887,292, .16,-.18,.99, 36,12],
    [32,976,301, 33,902,243, .21,-.14,.95, 17,11],
  ], {
    sides: [18, 44], density: 3,
    fold: (u, k) => 5 * smooth(0, 2.5, k) * Math.sin(17 * u + k * .47) * (1 - .5 * Math.cos(k * 2.3)),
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
