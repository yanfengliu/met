/** The visitor's guide, set in millimetres from the top left of each leaf. Every mark belongs to the paper's own mesh. */
import { SLOT, type MeshBuilder } from '../draw/mesh.js';
import type { V3 } from '../rig/skeleton.js';
import type { Hold } from '../rig/weights.js';
import { cross, sub } from './strap.js';
import { unit } from './trim.js';

const PAPER = 1, GREY = 0.45, BLACK = 0.10, RED = -1;
type Point = readonly [number, number];
type Sheet = (u: number, v: number, lift: number) => V3;

/** Looking over the reader's shoulder, +u goes to the left. Turn the type over with the sheet on the outside. */
function press(out: MeshBuilder, hold: Hold, leaf: Sheet, right: boolean, outside: boolean) {
  const at = (x: number, y: number): V3 => leaf(((right ? 0 : 1) - x / 100) * (outside ? -1 : 1), 1 - y / 105, outside ? -0.4 : 1.6);
  const corner = at(0, 0), normal = unit(cross(sub(at(0, 210), corner), sub(at(100, 0), corner)));
  // Clockwise outlines on the page. An unprinted counter is a gap between strokes, never a second layer of ink.
  const mark = (ink: number, a: Point, b: Point, c: Point, d?: Point): void => {
    const put = (p: Point): number => out.vertex(at(...p), normal, hold, SLOT.prop, 0, undefined, ink === RED ? 0.94 : ink, ink === RED ? 3 : 0);
    const i = put(a), j = put(b), k = put(c);
    out.triangle(i, k, j);
    if (d) out.triangle(i, put(d), k);
  };
  const box = (ink: number, x: number, y: number, w: number, h: number): void => {
    mark(ink, [x, y], [x + w, y], [x + w, y + h], [x, y + h]);
  };
  return { mark, box };
}
type Press = ReturnType<typeof press>;

// Cut the letters out of the two red heads. Keep both words clear of the gutter.
function title({ box, mark }: Press, map: boolean): void {
  box(PAPER, 10, 11, 5, 25);
  mark(PAPER, [15, 11], [23, 24], [23, 33], [15, 20]);
  mark(PAPER, [23, 24], [31, 11], [31, 20], [23, 33]);
  box(PAPER, 31, 11, 5, 25);
  if (map) {
    mark(PAPER, [50, 11], [53, 11], [45, 36], [39, 36]);
    mark(PAPER, [53, 11], [56, 11], [67, 36], [61, 36]);
    mark(PAPER, [48.2, 26], [57.8, 26], [59.4, 31], [46.6, 31]);
    box(PAPER, 70, 11, 5, 25);
    box(PAPER, 75, 11, 6, 5);
    box(PAPER, 75, 24, 6, 5);
    const rim = (i: number, r: number): Point => [81 + r * Math.sin(i * Math.PI / 6), 20 - r * Math.cos(i * Math.PI / 6)];
    for (let i = 0; i < 6; i++) mark(PAPER, rim(i, 9), rim(i + 1, 9), rim(i + 1, 4), rim(i, 4));
  } else {
    box(PAPER, 42, 11, 5, 25);
    for (const y of [11, 21, 31]) box(PAPER, 47, y, y === 21 ? 12 : 15, 5);
    box(PAPER, 66, 11, 24, 5);
    box(PAPER, 75.5, 16, 5, 20);
  }
}

