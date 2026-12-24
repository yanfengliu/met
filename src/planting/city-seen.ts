/**
 * What the skylight architects' photograph from the air shows of the city, set out (docs/research/surroundings.md [A2]): the towers of ./city-towers.ts, the
 * apartment houses that look out between the row's roofs as far as Third Avenue, a yard full of trees. And what that means for the filler round them: where
 * it may not stand, and how high it may rise without hiding any of them from the photograph's camera.
 */
import { GROUND, Plot, SIDE, dim, plain, roofing, sides } from './city-kit.js';
import type { Host, Kit, Rect, Rgb } from './city-kit.js';
import { postwar, prewar } from './city-houses.js';
import { PAST } from './city-past.js';
import { BROWN, BUFF, DARK, GREY, MAROON, PALE, RED, TAN, TOWERS, WHITE } from './city-towers.js';
import type { Part, Tower } from './city-towers.js';
import { RIVER, cityY } from './land.js';

const { front: F } = SIDE;
const ALL = sides(F, F, F, F);

const spot = ([x0, x1, z0, deep]: Part): Rect => [x0, x1, z0, z0 + deep];

/** The apartment houses of Madison, Park, Lexington and Third Avenue, in a tower's terms, and which way each fronts. */
const HOUSES: readonly (readonly [part: Part, facing: 'park' | 'river', tint: Rgb, modern?: true])[] = [
  [[9.8, 71.2, 202.6, 27, 39.8], 'park', TAN],
  [[34, 48.4, 103, 24, 50.5], 'park', [0.42, 0.315, 0.2]],
  [[57, 71.2, 103, 20, 43], 'park', GREY],
  [[-36, -21, 160, 17, 24], 'park', WHITE, true],
  [[-112, -96.5, 150, 27, 36], 'park', WHITE, true],
  [[171.1, 198.3, 202.2, 28, 41.4], 'park', BUFF],
  [[-71.2, -55.2, 202.2, 27, 51.4], 'park', BUFF],
  [[-222, -211, 202.2, 27, 47.8], 'park', [0.4, 0.4, 0.39]],
  // Park Avenue, its west side and its east.
  [[170.6, 199.8, 294.1, 30, 48.2], 'river', TAN],
  [[120.9, 150, 293.1, 31, 55.4], 'river', BUFF],
  [[10.1, 33.8, 294.1, 30, 48.7], 'river', TAN],
  [[-67, -52.6, 294.1, 30, 52.3], 'river', [0.42, 0.29, 0.18]],
  [[-150.1, -117.4, 294.1, 30, 57.4], 'river', WHITE, true],
  [[-300, -286, 294.1, 28, 50], 'river', [0.36, 0.2, 0.125]],
  [[90, 111.6, 367, 30, 48], 'park', BROWN],
  [[111.8, 121, 368, 24, 48.6], 'park', PALE],
  [[32.2, 46.4, 367, 30, 42.5], 'park', BROWN],
  [[-38, -18.5, 367, 30, 40.7], 'park', BROWN],
  [[-51.1, -38.1, 367, 30, 40.5], 'park', BUFF],
  [[-71, -58.5, 367, 30, 49.2], 'park', [0.44, 0.385, 0.29]],
  [[-105.5, -90, 367, 30, 47.3], 'park', DARK],
  [[-141.9, -123.5, 367, 30, 44.5], 'park', TAN],
  [[-286.1, -266.1, 367, 28, 50.6], 'park', DARK, true],
  [[-309, -286.4, 367, 28, 45.1], 'park', PALE],
  [[-350.9, -333.5, 367, 28, 65.3], 'park', WHITE, true],
  [[-476, -468, 367, 28, 49.1], 'park', TAN],
  [[-786, -771.5, 367, 39, 58.7], 'park', [0.19, 0.17, 0.15]],
  [[-842.2, -822, 367, 27, 59.9], 'park', [0.34, 0.2, 0.165]],
  [[-920, -896.2, 367, 27, 60.7], 'park', MAROON],
  [[-934.5, -920, 367, 27, 52.6], 'park', [0.46, 0.39, 0.28]],
  [[-958.4, -936, 367, 27, 38.1], 'park', [0.33, 0.33, 0.38], true],
  [[-1014.4, -995.6, 367, 27, 33.3], 'park', WHITE],
  // Lexington Avenue.
  [[-28, -12.2, 463, 27, 50.2], 'river', [0.2, 0.29, 0.31], true],
  [[-44, -32, 463, 27, 57], 'river', [0.44, 0.36, 0.25]],
  [[-194.1, -175.8, 463, 27, 67], 'river', [0.21, 0.105, 0.085]],
  [[-371.6, -350.6, 464, 26, 58.1], 'river', RED],
  [[199.1, 220.5, 513.3, 27, 51.5], 'park', TAN, true],
  [[182.8, 199, 513.3, 26, 46], 'park', [0.29, 0.165, 0.13]],
  [[-60, -46, 513.3, 26, 59.7], 'park', RED],
  [[-71.3, -60, 513.3, 26, 63], 'park', [0.24, 0.13, 0.1]],
  [[-146.6, -130.3, 513.3, 24, 68.8], 'park', [0.36, 0.375, 0.345], true],
  [[-225.3, -200.4, 513.3, 26, 73.1], 'park', [0.43, 0.43, 0.42], true],
  [[-608.8, -596, 513.3, 22, 61.8], 'park', [0.36, 0.2, 0.17]],
  [[-683.1, -658.7, 513.3, 24, 67.2], 'park', [0.3, 0.16, 0.11]],
  [[-918, -896.2, 513.3, 24, 40.4], 'park', RED],
  // Third Avenue.
  [[170.5, 194, 612.7, 27, 33.7], 'river', WHITE, true],
  [[-301.7, -275.8, 612.7, 27, 48.3], 'river', [0.42, 0.42, 0.4], true],
  [[-588, -574.6, 612.7, 27, 52.5], 'river', BROWN],
  [[-623.3, -603.6, 612.7, 27, 49.4], 'river', WHITE, true],
  [[-615.8, -603.2, 671.7, 24, 59.8], 'park', [0.5, 0.52, 0.55], true],
  [[-698.8, -685.5, 671.7, 24, 58.9], 'park', WHITE],
];

