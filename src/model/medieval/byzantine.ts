/**
 * Galleries 300, 301 and 303, for Byzantine art, round the foot of the Grand Staircase (docs/research/interior-images.md #180, #181 and #182; docs/research/
 * interior.md, The medieval galleries). The long rooms either side are plastered cream: the outer wall, once the building's outside, keeps the double steps
 * of its old round-headed windows as niches, and the stair's wall has shallow ones opposite, one of them round the brick doorway of the crypt. Between the
 * rooms, against the 1880 front, stands a vaulted bay on limestone piers with a moulded cap, and east of it an apse behind a wooden screen.
 * Estimates: the niches' places and heights (the 2000 press release says there are double-stepped ones, not where), and the vault's rise. The apse stands
 * 4.9 m west of the floor map's, before the solid body of the stair, and is 1.2 m deep where the map's is 2.3: that body fills the crypt and the apse.
 */
import { Matrix4 } from '../collection/armour/vec.js';
import { BACK_Z, GALLERY_OUTER_X, HALL_WEST_WALL_Z, MAIN, PARTITION_T, SECOND, STAIR_OUTER_X } from '../hunt/dims.js';
import { HALL_DOOR, LOW_ARCH } from '../hunt/stair-dims.js';
import { tone } from './pen.js';
import type { P2, P3, Pen, Tone } from './pen.js';
import { DOOR_HEAD, eastCorridor, SIDE_DOORS } from './building.js';
import { arched, band, BRICK, casing, CASE_CREAM, CORNICE, CREAM, DARK_WOOD, DRESSED, field, LIMESTONE, LINING, LIT, PIER_CAP, PIER_FOOT, reveal, square, strip, wallAt, WHITE } from './fabric.js';
import { LANTERN_Y, LANTERNS } from './lamps.js';
import { FLOOR, stuff } from './tones.js';
import { boss, hoop, plate } from './work-parts.js';
import { DECK } from './works.js';

/** The ceiling's underside over the finished floor, a hair under the slab. */
export const HIGH = 6.35;
const HEAD = MAIN + DOOR_HEAD - FLOOR;
/** The outer wall's plaster: its face over the partition's, and the step within a niche. */
const COAT = 0.22;
const STEP = 0.11;
const OUTER = GALLERY_OUTER_X - PARTITION_T / 2;
const NICHES = [43.9, 48.5, 53.1, 57.7] as const;
const NICHE = { half: 1.45, inner: 1.16, foot: 0.46, spring: 2.95 } as const;
const STRIPS = [41.6, 46.2, 50.8, 55.4, 60] as const;
/** The stair's side: its coat, and where the piers of gallery 303 begin, west of the stair's body. */
const THIN = 0.16;
const STAIR_BACK = -59.74;
const [WEST, EAST] = [BACK_Z + 0.11, HALL_WEST_WALL_Z - 0.02] as const;
/** The crypt's doorway, on the map's (Z −51.22 to −49.45), closed: the room behind it is the stair's body in the model. */
const CRYPT = { z: -50.335, half: 0.885, spring: 1.75 } as const;
const BLIND = [-54.935, -45.735, -41.1] as const;

/** Gallery 303: its inner faces, the passages to 300 and 301 (the map's, Z −65.85 to −61.85), the piers' cap, the vault, the apse and the screen. */
export const BAY = { x: 3.74, chord: -61, cap: 3.1, spring: 3.45, rise: 2.7 } as const;
const PASSAGE = { z: -63.85, half: 2 } as const;
const MID = (BAY.chord + WEST) / 2;
const LONG = (BAY.chord - WEST) / 2;
const APSE = { half: 2.57, rise: 2.35, deep: 1.22 } as const;
const AXIS = 1.292;

/** A wall of the bay over the piers' cap, `half` wide about `mid`, up to the vault and round an arch's head. */
const lunette = (mid: number, half: number, way: readonly P2[]): P2[] => [...way.slice(1, -1), ...arched(mid, half, BAY.cap, BAY.spring, BAY.rise, 16).reverse()];

