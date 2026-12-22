/** Deep undercut folds running between the two lost shoulders. Every line is
 * fitted separately. The short, broken one just above the waist has no mate. */
import { bell, curve, spot } from './carve.js';
import { mix, noise, smooth } from './vec.js';
import type { Out } from './out.js';
import { cloth, grit, height, station } from './eirene-cloth.js';

// Knot x, fracture, the descending lips of the folds, apron and bottom cut.
// The ends become shallow gathers where the cloth pulls taut over the breasts.
const lines = [
  [155, 72, 84, 90, 100, 112, 120, 130, 148, 166, 186, 200, 211, 224, 240, 254, 276],
  [164, 68, 83, 89, 98, 106, 113, 120, 136, 148, 166, 174, 192, 218, 235, 252, 262],
  [174, 66, 84, 89, 94, 98, 102, 108, 115, 129, 141, 161, 184, 206, 227, 242, 266],
  [180, 67, 85, 89, 93, 96, 100, 105, 112, 120, 128, 141, 158, 183, 218, 237, 249],
  [187, 69, 90, 94, 98, 102, 106, 112, 116, 122, 128, 138, 147, 165, 211, 235, 248],
  [194, 76, 96, 100, 105, 109, 115, 119, 124, 130, 135, 141, 151, 162, 203, 229, 247],
  [199, 89, 100, 105, 110, 114, 120, 124, 130, 134, 140, 146, 155, 166, 195, 229, 247],
  [208, 95, 108, 112, 117, 123, 130, 134, 139, 144, 148, 155, 162, 172, 197, 227, 245],
  [218, 99, 115, 119, 126, 133, 139, 146, 150, 156, 161, 167, 175, 184, 201, 223, 242],
  [223, 99, 116, 121, 130, 137, 143, 147, 154, 161, 166, 172, 180, 189, 206, 223, 239],
  [231, 100, 112, 120, 130, 138, 144, 149, 156, 163, 170, 176, 183, 192, 211, 225, 239],
  [238, 98, 107, 114, 127, 136, 142, 149, 155, 164, 172, 179, 186, 195, 209, 223, 238],
  [245, 98, 103, 108, 118, 132, 137, 142, 151, 160, 169, 177, 187, 198, 210, 220, 236],
  [250, 98, 102, 106, 112, 127, 133, 140, 147, 156, 165, 174, 189, 199, 209, 220, 235],
  [256, 96, 101, 105, 111, 116, 122, 132, 141, 151, 160, 166, 180, 198, 208, 221, 233],
  [261, 95, 100, 104, 110, 116, 124, 131, 137, 144, 151, 162, 176, 196, 207, 218, 229],
  [266, 96, 102, 109, 116, 122, 128, 134, 140, 148, 156, 164, 176, 194, 203, 217, 228],
  [273, 102, 108, 115, 121, 129, 136, 142, 149, 155, 163, 173, 179, 190, 204, 219, 230],
  [281, 110, 116, 121, 128, 134, 143, 152, 159, 166, 173, 180, 186, 195, 201, 218, 233],
  [289, 118, 123, 128, 133, 139, 145, 153, 162, 166, 171, 178, 188, 200, 211, 220, 234],
  [296, 130, 136, 142, 148, 154, 160, 168, 175, 181, 187, 192, 199, 207, 218, 225, 229],
];
const depths = [
  [155, 3, 23, 35, -7], [162, 15, 32, 45, -19], [172, 22, 50, 46, -29],
  [181, 25, 58, 51, -36], [195, 23, 57, 58, -42], [212, 18, 54, 61, -49],
  [230, 16, 54, 64, -50], [240, 16, 55, 65, -53], [254, 19, 58, 62, -46],
  [267, 17, 53, 57, -40], [275, 7, 41, 53, -37], [288, -3, 27, 43, -26], [296, -6, 18, 37, -12],
];

