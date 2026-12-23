/**
 * The walls and the crown of the Arms and Armor Court (docs/research/interior-images.md #P7, #77, #78 and #105): a plaster skin on the long walls from the
 * paving to the cornice, the cornice round the whole room, the end walls over the balconies with their pilasters and flat arch, and the vault's plain
 * crown with its bands. The bays under the crown are ./armor-vault.ts.
 */
import { Matrix4 } from 'three';

import { AXIS_Z, BALCONY_FLOOR, BAYS, BAY, CORNICE_FOOT, CORNICE_TOP, COURT_X0, COURT_X1, CROWN, DOOR_HALF, DOOR_TOP, DOORS_X, END_NORTH, END_SOUTH, FLOOR, GROIN_TOP, middles, SPRING, UPPER_HALF, WALL_EAST, WALL_HALF, WALL_WEST } from './armor-dims.js';
import { penned } from './armor-arms.js';
import { section } from './armor-mesh.js';
import type { P2, P3, Pen } from './armor-mesh.js';
import { ORNAMENT } from './armor-relief.js';
import { arc, barrelSkin, divided, strip, wallSkin } from './armor-strip.js';
import { BAND_FOOT, dentil, DENTIL_PITCH, PLASTER } from './armor-vault.js';

const R = UPPER_HALF;

/** The main cornice, 1.3 m high and 0.58 m out: a carved bed, a plain frieze, dentils, egg and dart, and a plain corona under a cyma. */
const cornice = section([
  [0, 0], [0.05, 0], [0.05, 0.04], [0.11, 0.15], [0.13, 0.15], [0.13, 0.18], [0.09, 0.18], [0.09, 0.5], [0.16, 0.59], [0.16, 0.62], [0.14, 0.62], [0.14, 0.86],
  [0.31, 0.86], [0.4, 0.96], [0.5, 0.98], [0.5, 1.12], [0.52, 1.14], [0.54, 1.2], [0.58, 1.24], [0.58, 1.3], [-0.26, 1.3],
], { 2: ORNAMENT.leaves, 7: ORNAMENT.beads, 12: ORNAMENT.eggs }, false);
/** A wall's face between heights, with openings: `gaps` are [from, to, top of the opening] along it; `at` gives a point. */
function pierced(pen: Pen, a0: number, a1: number, y0: number, y1: number, gaps: readonly (readonly [number, number, number])[], at: (a: number, y: number) => P3): void {
  const panel = (a: number, b: number, low: number, high: number): void => {
    if (b - a > 1e-6 && high - low > 1e-6) pen.face([at(a, low), at(b, low), at(b, high), at(a, high)]);
  };
  let from = a0;
  for (const [a, b, top] of gaps) {
    panel(from, a, y0, y1);
    panel(a, b, top, y1);
    from = b;
  }
  panel(from, a1, y0, y1);
}

/** The side doors onto the balconies (the partitions' gaps, X 53.45..55.2 and 94.4..96.2), and the height of their heads. */
export const SIDE_DOORS = [[53.45, 55.2], [94.4, 96.2]] as const;
export const SIDE_DOOR_TOP = BALCONY_FLOOR + 2.75;