/** A patch whose front looks along `toward`. */
export function facing(pen: Pen, nu: number, nv: number, at: (i: number, j: number) => P3, toward: P3): void {
  const [i, j] = [Math.max(0, Math.floor(nu / 2) - 1), Math.max(0, Math.floor(nv / 2) - 1)];
  const [o, a, b] = [at(i, j), at(i + 1, j), at(i, j + 1)];
  const [ux, uy, uz, vx, vy, vz] = [a[0] - o[0], a[1] - o[1], a[2] - o[2], b[0] - o[0], b[1] - o[1], b[2] - o[2]];
  const dot = (uy * vz - uz * vy) * toward[0] + (uz * vx - ux * vz) * toward[1] + (ux * vy - uy * vx) * toward[2];
  pen.skin(nu, nv, at, dot < 0);
}

/** A niche in two steps, its back on the partition. */
function niche(pen: Pen, x: number): void {
  const { half, inner, foot, spring } = NICHE;
  const [wide, narrow] = [arched(x, half, foot, spring), arched(x, inner, foot, spring)];
  reveal(pen, wide, STEP, COAT);
  band(pen, narrow, wide, STEP);
  reveal(pen, narrow, 0.004, STEP);
  pen.board([...narrow].reverse(), 0.004, 0.004, 'f');
  pen.use(DRESSED).face([[x - half, foot, COAT], [x + half, foot, COAT], [x + half, foot, 0.004], [x - half, foot, 0.004]]);
  strip(pen, x - half - 0.06, foot - 0.09, x + half + 0.06, foot, COAT, COAT + 0.05);
  pen.use(CREAM);
}

function outerWall(pen: Pen): void {
  pen.at(wallAt(-OUTER, 0, 'north')).use(CREAM);
  const doors = SIDE_DOORS.map(([a, b]) => [-b, -a] as const).sort((a, b) => a[0] - b[0]);
  const [from, to] = [-EAST, -WEST];
  field(pen, from, 0, to, HIGH, COAT, doors.map(([a, b]) => square(a, b, 0, HEAD)), NICHES.map((x) => arched(x, NICHE.half, NICHE.foot, NICHE.spring)));
  for (const x of NICHES) niche(pen, x);
  for (const x of STRIPS) {
    strip(pen, x - 0.25, 0.3, x + 0.25, HIGH - 0.4, COAT, COAT + 0.07, 'zyY');
    strip(pen, x - 0.28, 0, x + 0.28, 0.3, COAT, COAT + 0.1);
  }
  pen.use(DRESSED);
  for (const [a, b] of doors) casing(pen, a, b, HEAD, 0.14, COAT, 0.035, 0);
  const stops = [from, ...doors.flatMap(([a, b]) => [a - 0.14, b + 0.14]), to];
  for (let k = 0; k + 1 < stops.length; k += 2) pen.run([[stops[k] ?? 0, COAT], [stops[k + 1] ?? 0, COAT]], 0, PIER_FOOT);
  pen.use(WHITE).run([[from, COAT], [to, COAT]], HIGH, CORNICE);
}

