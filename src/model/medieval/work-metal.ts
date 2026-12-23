/** The medieval galleries' vessels, crosses, shrines, figures in bronze and ironwork (./works.ts), after The Met's pictures of the pieces themselves. */
import { tone } from './pen.js';
import type { P2, P3, Pen, Tone } from './pen.js';
import { stuff } from './tones.js';
import { ball, BLUE, boss, BRONZE, crowd, facingUs, GILT, GLASS, GOLD, GREEN, hoop, IRON, IVORY, mini, patch, person, plate, put, RED, round, SILVER, TURQUOISE, VERDIGRIS, head } from './work-parts.js';
import type { Draw } from './work-parts.js';

const BRASS = tone('#dfc07c', 0.3, 0.95);
const JEWELS = [RED, BLUE, GREEN, stuff('#e7e2d4', 0.1, 'plaster')] as const;
const jewel = (k: number): Tone => JEWELS[k % 4] ?? RED;

/** A vessel turned from a profile given in parts of its width and height. */
export const turned = (metal: Tone, profile: readonly P2[], sides = 12, crease = 50): Draw => (pen, { w, h, d }) => {
  pen.use(metal).lathe(profile.map(([r, y]): P2 => [r * Math.min(w, d) * 0.5, y * h]), sides, crease);
};

/** The Antioch Chalice (468346): an egg-shaped cup in a vine's openwork, on a knop and a low foot. */
export const antioch: Draw = (pen, size) => {
  const { h } = size;
  const r = size.w / 2;
  turned(SILVER, [[0, 0], [0.5, 0], [0.48, 0.03], [0.16, 0.09]], 12)(pen, size, '');
  turned(GILT, [[0.16, 0.09], [0.24, 0.12], [0.24, 0.16], [0.15, 0.19]], 10)(pen, size, '');
  turned(SILVER, [[0.15, 0.19], [0.5, 0.265], [0.84, 0.45], [0.97, 0.66], [1, 1], [0.94, 1], [0.7, 0.42], [0, 0.28]], 14)(pen, size, '');
  const wall = (y: number): number => r * (0.8 + 0.2 * Math.min(1, (y - 0.42) / 0.3)) * (y < 0.42 ? 0.6 + (y - 0.28) * 1.4 : 1);
  pen.use(GILT);
  pen.lathe([[1.005 * r, 0.83 * h], [1.03 * r, 0.845 * h], [1.03 * r, 0.875 * h], [1.005 * r, 0.89 * h]], 14, 30);
  for (let k = 0; k < 10; k += 1) for (const [y, turn] of [[0.68, 0], [0.47, 0.5]] as const) {
    const a = (2 * Math.PI * (k + turn)) / 10;
    const q = wall(y) + 0.002;
    pen.with(put(q * Math.sin(a), y * h, q * Math.cos(a), a), () => { hoop(pen, 0, 0, 0, 0.024, 0.019, 0.003, 6, 3); if (k % 2 === 0) mini(pen, 0, -0.016, 0, 0.032, GILT, GILT); else boss(pen, 0, 0, 0, 0.011, 0.01, 0.005, 5); });
  }
};

export const goblet = turned(GOLD, [[0, 0], [0.52, 0], [0.13, 0.15], [0.21, 0.23], [0.13, 0.31], [0.7, 0.42], [1, 0.7], [0.97, 1], [0.9, 1], [0.76, 0.55], [0, 0.42]], 12);
export const bucket: Draw = (pen, size) => {
  turned(SILVER, [[0, 0], [0.62, 0], [0.76, 0.06], [0.96, 0.5], [1, 0.72], [0.93, 0.74], [0.62, 0.12], [0, 0.1]], 12)(pen, size, '');
  pen.tube(Array.from({ length: 8 }, (_, k): P3 => { const a = (Math.PI * k) / 7; return [0.48 * size.w * Math.cos(a), (0.72 + 0.26 * Math.sin(a)) * size.h, 0]; }), 0.004, 3);
};
/** A shallow drinking bowl with a flat handle at its side. */
export const handledBowl = (metal: Tone): Draw => (pen, { w, h, d }) => {
  const r = Math.min(w, d) / 2;
  pen.use(metal).lathe([[0, 0], [0.45 * r, 0], [0.92 * r, 0.6 * h], [r, h], [0.94 * r, h], [0.8 * r, 0.5 * h], [0, 0.12 * h]], 12, 40);
  const s = w >= d ? 0 : Math.PI / 2;
  pen.with(put(0, 0.8 * h, 0, s), () => {
    const end = Math.max(w, d) - r;
    pen.board(round(0, 0, 0.02, 0.026, 8), 0, 0.001, 'f');
    pen.tube([[0.97 * r, 0, -0.02], [end - 0.006, 0.004, -0.012], [end, 0.004, 0], [end - 0.006, 0.004, 0.012], [0.97 * r, 0, 0.02]], 0.0035, 3);
    pen.box(0.95 * r, 0, -0.024, 0.95 * r + 0.018, 0.004, 0.024);
  });
};

