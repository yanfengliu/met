/** Rafael Contreras, 86.15.2. The Met's DP-14193-001 gives the elevations in a 380 by 540 frame.
 * Relief depths and the smaller painted motifs are estimates. See docs/research/galleries.md. */
import { I3 } from '../../collection/sculpture/vec.js';
import { Brush } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { painted, paintOf } from './palette.js';

const timber: Paint = { ...paintOf('wood'), hex: '#a05833', under: '#5b281b' };
const blue = painted('#224574', '#101c38'), black = painted('#1b1720', '#100d14');
const red = painted('#d43126', '#73231a'), oxblood = painted('#81251b', '#3c1710');
const gold = painted('#ffcb66', '#a54e1e', 0.43), ochre = painted('#c77d2b', '#5e3017');
const on = (cast: Cast, z: number): Brush => new Brush(cast, { at: (x, y, lift) => [x, y, z + lift], round: () => 1 }, 0.62);

/** Mitres, a sloping inner edge and a narrow gold slip. */
function surround(cast: Cast): void {
  cast.use(timber).box([-190, 0, 0], [190, 540, 7]);
  let last = 0, height = 7;
  const profile = [
    [0, 28, timber], [3, 31, timber], [6, 30.8, timber], [7, 30.7, timber], [11, 30.5, timber], [16, 30.1, timber],
    [18, 30, timber], [24, 25, timber], [26, 26, ochre], [29, 25, gold], [31, 18, ochre],
  ] as const;
  for (const [inset, z, paint] of profile) {
    for (let side = 0; side < 4; side += 1) {
      cast.use(paint).grid(2, 9, (i, j) => {
        const d = last + i * (inset - last), a = 190 - d, b = 270 - d, t = j / 4 - 1;
        const x = [t * a, a, -t * a, -a][side] ?? 0, y = [-b, t * b, b, -t * b][side] ?? 0;
        return [x, 270 + y, height + i * (z - height)];
      }, { shade: (i, j) => paint === timber ? 1 + 0.19 * Math.sin(0.73 * (i ? inset : last) + 0.71 * j + side) : 1 });
    }
    last = inset;
    height = z;
  }
}

/** A pointed arch with a deep reveal, a second moulding and a line of little cusps. */
function arcade(cast: Cast): void {
  // A dark back to the two openings. The sill and surrounding plaster stand well forward of it.
  cast.use(black).box([-58, 140, 7], [58, 236, 8], 'b');
  cast.use(blue).box([-160, 31, 7], [160, 142, 18], 'b');
  cast.box([-160, 236, 7], [160, 509, 18], 'b');
  for (const s of [-1, 1]) {
    const x = 108.5 * s;
    cast.box([x - 51.5, 142, 7], [x + 51.5, 236, 18], 'b');
  }
  const arc = (x: number, y: number, w: number, h: number, n: number, deep: boolean): void => {
    const point = (j: number, rim: number): V2 => {
      const a = Math.PI * (j / n - 0.5);
      return [x + (w + rim) * Math.sin(a), y + (h + rim) * Math.cos(a) * (1 - 0.18 * Math.abs(a))];
    };
    if (deep) {
      cast.use(blue).grid(2, n + 1, (i, j) => {
        const [u, v] = point(j, 0);
        return [u, v + i * (236 - v), 18];
      });
      cast.use(ochre).grid(2, n + 1, (i, j) => [...point(j, 0), 8 + 10 * i]);
    }
    let edge = 0, high = 18;
    for (const [rim, z, paint] of [[1, 25, ochre], [2.8, 27, gold], [4.5, 25, red], [6, 25, gold], [7, 18, oxblood]] as const) {
      cast.use(paint).grid(2, n + 1, (i, j) => [...point(j, edge + i * (rim - edge)), high + i * (z - high)]);
      edge = rim;
      high = z;
    }
    cast.use(gold);
    for (let j = 0; j < n; j += 1) {
      const tip = (at: number, r: number): number => cast.vertex(...point(at, r), 23 + r * 0.3, 0, 0, 1);
      cast.tri(tip(j, 1), tip(j + 0.5, -2.5), tip(j + 1, 1));
    }
  };
  for (const x of [-28.5, 28.5]) arc(x, 182, 28.5, 47, 24, true);
  arc(0, 233, 60, 87, 36, false);
  for (const x of [-57, 0, 57]) {
    cast.use(gold).put([x, 142, 20], I3, 1, () => {
      cast.turn([[5, 0], [5, 3, 1], [3.8, 5], [3.1, 24], [4.6, 25, 1], [3.5, 28], [6, 32], [6.5, 37]], 10);
    });
    cast.use(ochre).box([x - 7, 179, 8], [x + 7, 183, 28], 'b');
    cast.use(red).box([x - 5, 177, 24], [x + 5, 182, 29], 'b');
  }
}

