/**
 * The European Paintings galleries, 600 to 644, as closed rooms: each room's four finished wall faces, its doors and its colours. The rooms and the doors
 * are the floor map's (plan-data.ts, and its door lines, read 2026-12-23), but where the model's masonry stands inside the map's lines: there a room's
 * wall lines the masonry, and a door the masonry has pushed aside keeps its width and moves along its wall. Heights and colours are read in photographs;
 * docs/research/interior.md, "Second-floor European Paintings galleries", names each room's.
 */
import { EAST_FRONT_SECOND_DOOR_WIDTH, EAST_FRONT_SECOND_DOOR_X, GALLERY_600_DOOR_CROWN, GALLERY_600_DOOR_HALF_WIDTH } from '../frame.js';
import { EAST_Z, GALLERY_CEILING_Y, PARTITION, SKYLIGHT_INSET } from './constants.js';
import { GALLERY_ROOMS } from './plan-data.js';

/** A room's sides: south is its low X, north its high X, west its low Z, east its high Z. */
export type Side = 'south' | 'north' | 'west' | 'east';
export const SIDES: readonly Side[] = ['south', 'north', 'west', 'east'];

/** One side of a room: where its finished face stands, and where the wall's body behind that face ends (a partition's middle, or the masonry's face). */
export interface WallFace {
  readonly face: number;
  readonly back: number;
}

/** How a room is painted, sRGB of what the paint reflects: its walls, its skirting and door casings. */
export interface Scheme {
  readonly wall: string;
  readonly trim: string;
}

export interface GalleryRoom {
  /** Its number, with a letter for a side passage of the room. */
  readonly id: string;
  readonly number: number;
  readonly sides: Readonly<Record<Side, WallFace>>;
  readonly scheme: Scheme;
  /** Its ceiling: a cove round a laylight; the same raised onto gallery 600's cornice; or a flat plaster ceiling, metres over the floor. */
  readonly ceiling: 'laylight' | 'tall' | number;
}

/** Heights over the floor, metres. The picture walls end at a thin bead under the cove (#142, gallery 632: 4.64 m by its canvases' sizes). */
export const WALL_TOP = 4.64;
/** Gallery 600's: its walls to the foot of the cornice (#42: 7.6 to 7.9 m) and the cornice's top (#42). */
export const TALL = { wall: 7.64, cornice: 8.4 } as const;
/** Where the coves' foot stands under the walls' top, metres. */
const COVE_DROP = 0.045;
/** A door's clear height and its casing's width: #143, gallery 616, 0.53 and 0.055 of the wall's height; in gallery 600 #42's own. */
export const DOOR = { head: 2.5, casing: 0.26 } as const;
export const TALL_DOOR = { head: 3.2, casing: 0.36 } as const;
/** The thickness of a doorway's lining over the wall's cut edges (E). */
export const LINING = 0.03;

/**
 * Colours by room. Sampled where a photograph shows the room (interior-images.md #42, #142, #143, #144 and #145: the wall against the white cove, in linear light);
 * the other rooms take the colour of the rooms of their period, since the 2023 hang painted the walls to mark its sequence of periods.
 */
const SCHEMES = {
  tiepolo: { wall: '#2c4b62', trim: '#6a6c70' },
  early: { wall: '#bcc1c3', trim: '#86898c' },
  netherlandish: { wall: '#cbc7c2', trim: '#8a8784' },
  dutch: { wall: '#3d5a7a', trim: '#5f6070' },
  french: { wall: '#5a6b7a', trim: '#54565c' },
  baroque: { wall: '#a25b49', trim: '#6b4a42' },
  spanish: { wall: '#57494c', trim: '#403a3d' },
  eighteenth: { wall: '#93a2a9', trim: '#565258' },
  oil: { wall: '#a9a49b', trim: '#6e6a66' },
} as const satisfies Record<string, Scheme>;

function schemeOf(number: number): Scheme {
  if (number === 600) return SCHEMES.tiepolo;
  if (number === 602) return SCHEMES.netherlandish;
  if (number <= 612) return SCHEMES.early;
  if (number <= 617) return SCHEMES.dutch;
  if (number === 618) return SCHEMES.french;
  if (number <= 621) return SCHEMES.baroque;
  if (number <= 626) return SCHEMES.spanish;
  if (number >= 635 && number <= 640) return SCHEMES.oil;
  return SCHEMES.eighteenth;
}