/** A dish set up on its edge to be seen, its middle in relief. */
export const standingPlate = (metal: Tone, drawn: (pen: Pen, r: number) => void): Draw => (pen, { h, d }) => {
  const r = h / 2;
  pen.with(facingUs(0, r, -d / 2), () => { pen.use(metal).lathe([[0, 0], [0.86 * r, 0.6 * d], [r, 0.88 * d], [0.86 * r, 0.8 * d], [0.72 * r, 0.42 * d], [0, 0.42 * d]], 20, 35); });
  pen.with(put(0, r, -0.06 * d), () => { drawn(pen, r); });
};
/** David and Goliath in three registers (464377). */
export const davidPlate = standingPlate(SILVER, (pen, r) => {
  crowd(pen, -0.42 * r, 0.42 * r, 0.33 * r, 0, 0.3 * r, 5, [SILVER], SILVER);
  crowd(pen, -0.62 * r, 0.62 * r, -0.27 * r, 0, 0.52 * r, 5, [SILVER], SILVER);
  crowd(pen, -0.3 * r, 0.3 * r, -0.62 * r, 0, 0.26 * r, 2, [SILVER], SILVER);
  pen.use(SILVER);
  for (const y of [0.3, -0.3]) pen.box(-0.62 * r, y * r - 0.004, 0, 0.62 * r, y * r + 0.002, 0.006, 'z');
});
/** A pelican with her young, in a ring of letters and lobes, beaten in brass (468639). */
export const pelicanPlate = standingPlate(BRASS, (pen, r) => {
  hoop(pen, 0, 0, 0, 0.46 * r, 0.46 * r, 0.025 * r, 18, 3);
  boss(pen, 0, -0.02 * r, 0, 0.17 * r, 0.24 * r, 0.09 * r, 8);
  pen.tube([[0, 0.16 * r, 0.03 * r], [-0.08 * r, 0.3 * r, 0.05 * r], [-0.1 * r, 0.2 * r, 0.08 * r], [-0.03 * r, 0.1 * r, 0.09 * r]], [0.05 * r, 0.04 * r, 0.045 * r, 0.01 * r], 5);
  pen.twin(() => { for (let k = 0; k < 4; k += 1) pen.tube([[0.12 * r, 0.05 * r, 0.02 * r], [0.3 * r, (0.28 - 0.14 * k) * r, 0.02 * r]], [0.04 * r, 0.012 * r], 3); });
  for (const x of [-0.18, 0, 0.18]) boss(pen, x * r, -0.33 * r, 0, 0.07 * r, 0.09 * r, 0.05 * r, 6);
  for (let k = 0; k < 18; k += 1) { const a = (Math.PI * k) / 9; boss(pen, 0.61 * r * Math.cos(a), 0.61 * r * Math.sin(a), 0, 0.075 * r, 0.075 * r, 0.03 * r, 4); }
});

/** A cross's outline with arms that widen to square ends, `w` by `h`. */
function crossOutline(w: number, h: number, bar: number, end: number, at: number): P2[] {
  const [x, b, e] = [w / 2, bar / 2, end / 2];
  const flare = 0.17 * Math.min(w, h);
  return [[-e, 0], [e, 0], [b, flare], [b, at - b], [x - flare, at - b], [x, at - e], [x, at + e], [x - flare, at + b], [b, at + b], [b, h - flare], [e, h], [-e, h], [-b, h - flare], [-b, at + b], [-x + flare, at + b], [-x, at + e], [-x, at - e], [-x + flare, at - b], [-b, at - b], [-b, flare]];
}
/** A processional cross: silver over wood with gilt ends, jewelled bands and the crucified Christ. */
export const processionalCross: Draw = (pen, { w, h, d }) => {
  const t = Math.min(0.022, d) / 2;
  const tang = 0.1 * h;
  pen.use(IRON).tube([[0, 0, 0], [0, tang + 0.01, 0]], 0.007, 6);
  pen.with(put(0, tang, 0), () => {
    const tall = h - tang;
    const [bar, end, at] = [0.15 * w, 0.34 * w, 0.56 * tall];
    pen.use(SILVER).board(crossOutline(w, tall, bar, end, at), -t, t);
    pen.use(GILT);
    const ends = [[0, 0.09 * tall], [0, 0.91 * tall], [-0.41 * w, at], [0.41 * w, at]] as const;
    for (const [x, y] of ends) { hoop(pen, x, y, t, 0.1 * w, 0.1 * w, 0.004, 8, 3); mini(pen, x, y - 0.07 * w, t, 0.14 * w, GILT, GILT); }
    ends.forEach(([x, y], k) => {
      const [bx, by, across] = k < 2 ? [0, y + (k === 0 ? 1 : -1) * 0.11 * tall, true] : [x - Math.sign(x) * 0.13 * w, at, false];
      pen.use(GILT);
      if (across) pen.box(-0.1 * w, by - 0.012 * tall, t, 0.1 * w, by + 0.012 * tall, t + 0.005, 'z');
      else pen.box(bx - 0.012 * tall, by - 0.1 * w, t, bx + 0.012 * tall, by + 0.1 * w, t + 0.005, 'z');
      for (const o of [-0.065, 0, 0.065]) { pen.use(jewel(k + Math.round(o * 40) + 3)); boss(pen, across ? o * w : bx, across ? by : by + o * w, t + 0.005, 0.011, 0.011, 0.005, 5); }
    });
    person(pen, put(0, at - 0.42 * w, t + 0.006), { h: 0.55 * w, robe: SILVER, flesh: SILVER, hair: GILT, half: true, wide: 0.8, arms: 'out' });
  });
};
/** A reliquary cross with crystal ends and enamels on a knop (464463). */
export const reliquaryCross: Draw = (pen, { w, h }) => {
  pen.use(IRON).tube([[0, 0, 0], [0, 0.17 * h, 0]], 0.006, 5);
  pen.use(GILT).with(put(0, 0.17 * h, 0), () => { pen.lathe([[0, -0.02], [0.03, 0], [0.032, 0.012], [0.012, 0.03], [0.012, 0.05]], 8, 40); });
  const at = 0.62 * h;
  pen.board(crossOutline(w, 0.8 * h, 0.1 * w, 0.2 * w, at - 0.2 * h).map(([x, y]): P2 => [x, y + 0.2 * h]), -0.007, 0.007);
  const ends = [[0, 0.24 * h], [0, 0.96 * h], [-0.44 * w, at], [0.44 * w, at]] as const;
  ends.forEach(([x, y], k) => { pen.use(k % 2 === 0 ? BLUE : GREEN); boss(pen, x, y, 0.007, 0.036, 0.036, 0.004, 10); mini(pen, x, y - 0.026, 0.01, 0.05, GILT, SILVER); });
  pen.use(BLUE);
  boss(pen, 0, at, 0.007, 0.05, 0.05, 0.004, 12);
  mini(pen, 0, at - 0.036, 0.011, 0.075, SILVER, SILVER, GOLD);
  for (const [x, y] of [[0.22 * w, at], [-0.22 * w, at], [0, 0.42 * h], [0, 0.8 * h]] as const) { pen.use(jewel(Math.round(9 * y + 5 * x + 7))); boss(pen, x, y, 0.007, 0.014, 0.014, 0.009, 7); }
};

