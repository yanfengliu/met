/**
 * What stands in the rooms of the Lehman Wing and carries no record of its own. Gallery 956 follows interior-images.md #170: under the main picture a black
 * carved chest on a dark stand between two sloping labels, a small walnut cupboard on a stand by the door to 957, and at the other end of the wall crimson
 * portières tied back over white curtains. The other rooms take pieces of the same kinds where a wall between doors would stand empty; which ones is a
 * choice, as the house rooms were furnished with chests, cupboards and chairs under the pictures. Recorded pieces are in ../galleries/lehman.ts.
 */
import { skin } from './lehman-finish.js';
import { FACE, type Fit } from './lehman-fit.js';
import { bench, BLACK, chair, chest, credenza, GILDED, labelStand, stand, WALNUT, type Spot, type Woods } from './lehman-forms.js';
import { WALLS } from './lehman-hang.js';
import { drape } from './lehman-joinery.js';
import { middleOf, ROOM_CEILING_Y, ROOM_FLOOR_Y } from './lehman-room-plan.js';
import type { Run, Skin, V3 } from './lehman-run.js';

const F = ROOM_FLOOR_Y;
const crimson = skin('curtain', '#94092b', 1);
const white = skin('paint', '#e9e4d8');
const gilt = skin('gilt', '#b98a45', 1);
const leaf = skin('ornament', '#c4954b', 1);
const board = skin('wood', '#33261d', 4);
const walnut = skin('wood', '#5b3a26', 1);
const mahogany = skin('wood', '#54291a', 2);
const ebony = skin('wood', '#2c231d', 3);
const oakWood = skin('wood', '#8a6238', 4);
const leather = skin('paint', '#35241c');
const greenPad = skin('velvet', '#47553f', 9);
const redPad = skin('velvet', '#7d1a26', 9);
const bluePad = skin('velvet', '#5f7480', 9);
const paper = skin('paint', '#dcd7cb');

function wall(name: string): Run {
  const run = WALLS.get(name);
  if (!run) throw new Error(`lehman-furnish.ts: no wall ${name}`);
  return run;
}

/** A place along a wall: its middle right of the wall's middle, its width, and how deep it stands. */
function on(name: string, at: number, w: number, depth: number, y0 = F, back = 0.03): Spot {
  const run = wall(name);
  const s = run.length / 2 + at;
  return { run, s0: s - w / 2, s1: s + w / 2, back, front: back + depth, y0 };
}

/** Portières tied back: where they hang along a run, from the rod down, and how far out. */
export interface Hangings {
  readonly run: Run;
  readonly s0: number;
  readonly s1: number;
  readonly top: number;
  readonly d: number;
}

/** A pair of velvet portières under a gilt cornice, each drawn to its side by a band at `tie` over the floor. */
export function portieres(fit: Fit, { run, s0, s1, top, d }: Hangings, velvet: Skin, tie = 1.42): void {
  const [nu, nv] = [14, 7];
  const half = (s1 - s0) / 2;
  const rows = Array.from({ length: nv + 1 }, (_, j) => j / nv);
  const band = tie / (top - F);
  // More rows about the band, where the cloth narrows.
  const heights = rows.map((v) => (v < 0.4 ? (v / 0.4) * band : band + ((v - 0.4) / 0.6) * (1 - band)));
  for (const way of [-1, 1] as const) {
    const edge = way < 0 ? s0 : s1;
    const width = (v: number): number => {
      if (v <= band) return 0.17 + 0.26 * (1 - v / band) ** 0.7;
      const t = (v - band) / (1 - band);
      return 0.17 + (half + 0.03 - 0.17) * t ** 1.55;
    };
    const point = (i: number, j: number): V3 => {
      const v = heights[j] ?? 0;
      // i runs to the viewer's right; u runs from the side the cloth is tied to toward the middle.
      const u = way < 0 ? i / nu : 1 - i / nu;
      const w = width(v);
      const gather = Math.min(1, w / 0.45);
      const fold = Math.sin(u * 21 + (way < 0 ? 0.4 : 1.9)) * (0.03 + 0.035 * gather) + Math.sin(u * 8.3 + 1) * 0.018;
      const sag = v > band ? 0.05 * Math.sin(Math.PI * Math.min(1, (v - band) / (1 - band))) * u : 0;
      return run.at(edge - way * w * u, F + v * (top - F) - sag * 0.4, d + 0.06 + fold + (Math.abs(v - band) < 0.02 ? 0.02 : 0));
    };
    drape(fit, run, nu, nv, point, 0.014, velvet, (i, j) => [(way < 0 ? 1 - i / nu : i / nu) * width(heights[j] ?? 0), (heights[j] ?? 0) * (top - F)]);
    const b0 = way < 0 ? s0 - 0.015 : s1 - 0.19;
    fit.box(run, b0, b0 + 0.205, F + tie - 0.035, F + tie + 0.03, d - 0.04, d + 0.165, leaf, FACE.front | FACE.left | FACE.right | FACE.top | FACE.bottom);
  }
  // The cornice that hides the rod, with a short valance under it.
  fit.moulding(run, s0 - 0.1, s1 + 0.1, [[0, top - 0.06], [d + 0.15, top - 0.06], [d + 0.15, top - 0.02], [d + 0.18, top], [d + 0.18, top + 0.045], [d + 0.21, top + 0.075], [0, top + 0.075]], (i) => (i === 1 || i === 3 ? leaf : gilt), [0, 0], true);
  const n = 14;
  drape(fit, run, n, 1, (i, j) => run.at(s0 - 0.07 + ((s1 - s0 + 0.14) * i) / n, top - (j === 0 ? 0.33 - 0.055 * Math.abs(Math.sin((i * Math.PI * 3) / n)) : 0.05), d + 0.155 + 0.014 * Math.sin(i * 2.3)), 0.008, velvet, (i, j) => [((s1 - s0) * i) / n + 0.06, j === 0 ? 0 : 0.28]);
}