/** The stair's wall as the galleries see it. */
function stairWall(pen: Pen): void {
  pen.at(wallAt(-STAIR_OUTER_X, 0, 'south')).use(CREAM);
  const from = STAIR_BACK + 0.14;
  const low = arched(LOW_ARCH.z, LOW_ARCH.half, 0, SECOND + LOW_ARCH.spring - FLOOR);
  const wide = arched(LOW_ARCH.z, LOW_ARCH.half + 0.3, 0, SECOND + LOW_ARCH.spring - FLOOR);
  const [half, spring] = [NICHE.half, NICHE.spring];
  field(pen, from, 0, EAST, HIGH, THIN, [arched(CRYPT.z, half, 0, spring), low], BLIND.map((x) => arched(x, half, NICHE.foot, spring)));
  for (const x of BLIND) {
    const way = arched(x, half, NICHE.foot, spring);
    reveal(pen, way, 0.06, THIN);
    pen.board([...way].reverse(), 0.06, 0.06, 'f');
    pen.face([[x - half, NICHE.foot, THIN], [x + half, NICHE.foot, THIN], [x + half, NICHE.foot, 0.06], [x - half, NICHE.foot, 0.06]]);
  }
  pen.use(DRESSED);
  band(pen, low, wide, THIN + 0.03);
  reveal(pen, low, 0, THIN + 0.03);
  // The crypt's way in: bare brick in the arch, a ring of it round two dark leaves.
  const [door, ring, arch] = [arched(CRYPT.z, CRYPT.half, 0, CRYPT.spring), arched(CRYPT.z, CRYPT.half + 0.24, 0, CRYPT.spring), arched(CRYPT.z, half, 0, spring)];
  reveal(pen, arch, 0.05, THIN);
  pen.use(BRICK);
  field(pen, CRYPT.z - half, 0, CRYPT.z + half, spring, 0.05, [ring]);
  pen.board([...arch.slice(1, -1)].reverse(), 0.05, 0.05, 'f');
  band(pen, door, ring, 0.09);
  reveal(pen, ring, 0.05, 0.09);
  reveal(pen, door, 0.012, 0.09);
  pen.use(DARK_WOOD).board([...door].reverse(), 0.012, 0.012, 'f');
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.16, 0.8], [0.92, 1.72]] as const) strip(pen, Math.min(CRYPT.z + s * 0.1, CRYPT.z + s * 0.78), y0, Math.max(CRYPT.z + s * 0.1, CRYPT.z + s * 0.78), y1, 0.012, 0.03);
  pen.use(stuff('#9a7a3e', 0.35, 'plaster')).box(CRYPT.z - 0.07, 1.0, 0.012, CRYPT.z - 0.045, 1.24, 0.07, 'z');
  pen.use(DRESSED);
  const stops = [from, CRYPT.z - half, CRYPT.z + half, LOW_ARCH.z - LOW_ARCH.half - 0.3, LOW_ARCH.z + LOW_ARCH.half + 0.3, EAST];
  for (let k = 0; k < stops.length; k += 2) pen.run([[stops[k] ?? 0, THIN], [stops[k + 1] ?? 0, THIN]], 0, PIER_FOOT);
  pen.use(WHITE).run([[WEST, THIN], [EAST, THIN]], HIGH, CORNICE);
}

/** Gallery 303's side: two piers, the arch between them toward gallery 300, and the wall over it on both faces. */
function piers(pen: Pen): void {
  const [out, inn] = [-(STAIR_OUTER_X + THIN), -BAY.x];
  const [z0, z1] = [PASSAGE.z - PASSAGE.half, PASSAGE.z + PASSAGE.half];
  const thick = inn - out;
  // Toward gallery 300, from the 1880 front to the stair's body.
  pen.at(wallAt(out, 0, 'south')).use(LIMESTONE);
  field(pen, WEST, 0, z0, BAY.cap, 0);
  field(pen, z1, 0, STAIR_BACK + 0.14, BAY.cap, 0);
  pen.use(CREAM);
  const head = arched(PASSAGE.z, PASSAGE.half, BAY.cap, BAY.cap).slice(1, -1);
  field(pen, WEST, BAY.cap, STAIR_BACK + 0.14, HIGH, 0, [head]);
  pen.use(DRESSED);
  reveal(pen, head, -thick, 0);
  pen.use(LIMESTONE);
  pen.face([[z0, 0, 0], [z0, 0, -thick], [z0, BAY.cap, -thick], [z0, BAY.cap, 0]]);
  pen.face([[z1, 0, -thick], [z1, 0, 0], [z1, BAY.cap, 0], [z1, BAY.cap, -thick]]);
  // Toward the bay, up to the vault.
  pen.at(wallAt(inn, 0, 'north'));
  field(pen, -BAY.chord, 0, -z1, BAY.cap, 0);
  field(pen, -z0, 0, -WEST, BAY.cap, 0);
  pen.use(CREAM);
  pen.board(lunette(-MID, LONG, arched(-PASSAGE.z, PASSAGE.half, BAY.cap, BAY.cap)), 0, 0, 'f');
  // Their foot and their cap run round them.
  pen.at(null);
  const ways: readonly (readonly P2[])[] = [
    [[inn, BAY.chord], [inn, z1], [out, z1], [out, STAIR_BACK + 0.12]],
    [[out, WEST], [out, z0], [inn, z0], [inn, WEST]],
  ];
  pen.use(DRESSED);
  for (const way of ways) {
    pen.run(way, FLOOR, PIER_FOOT);
    pen.run(way, FLOOR + BAY.cap, PIER_CAP);
  }
}