const within = (a: Rect, b: Rect): boolean => a[0] >= b[0] && a[1] <= b[1] && a[2] >= b[2] && a[3] <= b[3];

function raise(kit: Kit, { look, parts, cap, peak, walls = ALL }: Tower): void {
  const [first] = parts;
  const last = parts[parts.length - 1];
  if (first === undefined || last === undefined) return;
  const foot = first[2] > RIVER.far ? RIVER.y + 6 : cityY((first[0] + first[1]) / 2, first[2]);
  const host: Host = [(first[0] + first[1]) / 2, first[2], last[4]];
  const seed = kit.random();
  parts.forEach((part, k) => {
    const under = parts[k - 1];
    const stands = under !== undefined && within(spot(part), spot(under));
    const y = stands ? under[4] : foot;
    kit.box(spot(part), y, part[4] - y, look, walls + (stands ? 0 : GROUND), host, undefined, seed);
  });
  if (cap === null) return;
  const [x0, x1, z0, deep, top] = last;
  const [w, d] = [x1 - x0, deep];
  if (cap !== undefined) kit.box(spot(last), top, peak ?? 0.42 * Math.min(w, d), roofing(cap), 0, host, [0.42 * w, 0.42 * w, 0.42 * d, 0.42 * d]);
  else kit.box([x0 + 0.24 * w, x1 - 0.3 * w, z0 + 0.3 * d, z0 + 0.78 * d], top, Math.min(6.5, 0.3 * w), plain(dim(look.tint, 0.86)), 0, host);
}

