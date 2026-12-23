/** The medieval galleries' ironwork and furniture (./works.ts), after The Met's pictures: a firedog, a stand, a fireback, a book rest, a crib, a table. */
import type { P2, P3 } from './pen.js';
import { stuff } from './tones.js';
import { BLUE, boss, crowd, facingUp, FLESH, GILT, GOLD, GREEN, hoop, IRON, lancet, patch, person, put, round, SILVER, WOOD } from './work-parts.js';
import type { Draw } from './work-parts.js';

/** A wrought-iron firedog with a lizard's head and a ring on each of its two uprights (468494). */
export const andiron: Draw = (pen, { w, h, d }) => {
  const z = d / 2 - 0.1;
  pen.use(IRON).box(-0.02, 0.09, -d / 2, 0.02, 0.135, z);
  pen.box(-0.022, 0, -d / 2, 0.022, 0.135, -d / 2 + 0.045, 'y');
  pen.tube([[0, 0.12, z], [0, 0.95 * h, z]], [0.036, 0.024], 6);
  pen.tube([[0.06, 0.13, z + 0.045], [0.07, 0.6 * h, z + 0.05]], [0.026, 0.017], 6);
  for (const s of [-1, 1]) pen.tube([[0, 0.17, z], [s * 0.08, 0.2, z + 0.03], [s * 0.15, 0.09, z + 0.06], [s * 0.47 * w, 0, z + 0.08]], [0.03, 0.03, 0.026, 0.03], 5);
  for (const [x, y, dz, r] of [[0, 0.95 * h, 0, 1], [0.07, 0.6 * h, 0.05, 0.75]] as const) {
    pen.tube([[x - 0.07 * r, y - 0.005, z + dz], [x, y + 0.02 * r, z + dz], [x + 0.09 * r, y + 0.012 * r, z + dz], [x + 0.13 * r, y, z + dz]], [0.012 * r, 0.032 * r, 0.026 * r, 0.012 * r], 6);
    for (const s of [-1, 1]) pen.tube([[x, y + 0.03 * r, z + dz + s * 0.02], [x - 0.03 * r, y + 0.06 * r, z + dz + s * 0.03]], [0.012 * r, 0.002], 4);
    hoop(pen, x + 0.085 * r, y - 0.075 * r, z + dz + 0.012, 0.062 * r, 0.07 * r, 0.008 * r, 10, 5);
  }
};

/** An openwork iron stand: buttressed corners, rows of lancets, a wheel of tracery (841757). */
export const ironStand: Draw = (pen, { w, h }) => {
  const x = w / 2;
  pen.use(IRON);
  for (const y of [0.03, 0.945]) pen.box(-x + 0.02, y * h, -x + 0.02, x - 0.02, (y + 0.05) * h, x - 0.02);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { pen.box(s * x - (s > 0 ? 0.055 : 0), 0, t * x - (t > 0 ? 0.055 : 0), s * x + (s > 0 ? 0 : 0.055), 0.76 * h, t * x + (t > 0 ? 0 : 0.055), 'y'); pen.box(s * x - (s > 0 ? 0.045 : -0.01), 0.76 * h, t * x - (t > 0 ? 0.045 : -0.01), s * x + (s > 0 ? -0.01 : 0.045), h - 0.01, t * x + (t > 0 ? -0.01 : 0.045)); }
  for (const turn of [0, 1, 2, 3]) pen.with(put(0, 0, 0, (turn * Math.PI) / 2), () => {
    const z = x - 0.028;
    const r = 0.36 * w;
    const wheel = (r0: number, n: number): P3[] => round(0, 0.55 * h, r0, r0, n).map(([a, b]): P3 => [a, b, z]);
    pen.tube(wheel(r, 14), 0.012, 3, true);
    pen.tube(wheel(0.1 * w, 6), 0.009, 3, true);
    for (let k = 0; k < 8; k += 1) { const a = (Math.PI * k) / 4; pen.tube([[0.1 * w * Math.cos(a), 0.55 * h + 0.1 * w * Math.sin(a), z], [r * Math.cos(a + 0.3), 0.55 * h + r * Math.sin(a + 0.3), z]], 0.008, 3); }
    for (let k = 1; k < 6; k += 1) { const a = -x + 0.05 + ((w - 0.1) * k) / 6; pen.box(a - 0.007, 0.07 * h, z - 0.008, a + 0.007, (0.26 + 0.045 * Math.abs(k - 3)) * h, z + 0.008, 'yYz'); pen.box(a - 0.007, 0.78 * h, z - 0.008, a + 0.007, 0.95 * h, z + 0.008, 'yYz'); }
  });
};

