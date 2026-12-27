/**
 * The polished floors of galleries 300 to 304, their tops at `FLOOR` (./stuff.ts). Gallery 304's is laid in large panels of black and white-veined
 * marble triangles between bands of red slate and black marble (docs/research/interior-images.md #183; "black and white marble and red slate", The Met's
 * 2008 press release); the Byzantine galleries' is a golden-buff terrazzo with rose-brown borders and paler squares (#180). The panels' sizes are read on
 * #183; how they meet the walls, and the terrazzo's borders away from the apse, are estimates.
 */
import type { P2, Pen } from './pen.js';
import { INNER_EAST_Z } from '../core/layout.js';
import { BACK_Z, CRYPT, HALL_WEST_WALL_Z, STAIR_OUTER_X } from '../hunt/dims.js';
import { APSE, CLEAR, eastCorridor } from './building.js';
import { ROOM } from './gallery-304.js';
import { FLOOR, stuff } from './tones.js';

const BLACK = stuff('#1b1b1e', 0.13, 'marble');
const WHITE = stuff('#dcd8cf', 0.13, 'marble');
const SLATE = stuff('#74332a', 0.3, 'plaster');
const BUFF = stuff('#bfa780', 0.3, 'terrazzo');
const RUSSET = stuff('#8a4d36', 0.3, 'terrazzo');
const PALE = stuff('#cdb689', 0.3, 'terrazzo');

/** A flat piece of floor, its corners in plan in either order. */
function lay(pen: Pen, points: readonly P2[]): void {
  let area = 0;
  points.forEach((a, k) => { const b = points[(k + 1) % points.length] ?? a; area += a[1] * b[0] - a[0] * b[1]; });
  const way = area > 0 ? points : [...points].reverse();
  pen.face(way.map(([x, z]) => [x, FLOOR, z] as const));
}
const plate = (pen: Pen, x0: number, z0: number, x1: number, z1: number): void => { lay(pen, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); };

/** Where a panel's lines run across it and along it: a black heart, white and black triangles round it. */
function panel(pen: Pen, x0: number, z0: number, x1: number, z1: number): void {
  const [w, d] = [(x1 - x0) * 0.32, (z1 - z0) * 0.26];
  const [a, b, c, e] = [x0 + w, x1 - w, z0 + d, z1 - d];
  pen.use(BLACK);
  plate(pen, a, c, b, e);
  for (const [px, qx] of [[x0, a], [x1, b]] as const) {
    pen.use(WHITE);
    lay(pen, [[px, z0], [qx, c], [px, (z0 + z1) / 2]]);
    lay(pen, [[px, z1], [qx, e], [px, (z0 + z1) / 2]]);
    pen.use(BLACK);
    lay(pen, [[qx, c], [qx, e], [px, (z0 + z1) / 2]]);
  }
  for (const [pz, qz] of [[z0, c], [z1, e]] as const) {
    const m = (x0 + x1) / 2;
    pen.use(WHITE);
    lay(pen, [[x0, pz], [m, pz], [a, qz]]);
    lay(pen, [[x1, pz], [m, pz], [b, qz]]);
    pen.use(BLACK);
    lay(pen, [[a, qz], [m, pz], [b, qz]]);
  }
}