/** A pointed palmette, with leaves curling back to its spine. */
function palm(b: Brush, x: number, y: number, k: number, colour: Paint): void {
  b.bare().blot(colour, x, y, (a) => k * (17 + 3 * Math.cos(2 * a) + 2 * Math.cos(8 * a)), 24);
  b.over().leaf(gold, x, y - 16 * k, 0, 34 * k, 3.5 * k);
  for (const s of [-1, 1]) {
    b.curve(gold, [[x, y - 15 * k], [x + s * 15 * k, y - 5 * k], [x + s * 9 * k, y + 6 * k], [x + s * 4 * k, y]], 2.5 * k, 3);
    b.leaf(gold, x + 12 * k * s, y + 4 * k, -s * 0.56, 16 * k, 4 * k);
  }
}

/** The two friezes cross the full width above the narrow lintel. */
function friezes(cast: Cast): void {
  const b = on(cast, 18);
  for (let i = -2; i <= 2; i += 1) {
    const x = 64 * i;
    palm(b, x, 471, 1.3, red);
    b.over().stroke(oxblood, [[x - 19, 468], [x + 19, 468]], 7);
    b.over().stroke(gold, [[x - 18, 468], [x + 18, 468]], 2);
    for (const s of [-1, 1]) {
      b.curve(gold, [[x, 461], [x + s * 14, 463], [x + s * 21, 456], [x + s * 14, 450], [x + s * 10, 455]], 2.4, 3);
    }
  }
  for (let i = -2.5; i <= 2.5; i += 1) {
    const x = 52 * i;
    for (const s of [-1, 1]) {
      const at = i * 64;
      b.bare().over().curve(gold, [[at, 450], [at + s * 7, 468], [at + s * 5, 488], [at + s * 16, 490], [at + s * 17, 481]], [2, 3.5, 1], 3);
      b.over().leaf(ochre, at, 465, s * 0.8, 21, 5);
      b.leaf(gold, x + s * 23, 400, -s * 0.2, 24, 4, s * 0.5);
      b.curve(gold, [[x + s * 20, 399], [x + s * 24, 387], [x + s * 16, 383], [x + s * 16, 392]], [1.5, 4, 1.3], 3);
    }
    palm(b, x, 414, 1.05, black);
    palm(b, x, 379, 0.69, red);
    for (const s of [-1, 1]) {
      b.over().curve(ochre, [[x, 436], [x + s * 24, 417], [x, 389], [x - s * 25, 368]], 2.6, 3);
    }
  }
  for (const [y, w] of [[36, 155], [60, 155], [139, 155], [332, 107], [361, 155], [441, 159], [503, 159]] as const) {
    cast.use(ochre).box([-w, y - 3, 18], [w, y + 3, 24], 'b');
    cast.use(gold).box([-w, y, 24], [w, y + 2, 26], 'b');
  }
}

