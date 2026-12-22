import type { Marble } from './melvin-marble.js';
import type { V3 } from './vec.js';

/** The Smithsonian inventory records the two lines at the right bottom
 * edge. The letterforms and the inset from the front are estimates.
 * Each pair of digits is a point on a six by nine lettering grid. */
const strokes: Readonly<Record<string, string>> = {
  D: '09 00 30 51 62 67 58 39 09',
  A: '09 30 69/16 56',
  N: '09 00 69 60',
  I: '10 50/30 39/19 59',
  E: '60 00 09 69/04 54',
  L: '00 09 69',
  C: '61 40 20 02 07 29 49 68',
  '.': '28 29',
  F: '09 00 60/04 54',
  R: '09 00 40 61 63 44 04/34 69',
  H: '00 09/04 64/60 69',
  '1': '12 30 39/19 59',
  '9': '19 39 57 62 40 20 02 04 25 55',
  '5': '60 10 04 23 43 65 67 49 19 08',
};

export function signature(b: Marble): void {
  for (const [j, line] of ['DANIEL C. FRENCH', '1915'].entries()) {
    const advance = (ch: string): number => ch === ' ' || ch === '.' ? 8 : 16;
    let across = 222 + Array.from(line).reduce((sum, ch) => sum + advance(ch), 0) / 2;
    for (const ch of line) {
      for (const stroke of strokes[ch]?.split('/') ?? []) {
        const path = stroke.split(' ').map(Number);
        for (let k = 1; k < path.length; k++) {
          const a = path[k - 1] ?? 0, c = path[k] ?? 0;
          const x = Math.floor(a / 10), y = a % 10;
          const dx = Math.floor(c / 10) - x, dy = c % 10 - y;
          const at = (face: number) => (u: number, v: number): V3 => {
            const n = (u - .5) * 1.36 / Math.hypot(dx, dy);
            return [face, 3431 + 23 * j + 1.74 * (y + v * dy) - n * dx,
              across - 1.74 * (x + v * dx) - n * dy];
          };
          b.slab(1, 1, at(2046.42), at(2044.73), .627);
        }
      }
      across -= advance(ch);
    }
  }
}