/** An iron plate for the back of a hearth, with scenes in low relief under a round head (34012). */
export const fireback: Draw = (pen, { w, h }) => {
  const x = w / 2;
  const edge = (r: number): P2[] => [[-r * x, 0.012 / r], [r * x, 0.012 / r], [r * x, 0.72 * h * r + 0.05], ...Array.from({ length: 9 }, (_, k): P2 => { const a = (Math.PI * (k + 0.5)) / 9; return [0.8 * r * x * Math.cos(a), 0.74 * h * r + 0.05 + 0.2 * h * Math.sin(a)]; }), [-r * x, 0.72 * h * r + 0.05]];
  pen.use(IRON).board(edge(1), -0.012, 0.006);
  const ring = edge(0.96);
  pen.tube(ring.map(([a, b]): P3 => [a, b, 0.008]), 0.012, 3, true);
  pen.box(-0.94 * x, 0.46 * h, 0.006, 0.94 * x, 0.475 * h, 0.018, 'z');
  crowd(pen, -0.85 * x, 0.85 * x, 0.5 * h, 0.006, 0.28 * h, 7, [IRON], IRON);
  crowd(pen, -0.3 * x, 0.3 * x, 0.8 * h, 0.006, 0.16 * h, 3, [IRON], IRON);
  // Two knights ride at each other, flat against the plate.
  const rider: readonly P2[] = [[0.05, 0], [0.08, 0], [0.09, 0.07], [0.11, 0.1], [0.12, 0.13], [0.17, 0.12], [0.18, 0.14], [0.12, 0.2], [0.06, 0.17], [0.05, 0.25], [0.03, 0.31], [-0.02, 0.31], [-0.03, 0.24], [-0.05, 0.16], [-0.1, 0.16], [-0.13, 0.08], [-0.12, 0.0], [-0.09, 0], [-0.08, 0.07], [0.03, 0.08]];
  for (const s of [-1, 1]) {
    const at = rider.map(([a, b]): P2 => [s * (0.42 * x - a * 0.95), 0.07 * h + 1.05 * b]);
    pen.board(s < 0 ? at : at.reverse(), 0.004, 0.018, 'fs');
    pen.tube([[s * 0.5 * x, 0.07 * h + 0.2, 0.024], [0, 0.07 * h + 0.24, 0.024]], 0.005, 3);
  }
};
export const spitBracket: Draw = (pen, { w, h, d }) => {
  pen.use(IRON).tube([[0, 0, -0.4 * d], [0, h, -0.4 * d]], [0.02, 0.013], 5);
  for (const s of [-1, 1]) pen.tube([[0, 0.05, -0.4 * d], [s * 0.45 * w, 0.02, -0.2 * d], [s * 0.45 * w, 0.0, 0.1 * d]], 0.012, 5);
  pen.tube([[0, 0.8 * h, -0.4 * d], [0, 0.62 * h, 0.2 * d], [0, 0.66 * h, 0.45 * d], [0, 0.8 * h, 0.45 * d], [0, 0.82 * h, 0.36 * d]], [0.012, 0.012, 0.011, 0.01, 0.004], 5);
  pen.tube([[0, 0.3 * h, -0.4 * d], [0, 0.5 * h, 0.05 * d], [0, 0.62 * h, 0.2 * d]], 0.009, 4);
  for (const y of [0.35, 0.55, 0.75]) hoop(pen, 0.05, y * h, -0.38 * d, 0.045, 0.04, 0.006, 8, 4);
};
/** A lattice of iron bands riveted over a small door (466302). */
export const ironDoor: Draw = (pen, { w, h }) => {
  pen.use(stuff('#4d4743', 0.6, 'plaster')).box(-w / 2, 0, -0.007, w / 2, h, 0.001);
  pen.use(IRON);
  for (const s of [-1, 1]) for (let k = -2; k <= 2; k += 1) {
    const [x0, x1] = [k * 0.25 * w - s * 0.5 * h * 0.5, k * 0.25 * w + s * 0.5 * h * 0.5];
    const clamp = (x: number): number => Math.max(-0.47 * w, Math.min(0.47 * w, x));
    const yAt = (x: number): number => 0.5 * h + ((x - k * 0.25 * w) / (s * 0.5)) ;
    const [a, b] = [clamp(x0), clamp(x1)];
    pen.tube([[a, Math.max(0.02, Math.min(h - 0.02, yAt(a))), 0.003], [b, Math.max(0.02, Math.min(h - 0.02, yAt(b))), 0.003]], 0.005, 4);
  }
  for (let i = 0; i < 5; i += 1) for (let j = 0; j < 5; j += 1) boss(pen, (-0.4 + 0.2 * i) * w, (0.1 + 0.2 * j) * h, 0.004, 0.013, 0.013, 0.007, 6);
  hoop(pen, 0.38 * w, 0.5 * h, 0.012, 0.02, 0.026, 0.004, 8, 4);
};
/** A folding iron book rest: two crossed frames and a leather sling (468242). */
export const lectern: Draw = (pen, { w, h, d }) => {
  pen.use(IRON);
  for (const x of [-0.46, 0.46]) for (const s of [-1, 1]) pen.tube([[x * w, 0.01, -s * 0.46 * d], [x * w, 0.99 * h, s * (s > 0 ? 0.3 : 0.46) * d]], 0.008, 5);
  for (const [y, z] of [[0.01, 0.46], [0.01, -0.46], [0.99, 0.3], [0.99, -0.46]] as const) pen.tube([[-0.46 * w, y * h, z * d], [0.46 * w, y * h, z * d]], 0.008, 5);
  pen.use(stuff('#6b3f26', 0.6, 'plaster'));
  const sling: P3[] = [[0, 0.99 * h, 0.3 * d], [0, 0.62 * h, 0.02 * d], [0, 0.68 * h, -0.12 * d], [0, 0.99 * h, -0.46 * d]];
  for (let k = 0; k + 1 < sling.length; k += 1) { const [a, b] = [sling[k], sling[k + 1]]; if (a && b) { pen.face([[-0.4 * w, a[1], a[2]], [0.4 * w, a[1], a[2]], [0.4 * w, b[1], b[2]], [-0.4 * w, b[1], b[2]]]); pen.face([[0.4 * w, a[1], a[2]], [-0.4 * w, a[1], a[2]], [-0.4 * w, b[1], b[2]], [0.4 * w, b[1], b[2]]]); } }
};