// Strength and ends of every ridge, from the collar down.
const crests = [
  [0, 203, 240], [4.27, 187, 250], [4.83, 183, 252], [5.2, 187, 253], [5.85, 196, 250],
  [2.9, 223, 250], [3.96, 202, 244], [5.3, 212, 257], [2.38, 217, 253], [7.1, 219, 261],
  [2.05, 233, 253], [5.22, 244, 265], [3.84, 240, 274], [.84, 191, 226], [0, 0, 0], [0, 0, 0],
] as const;

function cut(s: number): number[] {
  const col = station(lines, s);
  const mapped = Array.from({ length: 16 }, (_, k) => curve(lines, col, k + 1));
  return mapped;
}

/** Smooth above each lip, steep below it. Using steps along the grain ensures
 * narrow flutes at the shoulder keep their lips on the coarse form as well. */
const seam = [[1], [.74], [.21], [-.115], [.057], [.43], [.84], [1]];
const course = [0, .25, .52, .79, 1, 1.36, 2, 2.38, 3, 3.38, 4, 4.35, 5, 5.29, 6, 6.32, 7, 7.4, 8, 8.3, 9, 9.33, 10, 10.3, 11, 11.36, 12, 12.33, 13, 13.53, 14.4, 15];

function face(s: number, v: number, band: number, far: boolean): readonly [number, number, number] {
  const i = Math.floor(band), t = band - i;
  const strength = (j: number): number => {
    const [a, l, r] = crests[j] ?? [0, 0, 0];
    return a * smooth(l - 9, l + 7, s) * smooth(r + 4, r - 4, s);
  };
  const ridge = mix(strength(i), strength(i + 1), smooth(.29, .97, t));
  const roll = curve(seam, t * 7, 0);
  const worn = .77 + .09 * smooth(3, 2, band) - .28 * smooth(219, 192, s) + .119 * noise(s * .19, v * .15) + .143 * Math.sin(band * 1.96);
  const breakLine = spot((s - 219) / 6, (v - 146) / 6) + spot((s - 243) / 11, (v - 121) / 4)
    + spot((s - 202) / 4, (v - 121) / 5) + spot((s - 237) / 9, (v - 171) / 10);
  // Interruptions matching the losses below the child's attachment.
  const fracture = spot((s - 257) / 8, (v - 128) / 14) + spot((s - 232) / 5, (v - 121) / 4)
    + spot((s - 255) / 4, (v - 180) / 7) + spot((s - 246) / 7, (v - 199) / 4);
  // The lowest courses do not continue across to the other shoulder.
  // Broad folds fan out from the knot instead, each with a separate runout.
  const topFan = s - 182 - (v - 92) * .63 - 8 * smooth(133, 169, v);
  const longFan = s - 183 - (v - 95) * .44 - 20 * smooth(135, 199, v);
  const stretched = s - 179 - (v - 111) * .34 - 27 * smooth(150, 207, v);
  const angle = s - 171 - (v - 125) * .185 - 12 * smooth(150, 227, v);
  const underarm = s - 170 + smooth(90, 157, v) * 7 - smooth(173, 256, v) * 3.7;
  const gathered = spot(underarm / 2.04, (v - 156) / 78)
    + .56 * spot((underarm + 5.7) / 1.7, (v - 130) / 43) - .66 * spot((underarm - 2.8) / 1.2, (v - 191) / 60);
  const side = s - 271 - 13 * smooth(142, 236, v);
  const structure = 3.94 * spot(topFan / 3.35, (v - 119) / 28) - 2.62 * spot((topFan - 4.8) / 2.41, (v - 126) / 26)
    + 5.33 * spot(longFan / 4.22, (v - 149) / 49) - 3.54 * spot((longFan - 3.96) / 2.29, (v - 147) / 42)
    + 4.23 * spot(stretched / 4.31, (v - 161) / 41) - 2.29 * spot((stretched - 3.51) / 2.72, (v - 157) / 39)
    + 4.64 * spot(angle / 3.47, (v - 172) / 58) - 1.91 * spot((angle - 3.9) / 2.41, (v - 184) / 44)
    - 4.6 * spot((s - 173 - (v - 107) * .067) / 2.2, (v - 125) / 25)
    + 5.86 * gathered - 7 * spot((side - 2) / 1.9, (v - 157) / 45) + 4.8 * spot((side + 2.5) / 2, (v - 184) / 46)
    + 4.1 * spot((side - 6) / 2.1, (v - 186) / 68) + 4 * spot((s - 259) / 2.8, (v - 226) / 17);
  const d = grit(s, v);
  return [
    ridge * roll * (worn - .32 * fracture - .32 * breakLine) + structure + 3.5 * d * fracture + .67 * d
      + 1.6 * d * breakLine + 6.2 * spot((s - 181) / 16, (v - 129) / 21) - 5.5 * spot((s - 219) / 24, (v - 118) / 20)
      + 2.19 * spot((s - 204 - .97 * (v - 149)) / 5.24, (v - 162) / 27),
    1 - (far ? .48 * smooth(.75, 0, roll) : .096 * Math.max(0, -roll)) * ridge / 5 - .038 * fracture + .026 * d,
    far ? smooth(.51, 3.8, ridge) * (t > .13 && t < .58 ? .49 : .28) : 0,
  ];
}