export function courtWalls(pen: Pen): void {
  pen.use(PLASTER);
  const inner: P2 = [COURT_X0 + 0.23, COURT_X1 - 0.22];
  for (const east of [false, true]) {
    // Seen from the court, x runs to the right on the west wall and to the left on the east one.
    const face = (gaps: readonly (readonly [number, number, number])[], a: number, b: number, y0: number, y1: number): void => {
      const z = east ? WALL_EAST : WALL_WEST;
      const turned = east ? gaps.map(([p, q, t]) => [-q, -p, t] as const).reverse() : gaps;
      pierced(pen, east ? -b : a, east ? -a : b, y0, y1, turned, (x, y) => [east ? -x : x, y, z]);
    };
    face(DOORS_X.map((x) => [x - DOOR_HALF, x + DOOR_HALF, DOOR_TOP] as const), inner[0], inner[1], FLOOR - 0.03, CORNICE_FOOT + 0.02);
    const [south, north] = SIDE_DOORS;
    face([[south[0], south[1], SIDE_DOOR_TOP]], END_SOUTH, inner[0], BALCONY_FLOOR, CORNICE_FOOT + 0.02);
    face([[north[0], north[1], SIDE_DOOR_TOP]], inner[1], END_NORTH, BALCONY_FLOOR, CORNICE_FOOT + 0.02);
  }
  // Seen from above, clockwise: the mouldings hang into the room.
  pen.run([[END_NORTH, WALL_WEST], [END_NORTH, WALL_EAST], [END_SOUTH, WALL_EAST], [END_SOUTH, WALL_WEST]], CORNICE_FOOT, cornice, true);
  const field = penned((own) => { own.twin(() => { halfField(own); }); });
  for (const north of [true, false]) endWall(pen, north, field);
  // The passage behind the south columns ends on Wing C's front of 1888, brick outside (../core/wings.ts): plaster hides it inside, 2 cm before its trim.
  pen.use(PLASTER);
  const [x, a, b] = [49.54, -95.9, -66.85];
  for (const [y0, y1] of [[FLOOR - 0.03, BALCONY_FLOOR - 0.45], [BALCONY_FLOOR, 14.52]] as const) {
    pen.face([[x, y0, b], [x, y0, a], [x, y1, a], [x, y1, b]]);
    pen.face([[49.4, y0, b], [x, y0, b], [x, y1, b], [49.4, y1, b]]);
  }
}

/** The flat arch on an end wall (#105): beads at both edges and a line of leaves along a plain band, four roses set in it. */
const flatArch = section([
  [1.08, 0], [1.08, 0.05], [1, 0.05], [1, 0.02], [0.72, 0.02], [0.72, 0.045], [0.66, 0.045], [0.64, 0.025], [0.5, 0.025], [0.3, 0.025], [0.12, 0.025], [0.1, 0.05], [0.03, 0.05], [0, 0],
], { 1: ORNAMENT.leaves, 5: ORNAMENT.beads, 8: ORNAMENT.scroll, 11: ORNAMENT.beads }, false);
const medallion = section([[0, 0.02], [0.05, 0.05], [0.09, 0.022], [0.19, 0.06], [0.24, 0.045], [0.26, 0.055], [0.3, 0.05], [0.31, 0]], {}, false).points.map(([d, y]): P2 => [d, -y]);
const ledge = section([[0.05, 0], [0.025, 0.022], [0, 0]], {}, false);
/** A blind arch's frame. */
const arched = section([[0.12, 0], [0.12, 0.035], [0.05, 0.035], [0.02, 0.012], [0, 0.012], [0, 0]], {}, false);

/** Half of an end wall's flat arch, its ledge and two of its roses, about the wall's axis; a stretch lies level across the axis, so that the halves meet. */
function halfField(pen: Pen): void {
  const wall = wallSkin(0, 0, '+z');
  const half = (r: number, steps: number): P2[] => {
    const step = Math.PI / (2 * steps + 1);
    return [...arc(0, SPRING, r, 0, steps * step, steps), [0, SPRING + r * Math.cos(step / 2)]];
  };
  pen.use(PLASTER);
  strip(pen, wall, half(5.5, 19), flatArch);
  strip(pen, wall, [[0, SPRING + 0.02], [5.2, SPRING + 0.02], ...half(5.2, 16)], ledge);
  const flower = penned((own) => { own.use(PLASTER).lathe(medallion, 10); });
  for (const angle of [0.06, Math.PI / 3]) {
    // The lathe's axis laid along the wall's normal, its foot toward the room.
    pen.join(flower, new Matrix4().makeRotationX(-Math.PI / 2).setPosition(5.9 * Math.cos(angle), SPRING + 5.9 * Math.sin(angle), 0));
  }
}