/** A gabled box on four feet in gilt copper and enamel, with a crest along its ridge. */
export const chasse: Draw = (pen, { w, h, d }) => {
  const [x, z, foot, eave, ridge] = [w / 2, d / 2, 0.13 * h, 0.56 * h, 0.9 * h];
  pen.use(GILT);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pen.box(sx > 0 ? x - 0.1 * w : -x, 0, sz > 0 ? z - 0.02 : -z, sx > 0 ? x : -x + 0.1 * w, foot, sz > 0 ? z : -z + 0.02);
  pen.box(-x, foot, -z, x, eave, z, 'Y');
  pen.with(put(0, 0, 0, Math.PI / 2), () => { pen.board([[-z, eave], [z, eave], [0, ridge]], -x, x); });
  for (let k = 0; k < 9; k += 1) pen.box(-x + (w * (k + 0.25)) / 9, ridge - 0.01 * h, -0.003, -x + (w * (k + 0.75)) / 9, ridge + 0.05 * h, 0.003, 'y');
  pen.box(-x, ridge + 0.05 * h, -0.004, x, h, 0.004);
  // Blue fields with gilt people and roundels, on the front below and on the roof.
  const inset = 0.05 * w;
  pen.use(BLUE);
  plate(pen, -x + inset, foot + 0.03 * h, x - inset, eave - 0.03 * h, z + 0.0006);
  crowd(pen, -x + inset, x - inset, foot + 0.04 * h, z + 0.001, eave - foot - 0.08 * h, 5, [GILT], GILT, TURQUOISE);
  const lean = Math.atan2(z, ridge - eave);
  pen.with(put(0, eave, z, 0, lean), () => {
    const tall = Math.hypot(z, ridge - eave);
    pen.use(BLUE);
    plate(pen, -x + inset, 0.08 * tall, x - inset, 0.94 * tall, 0.0006);
    crowd(pen, -x + inset, x - inset, 0.1 * tall, 0.001, 0.78 * tall, 5, [GILT], GILT, TURQUOISE);
  });
  for (const s of [-1, 1]) pen.with(put(s * x, 0, 0, (s * Math.PI) / 2), () => { pen.use(BLUE); plate(pen, -0.7 * z, foot + 0.03 * h, 0.7 * z, eave - 0.02 * h, 0.0006); mini(pen, 0, foot + 0.05 * h, 0.001, eave - foot - 0.05 * h, GILT, GILT, TURQUOISE); });
};

/** The Tabernacle of Cherves (464604) with its wings open: a gabled shrine lined with enamel, the Descent from the Cross in gilt relief, six roundels. */
export const tabernacle: Draw = (pen, { h }) => {
  const [x, z, foot, eave] = [0.24, 0.13, 0.07 * h, 0.6 * h];
  // The enamelled back stands a millimetre inside the gilt frame's faces.
  const lap = 0.001;
  const gable: P2[] = [[-x + lap, foot + lap], [x - lap, foot + lap], [x - lap, eave], [0, 0.95 * h], [-x + lap, eave]];
  pen.use(BLUE).board(gable, -z + lap, -z + 0.012);
  pen.use(GILT);
  for (const s of [-1, 1]) {
    pen.box(s > 0 ? x - 0.012 : -x, foot, -z, s > 0 ? x : -x + 0.012, eave, z);
    pen.box(s > 0 ? x - 0.05 : -x, 0, z - 0.05, s > 0 ? x : -x + 0.05, foot, z);
    pen.box(s > 0 ? x - 0.05 : -x, 0, -z, s > 0 ? x : -x + 0.05, foot, -z + 0.05);
    const roof: P3[] = [[s * (x + 0.02), eave - 0.03, z + 0.012], [s * (x + 0.02), eave - 0.03, -z], [0, 0.97 * h, -z], [0, 0.97 * h, z + 0.012]];
    pen.face(s > 0 ? roof : [...roof].reverse());
    const under = roof.map(([a, b, c]): P3 => [a * 0.96, b - 0.02, c]);
    pen.face(s > 0 ? [...under].reverse() : under);
    const [p, q, r0, t] = [roof[0], roof[3], under[3], under[0]];
    if (p && q && r0 && t) pen.face(s > 0 ? [t, p, q, r0] : [r0, q, p, t]);
    for (let k = 1; k < 8; k += 1) boss(pen, s * (x + 0.02) * (1 - k / 8), eave - 0.02 + ((0.98 * h - eave) * k) / 8, z + 0.012, 0.009, 0.009, 0.009, 4);
  }
  pen.box(-x, foot, -z, x, foot + 0.012, z);
  // The cross, the men who take Him down, the mourners, two angels above.
  const back = -z + 0.012;
  pen.box(-0.022, foot + 0.03, back, 0.022, 0.8 * h, back + 0.02, 'z');
  pen.box(-0.19, 0.54 * h, back, 0.19, 0.585 * h, back + 0.016, 'z');
  for (const [px, tall, turn, wide] of [[-0.155, 0.33, 0.4, 1], [-0.085, 0.35, 0.3, 1], [-0.02, 0.33, -0.2, 0.8], [0.085, 0.19, -0.5, 1.4], [0.165, 0.32, -0.4, 1]] as const) person(pen, put(px, foot + 0.02, back + 0.03, turn), { h: tall, robe: GILT, flesh: GILT, wide, half: true });
  for (const s of [-1, 1]) mini(pen, s * 0.09, 0.63 * h, back + 0.004, 0.1, GILT, GILT, TURQUOISE, 1.7);
  // The wings, each half of the gable wide.
  for (const s of [-1, 1]) pen.with(put(s * x, 0, z, -s * 0.5), () => {
    const leaf: P2[] = s > 0 ? [[0, foot], [x, foot], [x, 0.93 * h], [0, eave]] : [[-x, foot], [0, foot], [0, eave], [-x, 0.93 * h]];
    pen.use(GILT).board(leaf, -0.012, 0);
    pen.use(BLUE);
    patch(pen, leaf.map(([a, b]): P2 => [a * 0.92 + s * 0.04 * x, foot + (b - foot) * 0.95 + 0.012]), 0.001);
    for (let k = 0; k < 3; k += 1) {
      const y = foot + 0.095 + k * 0.165;
      pen.use(TURQUOISE);
      patch(pen, round(s * 0.5 * x, y, 0.075, 0.075, 10), 0.002);
      pen.use(GILT);
      hoop(pen, s * 0.5 * x, y, 0.002, 0.075, 0.075, 0.006, 10, 3);
      for (const o of [-0.03, 0.005, 0.035]) mini(pen, s * 0.5 * x + o, y - 0.058, 0.004, 0.105, GILT, GILT);
    }
  });
};