/** Trace the large spaces in floormap-1.ts and floormap-2.ts (docs/research/galleries.md). North is up, Fifth Avenue on the right. */
function plan({ box, mark }: Press, upper: boolean): void {
  // Floor number, rule and north arrow.
  if (upper) {
    box(RED, 11, 55, 11, 3);
    box(RED, 19, 58, 3, 3);
    mark(RED, [19, 61], [22, 61], [15, 68], [11, 68]);
    box(RED, 11, 68, 11, 3);
  } else {
    box(RED, 16, 55, 3.5, 16);
    mark(RED, [11, 58], [16, 55], [16, 59], [11, 62]);
    box(RED, 12, 71, 11, 1.5);
  }
  box(BLACK, 29, 59, 31, 2.6);
  box(GREY, 29, 65, 45, 1.5);
  mark(BLACK, [85, 54], [85, 66], [79, 70]);
  mark(GREY, [85, 54], [91, 70], [85, 66]);

  // American Wing around the court, the avenue wings and the modern galleries.
  box(BLACK, 22, 87, 9, 12);
  box(GREY, 33, 87, 8, 8);
  box(GREY, 31, 101, 4, 14);
  box(BLACK, 37, 97, 4, 18);
  box(upper ? RED : GREY, 68, 78, 14, 13);
  box(upper ? RED : GREY, 68, 93, 11, 18);
  box(BLACK, 68, 113, 11, 10);
  box(GREY, 68, 147, 11, 22);
  box(upper ? GREY : RED, 68, 171, 14, 21);
  box(GREY, 21, 170, 12, 18);
  box(BLACK, 35, 170, 7, 18);
  if (upper) {
    // European Paintings encloses two open wells. The balcony encircles the Great Hall.
    box(RED, 31, 117, 6, 36);
    box(RED, 37, 117, 14, 5);
    box(RED, 37, 132, 14, 6);
    box(RED, 37, 148, 14, 5);
    box(RED, 51, 117, 6, 36);
    box(BLACK, 59, 125, 6, 20);
    box(GREY, 67, 125, 12, 3);
    box(GREY, 67, 142, 12, 3);
    box(GREY, 76, 128, 3, 14);
    box(RED, 44, 88, 21, 6);
    box(BLACK, 44, 96, 14, 6);
    box(GREY, 44, 104, 14, 11);
    box(BLACK, 50, 155, 9, 12);
    box(GREY, 61, 155, 5, 12);
    box(RED, 44, 170, 11, 19);
    box(RED, 57, 170, 9, 19);
  } else {
    // Dendur, Arms and Armor, the Lehman pavilion, medieval nave, Great Hall and steps.
    box(RED, 44, 79, 14, 8);
    box(GREY, 60, 79, 6, 17);
    box(GREY, 44, 97, 14, 18);
    box(BLACK, 60, 98, 6, 17);
    mark(BLACK, [19, 125], [28, 125], [28, 145], [19, 145]);
    mark(BLACK, [14, 135], [19, 125], [19, 145]);
    box(GREY, 30, 117, 6, 36);
    box(GREY, 38, 117, 12, 9);
    box(GREY, 52, 117, 14, 9);
    box(BLACK, 38, 128, 18, 14);
    box(GREY, 58, 130, 8, 10);
    box(RED, 68, 125, 11, 20);
    for (const x of [81, 83, 85]) box(BLACK, x, 131, 1, 8);
    mark(RED, [87, 135], [93, 130], [93, 140]);
    box(GREY, 38, 144, 18, 9);
    box(BLACK, 30, 155, 27, 12);
    box(GREY, 59, 149, 7, 18);
    box(GREY, 44, 170, 22, 10);
    box(BLACK, 44, 182, 22, 10);
  }
  for (const [x, dye, width] of [[10, RED, 17], [39, BLACK, 13], [64, GREY, 18]] as const) {
    box(dye, x, 198, 5, 5);
    box(BLACK, x + 8, 199.5, width, 1.7);
  }
}

// Hunt's three round arches between paired columns, the cornice and the flight of steps.
function front({ mark, box }: Press): void {
  box(RED, 11, 151, 78, 4);
  box(BLACK, 9, 156, 82, 2);
  for (const x of [14, 37, 60, 83]) {
    box(RED, x - 1, 159, 7, 2.5);
    for (const dx of [0, 3]) box(RED, x + dx, 162, 2, 23);
    box(RED, x - 1, 185, 7, 2);
  }
  for (const x of [27, 50, 73]) {
    box(BLACK, x - 6, 171, 12, 16);
    const arc = (i: number): Point => [x - 6 * Math.cos(i * Math.PI / 6), 171 - 6 * Math.sin(i * Math.PI / 6)];
    for (let i = 0; i < 6; i++) mark(BLACK, [x, 171], arc(i), arc(i + 1));
  }
  for (let i = 0; i < 3; i++) box(i === 0 ? RED : GREY, 13 - 2 * i, 188 + 4 * i, 74 + 4 * i, 2.4);
}

export function guide(out: MeshBuilder, every: number, hold: Hold, leaf: Sheet): void {
  for (const right of [false, true]) {
    const inside = press(out, hold, leaf, right, false);
    if (every !== 1) {
      // Below 35 pixels a leaf the gutters disappear. Keep only the broad masses of the wings.
      inside.box(GREY, 21, 86, 21, 93);
      inside.box(right ? RED : BLACK, 44, 110, 20, 60);
      inside.box(right ? GREY : RED, 66, 78, 13, 110);
      continue;
    }
    const outside = press(out, hold, leaf, right, true);
    title(inside, right);
    title(outside, right);
    plan(inside, right);
    if (right) front(outside);
    else {
      // Short columns of type on the back. Leave the paper against the supporting fingers bare.
      for (const y of [56, 153, 179]) {
        outside.box(RED, 11, y, 26, 3.5);
        outside.box(BLACK, 11, y + 7, 74, 1.8);
        if (y > 56) {
          outside.box(GREY, 11, y + 11, 71, 1.5);
          outside.box(GREY, 11, y + 15, y === 153 ? 43 : 54, 1.5);
        }
      }
    }
  }
}
