/** The peplos. One knee advances through nearly flat stone. The opposite foot is
 * almost covered by long pleats. Several crests have been broken through to their
 * roots. Each pair of flanks and each surviving hollow has its own section. */
import { bell, curve, spot } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';
import { cloth, grit, height } from './eirene-cloth.js';

// Standing elevation at the knee, depth at hip, knee and ankle, and return on rear.
const flutes = [
  [163, 0, 4, 5, -4], [164, 15, 14, 19, -19], [165, 22, 21, 26, -29],
  [167, 21, 19, 25, -37], [168, 17, 15, 14, -38], [170, 24, 26, 35, -31],
  [172, 31, 37, 36, -35], [174, 34, 39, 25, -40], [175, 36, 39, 23, -45],
  [176, 37, 38, 23, -41], [179, 40, 42, 26, -41], [185, 46, 50, 32, -47],
  [191, 49, 54, 35, -53], [196, 50, 55, 42, -46], [200, 49, 53, 41, -46],
  [202, 50, 52, 44, -50], [205, 50, 49, 43, -51], [207, 48, 47, 39, -42],
  [209, 50, 45, 25, -50], [214, 50, 40, 17, -53], [218, 47, 34, 18, -52],
  [219.5, 50, 35, 34, -46], [221, 48, 33, 39, -56], [224, 32, 26, 35, -56],
  [226, 33, 31, 22, -45], [227, 46, 43, 19, -49], [228, 48, 46, 22, -47],
  [229, 44, 43, 39, -56], [231, 54, 49, 51, -56], [234, 53, 51, 50, -54],
  [240, 52, 50, 49, -59], [245, 50, 49, 50, -55], [248, 52, 48, 51, -51],
  [250, 46, 29, 46, -53], [251, 37, 24, 17, -54], [254, 37, 24, 13, -45],
  [255, 48, 39, 38, -52], [257, 48, 43, 43, -56], [261, 44, 40, 41, -56],
  [262, 46, 32, 27, -54], [264, 51, 42, 32, -47], [268, 53, 48, 40, -49],
  [271, 52, 46, 38, -48], [273, 48, 40, 37, -55], [274, 38, 32, 32, -51],
  [276, 46, 44, 39, -40], [279, 49, 46, 40, -41], [282, 48, 42, 34, -46],
  [284, 37, 23, 22, -47], [286, 34, 21, 21, -39], [287, 38, 38, 34, -41],
  [289, 40, 39, 37, -42], [292, 37, 34, 32, -40], [293, 29, 24, 12, -31],
  [295, 28, 21, 10, -34], [296, 33, 30, 16, -32], [299, 32, 27, 20, -29],
  [303, 22, 18, 19, -24], [305, 14, 6, 14, -18], [306, 4, 3, 0, -7],
] as const;
const span = [[218], [246], [267], [299], [316], [336], [358], [375], [394], [410], [432], [472], [503], [523], [541], [557], [566]];
const opening = [
  [151, 566], [161, 563], [166, 559], [174, 535], [182, 529], [188, 542], [195, 566], [208, 564],
  [220, 565], [234, 563], [246, 565], [253, 564], [256, 562], [259, 549], [264, 544],
  [270, 545], [275, 547], [281, 549], [286, 557], [288, 564], [293, 562], [301, 560], [306, 563],
];

