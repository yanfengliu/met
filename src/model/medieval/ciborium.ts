/**
 * The marble ciborium from Santo Stefano in Fiano Romano (The Met, 09.92.3, about 1150, 5.49 m high), which stands on the axis of gallery 304 (docs/research/
 * interior-images.md #183): four veined columns with leafy capitals, an architrave with a fine red band, a square tier of colonnettes, an eight-sided one,
 * a bell-shaped roof of eight faces and a lantern. It is in none of the gallery's records in the model, so it carries no label. Read on #183 at 110 pixels
 * to the metre; set 1.4 m west of its place there, clear of the walk between the corridors to galleries 300 and 301.
 */
import { Matrix4 } from '../collection/armour/vec.js';
import type { P2, P3, Pen } from './pen.js';
import { FLOOR, stuff } from './tones.js';

export const CIBORIUM = { x: 0, z: -72.95, half: 1.12 } as const;
const moved = (x: number, z: number): Matrix4 => new Matrix4().makeTranslation(CIBORIUM.x + x, 0, CIBORIUM.z + z);
const MARBLE = stuff('#cbc4b4', 0.5, 'marble');
const CARVED = stuff('#cfc8b8', 0.68, 'carved');
const ROOF = stuff('#aca392', 0.8, 'carved');
const RED = stuff('#7d4038', 0.7, 'plaster');

function capital(pen: Pen, x: number, z: number, y: number): void {
  const at = (r: number, h: number, a: number): P3 => [x + r * Math.cos(a), y + h, z + r * Math.sin(a)];
  pen.use(CARVED);
  // Two rows of leaves that curl away from a bell, under a square abacus.
  for (const [low, tall, r, lift, turn] of [[0, 0.19, 0.115, 0.075, 0], [0.1, 0.25, 0.125, 0.09, Math.PI / 8]] as const) {
    for (let k = 0; k < 8; k += 1) {
      const a = turn + (Math.PI * k) / 4;
      const w = 0.36;
      const [f0, f1, m0, m1, t] = [at(r, low, a - w), at(r, low, a + w), at(r + 0.02, low + tall * 0.65, a - w * 0.8), at(r + 0.02, low + tall * 0.65, a + w * 0.8), at(r + lift, low + tall, a)];
      pen.face([f1, f0, m0, m1]);
      pen.face([m1, m0, t]);
      pen.face([m0, m1, at(r + lift * 0.6, low + tall * 0.86, a)]);
    }
  }
  pen.lathe([[0.11, y], [0.115, y + 0.18], [0.15, y + 0.33]].map(([r = 0, h = 0]): P2 => [r, h]), 8, 80);
  pen.box(x - 0.165, y + 0.33, z - 0.165, x + 0.165, y + 0.38, z + 0.165);
}

function column(pen: Pen, x: number, z: number): void {
  pen.use(CARVED).box(x - 0.18, FLOOR, z - 0.18, x + 0.18, FLOOR + 0.13, z + 0.18, 'y');
  pen.lathe([[0.165, FLOOR + 0.13], [0.175, FLOOR + 0.17], [0.15, FLOOR + 0.21], [0.135, FLOOR + 0.24], [0.15, FLOOR + 0.27], [0.125, FLOOR + 0.31]], 12, 70);
  pen.use(MARBLE);
  pen.lathe([[0.125, FLOOR + 0.31], [0.118, FLOOR + 1.3], [0.108, FLOOR + 2.36]], 12);
}

/** A small column between two slabs. */
function colonnette(pen: Pen, x: number, z: number, y: number, tall: number, r: number): void {
  pen.with(new Matrix4().makeTranslation(x, y, z), () => { pen.lathe([[1.3 * r, 0], [0.88 * r, tall - 0.11], [1.9 * r, tall]], 5, 80); });
}

/** An eight-sided ring's corner, `r` to the middle of its sides, a side facing each way of the frame. */
const corner = (r: number, k: number): P2 => { const a = Math.PI / 8 + (Math.PI * k) / 4; const q = r / Math.cos(Math.PI / 8); return [q * Math.cos(a), q * Math.sin(a)]; };