/** Gallery 304 (#183): three files of panels, the middle one on the axis, between bands of slate. */
function marbles(pen: Pen): void {
  const files = [[-8.2, -3.05], [-2.15, 2.15], [3.05, 8.16]] as const;
  const rows = 4;
  const [z0, z1] = [ROOM.west + 0.35, ROOM.east - 0.35];
  const gap = 0.52;
  const deep = (z1 - z0 - gap * (rows - 1)) / rows;
  const at = (k: number): number => z0 + k * (deep + gap);
  for (const [a, b] of files) for (let k = 0; k < rows; k += 1) panel(pen, a, at(k), b, at(k) + deep);
  // Between them: a line of slate either side of a black band, across the room and along it.
  const [south, north] = [ROOM.south + 0.05, ROOM.north - 0.05];
  const line = 0.13;
  const across = [-8.2, -3.05, -2.15, 2.15, 3.05, 8.16];
  pen.use(SLATE);
  for (let k = 0; k + 1 < rows; k += 1) {
    const z = at(k) + deep;
    plate(pen, south, z, north, z + line);
    plate(pen, south, z + gap - line, north, z + gap);
  }
  pen.use(BLACK);
  for (let k = 0; k + 1 < rows; k += 1) plate(pen, south, at(k) + deep + line, north, at(k + 1) - line);
  for (let k = 0; k < rows; k += 1) {
    const [a, b] = [at(k), at(k) + deep];
    for (const [p, q] of [[across[1], across[2]], [across[3], across[4]]] as const) {
      if (p === undefined || q === undefined) continue;
      pen.use(SLATE);
      plate(pen, p, a, p + line, b);
      plate(pen, q - line, a, q, b);
      pen.use(BLACK);
      plate(pen, p + line, a, q - line, b);
    }
    pen.use(SLATE);
    plate(pen, south, a, across[0] ?? 0, b);
    plate(pen, across[5] ?? 0, a, north, b);
  }
  pen.use(BLACK);
  plate(pen, south, WEST, north, z0);
  plate(pen, south, z1, north, INNER_EAST_Z);
  // The alcove, the arms and what lies behind the partitions are plain.
  plate(pen, north, WEST, 13.6, ROOM.alcove);
  plate(pen, north, -70.1, 13.6, INNER_EAST_Z);
  pen.use(SLATE);
  plate(pen, -13.6, -70.1, south, INNER_EAST_Z);
  plate(pen, -13.6, WEST, south, -77);
}
const WEST = -82.22;

/** The Byzantine galleries (#180): each long room in a border, the bay before the apse with paler squares at its corners. */
function terrazzo(pen: Pen): void {
  const [west, east] = [BACK_Z, HALL_WEST_WALL_Z];
  const [out, inn] = [9.55, STAIR_OUTER_X];
  const wide = 0.42;
  // A continuous floor below the staircase, flush through each arched opening.
  pen.use(BUFF);
  plate(pen, -CRYPT.x, CRYPT.west, CRYPT.x, CRYPT.east);
  pen.use(RUSSET);
  plate(pen, -inn, CRYPT.z - CRYPT.south, -CRYPT.x, CRYPT.z + CRYPT.south);
  plate(pen, CRYPT.x, CRYPT.z - CRYPT.north, inn, CRYPT.z + CRYPT.north);
  for (const s of [-1, 1]) {
    const x = (v: number): number => s * v;
    pen.use(RUSSET);
    plate(pen, x(out), west, x(out - 0.22 - wide), east);
    plate(pen, x(inn + 0.16 + wide), -60, x(inn), east);
    pen.use(BUFF);
    const [a, b] = [inn + 0.16 + wide, out - 0.22 - wide];
    plate(pen, x(a), west, x(b), east);
    plate(pen, x(3.74), -65.85, x(a), -61.85);
    pen.use(RUSSET);
    plate(pen, x(3.74), west, x(a), -65.85);
    plate(pen, x(3.74), -61.85, x(a), -60);
  }
  pen.use(RUSSET);
  const band = APSE.chord - 0.5;
  plate(pen, -3.74, west, 3.74, west + 0.55);
  plate(pen, -3.74, band, 3.74, CRYPT.west);
  pen.use(PALE);
  for (const s of [-1, 1]) for (const z of [west + 0.55, band - 1.1]) plate(pen, s * 3.74, z, s * 2.64, z + 1.1);
  pen.use(BUFF);
  plate(pen, -2.64, west + 0.55, 2.64, band);
  for (const s of [-1, 1]) plate(pen, s * 2.64, west + 1.65, s * 3.74, band - 1.1);
  // Through the 1880 front.
  for (const [p, q] of [[-CLEAR / 2, CLEAR / 2], eastCorridor(-1), eastCorridor(1), [12 - CLEAR / 2, 12 + CLEAR / 2], [-12 - CLEAR / 2, -12 + CLEAR / 2]] as const) plate(pen, p, INNER_EAST_Z, q, west);
}

export function polishedFloors(pen: Pen): void {
  pen.at(null);
  marbles(pen);
  terrazzo(pen);
}