/** An end wall: the half-round field under the vault, its flat arch, and below the cornice four pilasters with blind arches between them (#78). */
function endWall(pen: Pen, north: boolean, field: Pen): void {
  const x = north ? END_NORTH : END_SOUTH;
  const s = north ? 1 : -1;
  const skin = wallSkin(x, AXIS_Z, north ? '-x' : '+x');
  // Out from the middle, up to the vault.
  pen.skin(40, 1, (i, j): P3 => {
    const angle = Math.PI * (1 - i / 40);
    return [x, j === 0 ? CORNICE_TOP - 0.05 : SPRING + R * Math.sin(angle), AXIS_Z + s * R * Math.cos(angle)];
  });
  pen.join(field, new Matrix4().makeRotationY(-s * Math.PI / 2).setPosition(x, 0, AXIS_Z));
  const foot = north ? BALCONY_FLOOR : LINTEL;
  pen.face([[x, foot, AXIS_Z - s * WALL_HALF], [x, foot, AXIS_Z + s * WALL_HALF], [x, CORNICE_FOOT + 0.02, AXIS_Z + s * WALL_HALF], [x, CORNICE_FOOT + 0.02, AXIS_Z - s * WALL_HALF]]);
  // The south wall is open below its beam, whose soffit runs back to the wall's thickness; its pilasters come down as piers.
  if (!north) pen.face([[x, LINTEL, AXIS_Z - WALL_HALF], [x, LINTEL, AXIS_Z + WALL_HALF], [x - 0.8, LINTEL, AXIS_Z + WALL_HALF], [x - 0.8, LINTEL, AXIS_Z - WALL_HALF]]);
  const depth = north ? 0.08 : 0.3;
  for (const z of PILASTERS_Z) {
    const box = (half: number, out: number, y0: number, y1: number): void => {
      const [a, b] = north ? [x - out, x] : [x, x + out];
      pen.box(a, y0, z - half, b, y1, z + half, north ? 'X' : '');
    };
    box(0.31, depth, BALCONY_FLOOR + 0.3, CORNICE_FOOT - 0.18);
    box(0.36, depth + 0.05, BALCONY_FLOOR, BALCONY_FLOOR + 0.22);
    box(0.335, depth + 0.025, BALCONY_FLOOR + 0.22, BALCONY_FLOOR + 0.3);
    box(0.335, depth + 0.025, CORNICE_FOOT - 0.18, CORNICE_FOOT - 0.12);
    box(0.36, depth + 0.05, CORNICE_FOOT - 0.12, CORNICE_FOOT + 0.02);
  }
  if (!north) return;
  for (const z of [-82.3, -76.5]) {
    const c = z - AXIS_Z;
    const y = 14.6;
    strip(pen, skin, [[c + 0.9, y - 1], ...arc(c, y, 0.9, 0, Math.PI, 14), [c - 0.9, y - 1]], arched);
    strip(pen, skin, [[c + 0.8, BALCONY_FLOOR], [c + 0.8, BALCONY_FLOOR + 2.6], [c - 0.8, BALCONY_FLOOR + 2.6], [c - 0.8, BALCONY_FLOOR]], arched);
  }
}
/** The south wall's lower edge over the way into the gallery behind it, under the roof's deck there. */
export const LINTEL = 14.3;
/** The pilasters beside the organ (#78: centres 4.2 and 1.6 m from the axis). */
const PILASTERS_Z: readonly number[] = [-83.6, -81, -77.8, -75.2];

/** The dentils of the end walls. */
export function endDentils(pen: Pen): void {
  pen.use(PLASTER);
  const count = Math.round((2 * WALL_HALF - 0.6) / DENTIL_PITCH);
  for (const [x, turn] of [[END_NORTH, -Math.PI / 2], [END_SOUTH, Math.PI / 2]] as const) {
    pen.at(new Matrix4().makeRotationY(turn).setPosition(x, 0, AXIS_Z));
    for (const a of middles(-WALL_HALF + 0.3, WALL_HALF - 0.3, count)) dentil(pen, a, 0);
  }
  pen.at(null);
}