/** A white curtain drawn across, its foot on the floor and its folds clear of the skirting. */
function closedCurtain(fit: Fit, { run, s0, s1, top, d }: Hangings): void {
  const n = 18;
  drape(fit, run, n, 1, (i, j) => run.at(s0 + ((s1 - s0) * i) / n, j === 0 ? F - 0.004 : top, d + 0.02 * Math.sin(i * 2.05) + 0.008 * Math.sin(i * 0.7)), 0.006, white, (i, j) => [((s1 - s0) * i) / n, j === 0 ? 0 : top - F]);
}

/** A chair either side of a piece, `off` from the wall's middle: the second is the first moved along. */
function chairs(fit: Fit, name: string, off: number, woods: Woods, pad: Skin, width = 0.52): void {
  const first = on(name, -off, width, width - 0.02);
  const { run, s0 } = first;
  const start = fit.mark;
  chair(fit, first, woods, pad);
  fit.again(start, fit.mark, run.plan(s0, 0), run.plan(s0 + 2 * off, 0), 0);
}

/** Two sloping labels either side of a piece. */
function labels(fit: Fit, name: string, off: number, d: number): void {
  const run = wall(name);
  for (const way of [-1, 1]) labelStand(fit, run, run.length / 2 + way * off, d, F);
}

/** An open book, its leaves rising a little from the fold to their edges. */
function book(fit: Fit, { run, s0, s1, back, front, y0 }: Spot): void {
  const m = (s0 + s1) / 2;
  const page = skin('card', '#dcd7cb');
  for (const [a, b] of [[s0, m], [m, s1]] as const) {
    const y = (s: number): number => y0 + (s === m ? 0.022 : 0.045);
    const [p, q, r, t] = [run.at(a, y(a), front), run.at(b, y(b), front), run.at(b, y(b), back), run.at(a, y(a), back)];
    const [u, v, w, x] = [run.at(a, y0, front), run.at(b, y0, front), run.at(b, y0, back), run.at(a, y0, back)];
    const [half, high] = [(b - a) / 2, (front - back) * 0.35];
    const none: readonly [number, number] = [0, 0];
    fit.quad(p, q, r, t, page, [-half, -high], [half, -high], [half, high], [-half, high]);
    fit.quad(u, v, q, p, paper, none, none, none, none);
    if (a === s0) fit.quad(x, u, p, t, paper, none, none, none, none);
    else fit.quad(v, w, r, q, paper, none, none, none, none);
    fit.quad(x, w, v, u, board, none, none, none, none);
  }
}

/** A panel of text by a doorway: 0.62 x 0.86 m, or 0.8 x 1 m where it introduces a room. Its lines are drawn (lehman-painted.ts). */
function textPanel(fit: Fit, name: string, at: number, large = false): void {
  const run = wall(name);
  const s = run.length / 2 + at;
  const [w, h] = large ? [0.4, 0.5] : [0.31, 0.43];
  const y = F + 1.6;
  const d = 0.014;
  fit.box(run, s - w, s + w, y - h, y + h, 0, d, paper, FACE.left | FACE.right | FACE.top | FACE.bottom);
  fit.quad(run.at(s - w, y - h, d), run.at(s + w, y - h, d), run.at(s + w, y + h, d), run.at(s - w, y + h, d), skin('card', '#dcd7cb', large ? 2 : 1), [-w, -h], [w, -h], [w, h], [-w, h]);
}