/** The infant's crib on its stand, angels on its four posts, pearled cushions inside (465966). */
export const crib: Draw = (pen, { w, h, d }) => {
  const [x, z] = [w / 2 - 0.015, d / 2 - 0.015];
  const painted = stuff('#a5563f', 0.5, 'plaster');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pen.use(SILVER).box(sx * x - 0.011, 0, sz * z - 0.011, sx * x + 0.011, 0.72 * h, sz * z + 0.011, 'y');
    pen.use(GILT).box(sx * x - 0.015, 0.7 * h, sz * z - 0.015, sx * x + 0.015, 0.74 * h, sz * z + 0.015);
    person(pen, put(sx * x, 0.74 * h, sz * z, sx * 0.8), { h: 0.24 * h, robe: GILT, flesh: FLESH, wide: 1.2, half: true });
  }
  for (const s of [-1, 1]) {
    pen.with(put(s * x, 0, 0, (s * Math.PI) / 2), () => {
      pen.use(painted).board(lancet(0, 0.3 * h, 0.9 * z, 0.52 * h, 0.2 * h), -0.004, 0.004);
      pen.use(GREEN);
      for (let k = 0; k < 7; k += 1) { pen.use(k % 3 === 0 ? GOLD : k % 3 === 1 ? GREEN : FLESH); boss(pen, 0.6 * z * Math.cos(2.4 * k) * Math.sqrt((k + 1) / 9), 0.48 * h + 0.11 * h * Math.sin(2.4 * k) * Math.sqrt((k + 1) / 9), 0.004, 0.011, 0.011, 0.006, 5); }
      pen.use(painted).tube([[-0.9 * z, 0.05 * h, 0], [-0.5 * z, 0.2 * h, 0], [0, 0.25 * h, 0], [0.5 * z, 0.2 * h, 0], [0.9 * z, 0.05 * h, 0]], 0.006, 3);
    });
    pen.use(painted).box(-x, 0.34 * h, s * z - 0.004, x, 0.47 * h, s * z + 0.004);
    for (let k = 0; k < 7; k += 1) pen.with(put(0, 0, s * (z + 0.005), s > 0 ? 0 : Math.PI), () => { pen.use(k % 2 === 0 ? BLUE : SILVER); patch(pen, lancet(-0.85 * x + (1.7 * x * k) / 6, 0.36 * h, 0.011, 0.41 * h, 0.03 * h, 2), 0); });
    pen.use(GILT).tube([[-x, 0.6 * h, s * z], [x, 0.6 * h, s * z]], 0.004, 5);
  }
  const silk = stuff('#8d1f45', 0.5, 'plaster');
  pen.use(silk).box(-x + 0.015, 0.3 * h, -z + 0.01, x - 0.015, 0.45 * h, z - 0.01);
  pen.with(put(-0.45 * x, 0.47 * h, 0, 0, 0), () => { pen.skin(7, 3, (i, j) => { const [a, b] = [(2 * Math.PI * i) / 7, -Math.PI / 2 + (Math.PI * j) / 3]; return [0.045 * Math.cos(b) * Math.cos(a), 0.018 + 0.02 * Math.sin(b), 0.055 * Math.cos(b) * Math.sin(a)]; }, true); });
  for (let k = 0; k < 7; k += 1) { pen.use(stuff('#f1ece0', 0.3, 'plaster')); pen.with(facingUp(-x + 0.05 + 0.03 * k, 0.45 * h, (k % 2 === 0 ? 1 : -1) * 0.028), () => { boss(pen, 0, 0, 0, 0.006, 0.006, 0.006, 4); }); }
};
/** A folding table of walnut and pine: two folding ends with linenfold on sledge feet, a pierced front and a thick top (467708). */
export const foldingTable: Draw = (pen, { w, h, d }) => {
  const x = w / 2;
  const deep = Math.min(d, 0.64) / 2;
  pen.use(WOOD).box(-x, h - 0.05, -deep, x, h, deep);
  pen.box(-x + 0.02, h - 0.065, -deep + 0.02, x - 0.02, h - 0.05, deep - 0.02);
  for (const s of [-1, 1]) {
    const [a, b] = [s * 0.42 * w, s * 0.33 * w];
    pen.box(Math.min(a, a - s * 0.045), 0.07, -0.72 * deep, Math.max(a, a - s * 0.045), h - 0.065, 0.72 * deep);
    pen.box(Math.min(a, a - s * 0.07), 0, -deep, Math.max(a, a - s * 0.07), 0.07, deep, 'y');
    pen.box(Math.min(a, b - s * 0.06), 0.07, 0.72 * deep - 0.03, Math.max(a, b - s * 0.06), h - 0.065, 0.72 * deep);
    // Linenfold: upright rounds on the front panels.
    for (let k = 0; k < 5; k += 1) pen.tube([[a - s * (0.045 + 0.022 * k), 0.13, 0.72 * deep], [a - s * (0.045 + 0.022 * k), h - 0.16, 0.72 * deep]], 0.009, 4);
    pen.box(Math.min(s * 0.42 * w, s * 0.5 * w), 0.3, 0.05, Math.max(s * 0.42 * w, s * 0.5 * w), 0.335, 0.1);
  }
  // The apron, cut to an ogee arch with cusps.
  const half = 0.27 * w;
  const foot = 0.3;
  pen.board([[-half, foot], [-half + 0.02, foot], [-half + 0.045, 0.42], [-half + 0.03, 0.47], [-half + 0.09, 0.53], [-0.06, 0.565], [0, 0.605], [0.06, 0.565], [half - 0.09, 0.53], [half - 0.03, 0.47], [half - 0.045, 0.42], [half - 0.02, foot], [half, foot], [half, h - 0.065], [-half, h - 0.065]], 0.72 * deep - 0.03, 0.72 * deep - 0.004);
  pen.box(-0.42 * w, 0.3, -0.02, 0.42 * w, 0.4, 0.02);
};