/** Gold lozenges down the red jambs. */
function jambs(cast: Cast): void {
  for (const s of [-1, 1]) {
    for (const [centre, w, top, count] of [[133, 19, 358, 6], [78, 12, 253, 4]] as const) {
      const x = centre * s, step = (top - 143) / count;
      cast.use(red).box([x - w, 142, 18], [x + w, top, 22], 'b');
      for (const side of [-1, 1]) {
        const edge = x + side * w;
        cast.use(gold).box([edge - 1.5, 142, 18], [edge + 1.5, top, 25], 'b');
      }
      const b = on(cast, 22);
      for (let i = 0; i < count; i += 1) {
        const y = 143 + step * i;
        for (const side of [-1, 1]) {
          b.bare().curve(gold, [[x, y], [x + side * w * 0.85, y + step / 2], [x, y + step]], 2.3, 3);
          b.over().leaf(ochre, x, y + 4, side * 0.6, step * 0.63, 4.1, -side * 0.6);
        }
        b.over().blot(gold, x, y + step * 0.55, (a) => w * (0.31 + 0.12 * Math.cos(4 * a)), 12);
      }
    }
    cast.use(ochre).box([100 * s - 5, 142, 18], [100 * s + 5, 254, 22], 'b');
    cast.use(gold).box([62 * s - 1.6, 142, 18], [62 * s + 1.6, 233, 24], 'b');
    const b = on(cast, 22);
    for (let i = 0; i < 12; i += 1) b.blot(blue, 100 * s, 147 + i * 9.2, () => 3.8, 4);
    // The red jambs turn inward under two curves in each spandrel.
    const border = (t: number, r: number): V2 => [s * r * Math.cos(t), 253 + (r * 0.4 + 36) * Math.sin(t)];
    cast.use(red).grid(2, 17, (i, j) => [...border((s > 0 ? j : 16 - j) * Math.PI / 32, 90 - i * 24), 22]);
    for (const r of [66, 90]) {
      cast.use(oxblood).grid(2, 17, (i, j) => [...border(j * Math.PI / 32, r), 18 + i * 4], { flip: (s > 0) === (r === 66) });
    }
    for (const [r, paint] of [[84, ochre], [92, gold], [99, ochre]] as const) {
      b.stroke(paint, Array.from({ length: 17 }, (_, j) => border(j * 0.09, r)), 3);
    }
    b.stroke(gold, [[106 * s, 254], [106 * s, 325], [46 * s, 325]], 2);
    for (let i = 0; i < 6; i += 1) {
      const [x, y] = border(0.1 + 0.17 * i, 75);
      b.over().blot(gold, x, y, (a) => 4 + 2 * Math.cos(4 * a), 8).bare();
    }
    b.blot(ochre, s * 95, 316, (a) => 6 + 3 * Math.cos(6 * a));
  }
}

/** Interlocking stars under the sill, with a smaller grid inside the main arch. */
function stars(cast: Cast): void {
  const b = on(cast, 18), leaves = on(cast, 19.2);
  const star = (x: number, y: number, r: number, ground: Paint): void => {
    const edge = (a: number): number => r * (0.8 + 0.2 * Math.cos(8 * a));
    if (r > 12) {
      b.bare().blot(gold, x, y, edge, 16).over().blot(ground, x, y, (a) => edge(a) * 0.78, 16);
      b.over().blot(ochre, x, y, (a) => r * (0.31 + 0.14 * Math.cos(4 * a)), 8);
    } else {
      b.bare().blot(gold, x, y, (a) => r * (0.81 + 0.19 * Math.cos(6 * a)), 12);
      b.over().blot(ground, x, y, () => 0.54 * r, 6);
    }
  };
  for (let i = -2; i <= 2; i += 1) {
    const x = i * 62;
    star(x, 99, 34, oxblood);
    for (const s of [-1, 1]) {
      leaves.bare().stroke(gold, [[x - 30, 99 + 32 * s], [x - 28, 99 + 18 * s], [x, 99 + 8 * s], [x + 28, 99 + 18 * s], [x + 30, 99 + 32 * s]], 2.4);
      leaves.curve(gold, [[x + 4 * s, 99], [x + 12 * s, 106], [x + 7 * s, 115], [x + 15 * s, 122], [x + 25 * s, 114]], 2, 3);
      for (const t of [-1, 1]) {
        leaves.over().stroke(ochre, [[x, 99 + 32 * s], [x + t * 15, 99 + 26 * s], [x + t * 30, 99]], 3);
        leaves.over().leaf(gold, x + t * 28, 99 + 30 * s, t * (s > 0 ? -2.3 : -0.85), 16, 5);
      }
    }
  }
  const bars = on(cast, 17.7);
  for (let i = -2; i <= 2; i += 1) {
    const x = 21 * i;
    bars.stroke(ochre, [[x, 236], [x, 315 - Math.abs(i) * 14]], 3.5);
  }
  for (const [y, w] of [[246, 53], [268, 47], [289, 34], [308, 13]] as const) bars.stroke(ochre, [[-w, y], [w, y]], 4);
  for (const [y, n, step] of [[48, 8, 18], [347, 5, 18], [247, 2, 21], [268, 2, 19], [289, 1, 21], [308, 0, 19]] as const) {
    for (let i = -n; i <= n; i += 1) star(i * step, y, step / 2, i % 2 ? blue : oxblood);
  }
}

export function alhambra(cast: Cast): void {
  surround(cast);
  arcade(cast);
  friezes(cast);
  jambs(cast);
  stars(cast);
}
