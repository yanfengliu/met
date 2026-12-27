/**
 * What the rooms' one material (./room-material.ts) has to know of each room, as rows of numbers: its paints, the heights of its mouldings, its floor. A piece
 * carries the numbers of the rooms it belongs to in place of a colour (`code`), and the shader looks the rest up here, so that every wall, floor and ceiling of
 * all these galleries is the same material.
 */
import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { GALLERY_BENCHES } from './placements.js';
import { finishOf, type Casing, type Dado, type Finish, type Tread } from './room-finishes.js';
import { LININGS, ROOMS } from './room-plan.js';
import { OVER_WINDOWS, facesOf, type RoomPlan } from './room-types.js';

/** A room as built: its row in the table, and its heights over its own floor with the building's roof over it. */
export interface Room {
  readonly row: number;
  readonly name: string;
  readonly finish: Finish;
  readonly floor: number;
  /** The ceiling's height, where its cove springs, and the doorways' height. */
  readonly height: number;
  readonly spring: number;
  /** Whether its ceiling curves up from the walls: a wide cove round a laylight, or a vault. A level ceiling has a hand's breadth of painted cove. */
  readonly curved: boolean;
  readonly door: number;
  readonly parts: RoomPlan[2];
}

/** A ceiling hangs this far under what the building has over it, and a doorway ends this far under a ceiling. */
const UNDER = 0.07;
const LINTEL = 0.35;
/** The cornice of a room with moulded doors: its height under the ceiling's curve. */
export const CORNICE = 0.3;
/** A level ceiling's small cove. */
export const COVE = 0.14;
/** The narrowest rooms that have a laylight and a vault. */
export const LEAST = { laylight: 2.6, vault: 3 } as const;

const windows = new Map<string, number>();
for (const [, , , , , name, holes] of LININGS) for (const [, , , head, , glazed] of holes) if (glazed === 1) windows.set(name, Math.max(windows.get(name) ?? 0, head));

function roomOf([name, floor, parts]: RoomPlan, finish: Finish, row: number): Room {
  // The room is as high as its largest part lets it be.
  const area = ([x0, z0, x1, z1]: RoomPlan[2][number]): number => (x1 - x0) * (z1 - z0);
  const main = [...parts].sort((a, b) => area(b) - area(a))[0];
  const height = Math.min(Math.max(finish.height, (windows.get(name) ?? 0) + OVER_WINDOWS), (main?.[4] ?? finish.height) - UNDER);
  const whole = parts.filter((p) => p[4] > height).map(facesOf).map(([x0, z0, x1, z1]) => Math.min(x1 - x0, z1 - z0));
  const curved = finish.overhead === 'laylight' ? whole.length === 1 && (whole[0] ?? 0) > LEAST.laylight : finish.overhead !== 'level' && whole.some((wide) => wide > LEAST.vault);
  return { row, name, finish, floor, height, spring: height - (curved ? finish.rise : COVE), curved, door: Math.min(finish.door, height - LINTEL), parts };
}

/** The planned rooms that have a finish: one whose finish was taken away since the plan was made stays bare until npm run met-rooms has run again. */
export const BUILT: ReadonlyMap<string, Room> = new Map(ROOMS.flatMap((plan, i) => {
  const finish = finishOf(plan[0]);
  return finish === null ? [] : [[plan[0], roomOf(plan, finish, i + 1)] as const];
}));

/** Rows after the rooms': what the cards are printed on. */
export const PAINTS = { white: '#dddbd5' } as const;
export type Paint = keyof typeof PAINTS;
const paints = Object.keys(PAINTS) as Paint[];
export const paintRow = (paint: Paint): number => ROOMS.length + 1 + paints.indexOf(paint);

/** The text of a room on its wall, a hand's breadth narrower than a door leaf (a choice). */
export const TEXT = { width: 0.6, height: 0.92 } as const;

/** What a piece is: a card beside a picture, or with a second number a room's text; a wall's upright face; a floor; a ceiling or cove. */
export const KIND = { card: 0, face: 1, floor: 2, ceiling: 3 } as const;
/** Marks on a piece: a doorway's own face; an end that is a door's edge, the low one or the high one; a face over a door, a doorway's floor, a ceiling's moulding. */
export const MARK = { reveal: 4, start: 8, end: 16, over: 32 } as const;

const ROWS = 512;
/** The row of a wall's far side, where it looks into a passage or another space that is no finished room: plain plaster, no mouldings. */
export const PLAIN = 0;
/** Whole numbers under 2^24 pass through a Float32 and the shader unchanged. */
const WHOLE = 2 ** 24;
/** The code of a piece in place of its colour: its room's row and what it is; two heights in centimetres, or how a ceiling is lit; a floor's four insets. */
export const code = (row: number, is: number, first: number, second: number): InstanceColour => [(row + ROWS * ROWS * is) / WHOLE, first / WHOLE, second / WHOLE];
export const pair = (a: number, b: number): number => a + ROWS * b;
/** A floor's insets, centimetres in from each side to its wall's face; 63 where there is no wall. */
export const insets = (sides: readonly number[]): number => sides.reduce((sum, s, i) => sum + (s < 0 ? 63 : Math.min(62, s)) * 64 ** i, 0);