/** The passages through the 1880 front beside the bay: their middle, half their width, and the height at which their round heads spring. */
const [C0, C1] = eastCorridor(-1);
const SIDE = { mid: (C0 + C1) / 2, half: (C1 - C0) / 2 - 0.008, spring: 3.1, door: 2.3 } as const;
/** The long rooms' end wall: plaster over the 1880 front, with a doorway lower than the passage behind it, which is lined to gallery 304. */
function frontWall(pen: Pen): void {
  pen.at(wallAt(0, BACK_Z, 'east')).use(CREAM);
  const { mid, half, spring, door } = SIDE;
  const z = WEST - BACK_Z;
  const [x0, x1] = [-(OUTER - COAT), -(STAIR_OUTER_X + THIN)];
  const way = square(mid - half, mid + half, 0, door);
  field(pen, x0, 0, x1, HIGH, z, [way]);
  reveal(pen, way, 0.02, z);
  // Its back, and the passage's sides and head.
  pen.board([...arched(mid, half, door, spring)].reverse(), 0.02, 0.02, 'b');
  reveal(pen, arched(mid, half, 0, spring), -1.055, 0.02);
  pen.use(DRESSED);
  for (const [a, b] of [[x0, mid - half - 0.5], [mid + half + 0.5, x1]] as const) pen.run([[a, z], [b, z]], 0, PIER_FOOT);
  pen.use(WHITE).run([[x0, z], [x1, z]], HIGH, CORNICE);
}
/** The long rooms' other end, toward the Great Hall: plaster beside and over the door that leads there (../hunt/stair-bay.ts), close by the stair's wall. */
function hallWall(pen: Pen): void {
  pen.at(wallAt(0, HALL_WEST_WALL_Z, 'west')).use(CREAM);
  const [coat, wide, proud] = [0.04, 0.16, 0.035];
  const [x0, x1] = [STAIR_OUTER_X + THIN, OUTER - COAT];
  const [a, b, head] = [HALL_DOOR.x - HALL_DOOR.half, HALL_DOOR.x + HALL_DOOR.half, SECOND + HALL_DOOR.low - FLOOR];
  field(pen, b + wide, 0, x1, HIGH, coat);
  field(pen, x0, head + wide, b + wide, HIGH, coat);
  strip(pen, x0, 0, a, head, 0, coat);
  pen.use(DRESSED);
  strip(pen, b, 0, b + wide, head, 0, coat + proud, 'zyY');
  strip(pen, x0, head, b + wide, head + wide, 0, coat + proud);
  pen.run([[b + wide, coat], [x1, coat]], 0, PIER_FOOT);
  pen.use(WHITE).run([[x0, coat], [x1, coat]], HIGH, CORNICE);
}
/** Gallery 301's doorway has a plain stone casing where gallery 300's has the marble one from San Gemini (./work-stone.ts). */
function plainDoorway(pen: Pen): void {
  const z = WEST - BACK_Z;
  pen.at(wallAt(0, BACK_Z, 'east')).use(DRESSED);
  casing(pen, -SIDE.mid - SIDE.half, -SIDE.mid + SIDE.half, SIDE.door, 0.3, z, 0.06, z - 0.05);
  strip(pen, -SIDE.mid - SIDE.half - 0.36, SIDE.door + 0.3, -SIDE.mid + SIDE.half + 0.36, SIDE.door + 0.38, z, z + 0.12);
}

/** The middle of the same wall, under the vault. */
function axisWall(pen: Pen): void {
  pen.at(wallAt(0, BACK_Z, 'east')).use(LIMESTONE);
  const z = WEST - BACK_Z;
  const way = arched(0, AXIS, 0, BAY.cap);
  for (const s of [-1, 1]) field(pen, s > 0 ? AXIS : -BAY.x, 0, s > 0 ? BAY.x : -AXIS, BAY.cap, z);
  reveal(pen, way, -1.055, z);
  pen.use(CREAM).board(lunette(0, BAY.x, way), z, z, 'f');
  pen.use(DRESSED);
  for (const [a, b] of [[-BAY.x, -AXIS], [AXIS, BAY.x]] as const) {
    pen.run([[a, z], [b, z]], 0, PIER_FOOT);
    pen.run([[a, z], [b, z]], BAY.cap, PIER_CAP);
  }
}