/** A yard south of 82nd Street, east of Madison Avenue, and its great trees: where each stands and how high it is. */
const YARD: Rect = [-32, -8.6, 203, 250];
const YARD_TREES: readonly (readonly [x: number, z: number, high: number])[] = [[-27.5, 208, 17], [-25, 222, 15], [-28, 242, 18], [-15, 213, 12], [-14, 232, 14]];
/** And the trees that stand on the roof of the white tower at 71st Street, on both sides of its white bulkhead. */
const ROOF_TREES: readonly (readonly [x: number, y: number, z: number, high: number])[] = [[-901, 104.7, 675.5, 6], [-900.5, 104.7, 682, 7], [-904, 104.7, 686.5, 6.5], [-913.5, 104.7, 685.5, 7.5]];

/** Each house's silhouette toward the photograph's camera, and the level down to which it shows: less of one that stands behind several rows of others. */
const SILHOUETTES: readonly (readonly [x0: number, x1: number, z0: number, from: number])[] = [
  ...TOWERS.flatMap(({ parts, from }) => parts.map(([x0, x1, z0, , top]) => [x0, x1, z0, from ?? 0.6 * top] as const)),
  ...HOUSES.map(([[x0, x1, z0, , top]]) => [x0, x1, z0, (z0 > 400 ? 0.76 : 0.6) * top] as const),
];
/** That camera's place, solved from the museum's own corners ([A1]). */
export const EYE = { x: 112.5, y: 140.1, z: -321.2 } as const;
/** The level up to which a house on this ground leaves all of them in the camera's sight. */
export function clearance(rect: Rect): number {
  let most = Infinity;
  for (const tall of SILHOUETTES) {
    const away = tall[2] - EYE.z;
    const [near, far] = [(rect[2] - EYE.z) / away, (rect[3] - EYE.z) / away];
    if (far > 1.01) continue;
    const [a, b, drop] = [tall[0] - EYE.x, tall[1] - EYE.x, tall[3] - EYE.y];
    if (Math.min(rect[1], EYE.x + Math.max(b * near, b * far)) - Math.max(rect[0], EYE.x + Math.min(a * near, a * far)) < 3) continue;
    most = Math.min(most, EYE.y + drop * near, EYE.y + drop * far);
  }
  return most;
}

const GROUNDS: readonly Rect[] = [...TOWERS.flatMap(({ parts }) => parts.map(spot)), ...HOUSES.map(([part]) => spot(part)), ...PAST];
/** The ground two of them share. Asked for every plot of the city, so it takes no array apart. */
const shared = (p: Rect, q: Rect): number => {
  if (p[1] <= q[0] || q[1] <= p[0] || p[3] <= q[2] || q[3] <= p[2]) return 0;
  return (Math.min(p[1], q[1]) - Math.max(p[0], q[0])) * (Math.min(p[3], q[3]) - Math.max(p[2], q[2]));
};
/** Whether a house read from the photograph stands on some of this ground: only low ones go up round its foot. And whether it takes up most of it. */
export const read = (rect: Rect): boolean => GROUNDS.some((ground) => shared(rect, ground) > 20);
export const covered = (rect: Rect): boolean => shared(rect, YARD) > 0 || GROUNDS.some((ground) => shared(rect, ground) > 0.55 * (rect[1] - rect[0]) * (rect[3] - rect[2]));

/** What the photograph shows of the city between its left and right edge, past Lexington Avenue: no other tower rises there. */
export const framed = (x: number, z: number): boolean => x < 112 + 0.206 * (z + 321) && x > 112 - 1.656 * (z + 321);

export function seen(kit: Kit): void {
  for (const [x, z, high] of YARD_TREES) kit.bush(x, cityY(x, z), z, high, 0.3 * high, 0.9);
  for (const [x, y, z, high] of ROOF_TREES) kit.bush(x, y, z, high, 0.42 * high, 0.6);
  for (const tower of TOWERS) raise(kit, tower);
  for (const [part, facing, tint, modern] of HOUSES) {
    const rect = spot(part);
    const y = cityY((rect[0] + rect[1]) / 2, rect[2]);
    const plot = new Plot(kit, rect, y, facing);
    const floors = Math.round((part[4] - y - 5.9) / 3.15);
    if (modern) postwar(plot, floors, true, true, 1, { tint, top: part[4] });
    else prewar(plot, floors, true, true, 1, { tint, top: part[4] });
  }
}