/** The map's partitions the rooms share, by axis: a room's side within REACH of one stands on it. */
const LINES = {
  x: [-43.1, -36.5, -33.45, -32.2, -23.65, 22.7, 23.65, 30, 38.1],
  z: [-127.05, -118.8, -108.8, -106.55, -105.8, -96.1, -95.35, -93.1, -83.35, -75.05],
} as const;
const REACH = 0.12;

/** The rooms' sides that line masonry instead of standing on a partition: the outer walls, the 1880 building's side and end walls, the light wells. */
const LINED: readonly { readonly side: Side; readonly rooms: readonly number[]; readonly face: number; readonly back: number }[] = [
  { side: 'south', rooms: [608, 609, 610, 612, 613, 614], face: -48.6, back: -48.7 },
  { side: 'north', rooms: [602, 603, 618], face: -14.85, back: -14.5 },
  { side: 'south', rooms: [601, 620, 635, 636, 637], face: -13.5, back: -13.6 },
  { side: 'north', rooms: [635, 636, 637], face: -7.52, back: -7.42 },
  { side: 'south', rooms: [638, 639, 640], face: 7.52, back: 7.42 },
  { side: 'north', rooms: [601, 620, 638, 639, 640], face: 13.5, back: 13.6 },
  { side: 'south', rooms: [621, 633, 634, 641, 642], face: 14.85, back: 14.5 },
  { side: 'north', rooms: [641], face: 23.45, back: 23.75 },
  { side: 'north', rooms: [624, 625, 626, 627, 628, 629, 630], face: 48.3, back: 48.4 },
  { side: 'west', rooms: [614, 615, 617, 618, 619, 621, 622, 624], face: -135.05, back: -135.3 },
  { side: 'east', rooms: [620], face: -118.93, back: -118.73 },
  { side: 'west', rooms: [637, 640], face: -117.53, back: -117.63 },
  { side: 'east', rooms: [643, 644], face: -96.05, back: -95.95 },
  { side: 'east', rooms: [635, 638], face: -83.42, back: -83.32 },
  { side: 'west', rooms: [601], face: -82.02, back: -82.22 },
  { side: 'east', rooms: [600, 603, 604, 607, 608, 630, 632, 633], face: -67.89, back: -67.79 },
];
/** Gallery 600's and 619's side walls, which the map's boxes run past to take in the passages beside them. */
const NARROWED: Readonly<Record<number, readonly [south: number, north: number]>> = { 600: [-8.75, 8.8], 619: [-8.75, 10.75] };

/** The face on a partition's line, half its thickness into the room: `inward` is +1 for a room's south and west sides. */
const onLine = (line: number, inward: 1 | -1): WallFace => ({ face: line + (inward * PARTITION) / 2, back: line });

function sideOf(number: number, side: Side, raw: number): WallFace {
  const lined = LINED.find((l) => l.side === side && l.rooms.includes(number));
  if (lined !== undefined) return { face: lined.face, back: lined.back };
  const inward = side === 'south' || side === 'west' ? 1 : -1;
  const narrowed = NARROWED[number];
  if (narrowed !== undefined && (side === 'south' || side === 'north')) return onLine(side === 'south' ? narrowed[0] : narrowed[1], inward);
  const line = LINES[side === 'south' || side === 'north' ? 'x' : 'z'].find((l) => Math.abs(l - raw) <= REACH);
  if (line === undefined) throw new Error(`Gallery ${String(number)}'s ${side} side at ${String(raw)} stands on no partition of LINES; add its line or line its masonry.`);
  return onLine(line, inward);
}

/**
 * The passages beside gallery 600 along the east wall, to 603 and to 633, and beside 619 along the west wall, to 618 and to 621. The map's passages at
 * the east wall run from Z −68.85 to −66.8; the model's wall takes the last metre of that, so their inner wall stands a metre further in and they keep
 * the map's width of 2.1 m.
 */
const PASSAGE_600 = onLine(-70.15, 1);
const PASSAGE_619 = onLine(-133.35, -1);
const EAST: WallFace = { face: -67.89, back: -67.79 };
const WEST: WallFace = { face: -135.05, back: -135.3 };
const PASSAGE_CEILING = 3.4;