/** The cross vault: over each pair of walls a barrel as wide as they are apart, the higher of the two shown. */
function vault(pen: Pen): void {
  pen.at(null).use(CREAM);
  const steps = 14;
  const over = (t: number): number => FLOOR + BAY.spring + BAY.rise * Math.sqrt(Math.max(0, 1 - t * t));
  const t = (i: number): number => -Math.cos((Math.PI * i) / steps);
  for (const s of [-1, 1]) {
    facing(pen, steps, 1, (i, j) => { const u = t(i); return [s * BAY.x * (j === 0 ? 1 : Math.abs(u)), over(u), MID + LONG * u]; }, [0, -1, 0]);
    facing(pen, steps, 1, (i, j) => { const u = t(i); return [BAY.x * u, over(u), MID + s * LONG * (j === 0 ? 1 : Math.abs(u))]; }, [0, -1, 0]);
  }
}

const RADIUS = (APSE.half ** 2 + APSE.deep ** 2) / (2 * APSE.deep);
const HEART = BAY.chord + APSE.deep - RADIUS;
const onApse = (a: number, r = RADIUS): P2 => [r * Math.sin(a), HEART + r * Math.cos(a)];

/** What hangs and stands in that case, small and far off: icons, leaves in white mounts, a board of seals, crosses, and open books on the deck. */
function smallThings(pen: Pen): void {
  const hung = (a: number, y: number, draw: () => void, r = RADIUS - 0.112): void => { const [x, z] = onApse(a, r); pen.with(new Matrix4().makeRotationY(Math.PI + a).setPosition(x, FLOOR + y, z), draw); };
  const mount = (w: number, h: number, outer: Tone, inner: Tone, share: number): void => {
    pen.use(outer); plate(pen, -w / 2, -h / 2, w / 2, h / 2, 0);
    pen.use(inner); plate(pen, (-share * w) / 2, (-share * h) / 2, (share * w) / 2, (share * h) / 2, 0.002);
  };
  const [white, dark, gilt, red, blue] = [stuff('#f2ead8', 0.8, 'plaster'), stuff('#4a3a2a', 0.6, 'plaster'), stuff('#b88a3c', 0.4, 'plaster'), stuff('#9a3a2c', 0.6, 'plaster'), stuff('#35557a', 0.6, 'plaster')];
  for (let k = 0; k < 4; k += 1) hung(-0.105 + 0.07 * k, 1.7, () => { mount(0.12, 0.15, dark, k % 2 === 0 ? gilt : red, 0.76); });
  for (const [a, y, tone] of [[-0.38, 1.68, red], [0.22, 1.72, blue], [0.45, 1.66, dark]] as const) hung(a, y, () => { mount(0.2, 0.26, white, tone, 0.55); });
  hung(-0.24, 1.66, () => { mount(0.17, 0.3, stuff('#c2a57a', 0.8, 'plaster'), stuff('#c2a57a', 0.8, 'plaster'), 0.5); pen.use(dark); for (let k = 0; k < 8; k += 1) boss(pen, k % 2 === 0 ? -0.04 : 0.04, -0.1 + 0.066 * Math.floor(k / 2), 0.003, 0.02, 0.022, 0.008, 6); });
  for (const a of [-0.52, 0.34, 0.55]) hung(a, 1.64, () => { pen.use(gilt); plate(pen, -0.013, -0.11, 0.013, 0.1, 0.004); plate(pen, -0.06, 0.02, 0.06, 0.045, 0.005); });
  for (const [a, w] of [[-0.45, 0.13], [-0.17, 0.12], [0.02, 0.2], [0.29, 0.13], [0.5, 0.12]] as const) hung(a, 1.0, () => {
    // An open book: two pages that rise to its spine, seen from before it.
    for (const s of [-1, 1]) { pen.use(s < 0 && w > 0.15 ? gilt : white); const leafs: P3[] = [[0, 0.03, 0.02], [s * w, 0.075, 0.03], [s * w, 0.075 + 0.8 * w, -0.04 - 0.5 * w], [0, 0.03 + 0.8 * w, -0.05 - 0.5 * w]]; pen.face(s > 0 ? leafs : leafs.reverse()); }
    pen.use(dark).box(-0.6 * w, 0, -0.05, 0.6 * w, 0.03, 0.02, 'y');
  }, RADIUS - 0.24);
}

