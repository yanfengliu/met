import { bell, curve, spot } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';
import { cloth, grit } from './eirene-cloth.js';

/** The long, stepped tails of the cloak. Stations run from the back to the front
 * at the left of the elevation, from front to back at the right. First and last
 * return into the adjoining upright flutes of the skirt. */
const longSide = [
  // depth, first break, last corner, outer x, inner x
  [-63, 219, 368, 165, 178], [-61, 162, 381, 154, 177], [-56, 134, 374, 151, 182],
  [-51, 117, 360, 158, 181], [-48, 105, 351, 146, 181], [-46, 96, 370, 142, 181],
  [-42, 93, 366, 141, 179], [-38, 87, 344, 149, 176], [-35, 84, 340, 142, 172],
  [-31, 79, 337, 131, 171], [-27, 78, 336, 130, 174], [-23, 75, 328, 133, 174],
  [-21, 74, 332, 141, 172], [-17, 72, 331, 144, 174], [-15, 71, 335, 138, 174],
  [-11, 72, 329, 134, 173], [-8, 74, 328, 137, 173], [-4, 76, 323, 145, 176],
  [-2, 79, 326, 148, 176], [1, 79, 317, 143, 173], [4, 81, 327, 141, 171],
  [7, 84, 329, 148, 170], [11, 88, 308, 149, 170], [14, 93, 297, 146, 170],
  [18, 99, 310, 151, 173], [22, 120, 283, 157, 171], [25, 156, 278, 163, 170],
] as const;
const shortSide = [
  [-28, 170, 255, 292, 284], [-22, 135, 266, 302, 280], [-18, 131, 264, 304, 277],
  [-15, 120, 276, 307, 274], [-12, 114, 288, 302, 271], [-8, 109, 285, 300, 273],
  [-5, 107, 281, 311, 277], [-2, 104, 306, 314, 277], [1, 102, 307, 315, 278],
  [5, 104, 298, 307, 278], [10, 105, 309, 303, 276], [15, 110, 307, 310, 274],
  [20, 113, 305, 312, 273], [24, 117, 295, 308, 278], [26, 120, 289, 303, 276],
  [30, 126, 317, 300, 278], [34, 129, 326, 304, 273], [39, 135, 327, 300, 271],
  [44, 141, 345, 295, 271], [49, 152, 338, 298, 273], [54, 166, 352, 292, 270],
  [59, 194, 355, 280, 266], [61, 212, 326, 275, 266],
] as const;

function cascade(o: Out, left: boolean): void {
  const profile = left ? longSide : shortSide;
  const nx = (profile.length - 1) * (o.far ? 1 : 3), ny = o.far ? 8 : 40;
  const cols = Array.from({ length: nx + 1 }, (_, i) => {
    const v = i * (profile.length - 1) / nx;
    return { s: curve(profile, v, 0), top: curve(profile, v, 1), tip: curve(profile, v, 2),
      outer: curve(profile, v, 3), inner: curve(profile, v, 4) };
  });
  const sign = left ? -1 : 1;
  o.part(left ? 'stepped train' : 'short train', () => {
    cloth(o, nx, ny, (i, j) => {
      const c = cols[i];
      if (!c) throw Error('Missing train');
      const v = j / ny, s = c.s;
      const y = mix(c.top, c.tip, v) + (1 + 1.8 * v) * grit(s, v * 12)
        + (left ? 1.62 : 8.1) * (1 - v);
      const shoulder = left ? smooth(130, 69, y) : smooth(168, 94, y);
      const hem = smooth(193, 319, y);
      const broad = left ? 1.62 * Math.sin(y / 40) + 1.65 * bell((y - 227) / 50) : hem * 9.7;
      const top = (left ? 158 + 11 * bell((s + 2) / 12) : 274 + 6 * bell((s + 4) / 13)) + 4 * grit(s, 42);
      const hang = left ? .7 * smooth(219, 299, y) - 4 * smooth(137, 289, y) : -3 * smooth(161, 230, y);
      const turn = .89 * noise(s * .064, y * .037);
      const front = mix(c.outer + sign * broad, top, shoulder) + 1.4 * grit(s, y)
        + (left ? 4.4 * spot((y - 337) / 9, (s + 35) / 19) : -13 * spot((y - 187) / 21, (s + 4) / 13));
      const back = mix(c.inner, left ? 181 : 253, shoulder)
        + 2.72 * Math.cos(s * .283 + y * .03) + 1.37 * turn;
      const x = s + hang + turn + 3.7 * shoulder
        - (left ? 10 * smooth(-6, 23, s) * bell((y - 112) / 36) : 0);
      const b = left ? smooth(-42, -63, s) : smooth(39, 61, s);
      const layer = Math.max(smooth(.83, .99, v), smooth(.16, 0, v), b);
      const out = sign * (front - 231.5);
      const inner = mix(sign * (back - 231.5), out - 3.75 - 1.63 * grit(s, y), layer);
      return { x, y, front: out, back: Math.min(out - 2.35, inner),
        shade: .965 - .04 * shoulder - .15 * smooth(92, 78, out), rearShade: .86 };
    }, sign);
  });
}