/** A casket with a sloping lid, its sides set with small carved plaques between strips of rosettes. */
export const casket: Draw = (pen, { w, h, d }) => {
  const [x, z] = [w / 2, d / 2];
  const low = h < 0.5 * w;
  const [eave, top, in1] = low && w > 0.4 ? [0.86 * h, h, 0.01] : [0.6 * h, 0.97 * h, 0.22 * w];
  pen.use(IVORY).box(-x, 0, -z, x, eave, z, 'Y');
  const slope: readonly (readonly [P2, P2])[] = [[[-x, z], [-x + in1, z - Math.min(in1, 0.7 * z)]], [[x, z], [x - in1, z - Math.min(in1, 0.7 * z)]], [[x, -z], [x - in1, -z + Math.min(in1, 0.7 * z)]], [[-x, -z], [-x + in1, -z + Math.min(in1, 0.7 * z)]]];
  slope.forEach(([a, b], k) => { const [c, e] = slope[(k + 1) % 4] ?? [a, b]; pen.face([[a[0], eave, a[1]], [c[0], eave, c[1]], [e[0], top, e[1]], [b[0], top, b[1]]]); });
  pen.face(slope.map(([, b]): P3 => [b[0], top, b[1]]));
  pen.use(stuff('#b79a68', 0.5, 'carved'));
  const strip = (y: number, half: number, front: number): void => { for (let k = 0; k < 12; k += 1) boss(pen, -half + (2 * half * (k + 0.5)) / 12, y, front, 0.35 * (2 * half) / 12, 0.02 * h + 0.003, 0.003, 4); };
  for (const y of [0.07 * h, eave - 0.06 * h]) { pen.box(-x - 0.001, y - 0.045 * h, z, x + 0.001, y + 0.045 * h, z + 0.002, 'z'); strip(y, x, z + 0.002); }
  const count = Math.max(4, Math.round(w / 0.06));
  pen.use(IVORY);
  crowd(pen, -x, x, 0.13 * h, z + 0.001, eave - 0.26 * h, count, [IVORY], IVORY);
  for (let k = 0; k <= count; k += 1) { const a = -x + (w * k) / count; pen.use(GILT).box(Math.min(a, x - 0.004), 0.11 * h, z, Math.min(a, x - 0.004) + 0.004, eave - 0.1 * h, z + 0.003, 'z'); }
  pen.use(GILT).box(-0.018, eave - 0.14 * h, z + 0.002, 0.018, eave + 0.02 * h, z + 0.007, 'z');
  hoop(pen, 0, top + 0.005, 0, 0.03, 0.02, 0.003, 8, 4);
};