/** Eight flat faces from one ring up to the next, or down their inside. */
function faces(pen: Pen, r0: number, y0: number, r1: number, y1: number, inside = false): void {
  for (let k = 0; k < 8; k += 1) {
    const [a, b, c, d] = [corner(r0, k), corner(r0, k + 1), corner(r1, k + 1), corner(r1, k)];
    const ring: P3[] = [[b[0], y0, b[1]], [a[0], y0, a[1]], [d[0], y1, d[1]], [c[0], y1, c[1]]];
    const round = r1 < 1e-6 ? ring.slice(0, 3) : ring;
    pen.face(inside ? round.reverse() : round);
  }
}

export function ciborium(pen: Pen): void {
  const { half } = CIBORIUM;
  const held = [-0.93, 0.93];
  for (const x of held) for (const z of held) {
    pen.at(moved(x, z));
    column(pen, 0, 0);
    capital(pen, 0, 0, FLOOR + 2.36);
  }
  pen.at(moved(0, 0)).use(MARBLE);
  // The architrave: four beams with a red band let into their faces.
  const [y0, y1] = [FLOOR + 2.74, FLOOR + 2.97];
  for (const s of [-1, 1]) {
    pen.box(-half, y0, s > 0 ? half - 0.3 : -half, half, y1, s > 0 ? half : -half + 0.3);
    pen.box(s > 0 ? half - 0.3 : -half, y0, -half + 0.3, s > 0 ? half : -half + 0.3, y1, half - 0.3, 'zZ');
  }
  pen.use(RED);
  for (const s of [-1, 1]) {
    pen.box(-half + 0.02, y0 + 0.13, s > 0 ? half : -half - 0.004, half - 0.02, y0 + 0.17, s > 0 ? half + 0.004 : -half);
    pen.box(s > 0 ? half : -half - 0.004, y0 + 0.13, -half + 0.02, s > 0 ? half + 0.004 : -half, y0 + 0.17, half - 0.02);
  }
  pen.use(MARBLE).box(-half - 0.05, y1, -half - 0.05, half + 0.05, y1 + 0.05, half + 0.05);
  pen.use(CARVED);
  const tier = y1 + 0.05;
  for (let k = 0; k < 6; k += 1) {
    const u = -1.02 + (2.04 * k) / 5;
    for (const s of [-1, 1]) {
      colonnette(pen, u, s * 1.02, tier, 0.42, 0.036);
      if (k > 0 && k < 5) colonnette(pen, s * 1.02, u, tier, 0.42, 0.036);
    }
  }
  pen.use(MARBLE).box(-half - 0.02, tier + 0.42, -half - 0.02, half + 0.02, tier + 0.52, half + 0.02);
  const eight = tier + 0.52;
  pen.use(CARVED);
  for (let k = 0; k < 8; k += 1) {
    const [a, b] = [corner(0.98, k), corner(0.98, k + 1)];
    colonnette(pen, a[0], a[1], eight, 0.34, 0.034);
    colonnette(pen, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, eight, 0.34, 0.034);
  }
  const eave = eight + 0.34;
  pen.use(MARBLE);
  faces(pen, 1.1, eave, 1.13, eave + 0.07);
  faces(pen, 0.9, eave, 1.1, eave, true);
  pen.use(ROOF);
  const roof: readonly P2[] = [[1.13, eave + 0.07], [0.86, eave + 0.25], [0.6, eave + 0.47], [0.4, eave + 0.72]];
  for (let k = 0; k + 1 < roof.length; k += 1) {
    const [a, b] = [roof[k] ?? [0, 0], roof[k + 1] ?? [0, 0]];
    faces(pen, a[0], a[1], b[0], b[1]);
    faces(pen, a[0] - 0.04, a[1], b[0] - 0.04, b[1], true);
  }
  const crown = eave + 0.72;
  pen.use(MARBLE);
  faces(pen, 0.4, crown, 0.47, crown + 0.03);
  faces(pen, 0.47, crown + 0.03, 0.47, crown + 0.09);
  faces(pen, 0.47, crown + 0.09, 0, crown + 0.09);
  pen.use(CARVED);
  for (let k = 0; k < 8; k += 1) { const a = corner(0.35, k); colonnette(pen, a[0], a[1], crown + 0.09, 0.3, 0.03); }
  pen.use(ROOF);
  faces(pen, 0.41, crown + 0.39, 0.45, crown + 0.44);
  faces(pen, 0.3, crown + 0.39, 0.41, crown + 0.39, true);
  faces(pen, 0.45, crown + 0.44, 0.3, crown + 0.56);
  faces(pen, 0.3, crown + 0.56, 0, crown + 0.84);
  pen.at(null);
}