// Returns seen below the gussets, pleated inwards over the long side train.
// The thin edges curl towards the body, with a pinhole in the lower step.
const turns = [
  [131, 239, 329, -22, 4], [134, 231, 332, -13, 7], [138, 247, 329, -7, 11],
  [141, 250, 321, -12, 14], [142, 257, 346, -11, 14], [145, 259, 367, -15, 10],
  [147, 261, 368, -12, 9], [149, 263, 349, -7, 8], [150, 261, 359, -6, 9],
  [152, 255, 372, 1, 14], [154, 251, 377, 9, 18], [156, 257, 379, 12, 16],
  [161, 251, 381, 3, 12], [163, 246, 372, 2, 14], [165, 241, 311, 17, 14],
  [168, 248, 290, 26, 16], [171, 251, 282, 32, 17], [175, 254, 277, 34, 15],
] as const;
const hook = [
  [296, 235, 265, 22, 23], [299, 229, 284, 26, 29], [303, 222, 301, 18, 24],
  [306, 213, 327, 13, 18], [308, 206, 314, 9, 11], [311, 206, 295, 14, 14],
  [314, 214, 308, 16, 18], [316, 219, 309, 5, 17], [318, 246, 298, 4, 16],
  [321, 251, 306, 7, 14], [323, 267, 307, 9, 10], [325, 282, 304, 5, 9],
] as const;

function returns(o: Out, left: boolean): void {
  const rows = left ? turns : hook;
  const nx = (rows.length - 1) * (o.far ? 1 : 3);
  const ny = o.far ? 5 : 24;
  o.part(left ? 'inner steps' : 'hook', () => {
    cloth(o, nx, ny, (i, j) => {
      const u = i * (rows.length - 1) / nx, t = j / ny;
      const s = curve(rows, u, 0);
      const y = mix(curve(rows, u, 1), curve(rows, u, 2), t) + 1.4 * grit(s, t * 13);
      const x = s + 1.38 * Math.sin(y * .039 - s * .079);
      const eye = spot((x - 146) / 1.7, (y - 347) / 1.8);
      const nick = 2.1 * smooth(.81, 1, t) * grit(x, y) + 1.15 * noise(s * .62, y * .087);
      const z = curve(rows, u, 3) + nick + (left ? 9 : 3) * (1 - t)
        - 4 * smooth(.89, 1, t) - 2.2 * eye + 3.18 * Math.sin(s * .6 + 2.22 * t);
      return { x, y, front: z, back: z - Math.max(2.23, curve(rows, u, 4) * (1 - .78 * t ** 2)),
        shade: .92 - .53 * eye + .025 * nick };
    });
  });
}

export function sides(o: Out): void {
  cascade(o, true);
  cascade(o, false);
  returns(o, true);
  returns(o, false);
}