/** 956, as #170 shows it. */
function gallery956(fit: Fit): void {
  fit.within(middleOf('956/'));
  stand(fit, on('956/outer', 0, 1.94, 0.74, F, 0.02), 0.17, board);
  chest(fit, on('956/outer', 0, 1.7, 0.6, F + 0.17, 0.08), 0.72, BLACK, 1);
  labels(fit, '956/outer', 1.3, 0.62);
  // By the door to 957, on a stand of its own; its glass case is in lehman-cases.ts.
  const by = on('956/957', 2.34, 0.84, 0.5, F + 0.17, 0.05);
  stand(fit, on('956/957', 2.34, 1.0, 0.6, F, 0.02), 0.17, board);
  credenza(fit, by, 0.92, walnut, gilt, 1, 0);
  // The curtained end of the wall toward 955.
  const run = wall('956/955');
  const hang: Hangings = { run, s0: 0.42, s1: 2.42, top: ROOM_CEILING_Y - 0.42, d: 0.125 };
  closedCurtain(fit, { ...hang, s0: hang.s0 + 0.09, s1: hang.s1 - 0.09, d: 0.064, top: hang.top - 0.03 });
  portieres(fit, hang, crimson, 1.55);
  credenza(fit, on('956/955', -0.05, 1.05, 0.46), 0.95, walnut, gilt, 2, 0);
  credenza(fit, on('956/ring', 0, 2.3, 0.52), 0.98, walnut, gilt, 3, 0.2);
  chairs(fit, '956/ring', 1.72, WALNUT, redPad);
}

/** 952, the other crimson room. */
function gallery952(fit: Fit): void {
  fit.within(middleOf('952/'));
  stand(fit, on('952/outer', 0, 1.98, 0.74, F, 0.02), 0.17, board);
  chest(fit, on('952/outer', 0, 1.74, 0.6, F + 0.17, 0.08), 0.74, GILDED, 3);
  labels(fit, '952/outer', 1.34, 0.62);
  chairs(fit, '952/outer', 2.35, WALNUT, redPad);
  credenza(fit, on('952/ring', 0, 2.5, 0.52), 1, walnut, gilt, 3, 0.2);
  chairs(fit, '952/ring', 2.05, WALNUT, redPad);
}

/** The pieces of the other rooms. */
function others(fit: Fit): void {
  const into = (room: string): void => { fit.within(middleOf(`${room}/`)); };
  into('953');
  chest(fit, on('953/outer', 0, 1.6, 0.56), 0.66, BLACK, 2);
  credenza(fit, on('953/ring', 0, 1.9, 0.5), 1.15, ebony, gilt, 2, 0.16);
  chairs(fit, '953/ring', 1.55, BLACK, greenPad);
  into('954');
  bench(fit, on('954/ring', 0, 1.5, 0.45, F, 3), oakWood, leather);
  into('955');
  bench(fit, on('955/outer', 0, 1.9, 0.5, F, 3.6), oakWood, leather);
  into('957');
  credenza(fit, on('957/outer', 0, 1.35, 0.5), 0.84, mahogany, gilt, 2, 0.14);
  chairs(fit, '957/outer', 1.25, GILDED, bluePad, 0.5);
  credenza(fit, on('957/ring', 0, 2.2, 0.52), 0.9, mahogany, gilt, 3, 0.2);
  chairs(fit, '957/ring', 1.7, GILDED, bluePad, 0.5);
  into('958');
  chest(fit, on('958/ring', 0, 1.8, 0.6), 0.72, WALNUT, 2);
  chairs(fit, '958/ring', 1.4, BLACK, greenPad);
  bench(fit, on('958/ring', 0, 1.5, 0.45, F, 3), oakWood, leather);
  into('959');
  bench(fit, on('959/960', -0.6, 1.5, 0.45, F, 2.6), oakWood, leather);
  chest(fit, on('959/end', 0, 1.5, 0.55), 0.66, WALNUT, 1);
  into('960');
  bench(fit, on('960/corridor-s', -0.6, 1.5, 0.45, F, 3.2), oakWood, leather);
  credenza(fit, on('960/east', 0, 1.6, 0.5), 0.92, walnut, gilt, 2, 0);
  chairs(fit, '960/east', 1.35, WALNUT, greenPad);
  book(fit, on('960/east', 0, 0.52, 0.34, F + 0.92, 0.11));
  textPanel(fit, '960/outer', 0, true);
  for (const [room, at] of [['corridor-n', -2.55], ['corridor-s', 2.55]] as const) {
    into(room);
    textPanel(fit, `${room}/ring`, at);
  }
  // Benches in the ring, before the openings on the court.
  into('ring');
  for (const side of ['ring/southwest', 'ring/northwest']) bench(fit, on(side, -0.6, 1.5, 0.45, F - 0.012, 3), oakWood, leather);
  textPanel(fit, 'ring/west', -2.55);
}

/** Everything that stands or hangs in the rooms without a record. */
export function furnishings(fit: Fit): void {
  gallery956(fit);
  others(fit);
  gallery952(fit);
  const door = wall('952/951');
  portieres(fit, { run: door, s0: 2.42, s1: 4.56, top: ROOM_CEILING_Y - 0.62, d: 0.08 }, crimson, 1.5);
}