/** A stone reliquary like a sarcophagus: a tub under a gabled lid with a knob at each corner (473288). */
export const stoneReliquary: Draw = (pen, { w, h, d }) => {
  const marble = stuff('#c9b697', 0.55, 'marble');
  const [x, z] = [w / 2, d / 2];
  pen.use(marble).box(-x, 0, -z, x, 0.56 * h, z);
  pen.box(-x - 0.004, 0.56 * h, -z - 0.004, x + 0.004, 0.66 * h, z + 0.004, 'y');
  pen.board([[-x, 0.66 * h], [x, 0.66 * h], [0, 0.95 * h]], -z, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pen.box(sx > 0 ? x - 0.03 : -x, 0.66 * h, sz > 0 ? z - 0.03 : -z, sx > 0 ? x : -x + 0.03, 0.84 * h, sz > 0 ? z : -z + 0.03);
  pen.box(-0.012, 0.95 * h - 0.01, -0.012, 0.012, h, 0.012);
};

/** The head of Saint Yrieix (464333): silver, with gilt hair and beard, over a collar of crystals. */
export const yrieix: Draw = (pen, { w, h, d }) => {
  pen.use(GILT).lathe([[0.47 * w, 0], [0.48 * w, 0.03 * h], [0.42 * w, 0.15 * h], [0.27 * w, 0.24 * h], [0.24 * w, 0.27 * h]], 14, 40);
  for (let k = 0; k < 16; k += 1) { const a = (Math.PI * (k - 7.5)) / 8; const [r, y] = k % 2 === 0 ? [0.46, 0.08] : [0.36, 0.19]; pen.with(put(r * w * Math.sin(a), y * h, r * w * Math.cos(a), a, 0.35), () => { pen.use(k % 4 === 0 ? stuff('#e9eef0', 0.06, 'plaster') : jewel(k)); boss(pen, 0, 0, 0, 0.018, 0.014, 0.011, 7); }); }
  pen.with(put(0, 0.2 * h, 0.02 * d), () => { head(pen, 0.72 * h, 0.08 * h, { flesh: tone('#d8c290', 0.5, 0.4), hair: tone('#8a6228', 0.6, 0.35), beard: tone('#8a6228', 0.6, 0.35), lips: tone('#b0774e', 0.6, 0.2), eyes: stuff('#33291f', 0.3, 'plaster'), full: 0.07 }); });
  pen.use(SILVER).with(put(0, 0.96 * h, -0.02 * d), () => { pen.lathe([[0.27 * w, 0], [0.18 * w, 0.028 * h], [0, 0.035 * h]], 12, 80); });
};

/** A horse in cast metal, its nose toward +X. */
function horse(pen: Pen, w: number, h: number, metal: Tone): void {
  const at = (x: number, y: number, z = 0): P3 => [x * w, y * h, z * w];
  pen.use(metal).tube([at(-0.4, 0.6), at(-0.34, 0.64), at(-0.18, 0.61), at(0.02, 0.6), at(0.16, 0.64), at(0.22, 0.68)], [0.06 * w, 0.135 * w, 0.12 * w, 0.115 * w, 0.14 * w, 0.09 * w], 7);
  pen.tube([at(0.12, 0.66), at(0.24, 0.8), at(0.29, 0.92), at(0.33, 0.96)], [0.13 * w, 0.095 * w, 0.07 * w, 0.05 * w], 6);
  pen.tube([at(0.28, 0.95), at(0.38, 0.87), at(0.47, 0.76), at(0.485, 0.73)], [0.06 * w, 0.055 * w, 0.034 * w, 0.03 * w], 5);
  for (const s of [-1, 1]) {
    pen.tube([at(0.3, 0.95, 0.035 * s), at(0.31, 1.02, 0.05 * s)], [0.02 * w, 0.002], 4);
    pen.tube([at(0.17, 0.6, 0.08 * s), at(0.18, 0.33, 0.085 * s), at(0.17, 0.3, 0.085 * s), at(0.17, 0.06, 0.085 * s), at(0.2, 0, 0.085 * s)], [0.05 * w, 0.032 * w, 0.03 * w, 0.021 * w, 0.034 * w], 5);
    pen.tube([at(-0.34, 0.6, 0.08 * s), at(-0.31, 0.38, 0.085 * s), at(-0.36, 0.28, 0.085 * s), at(-0.34, 0.06, 0.085 * s), at(-0.31, 0, 0.085 * s)], [0.07 * w, 0.045 * w, 0.028 * w, 0.021 * w, 0.034 * w], 5);
  }
  pen.tube([at(-0.42, 0.68), at(-0.49, 0.58), at(-0.47, 0.35), at(-0.46, 0.25)], [0.025 * w, 0.034 * w, 0.03 * w, 0.008], 4);
  pen.tube([at(0.12, 0.8), at(0.2, 0.92), at(0.27, 1.0)], [0.02 * w, 0.028 * w, 0.02 * w], 4);
}
export const horseEwer: Draw = (pen, { w, h }) => {
  horse(pen, w, 0.93 * h, BRONZE);
  pen.tube([[-0.36 * w, 0.68 * h, 0], [-0.38 * w, 0.86 * h, 0], [-0.2 * w, 0.95 * h, 0], [0.05 * w, 0.9 * h, 0], [0.18 * w, 0.8 * h, 0]], 0.011, 5);
  pen.tube([[0.2 * w, 0.66 * h, 0.12 * w], [0.25 * w, 0.64 * h, 0.13 * w]], [0.012, 0.016], 6);
};
/** A knight with a flat-topped helm on his horse (468633). */
export const knight: Draw = (pen, { w, h }) => {
  const metal = BRONZE;
  horse(pen, w, 0.74 * h, metal);
  const at = (x: number, y: number, z = 0): P3 => [x * w, y * h, z * w];
  pen.tube([at(-0.08, 0.5), at(-0.09, 0.62), at(-0.07, 0.76), at(-0.06, 0.82)], [0.095 * w, 0.075 * w, 0.095 * w, 0.045 * w], 9);
  pen.with(put(-0.05 * w, 0.8 * h, 0), () => { pen.lathe([[0.05 * w, 0], [0.066 * w, 0.02 * h], [0.066 * w, 0.13 * h], [0.055 * w, 0.17 * h], [0, 0.175 * h]], 10, 40); pen.use(stuff('#2a2118', 0.6, 'plaster')).box(0.05 * w, 0.085 * h, -0.026 * w, 0.0665 * w, 0.098 * h, 0.026 * w); });
  pen.use(metal);
  for (const s of [-1, 1]) {
    pen.tube([at(-0.08, 0.49, 0.07 * s), at(0.03, 0.4, 0.15 * s), at(0.02, 0.27, 0.15 * s), at(0.1, 0.24, 0.16 * s)], [0.06 * w, 0.05 * w, 0.034 * w, 0.016 * w], 6);
    pen.tube([at(-0.07, 0.74, 0.09 * s), at(-0.02, 0.63, 0.14 * s), at(s > 0 ? 0.12 : 0.05, s > 0 ? 0.72 : 0.62, 0.09 * s)], [0.034 * w, 0.03 * w, 0.022 * w], 5);
  }
  pen.tube([at(0.12, 0.72, 0.09), at(0.3, 0.66, 0.05), at(0.38, 0.6, 0.04)], 0.004, 3);
  for (const z of [0.105, -0.105]) pen.box(-0.17 * w, 0.42 * h, Math.min(z, z * 1.05) * w, 0.03 * w, 0.55 * h, Math.max(z, z * 1.05) * w);
};

/** A chandelier's openwork disc on three chains (473292), hung from a bracket. */
export const polycandelon: Draw = (pen, { w, h }) => {
  const [r, y] = [w / 2, 0.16 * h];
  const flat = (n: number, q: number, x = 0, z = 0): P3[] => round(x, z, q, q, n).map(([a, b]): P3 => [a, y, b]);
  pen.use(VERDIGRIS).tube(flat(9, 0.22 * r), 0.005, 3, true);
  pen.tube(flat(14, 0.68 * r), 0.0045, 3, true);
  for (let k = 0; k < 6; k += 1) {
    const [a, b] = [(Math.PI * k) / 3, (Math.PI * (k + 0.5)) / 3];
    pen.tube(flat(7, 0.17 * r, 0.83 * r * Math.cos(a), 0.83 * r * Math.sin(a)), 0.0045, 3, true);
    pen.tube([[0.22 * r * Math.cos(b), y, 0.22 * r * Math.sin(b)], [0.93 * r * Math.cos(b), y, 0.93 * r * Math.sin(b)]], 0.005, 3);
    pen.tube([[0.8 * r * Math.cos(b) - 0.1 * r * Math.sin(b), y, 0.8 * r * Math.sin(b) + 0.1 * r * Math.cos(b)], [0.8 * r * Math.cos(b) + 0.1 * r * Math.sin(b), y, 0.8 * r * Math.sin(b) - 0.1 * r * Math.cos(b)]], 0.005, 3);
    if (k % 2 === 0) { pen.tube([[0.66 * r * Math.cos(b), y, 0.66 * r * Math.sin(b)], [0, 0.72 * h, 0]], 0.003, 3); pen.with(put(0.3 * r * Math.cos(b), 0.46 * h, 0.3 * r * Math.sin(b)), () => { pen.board(round(0, 0, 0.013, 0.013, 8), -0.001, 0.001); }); }
  }
  pen.tube([[0, 0.7 * h, 0], [0, 0.97 * h, 0]], 0.0025, 4);
  pen.use(stuff('#d9d5cb', 0.6, 'plaster')).tube([[-0.52 * w, 0, -0.52 * w], [-0.52 * w, 0.97 * h, -0.52 * w], [0, 0.985 * h, 0]], 0.006, 5);
};

/** A gem-set gold brooch like a crossbow (466286), stood on its foot. */
export const crossbow: Draw = (pen, { w, h, d }) => {
  pen.use(GOLD).tube([[0, 0.02 * h, 0], [0, 0.42 * h, 0], [0, 0.6 * h, 0.5 * d], [0, 0.82 * h, 0.45 * d], [0, 0.9 * h, 0]], [0.16 * w, 0.15 * w, 0.1 * w, 0.1 * w, 0.12 * w], 6);
  pen.tube([[-0.42 * w, 0.88 * h, 0], [0.42 * w, 0.88 * h, 0]], 0.075 * w, 6);
  for (const [x, y] of [[-0.42, 0.88], [0.42, 0.88], [0, 0.95]] as const) ball(pen, x * w, y * h, 0, 0.13 * w, 6);
  for (let k = 0; k < 4; k += 1) boss(pen, 0, (0.08 + 0.09 * k) * h, 0.15 * w, 0.05 * w, 0.02 * h, 0.004, 5);
};
/** A long brooch seen lying on its mount: a wide head, an arched bow and a jewelled foot. */
export const bowBrooch: Draw = (pen, { w, h, d }, colour) => {
  const metal = colour === '#988665' ? SILVER : GILT;
  pen.with(put(0, 0.35 * h, 0, 0, 0), () => {
    pen.with(facingUs(0, 0, 0), () => { pen.use(metal).board([[-0.5 * w, -0.5 * d], [-0.32 * w, -0.5 * d], [-0.2 * w, -0.14 * d], [0.2 * w, -0.12 * d], [0.4 * w, -0.3 * d], [0.5 * w, 0], [0.4 * w, 0.3 * d], [0.2 * w, 0.12 * d], [-0.2 * w, 0.14 * d], [-0.32 * w, 0.5 * d], [-0.5 * w, 0.5 * d]], -0.003, 0.0); });
  });
  pen.tube([[-0.24 * w, 0.3 * h, 0], [-0.08 * w, 0.95 * h, 0], [0.1 * w, 0.3 * h, 0]], [0.1 * d, 0.13 * d, 0.1 * d], 6);
  for (const [x, z] of [[-0.42, -0.3], [-0.42, 0.3], [0.33, 0], [0.42, 0]] as const) { pen.use(RED); pen.with(facingUs(0, 0, 0), () => { pen.with(put(0, 0, 0), () => { boss(pen, x * w, z * d, -0.35 * h, 0.08 * d, 0.08 * d, 0.004, 6); }); }); pen.use(RED); ball(pen, x * w, 0.42 * h, z * d, 0.075 * d, 5); }
};
/** A torque: a gold rod bent to a ring, its ends hooked, on a mount. */
export const torque: Draw = (pen, { w, h }) => {
  const r = w / 2 - 0.004;
  pen.use(GOLD).tube(Array.from({ length: 17 }, (_, k): P3 => { const a = 0.12 + ((2 * Math.PI - 0.24) * k) / 16 + Math.PI / 2; return [r * Math.cos(a), h / 2 + (h / 2 - 0.004) * Math.sin(a), 0.01]; }), 0.0045, 5);
  pen.use(stuff('#ddd8cb', 0.7, 'plaster')).box(-0.02, 0, -0.03, 0.02, 0.4 * h, -0.012);
};
/** An open copper band on a mount. */
export const diadem: Draw = (pen, { w, h, d }) => {
  pen.use(stuff('#ddd8cb', 0.7, 'plaster')).lathe([[0.36 * w, 0], [0.36 * w, 0.5 * h], [0.3 * w, 0.62 * h], [0, 0.64 * h]], 14, 40);
  pen.use(VERDIGRIS).with(put(0, 0.52 * h, 0), () => { pen.lathe([[0.49 * w, 0], [0.5 * w, 0.02 * h], [0.49 * w, 0.3 * h], [0.47 * w, 0.3 * h], [0.47 * w, 0]], 16, 40); });
  for (let k = -3; k <= 3; k += 1) pen.with(put(0.5 * w * Math.sin(0.35 * k), 0.68 * h, 0.5 * d * Math.cos(0.35 * k), 0.35 * k), () => { boss(pen, 0, 0, 0, 0.013, 0.013, 0.006, 6); });
};
/** A sword beside its scabbard, laid on a cradle (470298). */
export const sword: Draw = (pen, { w, h, d }) => {
  pen.use(stuff('#ddd8cb', 0.7, 'plaster'));
  for (const x of [-0.3, 0.3]) pen.box(x * w - 0.01, 0, -0.45 * d, x * w + 0.01, 0.4 * h, 0.45 * d, 'y');
  const y = 0.7 * h;
  pen.use(IRON).box(-0.24 * w, y - 0.002, -0.4 * d, 0.5 * w, y + 0.002, -0.08 * d);
  pen.use(VERDIGRIS).box(-0.5 * w, y - 0.004, 0.06 * d, 0.36 * w, y + 0.005, 0.46 * d);
  pen.tube([[-0.24 * w, y, -0.24 * d], [-0.42 * w, y, -0.24 * d]], 0.009, 6);
  pen.box(-0.26 * w, y - 0.008, -0.5 * d, -0.23 * w, y + 0.008, 0.02 * d);
  ball(pen, -0.45 * w, y, -0.24 * d, 0.013, 6);
};

/** Green glass with drawn-out claws down its sides (468762). */
export const clawBeaker: Draw = (pen, { w, h }) => {
  pen.use(GLASS).lathe([[0, 0], [0.2 * w, 0.0], [0.17 * w, 0.03 * h], [0.24 * w, 0.2 * h], [0.34 * w, 0.6 * h], [0.46 * w, h], [0.44 * w, h], [0.32 * w, 0.6 * h], [0, 0.1 * h]], 12, 50);
  for (let k = 0; k < 8; k += 1) { const a = (2 * Math.PI * (k % 4 + (k > 3 ? 0.5 : 0))) / 4; const y = k > 3 ? 0.42 : 0.72; pen.tube([[0.33 * w * Math.cos(a), y * h, 0.33 * w * Math.sin(a)], [0.5 * w * Math.cos(a), (y - 0.08) * h, 0.5 * w * Math.sin(a)], [0.27 * w * Math.cos(a), (y - 0.34) * h, 0.27 * w * Math.sin(a)]], [0.05 * w, 0.075 * w, 0.02 * w], 5); }
};
export const beaker: Draw = (pen, { w, h }) => {
  pen.use(GLASS).lathe([[0, 0], [0.42 * w, 0], [0.36 * w, 0.06 * h], [0.4 * w, 0.4 * h], [0.5 * w, h], [0.47 * w, h], [0.37 * w, 0.4 * h], [0, 0.08 * h]], 12, 50);
  pen.use(stuff('#7d9a86', 0.1, 'plaster')).tube(round(0, 0, 0.42 * w, 0.42 * w, 14).map(([x, z]): P3 => [x, 0.02 * h, z]), 0.0025, 4, true);
};

/** Two cups of gilt silver that close mouth to mouth, their sides in lobes (464504). */
export const doubleCup: Draw = (pen, size) => {
  turned(GILT, [[0, 0], [0.7, 0], [0.3, 0.09], [0.34, 0.12], [0.66, 0.2], [0.94, 0.32], [0.72, 0.52], [0.74, 0.56], [0.7, 0.6], [0.84, 0.68], [0.7, 0.79], [0.28, 0.9], [0.5, 0.95], [0, 1]], 12, 45)(pen, size, '');
  const r = size.w / 2;
  pen.use(SILVER);
  for (let k = 0; k < 9; k += 1) { const a = (2 * Math.PI * k) / 9; for (const [q, y, b] of [[0.86, 0.32, 0.26], [0.76, 0.69, 0.2]] as const) pen.with(put(q * r * Math.sin(a), y * size.h, q * r * Math.cos(a), a), () => { boss(pen, 0, 0, 0, b * r, 1.2 * b * r, 0.24 * r, 7); }); }
};
export const jasper: Draw = (pen, size) => {
  turned(GILT, [[0, 0], [0.62, 0], [0.56, 0.06], [0.2, 0.16], [0.22, 0.3]], 12)(pen, size, '');
  turned(stuff('#8a3d2c', 0.18, 'marble'), [[0.22, 0.3], [0.7, 0.42], [0.95, 0.66], [0.97, 0.92], [0.9, 0.92], [0.8, 0.6], [0, 0.44]], 14)(pen, size, '');
  turned(GILT, [[0.97, 0.9], [1, 0.93], [1, 0.99], [0.94, 1], [0.92, 0.9]], 14)(pen, size, '');
};
export const coveredVessel: Draw = turned(BRONZE, [[0, 0], [0.6, 0], [0.58, 0.03], [0.34, 0.1], [0.5, 0.16], [0.9, 0.3], [1, 0.46], [0.9, 0.6], [0.84, 0.64], [0.9, 0.67], [0.7, 0.78], [0.24, 0.86], [0.14, 0.9], [0.2, 0.95], [0, 1]], 13);

const GLAZE = stuff('#e6dfcf', 0.16, 'plaster');
/** A tin-glazed jar with leaves in blue, and what its owner had painted on it: a shield, or lions' heads for handles. */
export const maiolica = (lions: boolean): Draw => (pen, size) => {
  const { w, h, d } = size;
  const r = Math.min(w * (lions ? 0.8 : 0.72), d) / 2;
  pen.use(GLAZE).lathe([[0, 0], [0.62 * r, 0], [0.62 * r, 0.05 * h], [0.95 * r, 0.32 * h], [r, 0.52 * h], [0.82 * r, 0.76 * h], [0.6 * r, 0.86 * h], [0.66 * r, h], [0.52 * r, 0.88 * h], [0, 0.8 * h]], 15, 50);
  const COBALT = stuff('#2c4a86', 0.16, 'plaster');
  for (const y of [0.12, 0.8, 0.94]) { pen.use(COBALT); const q = r * (y === 0.12 ? 0.74 : y === 0.8 ? 0.765 : 0.645); pen.lathe([[q, y * h], [q, y * h + 0.007]], 15); }
  const onBelly = (a: number, y: number, draw: () => void): void => { const q = r * (1.004 - 0.55 * (y - 0.5) ** 2); pen.with(put(q * Math.sin(a), y * h, q * Math.cos(a), a), draw); };
  for (let k = 0; k < 10; k += 1) onBelly((2 * Math.PI * (k + 0.5)) / 10, k % 2 === 0 ? 0.62 : 0.4, () => { pen.use(COBALT); boss(pen, 0, 0, 0, 0.16 * r, 0.07 * h, 0.004, 7); });
  if (lions) for (const s of [-1, 1]) { pen.use(GLAZE); pen.tube([[s * 0.8 * r, 0.74 * h, 0], [s * 1.18 * r, 0.7 * h, 0], [s * 1.12 * r, 0.42 * h, 0], [s * 0.95 * r, 0.36 * h, 0]], 0.09 * r, 6); ball(pen, s * 1.1 * r, 0.75 * h, 0, 0.17 * r, 7); }
  else onBelly(0, 0.52, () => { pen.use(stuff('#2b2b2e', 0.2, 'plaster')); patch(pen, [[-0.34 * r, 0.12 * h], [-0.3 * r, -0.06 * h], [0, -0.15 * h], [0.3 * r, -0.06 * h], [0.34 * r, 0.12 * h]], 0.03 * r); pen.use(stuff('#d8a33a', 0.2, 'plaster')); for (const y of [0.075, 0.03, -0.02]) patch(pen, [[-0.2 * r, y * h - 0.012 * h], [0.2 * r, y * h - 0.012 * h], [0.2 * r, y * h + 0.012 * h], [-0.2 * r, y * h + 0.012 * h]], 0.034 * r); });
};
/** A dish of slipped earthenware with a fish scratched into it (473100). */
export const fishBowl: Draw = (pen, { w, h }) => {
  const r = w / 2;
  pen.use(stuff('#c5a56f', 0.2, 'plaster')).lathe([[0, 0], [0.4 * r, 0], [0.4 * r, 0.12 * h], [0.9 * r, 0.8 * h], [r, h], [0.94 * r, h], [0.8 * r, 0.76 * h], [0.36 * r, 0.22 * h], [0, 0.2 * h]], 20, 50);
  pen.with(put(0, 0.215 * h, 0, 0, Math.PI / 2), () => {
    pen.use(stuff('#6b4a26', 0.3, 'plaster'));
    patch(pen, [[-0.34 * r, 0], [-0.12 * r, -0.14 * r], [0.12 * r, -0.1 * r], [0.3 * r, 0], [0.12 * r, 0.1 * r], [-0.12 * r, 0.14 * r]], 0.002);
    patch(pen, [[0.26 * r, 0], [0.4 * r, -0.13 * r], [0.4 * r, 0.13 * r]], 0.002);
  });
};

/** A silver-gilt ewer with a tall handle (464113). */
export const ewer: Draw = (pen, size) => {
  turned(SILVER, [[0, 0], [0.5, 0], [0.3, 0.1], [0.72, 0.26], [0.9, 0.42], [0.74, 0.6], [0.36, 0.74], [0.34, 0.86], [0.56, 0.98], [0.3, 0.88], [0, 0.86]], 11)(pen, size, '');
  pen.use(GILT);
  for (const [r, y] of [[0.91, 0.41], [0.38, 0.73]] as const) pen.lathe([[0.5 * r * size.w, y * size.h], [0.5 * r * size.w, (y + 0.03) * size.h]], 11);
  pen.use(SILVER).tube([[0.17 * size.w, 0.95 * size.h, 0], [0.42 * size.w, 0.96 * size.h, 0], [0.47 * size.w, 0.7 * size.h, 0], [0.42 * size.w, 0.44 * size.h, 0]], 0.0045, 4);
};
/** A gold tongue for a belt's end (464084), and a turned base for a cross (468588). */
export const strapEnd: Draw = (pen, { w, d }) => {
  pen.with(put(0, 0.012, d / 2, 0, 1.2), () => { pen.use(GOLD).board([[-w / 2, 0], [0.3 * w, 0], [w / 2, d / 2], [0.3 * w, d], [-w / 2, d]], 0, 0.003); for (const x of [-0.3, 0, 0.25]) hoop(pen, x * w, d / 2, 0.003, 0.011, 0.011, 0.0012, 8, 3); });
};
export const crossBase = turned(VERDIGRIS, [[0, 0], [1, 0], [0.96, 0.06], [0.5, 0.14], [0.6, 0.24], [0.9, 0.42], [0.86, 0.56], [0.4, 0.66], [0.5, 0.74], [0.3, 1], [0, 1]], 8);
/** Two sherds of a green-glazed bowl, a rider scratched into the slip (466112), leant on a rest. */
export const shard: Draw = (pen, { w, h }) => {
  const [clay, glaze, line] = [stuff('#a85f3f', 0.7, 'plaster'), stuff('#a9b983', 0.2, 'plaster'), stuff('#5f4a24', 0.4, 'plaster')];
  pen.use(stuff('#ddd8cb', 0.7, 'plaster')).box(-0.1 * w, 0, -0.035, 0.1 * w, 0.4 * h, -0.012);
  pen.with(put(0, 0, 0.01, 0, 0.2), () => {
    for (const [points, k] of [[[[-0.5, 0.52], [-0.14, 0.02], [0.02, 0.34], [-0.03, 0.5]], 0], [[[-0.02, 0.36], [0.22, 0], [0.5, 0.46], [0.42, 0.78], [0.06, 1], [0.04, 0.6]], 1]] as const) {
      const ring = points.map(([x, y]): P2 => [x * w, y * h]);
      pen.use(clay).board(ring, -0.008, 0);
      pen.use(glaze);
      const [cx, cy] = [ring.reduce((a, q) => a + q[0], 0) / ring.length, ring.reduce((a, q) => a + q[1], 0) / ring.length];
      patch(pen, ring.map(([x, y]): P2 => [cx + 0.94 * (x - cx), cy + 0.94 * (y - cy)]), 0.0006);
      pen.use(line);
      if (k === 1) { pen.tube([[0.1 * w, 0.8 * h, 0.001], [0.3 * w, 0.72 * h, 0.001], [0.44 * w, 0.48 * h, 0.001]], 0.0012, 3); pen.tube(round(0.16 * w, 0.52 * h, 0.05 * w, 0.09 * h, 8).map(([x, y]): P3 => [x, y, 0.001]), 0.0012, 3, true); pen.tube([[0.12 * w, 0.4 * h, 0.001], [0.2 * w, 0.2 * h, 0.001], [0.3 * w, 0.4 * h, 0.001]], 0.0012, 3); }
      else pen.tube([[-0.36 * w, 0.44 * h, 0.001], [-0.2 * w, 0.48 * h, 0.001], [-0.12 * w, 0.3 * h, 0.001], [-0.16 * w, 0.14 * h, 0.001]], 0.0012, 3);
    }
  });
};