export function skirt(o: Out): void {
  const segments = o.far ? 1 : 3, ny = o.far ? 15 : 57;
  const profiles = Array.from({ length: (flutes.length - 1) * segments + 1 }, (_, i) => {
    const at = (c: number): number => curve(flutes, i / segments, c);
    const s = at(0);
    return { s, hip: at(1), knee: at(2), foot: at(3), rear: at(4), opening: height(opening, s) };
  });
  o.part('peplos', () => {
    cloth(o, profiles.length - 1, ny, (i, j) => {
      const p = profiles[i] ?? profiles[0];
      if (!p) throw Error('No hem');
      const { s, hip, knee, foot, rear } = p;
      const a = o.far ? j / ny : (j <= 50 ? j * .0185 : .925 + .075 * (j - 50) / 7);
      const v = curve(span, a * (span.length - 1), 0);
      const ankle = smooth(390, 542, v), waist = smooth(402, 220, v);
      const edge = smooth(436, 566, v);
      const y = v + edge * (p.opening - 566 + grit(s, v) * 1.25);
      const backY = v + edge * (.52 * Math.sin(s) + grit(s, -v));
      // The outside selvedges flare towards the pedestal. The broad strip between
      // the legs has a scalloped break down the middle of its right flank.
      const turn = smooth(225, 163, s), spread = smooth(271, 306, s);
      const line = bell((s - 244) / 7);
      const x = s + turn * (waist * -.8 - ankle * 7 - edge * 2) + spread * (waist * -2 + ankle * 7 + edge * 3)
        + 1.23 * Math.sin(.019 * v + s * .041) + (.67 + .28 * bell((v - 334) / 36)) * noise(s / 11, v / 42)
        - line * (3.3 * smooth(430, 320, v) + 1.23 * Math.sin(v / 9));
      const thigh = smooth(414, 285, v);
      let z = mix(mix(knee, hip, thigh), foot, ankle);
      const w = smooth(224, 181, s) * smooth(165, 180, s);
      z += w * (6.43 * spot((s - 195) / 12.4, (v - 396) / 16.8) - 3.15 * bell((v - 418) / 12)
        + 6.7 * spot((s - 185) / 18, (v - 462) / 32) + 8.6 * spot((s - 181) / 12, (v - 532) / 21));
      z += 6.4 * spot((s - 174 - 9 * smooth(365, 409, v)) / 2.4, (v - 382) / 21);
      z += 4.7 * spot((s - 189 + 11 * smooth(501, 530, v)) / 2.9, (v - 515) / 15);
      z += 1.24 * bell((v - 302) / 35) * Math.cos(s * .71) + 1.5 * bell((v - 242) / 27) * Math.sin(s * .8);
      const crack = 245 + 1.6 * Math.sin(v * .082) + 1.22 * Math.sin(v * .139) + noise(63, v * .32);
      const notch = smooth(275, 314, v) * smooth(417, 372, v) * smooth(crack - 2.5, crack + 2.3, s) * smooth(251, 248, s);
      z -= notch * (12.8 + 5.2 * noise(s, v * .07));
      z -= 9.1 * spot((s - 241) / 5.4, (v - 306) / 35);
      const nick = smooth(214, 232, s) * (.63 * bell((v - 370 - 11 * Math.sin(s / 8)) / 19)
        + .89 * bell((v - 534 + 9 * Math.sin(s / 11)) / 14));
      z -= nick * (1.8 + 2.4 * noise(s / 3, v / 6));
      z += (o.far ? .38 : .9) * grit(s, v) + 1.35 * noise(s / 17, v / 31);
      z += 3.6 * spot((s - 191) / 12, (v - 358) / 44)
        - 6.3 * spot((s - 169 - 3 * smooth(339, 390, v)) / 2.43, (v - 387) / 39);
      z += .95 * noise(s * .33, v * .052) - 1.44 * Math.abs(grit(s, v)) * spot((s - 273) / 13, (v - 372) / 8)
        + 1.23 * spot((s - 274) / 2.1, (v - 323) / 32);
      z -= smooth(317, 218, v) * 5.4 * bell((s - 260) / 42);
      z += 3.2 * smooth(207, 232, s) * smooth(44, 18, z) + 2.84 * spot((s - 205) / 11, (v - 344) / 48);
      // Creases of the ankle turn diagonally across the surviving toes.
      // Pull the flute itself round to avoid a seam across the broken lip.
      const cover = smooth(501, 538, y) * smooth(256, 264, x) * smooth(288, 280, x);
      const lip = y - 541 - (x - 269) * .56 - .92 * grit(x, y), toe = x - 268 - 6 * smooth(535, 516, y);
      const tail = 48.1 - 4.2 * smooth(274, 285, x)
        + 3.2 * bell((lip + 6) / 2.91) - 3.67 * bell((lip + 2) / 2.17)
        + (6.21 * bell((toe - 2.2) / 3.1) - 5.67 * bell((toe + 1.5) / 2.05)) * smooth(543, 529, y)
        + .88 * grit(x, y);
      z = mix(z, tail, cover);
      const wave = noise(s / 5, v / 49);
      const back = rear + (waist * 2 - ankle) * smooth(294, 245, s) + 2.3 * wave
        + smooth(284, 218, v) * (9.5 + 7 * bell((s - 271) / 23))
        + 1.37 * Math.sin(.33 * s + .018 * v) + .74 * grit(s, -v);
      return {
        x, y, rearY: backY, front: z, back: Math.min(z - 3, back),
        shade: 1 - .089 * notch - .13 * smooth(42, 19, z) * smooth(209, 224, s) - .076 * smooth(338, 231, v),
        rearShade: 1 - .09 * smooth(-55, -36, back),
      };
    });
  });
}