/** The apse's own wall, its half dome, and the lit case that follows its curve (#180). */
function apse(pen: Pen): void {
  pen.at(wallAt(0, BAY.chord, 'west')).use(LIMESTONE);
  for (const s of [-1, 1]) field(pen, s > 0 ? APSE.half : -BAY.x, 0, s > 0 ? BAY.x : -APSE.half, BAY.cap, 0);
  const way = [[-APSE.half, 0] as const, ...arched(0, APSE.half, BAY.cap, BAY.cap, APSE.rise), [APSE.half, 0] as const];
  pen.use(CREAM).board(lunette(0, BAY.x, way), 0, 0, 'f');
  pen.use(DRESSED);
  for (const [a, b] of [[-BAY.x, -APSE.half], [APSE.half, BAY.x]] as const) {
    pen.run([[a, 0], [b, 0]], 0, PIER_FOOT);
    pen.run([[a, 0], [b, 0]], BAY.cap, PIER_CAP);
  }
  pen.at(null).use(CREAM);
  // As many strips, at the same places, as the arch before it has corners.
  const steps = 14;
  const a = (i: number): number => Math.asin((-APSE.half * Math.cos((Math.PI * i) / steps)) / RADIUS);
  facing(pen, steps, 1, (i, j) => { const [x, z] = onApse(a(i)); return [x, FLOOR + j * BAY.cap, z]; }, [0, 0, -1]);
  facing(pen, steps, 5, (i, j) => {
    const [x, z] = onApse(a(i));
    const [up, lean] = [Math.sin((Math.PI * j) / 10), 1 - Math.cos((Math.PI * j) / 10)];
    return [x, FLOOR + BAY.cap + APSE.rise * Math.sqrt(Math.max(0, 1 - (x / APSE.half) ** 2)) * up, z + (BAY.chord - z) * lean];
  }, [0, -0.3, -1]);
  // The case: a cabinet below, a lit back behind the glass, a deep head.
  const [front, reach] = [RADIUS - 0.52, 0.62];
  const b = (i: number): number => reach * (-1 + (2 * i) / 10);
  const ring = (r0: number, y0: number, r1: number, y1: number, toward: P3): void => { facing(pen, 10, 1, (i, j) => { const [x, z] = onApse(b(i), j === 0 ? r0 : r1); return [x, FLOOR + (j === 0 ? y0 : y1), z]; }, toward); };
  pen.use(CASE_CREAM);
  ring(front, 0, front, 0.92, [0, 0, -1]);
  ring(front - 0.04, 0.92, front - 0.04, 1.0, [0, 0, -1]);
  ring(front - 0.04, 1.0, front, 1.0, [0, 1, 0]);
  ring(front - 0.02, 1.98, front - 0.02, 2.3, [0, 0, -1]);
  ring(front - 0.02, 1.98, front + 0.06, 1.98, [0, -1, 0]);
  pen.use(LINING);
  ring(front - 0.02, 2.3, RADIUS, 2.3, [0, 1, 0]);
  pen.use(LIT('#ffb562', 0.036));
  ring(RADIUS - 0.1, 1.0, RADIUS - 0.1, 1.98, [0, 0, -1]);
  pen.use(LIT('#ffc878', 0.036));
  ring(front, 1.0, RADIUS - 0.1, 1.0, [0, 1, 0]);
  pen.use(CASE_CREAM);
  for (const i of [0, 2, 5, 8, 10]) { const [x, z] = onApse(b(i), front - 0.01); pen.box(x - 0.012, FLOOR + 1, z - 0.012, x + 0.012, FLOOR + 1.98, z + 0.012, 'yY'); }
  smallThings(pen);
  pen.use(CASE_CREAM);
  for (const s of [-1, 1]) {
    const [p, q] = [onApse(s * reach, front), onApse(s * reach, RADIUS)];
    const side: P3[] = [[p[0], FLOOR, p[1]], [q[0], FLOOR, q[1]], [q[0], FLOOR + 2.3, q[1]], [p[0], FLOOR + 2.3, p[1]]];
    pen.face(s > 0 ? side.reverse() : side);
  }
}

const PLAQUE = stuff('#2c2f2e', 0.45, 'carved');
const BAND = stuff('#a88b66', 0.7, 'plaster');
const MARBLE = stuff('#d8d2c4', 0.6, 'carved');