export function tunic(o: Out): void {
  const nx = o.far ? 32 : 137, ny = o.far ? course.length - 1 : 105;
  const cols = Array.from({ length: nx + 1 }, (_, i) => {
    const s = mix(155, 296, i / nx);
    return { s, lines: cut(s).map(y => [y]), neck: height(depths, s), chest: height(depths, s, 2),
      apron: height(depths, s, 3), rear: height(depths, s, 4) };
  });
  o.part('overfold', () => {
    cloth(o, nx, ny, (i, j) => {
      const c = cols[i];
      if (!c) throw Error('No course');
      const s = c.s, band = o.far ? course[j] ?? 0 : j / 7;
      const v = curve(c.lines, band, 0);
      const base = smooth(110, 70, v), side = smooth(258, 296, s);
      const x = s - 2.75 * smooth(120, 176, v) * smooth(176, 155, s)
        + (4 * smooth(162, 236, v) - 5) * side;
      const y = v + smooth(128, 72, v) * 1.4 + grit(s, mix(v, c.lines[0]?.[0] ?? v, smooth(1, 0, band))) * (.61 + smooth(1.2, 0, band) * .71 + smooth(14, 15, band) * .69);
      const top = smooth(1.63, 0, band);
      const [dz, shade, above] = face(s, v, band, o.far);
      const breast = mix(c.neck, c.chest, smooth(74 + 18 * smooth(178, 204, s), 125, v));
      const z = mix(breast, c.apron, smooth(139, 236, v))
        - 6 * bell((v - 183) / 31) - 4 * top * bell((s - 227) / 19)
        + dz + 1.36 * noise(s / 18, v / 20)
        + 4.12 * spot((s - 198) / 29, (v - 160) / 31)
        + 6.15 * spot((s - 172) / 8, (v - 82) / 17)
        - 6.96 * spot((s - 155) / 8, (v - 122) / 20)
        - smooth(164, 155, s) * (19.55 * smooth(145, 200, v) + 5.8 * smooth(199, 248, v));
      const drop = v - 164 + .0061 * (s - 229) ** 2;
      const returnFold = 4 * spot((drop - 15) / 6, (s - 236) / 45)
        + 2.7 * spot((drop + 14) / 3.5, (s - 220) / 51) + 3.3 * spot((drop - 29) / 5, (s - 205) / 54)
        + 1.48 * Math.sin(s * .26 + v * .047) + grit(s, -v) * 1.12;
      const rear = smooth(118, 232, v);
      const rearY = y + rear * (31 + 10 * Math.sin(.038 * s + .4));
      const back = c.rear + base * 5 - rear * (9 + 4 * bell((s - 206) / 36)) - 1.55 * returnFold;
      return { x, y, rearY, front: z, back: Math.min(z - 2.7, back), shade, above };
    }, 0, {
      steps: o.far ? 3 : 23,
      carve: (x, z, t) => Math.sin(Math.PI * t) * (15 * bell((x - 222) / 28)
        + 5.4 * grit(x, z) + 1.74 * noise(.55 * x, .47 * z) + 1.84),
    });
  });
}