function passages(): GalleryRoom[] {
  const party = { south: { face: -13.5, back: -13.6 }, north: { face: 13.5, back: 13.6 } } as const;
  // Those beside 600 take the paint of the room they lead to; those beside 619 a warm white, since the rooms' own red and blue would leave them dark holes in
  // its walls (choices: no photograph found shows one).
  const make = (id: string, number: number, paintedAs: number, south: WallFace, north: WallFace, west: WallFace, east: WallFace): GalleryRoom => ({
    id,
    number,
    sides: { south, north, west, east },
    scheme: schemeOf(paintedAs),
    ceiling: PASSAGE_CEILING,
  });
  return [
    make('600s', 600, 603, party.south, onLine(-8.75, -1), PASSAGE_600, EAST),
    make('600n', 600, 633, onLine(8.8, 1), party.north, PASSAGE_600, EAST),
    make('619s', 619, 602, party.south, onLine(-8.75, -1), WEST, PASSAGE_619),
    make('619n', 619, 602, onLine(10.75, 1), party.north, WEST, PASSAGE_619),
  ];
}

/** Every room of the galleries, 600 to 644, then the four passages. */
export const PAINTING_ROOMS: readonly GalleryRoom[] = [
  ...GALLERY_ROOMS.map(([number, x0, z0, x1, z1]): GalleryRoom => {
    const sides = { south: sideOf(number, 'south', x0), north: sideOf(number, 'north', x1), west: sideOf(number, 'west', z0), east: sideOf(number, 'east', z1) };
    return { id: String(number), number, sides, scheme: schemeOf(number), ceiling: number === 600 ? 'tall' : 'laylight' };
  }),
  ...passages(),
];

export function roomNumbered(number: number): GalleryRoom {
  const room = PAINTING_ROOMS.find((r) => r.id === String(number));
  if (room === undefined) throw new Error(`No European Paintings gallery ${String(number)}.`);
  return room;
}

/** A room's floor between its finished faces, as a plan rectangle. */
export function floorOf(room: GalleryRoom): readonly [x0: number, z0: number, x1: number, z1: number] {
  const { south, north, west, east } = room.sides;
  return [south.face, west.face, north.face, east.face];
}

/** A laylit room's ceiling: the laylight's opening in plan and how far it stands in from the walls' faces, its level, and the foot of the cove under it over the floor. */
export interface Laylight {
  readonly opening: readonly [x0: number, z0: number, x1: number, z1: number];
  readonly inset: number;
  readonly y: number;
  readonly foot: number;
}
/** A room's laylight, or null for a flat ceiling. Gallery 600's cove is the others', raised onto its cornice (E: no photograph shows the laylight there). */
export function laylightOf(room: GalleryRoom): Laylight | null {
  if (typeof room.ceiling === 'number') return null;
  // The roof's margin round each skylight is measured from the map's lines, half a partition behind the faces.
  const inset = SKYLIGHT_INSET - PARTITION / 2;
  const [x0, z0, x1, z1] = floorOf(room);
  const lift = room.ceiling === 'tall' ? TALL.cornice - WALL_TOP : 0;
  return { opening: [x0 + inset, z0 + inset, x1 - inset, z1 - inset], inset, y: GALLERY_CEILING_Y + lift, foot: WALL_TOP - COVE_DROP + lift };
}

/** A door through a wall: the wall's axis (0 runs along X, 1 along Z), where it stands, the clear opening along it, and its clear height and casing. */
export interface GalleryDoor {
  readonly axis: 0 | 1;
  readonly at: number;
  readonly from: number;
  readonly to: number;
  readonly head: number;
  readonly casing: number;
}

const door = (axis: 0 | 1, at: number, from: number, to: number, size: { readonly head: number; readonly casing: number } = DOOR): GalleryDoor => ({ axis, at, from, to, ...size });

/** The doors along the east wall from 600 out to 603 and through 633 and 632 to 630, in one line: the map's, moved a metre in with the wall. */
const EAST_LINE = [-69.9, -67.94] as const;
/**
 * The middle, along Z, of the stretch of gallery 600's side walls that carries Tiepolo's two smaller canvases: from the corner to the door's casing, less a
 * label's width beside the door.
 */
export const GALLERY_600_SIDE_Z = (floorOf(roomNumbered(600))[1] + EAST_LINE[0] - TALL_DOOR.casing) / 2 - 0.1;
/** The doors beside the hall's west end wall, from 620 to 618 and to 621: the map's, to the corner where the model's wall stands. */
const HALL_LINE = [-120.8, -119.05] as const;
/** The doorways through the hall's end walls to the rooms over its aisles, as vaux-shell.ts cuts them (1.8 m), less their linings. */
const AISLE = [9.63, 11.37] as const;