/** An interlace panel in low relief (#180): a frame, a large lozenge and roundels at its corners and heart. */
function relief(pen: Pen, x0: number, y0: number, x1: number, y1: number, z: number): void {
  pen.use(MARBLE);
  strip(pen, x0, y0, x1, y1, z, z + 0.05);
  const [cx, cy, w, h] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
  const loop = (x: number, y: number, rx: number, ry: number, n: number, r = 0.012): void => {
    hoop(pen, x, y, z + 0.05, rx, ry, r, n, 3);
  };
  loop(cx, cy, w * 0.47, h * 0.46, 4, 0.016);
  loop(cx, cy, h * 0.24, h * 0.24, 12, 0.015);
  loop(cx, cy, h * 0.1, h * 0.1, 8);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) loop(cx + sx * (w / 2 - h * 0.17), cy + sy * h * 0.33, h * 0.13, h * 0.13, 10);
}

/** The screen across the apse: a board with dark metal plaques on posts, a marble panel and a shelf at either side. */
function screen(pen: Pen): void {
  pen.at(wallAt(0, BAY.chord, 'west')).use(CASE_CREAM);
  const [half, bay] = [APSE.half, 1.12];
  pen.box(-half - 0.06, 2.4, -0.02, half + 0.06, 2.44, 0.16);
  pen.use(BAND).box(-half, 2.44, 0, half, 2.84, 0.1, 'yY');
  pen.use(CASE_CREAM);
  pen.box(-half - 0.06, 2.84, -0.02, half + 0.06, 2.89, 0.18);
  for (const s of [-1, 1]) {
    for (const x of [s * (half - 0.05), s * (half - bay)]) pen.box(x - 0.045, 0, -0.02, x + 0.045, 2.4, 0.09, 'yY');
    const [a, b] = s > 0 ? [half - bay + 0.05, half - 0.1] : [-half + 0.1, -half + bay - 0.05];
    pen.use(CASE_CREAM);
    strip(pen, a, 0, b, 0.2, 0, 0.09);
    strip(pen, a, 0.93, b, 1.0, -0.02, 0.1, '');
    strip(pen, a, 1.96, b, 2.0, -0.06, 0.09, '');
    pen.use(CREAM);
    pen.face([[a, 1.0, -0.06], [b, 1.0, -0.06], [b, 2.4, -0.06], [a, 2.4, -0.06]]);
    pen.face([[b, 1.0, -0.07], [a, 1.0, -0.07], [a, 2.4, -0.07], [b, 2.4, -0.07]]);
    relief(pen, a, 0.2, b, 0.93, 0);
    pen.use(CASE_CREAM);
  }
  pen.use(PLAQUE);
  for (let k = 0; k < 10; k += 1) strip(pen, -1.27 + k * 0.258, 2.505, -1.27 + k * 0.258 + 0.21, 2.775, 0.1, 0.118);
  for (const s of [-1, 1]) for (const [x, w] of [[1.56, 0.17], [2.12, 0.42]] as const) strip(pen, s * x - w / 2, 2.58, s * x + w / 2, 2.7, 0.1, 0.115);
}

