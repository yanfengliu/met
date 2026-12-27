/** American silver in galleries 705 and 706. See The Met’s views in docs/research/galleries.md.
 * The two profiles are drawn in millimetres. The long side of each faces the visitor. */
import { I3, mix } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint } from './cast.js';
import { lit } from './palette.js';
import { paintsOf, type Maker } from './work.js';

// Half-length, height at the sides, half-breadth, rise towards the ends and reach of the pouring lip.
// Start under the bowl and come down the inside of the rolled edge to close the hollow.
const BOWL: readonly (readonly [number, number, number, number, number])[] = [
  [0, 45, 0, 0, 0], [28, 45, 17, 0, 0], [42, 48, 24, 0, 0], [58, 53, 31, 1, 0],
  [73, 63, 37, 4, 0], [84, 75, 41, 9, 0], [93, 91, 44.5, 15, 2], [97, 103, 44, 19, 6],
  [98, 108, 43, 21, 9], [101, 109, 44.5, 22, 10], [102, 111, 44.5, 23, 12],
  [101, 113, 43, 23, 12], [104, 116, 43, 24, 15], [111, 120, 44.5, 25, 19],
  [112, 122, 44.5, 25, 19], [110, 123, 43, 25, 19], [103, 119, 41, 24, 15],
  [98, 114, 40, 23, 11], [94, 103, 41, 19, 6], [90, 91, 41.5, 15, 2],
  [81, 76, 38, 9, 0], [70, 65, 34, 4, 0], [53, 56, 28, 1, 0], [27, 49, 16, 0, 0], [0, 49, 0, 0, 0],
];

function bowl(cast: Cast): void {
  cast.grid(BOWL.length, 64, (i, j) => {
    const k = Math.floor(i), lo = BOWL[k], hi = BOWL[k + 1] ?? lo;
    if (!lo || !hi) throw new Error('Missing sauceboat section.');
    const at = (n: 0 | 1 | 2 | 3 | 4): number => mix(lo[n], hi[n], i - k);
    const a = j * Math.PI / 32, s = Math.sin(a), lip = Math.max(0, -s) ** 6;
    const flute = 1 + .035 * Math.cos(16 * a) * Math.max(0, 1 - Math.abs(i - 4) / 2);
    const chased = 1 - .019 * (1 + Math.cos(16 * a + i)) * Math.max(0, 1 - Math.abs(i - 10) / 2);
    return [-17 + s * at(0) * flute * chased - lip * at(4), at(1) + at(3) * s * s, at(2) * Math.cos(a) * flute * chased * (1 - lip * at(4) / 32)];
  }, { wrap: true, shade: (i) => i === 8 || i === 11 ? .55 : i > 17 ? .79 : 1 });
}

/** The tall curling handle, its second loop and the raised lines along its edges. */
function handle(cast: Cast, silver: Paint): void {
  const path: V3[] = [[56, 75, 0], [71, 85, 0], [92, 99, 0], [116, 110, 0], [133, 134, 0],
    [139, 166, 0], [127, 195, 0], [107, 210, 0], [85, 208, 0], [78, 195, 0], [86, 184, 0], [102, 184, 0]];
  const radii = [4, 8, 9, 11, 12, 8, 8, 10, 9, 8, 7, 2];
  cast.stem(path, radii, 12, { flat: .87 });
  cast.stem([[80, 131, 0], [84, 149, 0], [98, 165, 0], [99, 180, 0], [91, 186, 0]], [9, 7, 5, 5, 4], 9);
  for (const s of [-1, 1]) {
    const ridge = path.map(([x, y], i): V3 => [x, y, s * .83 * (radii[i] ?? 0)]);
    cast.stem(ridge, radii.map((r) => r * .13), 6, {}, 2);
    cast.ball([84, 188, 6 * s], [4.2, 4.2, 2.4], 8, 5);
    cast.as({ ...silver, hex: silver.under }, () => { cast.ball([84, 188, 8.1 * s], [1.6, 1.6, .9], 8, 4); });
  }
}