/** Every door between two rooms. */
export const GALLERY_DOORS: readonly GalleryDoor[] = [
  // The 1880 building.
  // Clear openings: #42 puts the casings' outer edges 3.1 m off the axis, on the map's door lines.
  door(0, -75.05, -5.39, -3.45, TALL_DOOR),
  door(0, -75.05, 3.4, 5.37, TALL_DOOR),
  door(1, -8.75, -69.9, -67.94, TALL_DOOR),
  door(1, 8.8, -69.9, -67.94, TALL_DOOR),
  door(0, -82.77, -AISLE[1], -AISLE[0]),
  door(0, -82.77, ...AISLE),
  door(0, -118.18, -AISLE[1], -AISLE[0]),
  door(0, -118.18, ...AISLE),
  door(0, -127.05, -6.09, -4.27),
  door(0, -127.05, 4.22, 5.94),
  door(1, -8.75, -135, -133.6),
  door(1, 10.75, -135, -133.6),
  door(0, -93.1, -11.5, -9.68),
  door(0, -108.8, -11.44, -9.62),
  door(0, -95.35, 9.67, 11.39),
  door(0, -106.55, 9.62, 11.44),
  // Its side walls.
  door(1, -14.05, ...EAST_LINE),
  door(1, -14.05, -80.02, -78.2),
  door(1, -14.05, ...HALL_LINE),
  door(1, -14.05, -135, -133.6),
  door(1, 14.05, ...EAST_LINE),
  door(1, 14.05, -79.98, -78.31),
  door(1, 14.05, -101.86, -100.09),
  door(1, 14.05, ...HALL_LINE),
  door(1, 14.05, -135, -133.6),
  // The south wing.
  door(1, -23.65, -72.01, -69.68),
  door(0, -75.05, -20.04, -18.37),
  door(0, -75.05, -26.66, -24.84),
  door(1, -33.45, -82.64, -80.92),
  door(1, -33.45, -77.58, -75.76),
  door(1, -36.5, -73.61, -71.88),
  door(1, -36.5, -69.81, -68.04),
  door(0, -75.05, -40.65, -38.89),
  door(1, -43.1, -79.96, -78.19),
  door(1, -43.1, -71.71, -69.89),
  door(0, -83.35, -47.34, -45.52),
  door(0, -96.1, -48.11, -46.29),
  door(1, -43.1, -102.14, -99.81),
  door(0, -105.8, -48.09, -46.27),
  door(0, -118.8, -47.15, -45.48),
  door(0, -127.05, -45.95, -44.13),
  door(1, -43.1, -132.01, -130.19),
  door(0, -127.05, -39.49, -37.67),
  door(1, -32.2, -131.96, -130.19),
  door(1, -23.65, -131.96, -130.24),
  door(1, -23.65, -123.81, -122.09),
  // The north wing.
  door(1, 23.65, -132, -130.23),
  door(1, 23.65, -123.84, -122.07),
  door(0, -127.05, 29.88, 31.7),
  door(1, 38.1, -132.04, -130.22),
  door(1, 38.1, -123.84, -122.07),
  door(0, -127.05, 39.33, 41.1),
  door(0, -118.8, 39.4, 41.16),
  // The map's other door between 625 and 626 stands past the model's north wall: moved in with it, as 629's to 630 is.
  door(0, -118.8, 46.2, 47.92),
  door(0, -106.55, 43.32, 45.09),
  door(0, -95.35, 43.32, 45.04),
  door(0, -83.35, 39.05, 40.87),
  door(0, -75.05, 46.1, 47.92),
  door(1, 38.1, ...EAST_LINE),
  door(1, 38.1, -82.42, -80.6),
  door(0, -75.05, 29.98, 31.8),
  door(1, 23.65, ...EAST_LINE),
  door(0, -75.05, 18.26, 20.08),
  door(0, -83.35, 18.29, 20.11),
  door(0, -95.35, 18.31, 20.03),
  door(1, 22.7, -101.88, -100.06),
  door(1, 30, -101.88, -100.11),
  door(1, 38.1, -101.86, -100.14),
];

/** How far from a door's line the faces of the two rooms it joins may stand: the masonry between them and its linings. */
const DEPTH = 0.95;

const alongX = (side: Side): boolean => side === 'west' || side === 'east';
/** The extent of a room's side along its wall. */
export function runOf(room: GalleryRoom, side: Side): readonly [number, number] {
  const [x0, z0, x1, z1] = floorOf(room);
  return alongX(side) ? [x0, x1] : [z0, z1];
}

const meets = (d: GalleryDoor, room: GalleryRoom, side: Side): boolean => {
  if ((d.axis === 0) !== alongX(side) || Math.abs(d.at - room.sides[side].face) >= DEPTH) return false;
  const [lo, hi] = runOf(room, side);
  return d.from >= lo - 0.06 && d.to <= hi + 0.06;
};