const DADOS: readonly Dado[] = ['stone', 'panelled', 'plain'];
const CASINGS: readonly Casing[] = ['stone', 'moulded', 'bare'];
const ORNAMENTS: readonly Finish['ornament'][] = [undefined, 'plaster', 'tapestry', 'paper', 'oak'];
const TREADS: readonly Tread[] = ['boards', 'herringbone', 'slabs', 'terrazzo', 'carpet', 'mosaic'];
export const COLUMNS = 10;

const linear = (hex: string): [number, number, number] => {
  const { r, g, b } = new Color(hex);
  return [r, g, b];
};

/** Each room's row holds the finish and up to two benches (./room-hang.ts). */
function rows(): Float32Array {
  const table = new Float32Array((ROOMS.length + 1 + paints.length) * COLUMNS * 4);
  const write = (row: number, ...columns: readonly (readonly [string, number])[]): void => {
    columns.forEach(([hex, value], k) => { table.set([...linear(hex), value], (row * COLUMNS + k) * 4); });
  };
  const plain = '#e0dbd0';
  write(PLAIN, [plain, 0], [plain, 0], [plain, 0], [plain, 0], ['#77726a', 2], ['#77726a', 0], [plain, 0], ['#000000', 0]);
  table.set([0.9, 0.9, 3 + 4 * CASINGS.indexOf('bare'), 0], (PLAIN * COLUMNS + 7) * 4);
  for (const { row, finish, floor, spring, curved, parts } of BUILT.values()) {
    const { wall, trim, skirting, dado, rail, panels, casing, floor: tread, ceiling } = finish;
    // The fourth colour is the wall's over a rail, or with −1 the mouldings' of tall panels.
    write(row, [wall, floor], [trim, skirting], [dado?.paint ?? wall, dado?.height ?? 0], panels === undefined ? [rail?.over ?? wall, rail?.height ?? 0] : [panels, -1], [tread.tint, TREADS.indexOf(tread.tread)], [tread.joint, tread.border ?? 0], [ceiling, spring], ['#000000', 0]);
    const [x0, z0, x1, z1] = [...parts].sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0] ?? [0, 0, 0, 0];
    const alongX = x1 - x0 > z1 - z0;
    // A slab's two sides or a board's length and width, how the dado, the casing and the cove are made, and which way boards run.
    const [long, short] = tread.size ?? [0.9, 0.9];
    const turned = tread.tread !== 'boards' && !alongX;
    const made = (dado ? DADOS.indexOf(dado.kind) : 3) + 4 * CASINGS.indexOf(casing) + (curved || casing === 'bare' ? 0 : 16);
    table.set([turned ? short : long, turned ? long : short, made + 32 * ORNAMENTS.indexOf(finish.ornament), alongX ? 1 : 0], (row * COLUMNS + 7) * 4);
  }
  for (const paint of paints) write(paintRow(paint), [PAINTS[paint], 0]);
  for (const [name, x, z, , alongX] of GALLERY_BENCHES) {
    const room = BUILT.get(name);
    if (room === undefined) continue;
    const first = (room.row * COLUMNS + 8) * 4;
    const at = table[first + 2] === 0 ? first : first + 4;
    table.set([x, z, alongX === 1 ? 1 : -1, 0], at);
  }
  return table;
}

export function roomTable(): DataTexture {
  const texture = new DataTexture(rows(), COLUMNS, ROOMS.length + 1 + paints.length, RGBAFormat, FloatType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

let known: Float32Array | undefined;
const colourAt = (row: number, column: number): [number, number, number] => {
  known ??= rows();
  const at = (row * COLUMNS + column) * 4;
  return [known[at] ?? 0, known[at + 1] ?? 0, known[at + 2] ?? 0];
};

/** What a piece reflects, the mean over its surface, for the traced light. */
export function reflected([packed]: InstanceColour): [number, number, number] {
  const whole = Math.round(packed * WHOLE);
  const [row, is] = [whole % ROWS, Math.floor(whole / (ROWS * ROWS))];
  if (is % 4 === KIND.floor) return colourAt(row, 4);
  if (is % 4 === KIND.ceiling) return colourAt(row, is >= MARK.over ? 1 : 6);
  if (is % 4 === KIND.card) return colourAt(row, 0);
  // A fifth of a wall is dado, skirting and casing.
  const [wall, dado] = [colourAt(row, 0), colourAt(row, 2)];
  return [0, 1, 2].map((k) => 0.8 * (wall[k] ?? 0) + 0.2 * (dado[k] ?? 0)) as [number, number, number];
}