export const sauceboat: Maker = (cast, words, told) => {
  const { skin } = paintsOf(words, told, 'silver');
  cast.use(skin).put([0, 0, 0], I3, .001, () => {
    cast.put([-17, 0, 0], I3, [1, 1, .59], () => {
      cast.turn([[0, 0], [58, 0, 1], [61, 2], [61, 4], [58, 6], [56, 6, 1], [56, 9],
        [53, 11], [46, 13], [34, 15], [27, 20], [23, 28], [24, 34], [29, 39],
        [35, 40], [37, 42], [37, 44], [34, 46], [0, 46]], 40);
    });
    bowl(cast);
    handle(cast, skin);
  });
};

// Half of the bent spring from claw to bow. Each station gives length, spread from centre and half-height.
const ARM: V3[] = [[-47, 24.5, 6], [-41, 23.4, 8], [-34, 20.4, 5], [-24, 18.2, 3],
  [-15, 17.5, 4], [-5, 17.2, 7], [5, 17.2, 8], [17, 17.3, 7], [30, 17.4, 6], [43, 17.5, 6.5]];

function spring(cast: Cast, bright: Paint): void {
  const path: V3[] = [], radii: number[] = [];
  const add = (x: number, z: number, r: number): void => { path.push([x, 8, z]); radii.push(r); };
  for (const [x, z, r] of ARM) add(x, z, r);
  for (let i = 1; i < 20; ++i) {
    const a = i * Math.PI / 20;
    add(43 + 17.5 * Math.sin(a), 17.5 * Math.cos(a), 6.5 + 1.5 * Math.sin(a));
  }
  for (const [x, z, r] of [...ARM].reverse()) add(x, -z, r);
  cast.bar(path, radii, 12, { flat: .23 });
  // The two bright beads follow the outside of the spring all the way round the bend.
  for (const t of [-1, 1]) {
    const edge = path.map(([x, y, z], i): V3 => {
      const prev = path[i - 1] ?? path[0], next = path[i + 1] ?? path[path.length - 1];
      if (!prev || !next) throw new Error('Missing arm of the tongs.');
      const dx = next[0] - prev[0], dz = next[2] - prev[2], r = radii[i] ?? 0, k = .15 * r / Math.hypot(dx, dz);
      return [x - dz * k, y + t * .7 * r, z + dx * k];
    });
    cast.as(bright, () => { cast.bar(edge, [.51], 6); });
  }
}

/** Claws curve towards one another. A ridge follows each edge of each arm past the chased leaves. */
export const sugarTongs: Maker = (cast, words, told) => {
  const { skin } = paintsOf(words, told, 'silver');
  const dark = { ...skin, hex: lit(skin.hex, .57) }, bright = { ...skin, hex: lit(skin.hex, 1.19) };
  cast.use(skin).put([0, 0, 0], I3, .001, () => {
    spring(cast, bright);
    for (const s of [-1, 1]) {
      cast.ball([-47, 8, 24.5 * s], [5, 7.5, 2.5], 12, 6);
      for (const t of [-1, 0, 1]) {
        const y = 8 + 4.5 * t;
        cast.stem([[-47, y, 24.5 * s], [-54, y + t, 24.9 * s], [-60, y + t, 23.7 * s],
          [-63, y, 20 * s], [-63, y - t, 16 * s], [-61, y - t, 14 * s]], [1.8, 1.65, 1.7, 1.4, 1.1, .5], 8);
      }
      for (const t of [-1, 1]) {
        cast.stem([[-47, 8, 26.6 * s], [-43, 8 + t * 3.7, 25 * s], [-38, 8 + t * 2.6, 23.1 * s],
          [-32, 8, 20.6 * s]], [.55, .92, .8, .36], 6);
        for (const x of [-5, 6, 17, 28]) {
          cast.stem([[x - 5, 8, 18.6 * s], [x, 8 + 3.6 * t, 18.8 * s], [x + 5, 8, 18.7 * s]], [.25, .88, .26], 6);
        }
      }
      cast.as(dark, () => {
        for (const x of [-5, 6, 17, 28]) cast.ball([x, 8, 18.7 * s], [2.8, 1.5, .73], 8, 4);
      });
    }
  });
};