/** The two rooms a door joins with the faces it opens in, the one at the lower coordinate first. */
function joinedBy(d: GalleryDoor): readonly [{ readonly room: GalleryRoom; readonly face: number }, { readonly room: GalleryRoom; readonly face: number }] {
  const found = PAINTING_ROOMS.flatMap((room) => SIDES.filter((side) => meets(d, room, side)).map((side) => ({ room, face: room.sides[side].face }))).sort((a, b) => a.face - b.face);
  const [low, high] = found;
  if (low === undefined || high === undefined || found.length !== 2) throw new Error(`The door on ${String(d.at)} from ${String(d.from)} joins ${String(found.length)} rooms (${found.map((f) => f.room.id).join(', ')}); it must join two.`);
  return [low, high];
}
const JOINED = new Map(GALLERY_DOORS.map((d) => [d, joinedBy(d)] as const));
/** Every door's wall, from the lower face to the higher. */
export const DOOR_FACES: ReadonlyMap<GalleryDoor, readonly [number, number]> = new Map([...JOINED].map(([d, [low, high]]) => [d, [low.face, high.face]] as const));
/** The rooms a door joins, the one at the lower coordinate first. */
export function roomsOf(d: GalleryDoor): readonly [GalleryRoom, GalleryRoom] {
  const [low, high] = JOINED.get(d) ?? joinedBy(d);
  return [low.room, high.room];
}

/** An opening as a room's side has it: the clear opening along the wall, its head and its casing's width. */
export interface Opening {
  readonly from: number;
  readonly to: number;
  readonly head: number;
  readonly casing: number;
  /** It opens on no other gallery, and its lining runs this far back from the wall's face. */
  readonly depth: number;
  readonly alone?: true;
  /** Leaves close it. */
  readonly shut?: true;
  /** A round head, `head` high at its crown. */
  readonly round?: true;
}

/** How far behind the wall's face shut leaves stand: their front and their back. */
export const LEAF = { front: 0.07, back: 0.115 } as const;
/**
 * Openings to no other gallery. Shut leaves close the stairs down beside gallery 600 (the map draws stairs to the main floor there, which the model does not
 * have), the lift beside 619, and the two doors to the American Wing's second floor, which stands at another level in the model. Open: the door from the
 * passage north of 600 to the stair hall, through the old east wall (vaux-east.ts), and the arch from the Grand Staircase, against that wall's granite lining.
 */
const SHUT = { ...DOOR, depth: 0.09, alone: true, shut: true } as const;
const OTHER_OPENINGS: readonly (Opening & { readonly room: string; readonly side: Side })[] = [
  { room: '600s', side: 'west', from: -11.6, to: -10, ...SHUT },
  { room: '600n', side: 'west', from: 10, to: 11.6, ...SHUT },
  { room: '619', side: 'north', from: -129.39, to: -127.75, ...SHUT },
  { room: '626', side: 'north', from: -116.75, to: -114.47, ...SHUT },
  { room: '629', side: 'north', from: -80.55, to: -78.32, ...SHUT },
  { room: '600n', side: 'east', from: EAST_FRONT_SECOND_DOOR_X - EAST_FRONT_SECOND_DOOR_WIDTH / 2 + 0.03, to: EAST_FRONT_SECOND_DOOR_X + EAST_FRONT_SECOND_DOOR_WIDTH / 2 - 0.03, head: 3.17, casing: DOOR.casing, depth: EAST_Z + 67.89, alone: true },
  { room: '600', side: 'east', from: -GALLERY_600_DOOR_HALF_WIDTH, to: GALLERY_600_DOOR_HALF_WIDTH, head: GALLERY_600_DOOR_CROWN, casing: TALL_DOOR.casing, depth: 0.1, round: true },
];

const OPENINGS = new Map<string, readonly Opening[]>();
/** The openings in a room's side, in order along it. */
export function openingsIn(room: GalleryRoom, side: Side): readonly Opening[] {
  const key = `${room.id}:${side}`;
  const found = OPENINGS.get(key);
  if (found !== undefined) return found;
  const doors = GALLERY_DOORS.filter((d) => meets(d, room, side)).map((d): Opening => ({ from: d.from, to: d.to, head: d.head, casing: d.casing, depth: 0 }));
  const all = [...doors, ...OTHER_OPENINGS.filter((o) => o.room === room.id && o.side === side)].sort((a, b) => a.from - b.from);
  OPENINGS.set(key, all);
  return all;
}