/** A band along the crown, from its upper edge down (#P7): fillets, scales, a plain strip and a plaited roll. */
const TOP = (67.3 * Math.PI * R) / 180;
const BAND = TOP - BAND_FOOT;
const band = section([
  [BAND, 0], [BAND, 0.05], [BAND - 0.27, 0.05], [BAND - 0.27, 0.015], [BAND - 0.4, 0.015], [BAND - 0.4, 0.04], [BAND - 0.86, 0.04], [BAND - 0.86, 0.015],
  [0.16, 0.015], [0.16, 0.045], [0.09, 0.045], [0.09, 0.015], [0.05, 0.015], [0.05, 0.035], [0, 0.035], [0, 0],
], { 1: ORNAMENT.guilloche, 5: ORNAMENT.scales, 9: ORNAMENT.beads }, false);
const cross = section([[0.09, 0], [0.09, 0.03], [0.02, 0.03], [0, 0]], { 1: ORNAMENT.beads }, false);
/** The barrel's edge at an end wall, over the outer halves of the last panels. */
const endRib = section([[0.5, 0], [0.5, 0.05], [0.43, 0.05], [0.41, 0.03], [0.06, 0.03], [0.04, 0.05], [-0.04, 0.05], [-0.04, 0]], { 1: ORNAMENT.beads }, false);
const rose = section([[0, -0.16], [0.05, -0.16], [0.09, -0.11], [0.2, -0.09], [0.3, -0.05], [0.34, -0.07], [0.42, -0.05], [0.46, 0]], {}, false).points;

export function crown(pen: Pen, roses: readonly number[]): void {
  pen.use(PLASTER);
  const skin = barrelSkin(R, SPRING);
  const steps = 16;
  pen.skin(1, steps, (i, j): P3 => {
    const angle = GROIN_TOP + ((Math.PI - 2 * GROIN_TOP) * j) / steps;
    return [i === 0 ? END_SOUTH - 0.1 : END_NORTH + 0.02, SPRING + R * Math.sin(angle), AXIS_Z - R * Math.cos(angle)];
  });
  const first = (BAYS[0] ?? 0) - BAY / 2, last = (BAYS[BAYS.length - 1] ?? 0) + BAY / 2;
  for (const east of [false, true]) {
    // Each side as its viewer sees it: x runs to the right on the west, to the left on the east.
    pen.at(new Matrix4().makeRotationY(east ? Math.PI : 0).setPosition(0, 0, AXIS_Z + (east ? R : -R)));
    const along = (x: number): number => (east ? -x : x);
    const [a, b] = east ? [-END_NORTH, -END_SOUTH] : [END_SOUTH, END_NORTH];
    strip(pen, skin, [[a, TOP], [b, TOP]], band);
    for (let k = 1; k < BAYS.length; k += 1) {
      for (const d of [-0.35, 0.35]) strip(pen, skin, divided([[along(first + BAY * k) + d, TOP], [along(first + BAY * k) + d, (Math.PI * R) / 2]], 0.4), cross);
    }
    // The barrel beyond the last bay, and the plain rib that ends it at each wall.
    const [p, q] = east ? [-END_NORTH - 0.02, -last] : [last, END_NORTH + 0.02];
    pen.skin(1, 12, (i, j): P3 => {
      const angle = (GROIN_TOP * j) / 12;
      return [i === 0 ? p : q, SPRING + R * Math.sin(angle), R - R * Math.cos(angle)];
    });
    const upTo = BAND_FOOT;
    strip(pen, skin, divided([[b, 0], [b, upTo]], 0.5).map(([x, y]): P2 => [x - 0.5, y]), endRib);
    strip(pen, skin, divided([[a, upTo], [a, 0]], 0.5).map(([x, y]): P2 => [x + 0.5, y]), endRib);
  }
  for (const x of roses) {
    pen.at(new Matrix4().setPosition(x, CROWN, AXIS_Z));
    pen.lathe(rose, 14);
  }
  pen.at(null);
}