/** The case before the screen (#180): a wide plinth, two cream tables in the glass with sloping boards for their labels. Its size is read on the picture. */
export const TREASURE = { x: 0, z: -62.65, wide: 2.55, deep: 1.1, plinth: 0.3, high: 2.2 } as const;
function treasureCase(pen: Pen): void {
  const { x, z, wide, deep, plinth } = TREASURE;
  const [a, b] = [wide / 2, deep / 2];
  // Its front looks west, to those who come in from gallery 304.
  pen.at(wallAt(x, z, 'west')).use(CASE_CREAM);
  pen.box(-a + 0.05, 0, -b + 0.05, a - 0.05, 0.06, b - 0.05, 'yY');
  pen.box(-a, 0.06, -b, a, plinth, b);
  for (const s of [-1, 1]) {
    const [p, q] = s > 0 ? [0.05, a - 0.1] : [-a + 0.1, -0.05];
    pen.box(p, DECK.table - 0.05, -b + 0.08, q, DECK.table, b - 0.22);
    for (const [u, v] of [[p + 0.06, -b + 0.14], [q - 0.1, -b + 0.14], [p + 0.06, b - 0.32], [q - 0.1, b - 0.32]] as const) pen.box(u, plinth, v, u + 0.04, DECK.table - 0.05, v + 0.04, 'yY');
    pen.use(stuff('#f1ede2', 0.7, 'plaster'));
    const slope = (x: number, t: number, lift = 0): P3 => [x, DECK.table - 0.16 + 0.15 * t + 0.7 * lift, b - 0.08 - 0.135 * t + 0.7 * lift];
    pen.face([slope(p, 0), slope(q, 0), slope(q, 1), slope(p, 1)]);
    // Four printed labels to a board.
    pen.use(stuff('#c9c4b6', 0.8, 'plaster'));
    for (let k = 0; k < 4; k += 1) for (const [t0, t1, wide] of [[0.74, 0.81, 0.46], [0.5, 0.6, 0.66], [0.28, 0.38, 0.6]] as const) { const x = p + ((q - p) * (k + 0.14)) / 4; const to = x + ((q - p) * wide) / 4; pen.face([slope(x, t0, 0.002), slope(to, t0, 0.002), slope(to, t1, 0.002), slope(x, t1, 0.002)]); }
    pen.use(CASE_CREAM);
    pen.face([[q, DECK.table - 0.16, b - 0.08], [p, DECK.table - 0.16, b - 0.08], [p, DECK.table - 0.03, b - 0.225], [q, DECK.table - 0.03, b - 0.225]]);
  }
}

/** The ceilings of the long rooms: flat, with a rib across from each strip of the outer wall. */
function ceiling(pen: Pen): void {
  pen.at(null).use(WHITE);
  const [x0, x1, y] = [-(OUTER - COAT), -(STAIR_OUTER_X + THIN), FLOOR + HIGH];
  pen.face([[x0, y, WEST], [x1, y, WEST], [x1, y, EAST], [x0, y, EAST]]);
  for (const u of STRIPS) pen.box(x0 + 0.3, y - 0.2, -u - 0.25, x1 - 0.3, y, -u + 0.25, 'xXY');
}

const BRONZE = tone('#5f4a2f', 0.42, 0.8);
const OPAL = LIT('#ffe2b4', 0.3);

/** One of the long rooms' lanterns (#182): an opal bowl in bronze ribs on three chains. */
function lantern(pen: Pen, x: number, z: number): void {
  const y = LANTERN_Y;
  const at = (r: number, h: number, a: number): P3 => [x + r * Math.cos(a), y + h, z + r * Math.sin(a)];
  pen.at(wallAt(x, z, 'east', y)).use(OPAL);
  pen.lathe([[0, -0.2], [0.14, -0.16], [0.225, -0.03], [0.225, 0.16]], 12, 80);
  pen.use(BRONZE).lathe([[0.215, 0.15], [0.25, 0.15], [0.25, 0.2]], 12, 30);
  pen.lathe([[0, -0.27], [0.034, -0.22], [0.02, -0.19]], 5, 80);
  pen.at(null);
  for (let k = 0; k < 3; k += 1) {
    const a = (2 * Math.PI * k) / 3 + 0.5;
    pen.tube([at(0.03, -0.2, a), at(0.145, -0.165, a), at(0.232, -0.03, a), at(0.24, 0.2, a), at(0.03, 1.3, a)], [0.008, 0.008, 0.008, 0.006, 0.005], 3);
  }
  pen.tube([[x, y + 1.3, z], [x, FLOOR + HIGH, z]], 0.012, 4);
  pen.box(x - 0.09, FLOOR + HIGH - 0.03, z - 0.09, x + 0.09, FLOOR + HIGH, z + 0.09, 'Y');
}

/** The fabric of galleries 300, 301 and 303. */
export function byzantineRooms(pen: Pen): void {
  pen.twin(() => {
    outerWall(pen);
    stairWall(pen);
    piers(pen);
    frontWall(pen);
    hallWall(pen);
    ceiling(pen);
    pen.at(null);
  });
  plainDoorway(pen);
  axisWall(pen);
  vault(pen);
  apse(pen);
  screen(pen);
  treasureCase(pen);
  for (const [x, z] of LANTERNS) lantern(pen, x, z);
  pen.at(null);
}
