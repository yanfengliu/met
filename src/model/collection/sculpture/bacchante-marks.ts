/** The two inscriptions photographed in figures 25 and 26 of the Met Bulletin
 * (Summer 2019). The foundry mark follows the vertical rim at the back. The
 * signature lies on the upper surface by the foot. Both are cut into bronze. */
import type { Out } from './out.js';
import type { V3 } from './vec.js';

type Surface = (u: number, v: number, z: number) => V3;

/** Each stroke has a V-section with a shaded valley. Its keel runs into the
 * disc. The lips catch light, projecting only a fraction of a millimetre. */
function stroke(o: Out, project: Surface, x: number, y: number, u: number, v: number, r: number): void {
  const dx = u - x, dy = v - y, length = Math.hypot(dx, dy);
  const at = (side: number, distance: number, z: number): V3 => project(
    x + (distance * dx - side * r * dy) / length, y + (distance * dy + side * r * dx) / length, z);
  const t = -.09, h = length + .09;
  const a = at(-1, t, .27), b = at(0, t, -.62), c = at(1, t, .27), d = at(0, t, .061);
  const e = at(-1, h, .27), f = at(0, h, -.62), g = at(1, h, .27), j = at(0, h, .061);
  o.polygon([a, b, f, e], .88);
  o.polygon([b, c, g, f], .85);
  o.polygon([c, d, j, g], .47);
  o.polygon([d, a, e, j], 1.07);
  o.polygon([d, b, a]);
  o.polygon([c, b, d]);
  o.polygon([e, f, j]);
  o.polygon([j, f, g]);
}

// Pairs of pen coordinates in a six by eight grid. The word Fondeurs is
// in mixed case with a taller initial and a narrower hand.
const letters: Readonly<Record<string, string>> = {
  T: '0868 3830', H: '0800 0464 6860', I: '1810',
  E: '68080060 0454', B: '00084867654404 4463614000',
  A: '003860 1353', U: '080220406268', F: '000868 0454',
  R: '00084867554404 3460', S: '6748180705346351402001',
  P: '00084867554404', '.': '1011',
  o: '010415355451402001', n: '0500 0415355450',
  d: '5435150401103051 5850', e: '03535435150401104051',
  u: '0501104051 5055', r: '0500 03143555', s: '54351504133251403001',
};

function foundry(o: Out): void {
  const rim: Surface = (x, y, z) => [(317 + z) * Math.sin(Math.PI + x / 317), y,
    (317 + z) * Math.cos(Math.PI + x / 317)];
  const line = 'THIEBAUT.FRERES Fondeurs PARIS';
  const width = (ch: string): number => ch === 'I' || ch === '.' ? 2.1 : ch === ' ' ? 2.4 : 4.75;
  let origin = 0;
  for (const ch of line) origin -= width(ch) * .5;
  for (const ch of line) {
    const strokes = letters[ch];
    if (strokes) for (const path of strokes.split(' ')) {
      for (let i = 2; i < path.length; i += 2) {
        const x = (k: number): number => origin + .53 * Number(path[k]);
        const y = (k: number): number => 4.24 + .57 * Number(path[k + 1]);
        stroke(o, rim, x(i - 2), y(i - 2), x(i), y(i), .24);
      }
    }
    origin += width(ch);
  }
}

// The loop in the F and the rising final flourish are particularly legible.
// The date is on its own line below the second half of the name.
const script = [
  [161, 441, 156, 439, 155, 432, 160, 421, 169, 417, 177, 417, 189, 421],
  [174, 418, 169, 443, 163, 448, 159, 445, 161, 442],
  [163, 435, 176, 432], [175, 447, 176, 446],
  [178, 448, 181, 440, 185, 423, 185, 437, 188, 444, 194, 431, 196, 447],
  [206, 440, 202, 438, 199, 440, 199, 447, 203, 450, 211, 446],
  [221, 450, 226, 430, 228, 421, 229, 438, 233, 446, 240, 424, 241, 441, 245, 450],
  [257, 443, 253, 441, 249, 443, 247, 448, 251, 451, 256, 448, 257, 443, 260, 444],
  [259, 449, 263, 440, 264, 447, 269, 441, 271, 449, 275, 447, 277, 440,
    278, 447, 284, 441, 286, 448, 289, 448, 293, 439, 292, 446, 296, 447],
  [293, 434, 294, 433],
  [296, 445, 302, 441, 301, 438, 297, 439, 296, 446, 299, 448, 304, 445,
    309, 436, 311, 442, 309, 446, 305, 445, 313, 444, 321, 437],
  [248, 461, 251, 458, 250, 466],
  [258, 458, 255, 460, 261, 465, 258, 467, 254, 465, 261, 459, 258, 458],
  [271, 458, 267, 457, 265, 460, 266, 462, 270, 461, 271, 458, 269, 465, 265, 467],
  [276, 458, 281, 457, 278, 461, 280, 462, 279, 465, 275, 466],
];

function cursive(path: readonly number[]): number[] {
  const result: number[] = [];
  for (let k = 0; k < path.length; k += 2) {
    const x = path[k] ?? 0, y = path[k + 1] ?? 0;
    if (k > 0 && k + 2 < path.length) {
      const dx = (path[k - 2] ?? 0) - x, dy = (path[k - 1] ?? 0) - y;
      const u = (path[k + 2] ?? 0) - x, v = (path[k + 3] ?? 0) - y;
      const radius = Math.min(1.8, Math.hypot(dx, dy) * .29, Math.hypot(u, v) * .29);
      if (dx * u + dy * v < .48 * Math.hypot(dx, dy) * Math.hypot(u, v) && radius > .54) {
        const h = radius / Math.hypot(dx, dy), w = radius / Math.hypot(u, v);
        result.push(x + h * dx, y + h * dy, x + .25 * (dx * h + u * w), y + .25 * (dy * h + v * w),
          x + w * u, y + w * v);
        continue;
      }
    }
    result.push(x, y);
  }
  return result;
}

export function marks(o: Out): void {
  if (o.far) return;
  const top: Surface = (x, y, z) => [151 - y, 215.7 + z, -x];
  o.as('wear', () => {
    o.part('foundry', () => { foundry(o); });
    o.part('signature', () => {
      for (const path of script.map(cursive)) {
        for (let i = 2; i < path.length; i += 2) {
          const x = (k: number): number => ((path[k] ?? 0) - 235) * .47;
          const y = (k: number): number => (449 - (path[k + 1] ?? 0)) * .57;
          stroke(o, top, x(i - 2), y(i - 2), x(i), y(i), .43);
        }
      }
    });
  });
}
