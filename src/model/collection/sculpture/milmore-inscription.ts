/** Front of the plinth in DT96. The position, tracking, short serifs, broad bowl of the O
 * and extended leg of the R follow the marble lettering. Each groove has a shaded centre
 * and two sloping sides. The narrow lips rise less than 1.3 mm clear of the field. */
import { point } from './milmore-stone.js';
import type { Stone } from './milmore-stone.js';
import type { V3 } from './vec.js';

type Pen = (x: number, y: number, endX: number, endY: number, half?: number) => void;

function capital(ch: string, cut: Pen): void {
  const stem = (x: number): void => {
    cut(x, 0, x, 12, .58);
    cut(x - 1.36, 0, x + 1.27, 0, .26);
    cut(x - 1.36, 12, x + 1.27, 12, .26);
  };
  switch (ch) {
    case 'A':
      cut(.5, 12, 5.4, .04, .33);
      cut(5.4, .04, 10.5, 12, .59);
      cut(2.42, 7.3, 8.4, 7.3, .32);
      cut(-.56, 12, 1.47, 12, .25);
      cut(9.2, 12, 11.9, 12, .25);
      break;
    case 'E':
      stem(1);
      cut(1, 0, 9, 0);
      cut(1, 5.84, 8, 5.84);
      cut(1, 12, 9, 12);
      cut(8.8, 0, 9.3, 1.54, .28);
      cut(7.96, 4.8, 7.96, 6.87, .27);
      cut(8.79, 12, 9.33, 10.6, .28);
      break;
    case 'H':
      stem(.6);
      stem(9);
      cut(.6, 5.84, 9, 5.84);
      break;
    case 'I':
      stem(1.51);
      break;
    case 'L':
      stem(1);
      cut(1, 12, 8.8, 12, .43);
      cut(8.7, 12, 9.26, 10.6, .28);
      break;
    case 'M':
      stem(.76);
      stem(12.75);
      cut(.76, .05, 6.9, 12, .56);
      cut(6.9, 12, 12.75, .05, .35);
      break;
    case 'O':
      for (let i = 0; i < 14; i++) {
        const p = i * Math.PI / 7;
        const q = (i + 1) * Math.PI / 7;
        cut(5.8 + 5.6 * Math.cos(p), 6 + 6 * Math.sin(p),
          5.8 + 5.6 * Math.cos(q), 6 + 6 * Math.sin(q), .31 + .26 * Math.cos(p) ** 2);
      }
      break;
    case 'R':
      stem(1);
      cut(1, 0, 5.3, 0);
      cut(5.3, 0, 7.62, .8);
      cut(7.62, .8, 8.5, 2.72, .54);
      cut(8.5, 2.72, 8.1, 4.88, .57);
      cut(8.1, 4.88, 6, 6);
      cut(6, 6, 1, 6);
      cut(5.12, 6, 7.3, 9.82, .61);
      cut(7.3, 9.82, 9.25, 12, .56);
      cut(9.25, 12, 11.67, 13.1);
      cut(11.67, 13.1, 13, 13.35, .26);
      break;
    case 'T':
      stem(5);
      cut(0, 0, 10, 0);
      cut(0, 0, -.3, 1.36, .29);
      cut(10, 0, 10.3, 1.36, .29);
  }
}

/** Additional letters and figures in the three lines on the right return.
 * Smithsonian IAS 76006056 identifies the marble and gives their order. */
function signature(ch: string, cut: Pen): void {
  const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n: number): void => {
    for (let j = 0; j < n; j++) {
      const u = Math.PI * (a + (b - a) * j / n);
      const v = Math.PI * (a + (b - a) * (j + 1) / n);
      cut(cx + rx * Math.cos(u), cy + ry * Math.sin(u),
        cx + rx * Math.cos(v), cy + ry * Math.sin(v), .32 + .22 * Math.cos(u) ** 2);
    }
  };
  switch (ch) {
    case ' ':
      break;
    case '.':
    case ',':
      cut(1, 11.33, 1, 12, .62);
      if (ch === ',') cut(1, 12, .29, 13.47);
      break;
    case '-':
      cut(.64, 7, 6.55, 7);
      break;
    case 'D':
      cut(1, 0, 1, 12, .56);
      cut(0, 0, 4.7, 0);
      cut(0, 12, 4.7, 12);
      arc(4.7, 6, 5.7, 6, -.5, .5, 7);
      break;
    case 'C':
      arc(5.9, 6, 5.7, 6, -.21, -1.78, 11);
      break;
    case 'F':
      cut(1, 0, 1, 12, .58);
      cut(0, 0, 9, 0);
      cut(1, 5.84, 8, 5.84);
      cut(0, 12, 2.24, 12, .28);
      break;
    case 'N':
      cut(1, 0, 1, 12);
      cut(1, 0, 10, 12, .59);
      cut(10, 12, 10, 0);
      break;
    case 'S':
      arc(4.9, 3, 3.88, 3, -.11, -1.51, 8);
      arc(4.9, 9, 4, 3, -.51, .89, 8);
      break;
    case 'B':
      cut(1, 0, 1, 12, .58);
      for (const h of [0, 6, 12]) cut(0, h, 5, h);
      arc(5, 3, 3.68, 3, -.5, .5, 6);
      arc(5, 9, 4.31, 3, -.5, .5, 6);
      break;
    case 'Z':
      cut(.47, 0, 9.48, 0);
      cut(9.48, 0, .47, 12, .53);
      cut(.47, 12, 9.48, 12);
      break;
    case '1':
      cut(1.2, 1.7, 3.8, 0);
      cut(3.8, 0, 3.8, 12, .59);
      cut(1.6, 12, 5.8, 12);
      break;
    case '8':
      arc(4.7, 2.9, 3.54, 2.9, 0, 2, 10);
      arc(4.7, 8.9, 4, 3.1, 0, 2, 10);
      break;
    case '6':
    case '9': {
      const six = ch === '6';
      arc(4.8, six ? 8.62 : 3.38, 3.85, 3.38, 0, 2, 10);
      if (six) arc(7.9, 8.62, 6.95, 8.62, 1, 1.5, 6);
      else arc(1.7, 3.38, 6.95, 8.62, 0, .5, 6);
      break;
    }
    case '2':
      arc(4.43, 3.15, 3.88, 3.15, 1, 2.26, 8);
      cut(7.11, 5.44, .46, 12, .52);
      cut(.46, 12, 8.91, 12);
      break;
    default:
      capital(ch, cut);
  }
}

type Plane = (x: number, y: number, z: number) => V3;
export function inscription(b: Stone, square: Plane): void {
  const caption = 'THEMILMOREMEMORIAL';
  const starts = [510, 523, 537, 560, 577, 583, 595, 612, 626, 643, 668, 686, 698, 715, 730, 746, 752, 767];
  let stroke = 0;
  const pen = (plane: Plane): Pen => {
    return (x, y, endX, endY, half = .36) => {
      const dx = endX - x, dy = endY - y, l = Math.hypot(dx, dy);
      const offset = .016 * (stroke++ % 4);
      const corner = (u: number, v: number, depth: number): V3 => {
        const t = (v - .5) * (1 + .19 / l) + .5;
        const w = u * half / l;
        return point(...plane(x + t * dx + w * dy, y + t * dy - w * dx, depth + offset));
      };
      // Four corners in section, with a concave V at the front. Both end
      // caps split along the ridge so all twelve triangles face away from the cut.
      const left = corner(-1, 0, 339.91), centre = corner(0, 0, 339.58), right = corner(1, 0, 339.91);
      const endLeft = corner(-1, 1, 339.91), end = corner(0, 1, 339.58), endRight = corner(1, 1, 339.91);
      const back = corner(0, 0, 339.01), endBack = corner(0, 1, 339.01);
      const front = [left, centre, right, endLeft, end, endRight];
      b.grid(3, 2, (i, j) => front[i + 3 * j] ?? left, { flip: true, shade: i => i === 1 ? .68 : .99 });
      b.polygon([right, endRight, endBack, back], .962);
      b.polygon([back, endBack, endLeft, left], .958);
      b.polygon([left, centre, back], .83);
      b.polygon([centre, right, back], .83);
      b.polygon([endBack, end, endLeft], .83);
      b.polygon([endBack, endRight, end], .83);
    };
  };
  starts.forEach((left, i) => {
    capital(caption.charAt(i), pen((x, y, z) => [left + x, 956.53 + y, z]));
  });
  const advance = (ch: string): number => {
    if (ch === '.' || ch === ',') return 4.2;
    if (ch === ' ') return 6.4;
    if (ch === '-' || ch === '1') return 8.6;
    if (ch === 'M') return 16;
    if (ch === 'R' || ch === 'O') return 14.86;
    return 12.76;
  };
  ['D. C. FRENCH, SC.', 'BRONZE - 1892', 'MARBLE - 1926'].forEach((line, i) => {
    let left = 0;
    for (const ch of line) left -= advance(ch) * .5;
    for (const ch of line) {
      signature(ch, pen((x, y, z) => square(.99936 + .00118 * (z - 339.46),
        80 - i * 24 - 1.5 * y, 226 - (left + x) * (1.5 * 340 / 826))));
      left += advance(ch);
    }
  });
}
