/** The medieval galleries' books, painted leaves, icons, ivories, folding altarpieces, shields and the great window (./works.ts), after The Met's pictures. */
import type { P2, P3, Pen, Tone } from './pen.js';
import { stuff } from './tones.js';
import { BLUE, boss, crowd, FLESH, GILT, GOLD, GREEN, HAIR, hoop, INK, IVORY, lancet, LEATHER, mini, MOUNT, PARCHMENT, patch, person, plate, put, RED, round, SILVER, WOOD } from './work-parts.js';
import type { Draw } from './work-parts.js';

const GROUND = stuff('#d2a03e', 0.36, 'plaster');

/** Lines of writing on a page, a few initials in red. */
function writing(pen: Pen, x0: number, y0: number, x1: number, y1: number, z: number, rows: number, columns = 1): void {
  const gap = 0.08 * (x1 - x0);
  const wide = (x1 - x0 - gap * (columns - 1)) / columns;
  const step = (y1 - y0) / rows;
  for (let c = 0; c < columns; c += 1) {
    const a = x0 + c * (wide + gap);
    pen.use(INK);
    for (let k = 0; k < rows; k += 1) plate(pen, a, y1 - (k + 0.72) * step, a + wide * (0.86 + 0.14 * ((k * 0.618 + c * 0.3) % 1)), y1 - (k + 0.34) * step, z);
    pen.use(RED);
    plate(pen, a - 0.02 * wide, y1 - step * 1.6, a + 0.1 * wide, y1 - 0.1 * step, z + 0.0002);
  }
}

/** A small painted scene: a gold ground in a band of colour, people with haloes, a hill and a roof. */
function scene(pen: Pen, x0: number, y0: number, x1: number, y1: number, z: number, count: number, frame: Tone = BLUE, ground: Tone = GROUND): void {
  const [w, h] = [x1 - x0, y1 - y0];
  const b = 0.05 * Math.min(w, h);
  pen.use(frame);
  plate(pen, x0, y0, x1, y1, z);
  pen.use(ground);
  plate(pen, x0 + b, y0 + b, x1 - b, y1 - b, z + 0.0003);
  pen.use(stuff('#8a6b45', 0.7, 'plaster'));
  patch(pen, [[x0 + b, y0 + b], [x1 - b, y0 + b], [x1 - b, y0 + 0.2 * h], [x0 + 0.6 * w, y0 + 0.13 * h], [x0 + 0.3 * w, y0 + 0.24 * h], [x0 + b, y0 + 0.15 * h]], z + 0.0005);
  const robes = [RED, BLUE, GREEN, stuff('#d9cdb2', 0.6, 'plaster'), stuff('#7a3f63', 0.6, 'plaster')];
  crowd(pen, x0 + b, x1 - b, y0 + 0.08 * h, z + 0.0007, Math.min(0.8 * h, (3.6 * w) / count), count, robes, FLESH, GOLD);
}

/** A leaf in a mount leant on a rest: a miniature, or writing under a painted initial. */
export const leaf = (people: number, columns = 1): Draw => (pen, { w, h }) => {
  const lean = 0.3;
  const [tall, half] = [h / Math.cos(lean) * 0.94, w / 2];
  pen.use(MOUNT).with(put(0, 0, 0), () => { pen.board([[-0.06, 0], [0.02, 0], [-0.045, 0.75 * h]], -0.3 * w, 0.3 * w, 'fbs'); });
  pen.with(put(0, 0.004, 0.09 * h, 0, lean), () => {
    pen.use(MOUNT).box(-half - 0.012, 0, -0.006, half + 0.012, tall + 0.012, 0);
    pen.use(PARCHMENT);
    plate(pen, -half + 0.006, 0.01, half - 0.006, tall, 0.001);
    const [x, y] = [0.8 * half, tall];
    if (people > 0) scene(pen, -x, 0.1 * y, x, 0.92 * y, 0.0014, people, RED);
    else {
      writing(pen, -x, 0.1 * y, x, 0.9 * y, 0.0014, 13, columns);
      scene(pen, -x, 0.52 * y, -0.05 * x, 0.92 * y, 0.0024, 3, BLUE);
    }
  });
};

/** A book open on a cradle: two swelling pages between leather boards; a painted page at the left. */
export const book = (people: number): Draw => (pen, { w, h, d }) => {
  const flat = h < 0.4 * w;
  // A record gives a book standing or closed: laid open it is twice as wide as one page, and as deep as it is tall.
  const [page, tall, thick] = flat ? [w / 2, d, h] : [Math.min(w, 0.72 * h) * 0.82, h, Math.min(0.05, 0.4 * d)];
  const lean = flat ? 1.35 : 0.95;
  pen.use(MOUNT);
  pen.with(put(0, 0, 0, Math.PI / 2), () => { pen.board([[-0.44 * tall * Math.sin(lean), 0], [0.44 * tall * Math.sin(lean), 0], [-0.44 * tall * Math.sin(lean), 0.85 * tall * Math.cos(lean)]], -0.8 * page, 0.8 * page); });
  pen.with(put(0, 0.012, 0.46 * tall * Math.sin(lean), 0, lean), () => {
    pen.use(LEATHER).box(-page - 0.006, 0, -0.004, page + 0.006, tall, 0.004);
    pen.use(PARCHMENT);
    for (const s of [-1, 1]) {
      const swell = (t: number): number => 0.004 + thick * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * t)) ** 0.6) * (1 - 0.75 * t);
      pen.skin(6, 1, (i, j) => [s * page * (i / 6), 0.004 + j * (tall - 0.008), swell(i / 6)], s < 0);
      for (const y of [0.004, tall - 0.004]) {
        const edge = Array.from({ length: 7 }, (_, i): P3 => [s * page * (i / 6), y, swell(i / 6)]);
        const round_ = [...edge, [s * page, y, 0.004] as P3, [0, y, 0.004] as P3];
        pen.face((y < 0.5 * tall) === s > 0 ? round_.reverse() : round_);
      }
      pen.with(put(s * 0.53 * page, 0, swell(0.42) + 0.0015, s * 0.055), () => {
        const x = 0.36 * page;
        if (s < 0 && people > 0) scene(pen, -x, 0.12 * tall, x, 0.88 * tall, 0, people, stuff('#2f5f7a', 0.6, 'plaster'));
        else { writing(pen, -x, 0.12 * tall, x, 0.8 * tall, 0, 12, page > 0.15 ? 2 : 1); pen.use(GOLD); plate(pen, -x, 0.82 * tall, x, 0.88 * tall, 0.0002); }
      });
    }
  });
};

/** Christ bends under the cross on His way to Calvary, a man behind Him to help, soldiers about them, a wall of rock and a city on gold (437855). */
function bearing(pen: Pen, x0: number, y0: number, x1: number, y1: number, z: number): void {
  const [w, h] = [x1 - x0, y1 - y0];
  const at = (points: readonly P2[], tone: Tone, lift: number): void => { pen.use(tone); patch(pen, points.map(([a, c]): P2 => [x0 + a * w, y0 + c * h]), z + 2 * lift); };
  const paint = (colour: string): Tone => stuff(colour, 0.55, 'plaster');
  const [rock, steel, cross, skin] = [paint('#8f7a52'), paint('#7c8288'), paint('#5f3a20'), paint('#cf9f76')];
  at([[0, 0], [1, 0], [1, 1], [0, 1]], GROUND, 0);
  at([[0, 0], [1, 0], [1, 0.2], [0.62, 0.13], [0.3, 0.17], [0, 0.26]], rock, 0.0004);
  at([[0.72, 0.13], [1, 0.16], [1, 0.62], [0.9, 0.7], [0.8, 0.56]], paint('#a98f63'), 0.0006);
  // Those behind: a tunic, a helmet and a face each.
  for (const [x, top, colour, lift] of [[0.09, 0.66, '#97352b', 0.0008], [0.23, 0.7, '#4f6a3c', 0.001], [0.79, 0.68, '#97352b', 0.0008], [0.92, 0.64, '#3c4f7d', 0.001]] as const) {
    at([[x - 0.09, 0.12], [x + 0.09, 0.12], [x + 0.085, top - 0.13], [x - 0.085, top - 0.13]], paint(colour), lift);
    at(round(x, top - 0.055, 0.045, 0.05, 8), skin, 0.0012);
    at([[x - 0.058, top - 0.045], [x + 0.058, top - 0.045], [x + 0.03, top + 0.035], [x, top + 0.055], [x - 0.03, top + 0.035]], steel, 0.0014);
  }
  at([[0.62, 0.11], [0.78, 0.11], [0.77, 0.4], [0.68, 0.5], [0.6, 0.4]], paint('#c9b27a'), 0.0016);
  at(round(0.69, 0.545, 0.045, 0.05, 8), skin, 0.0018);
  // Christ in a red tunic and a deep blue mantle.
  at([[0.24, 0.08], [0.56, 0.08], [0.62, 0.36], [0.56, 0.56], [0.42, 0.63], [0.3, 0.55], [0.26, 0.34]], paint('#1f2f5e'), 0.002);
  at([[0.36, 0.08], [0.5, 0.08], [0.5, 0.42], [0.42, 0.57], [0.35, 0.42]], paint('#9c2f27'), 0.0022);
  at(round(0.37, 0.69, 0.115, 0.09, 12), GOLD, 0.0024);
  at([[0.3, 0.6], [0.44, 0.61], [0.46, 0.7], [0.42, 0.765], [0.33, 0.765], [0.285, 0.7]], HAIR, 0.0026);
  at([[0.33, 0.6], [0.4, 0.6], [0.425, 0.68], [0.4, 0.74], [0.34, 0.74], [0.315, 0.68]], skin, 0.0028);
  // The cross over His shoulder.
  at([[0.1, 0.83], [0.14, 0.875], [0.86, 0.3], [0.82, 0.255]], cross, 0.003);
  at([[0.13, 0.62], [0.17, 0.59], [0.46, 0.88], [0.42, 0.91]], cross, 0.0031);
  at([[0.4, 0.5], [0.48, 0.52], [0.5, 0.6], [0.44, 0.6]], skin, 0.0033);
  at([[0.06, 0.93], [0.94, 0.93], [0.94, 0.955], [0.06, 0.955]], paint('#8c2c22'), 0.0008);
}

/** A gilt painting on a panel in a flat frame: the way to Calvary, or a scene of `people`. */
export const icon = (people: number): Draw => (pen, { w, h, d }) => {
  const x = w / 2;
  const [z, b] = [d / 2, 0.05];
  pen.use(stuff('#6d4a26', 0.5, 'wood')).box(-x, 0, -z, x, h, z - 0.012, 'z');
  pen.use(GILT);
  for (const [x0, y0, x1, y1] of [[-x, 0, x, b], [-x, h - b, x, h], [-x, b, -x + b, h - b], [x - b, b, x, h - b]] as const) pen.box(x0, y0, z - 0.012, x1, y1, z, 'z');
  if (people > 1) { scene(pen, -x + b, b, x - b, h - b, z - 0.011, people, GROUND); return; }
  bearing(pen, -x + b, b, x - b, h - b, z - 0.011);
};

/** Panels hinged side by side, each an arch or a gable over people in relief. */
export interface Fold { readonly wide: readonly number[]; readonly rows: number; readonly people: number; readonly back: Tone; readonly robes: readonly Tone[]; readonly flesh: Tone; readonly frame: Tone; readonly turn: number; readonly gable: number }
export const folding = ({ wide, rows, people, back, robes, flesh, frame, turn, gable }: Fold): Draw => (pen, { w, h, d }) => {
  const sum = wide.reduce((a, b) => a + b, 0);
  const t = Math.min(0.02, 0.4 * d);
  const middle = (wide.length - 1) / 2;
  const main = wide[Math.floor(middle)] ?? 1;
  const mid = wide.length % 2 === 1 ? (w * main) / sum : 0;
  const panel = (half: number): void => {
    const spring = h * (1 - gable);
    const b = Math.min(0.1 * half, 0.012) + 0.0012;
    pen.use(back).board(lancet(0, 0, half, spring, h - spring - 0.001, 3), -t / 2, t / 2 - 0.001, 'fbs');
    pen.use(frame);
    pen.box(-half, 0, t / 2 - 0.001, half, b, t / 2 + b, 'z');
    for (const s of [-1, 1]) {
      pen.box(s > 0 ? half - b : -half, b, t / 2 - 0.001, s > 0 ? half : -half + b, spring, t / 2 + b, 'z');
      const edge = lancet(0, 0, half - b / 2, spring, h - spring - b, 3).slice(1, 5).map(([x, y]): P3 => [s < 0 ? x : -x, y, t / 2]);
      pen.tube(edge, 0.7 * b, 3);
    }
    const tall = spring / rows;
    for (let r = 0; r < rows; r += 1) {
      if (r > 0) { pen.use(frame); pen.box(-half, r * tall, t / 2 - 0.001, half, r * tall + b, t / 2 + b, 'z'); }
      crowd(pen, -half + b, half - b, r * tall + 1.2 * b, t / 2, 0.86 * tall * (r === rows - 1 ? 1.08 : 1), people, robes, flesh, frame === IVORY ? undefined : GOLD);
    }
  };
  if (mid > 0) pen.with(put(0, 0, -d / 2 + t / 2 + 0.001), () => { panel(mid / 2); });
  for (const s of [-1, 1]) {
    const half = (w * (wide[0] ?? 1)) / sum / 2;
    if (wide.length === 1) break;
    pen.with(put((s * mid) / 2, 0, -d / 2 + t / 2 + 0.001, -s * turn), () => { pen.with(put(s * half, 0, 0), () => { panel(half); }); });
  }
};

/** Ivory or enamel carved with one scene over another. */
export const plaque = (back: Tone, robes: readonly Tone[], flesh: Tone, rows: number, people: number): Draw => (pen, { w, h, d }) => {
  const x = w / 2;
  const t = Math.min(d, 0.02);
  const b = 0.05 * w;
  pen.use(stuff('#ddd8cb', 0.7, 'plaster')).box(-0.2 * x, 0, -0.03, 0.2 * x, 0.5 * h, -0.012);
  pen.with(put(0, 0, 0, 0, 0.12), () => {
    pen.use(back).box(-x, 0, -t / 2, x, h * 0.99, t / 2);
    for (const [x0, y0, x1, y1] of [[-x, 0, x, b], [-x, 0.99 * h - b, x, 0.99 * h], [-x, b, -x + b, h * 0.99 - b], [x - b, b, x, h * 0.99 - b]] as const) pen.box(x0, y0, t / 2, x1, y1, t / 2 + 0.3 * b, 'z');
    const tall = (0.99 * h - 2 * b) / rows;
    for (let r = 0; r < rows; r += 1) {
      if (r > 0) pen.use(back).box(-x + b, b + r * tall - 0.3 * b, t / 2, x - b, b + r * tall + 0.3 * b, t / 2 + 0.3 * b, 'z');
      crowd(pen, -x + b, x - b, b * 1.4 + r * tall, t / 2, 0.86 * tall, people, robes, flesh, back === IVORY ? undefined : GOLD);
    }
  });
};

/** The Embriachi workshop's altarpiece (464453): a wide bone relief between two narrower, under steep gables, framed in inlaid wood. */
export const embriachi: Draw = (pen, { w, h, d }) => {
  const [dark, bone] = [stuff('#4a2f1f', 0.45, 'wood'), IVORY];
  const z = -d / 2 + 0.012;
  const inlay = stuff('#d8c397', 0.4, 'plaster');
  const foot = 0.13 * h;
  pen.use(dark).box(-w / 2, 0, -d / 2, w / 2, foot, d / 2, 'z');
  for (let k = 0; k < 18; k += 1) { pen.use(k % 2 === 0 ? inlay : GREEN); boss(pen, (-0.48 + (0.96 * (k + 0.5)) / 18) * w, 0.5 * foot, d / 2, 0.013, 0.02, 0.0012, 4); }
  for (const [x, half, tall, rows, people] of [[-0.335 * w, 0.155 * w, 0.8 * h, 3, 5], [0, 0.17 * w, 0.985 * h, 4, 6], [0.335 * w, 0.155 * w, 0.8 * h, 3, 5]] as const) {
    const spring = tall - 0.24 * h;
    const outline = lancet(x, foot, half, spring, tall - spring, 4);
    pen.use(dark).board(outline, -d / 2, z + 0.004, 'fs');
    pen.use(inlay).tube(outline.slice(1, -1).map(([a, b]): P3 => [a, b, z + 0.01]), 0.011, 3);
    pen.use(bone);
    const inner = 0.84 * half;
    plate(pen, x - inner, foot + 0.02, x + inner, spring, z + 0.006);
    const step = (spring - foot - 0.03) / rows;
    for (let r = 0; r < rows; r += 1) {
      crowd(pen, x - inner, x + inner, foot + 0.03 + r * step, z + 0.007, 0.84 * step, people, [bone], bone);
      pen.use(dark).box(x - half, foot + 0.02 + (r + 1) * step - 0.008, z + 0.004, x + half, foot + 0.02 + (r + 1) * step + 0.004, z + 0.016, 'z');
    }
    pen.use(bone);
    boss(pen, x, spring + 0.32 * (tall - spring), z + 0.005, 0.42 * half, 0.3 * (tall - spring), 0.012, 8);
    mini(pen, x, spring + 0.02, z + 0.012, 0.5 * (tall - spring), bone, bone);
  }
  pen.use(inlay);
  for (const x of [-0.5, -0.172, 0.172, 0.5]) { const a = x * w - (x > 0.4 ? 0.022 : x < -0.4 ? 0 : 0.011); pen.box(a, foot, -d / 2, a + 0.022, 0.76 * h, d / 2, 'z'); pen.board([[a - 0.004, 0.76 * h], [a + 0.026, 0.76 * h], [a + 0.011, 0.86 * h]], -d / 2, d / 2); }
};

/** The Shrine of the Virgin (464142): the seated Mother, whose body opens in painted wings on the Trinity. */
export const openingVirgin: Draw = (pen, { w, h, d }) => {
  const gilt = stuff('#b98b42', 0.4, 'plaster');
  const x = 0.27 * w;
  pen.use(gilt).box(-x, 0, -0.45 * d, x, 0.6 * h, -0.1 * d);
  pen.use(BLUE).skin(8, 3, (i, j) => { const a = Math.PI * (i / 8); const [r, y] = ([[1, 0.6], [0.95, 0.7], [0.6, 0.78], [0.3, 0.8]] as const)[j] ?? [0, 0]; return [r * x * Math.cos(a), y * h, -0.42 * d + 0.55 * r * d * Math.sin(a)]; }, true);
  person(pen, put(0, 0.45 * h, -0.12 * d), { h: 0.55 * h, robe: gilt, flesh: FLESH, hair: stuff('#efe6d2', 0.6, 'plaster'), wide: 0.9, arms: 'folded' });
  // Inside: God the Father on His throne with the crucified Christ.
  pen.use(gilt).box(-0.6 * x, 0.02 * h, -0.1 * d, 0.6 * x, 0.12 * h, 0.12 * d);
  person(pen, put(0, 0.08 * h, -0.05 * d), { h: 0.42 * h, robe: RED, flesh: FLESH, hair: HAIR, wide: 1.25, half: true });
  pen.use(WOOD).box(-0.006, 0.1 * h, 0.13 * d, 0.006, 0.36 * h, 0.17 * d);
  pen.box(-0.16 * w, 0.29 * h, 0.13 * d, 0.16 * w, 0.31 * h, 0.17 * d);
  person(pen, put(0, 0.13 * h, 0.18 * d), { h: 0.2 * h, robe: FLESH, flesh: FLESH, hair: HAIR, half: true, wide: 0.7, arms: 'out' });
  for (const s of [-1, 1]) pen.with(put(s * x, 0, -0.08 * d, -s * 0.45), () => {
    const [a, b] = s > 0 ? [0, 0.95 * x] : [-0.95 * x, 0];
    pen.use(gilt).box(a, 0, -0.012, b, 0.6 * h, 0);
    for (let r = 0; r < 3; r += 1) scene(pen, a + 0.003, (0.01 + 0.196 * r) * h, b - 0.003, (0.19 + 0.196 * r) * h, 0.0004, 2, RED, stuff('#2c5a6d', 0.6, 'plaster'));
  });
};

/** The crucified Christ in ivory, His arms lost (466045). */
export const christ: Draw = (pen, { w, h }) => {
  pen.use(MOUNT).box(-0.4 * w, 0, -0.022, 0.4 * w, 0.012, 0.022);
  pen.use(stuff('#c9a24e', 0.35, 'plaster')).tube([[0, 0.01, -0.012], [0, 0.6 * h, -0.012]], 0.0016, 4);
  person(pen, put(0, 0.05 * h, 0), { h: 0.95 * h, robe: IVORY, flesh: IVORY, hair: IVORY, wide: 0.9, arms: 'none' });
};
/** A crozier's head: a leafy volute round the Crucifixion, on a knop (464047). */
export const crozier: Draw = (pen, { w, h }) => {
  const r = 0.44 * w;
  const cy = h - r - 0.004;
  pen.use(IVORY).lathe([[0, 0], [0.12 * w, 0], [0.12 * w, 0.12 * h], [0.24 * w, 0.18 * h], [0.24 * w, 0.24 * h], [0.1 * w, 0.3 * h]], 8, 40);
  pen.tube(Array.from({ length: 15 }, (_, k): P3 => { const a = -Math.PI / 2 - 0.5 + (k * 1.62 * Math.PI) / 14 * -1; return [r * Math.cos(a) * (1 - 0.012 * k), cy + r * Math.sin(a) * (1 - 0.012 * k), 0]; }), 0.055 * w, 5);
  for (let k = 0; k < 9; k += 1) { const a = Math.PI * (0.05 + (k * 1.3) / 9); boss(pen, 1.05 * r * Math.cos(a), cy + 1.05 * r * Math.sin(a), 0.002, 0.07 * w, 0.07 * w, 0.004, 5); }
  crowd(pen, -0.6 * r, 0.6 * r, cy - 0.7 * r, 0, 1.15 * r, 3, [IVORY], IVORY);
  crowd(pen, -0.15 * w, 0.15 * w, 0.3 * h, 0.004, 0.16 * h, 2, [IVORY], IVORY);
};
/** A boxwood or ivory bead carved outside with a head, hung on a silver ring; and a hat's ornament of enamel on gold. */
export const bead: Draw = (pen, { w, h }) => {
  const r = 0.44 * Math.min(w, h);
  pen.use(MOUNT).box(-0.4 * w, 0, -0.4 * w, 0.4 * w, 0.006, 0.4 * w);
  pen.use(IVORY).with(put(0, r + 0.006, 0), () => { pen.lathe([[0, -r], [0.7 * r, -0.72 * r], [r, 0], [0.7 * r, 0.72 * r], [0, r]], 12, 80); boss(pen, 0, 0.05 * r, 0.86 * r, 0.4 * r, 0.5 * r, 0.3 * r, 8); });
  pen.use(SILVER).tube(round(0, 0, 1.01 * r, 1.01 * r, 12).map(([x, z]): P3 => [x, r + 0.006, z]), 0.0015, 4, true);
  hoop(pen, 0, 2 * r + 0.009, 0, 0.005, 0.005, 0.0012, 8, 3);
};
export const hatOrnament: Draw = (pen, { w, h }) => {
  const r = w / 2;
  pen.use(MOUNT).box(-0.3 * w, 0, -0.02, 0.3 * w, 0.4 * h, -0.004);
  pen.with(put(0, 0.5 * h, 0), () => {
    pen.use(GOLD).board(round(0, 0, r, 0.5 * h, 16), -0.002, 0.001);
    hoop(pen, 0, 0, 0.001, 0.94 * r, 0.47 * h, 0.0022, 16, 4);
    crowd(pen, -0.75 * r, 0.75 * r, -0.4 * h, 0.001, 0.72 * h, 4, [BLUE, stuff('#efe9da', 0.3, 'plaster'), RED, GREEN], stuff('#efe3cf', 0.3, 'plaster'));
  });
};
/** A small flat box for a relic of the Cross, its lid in cells of enamel (472562). */
export const staurotheke: Draw = (pen, { w, h, d }) => {
  pen.use(MOUNT).with(put(0, 0, 0, Math.PI / 2), () => { pen.board([[-d / 2, 0], [d / 2, 0], [-d / 2, 0.03]], -w / 2, w / 2); });
  pen.with(put(0, 0.006, d / 2, 0, 1.15), () => {
    pen.use(GILT).box(-w / 2, 0, 0, w / 2, d, 0.75 * h);
    const z = 0.75 * h;
    pen.use(GREEN);
    plate(pen, -0.44 * w, 0.06 * d, 0.44 * w, 0.94 * d, z + 0.0003);
    pen.use(BLUE);
    plate(pen, -0.27 * w, 0.22 * d, 0.27 * w, 0.78 * d, z + 0.0006);
    for (let k = 0; k < 14; k += 1) { const a = (2 * Math.PI * k) / 14; mini(pen, 0.355 * w * Math.max(-1, Math.min(1, 1.35 * Math.cos(a))), d * (0.47 + 0.36 * Math.max(-1, Math.min(1, 1.35 * Math.sin(a)))), z + 0.0008, 0.1 * d, RED, FLESH, GOLD); }
    mini(pen, 0, 0.27 * d, z + 0.0009, 0.42 * d, stuff('#7d2f5c', 0.4, 'plaster'), FLESH, GOLD);
    pen.use(GOLD);
    plate(pen, -0.2 * w, 0.58 * d, 0.2 * w, 0.61 * d, z + 0.0012);
  });
};

/** A tournament targe, curved, notched for the lance, painted red with an owl between scrolls (26884). */
export const targe: Draw = (pen, { w, h, d }) => {
  const [field, border] = [stuff('#7d3a27', 0.55, 'plaster'), stuff('#7a6d58', 0.6, 'plaster')];
  const x = w / 2;
  const bend = (y: number): number => -d / 2 + 0.02 + (d - 0.03) * (0.25 + 0.75 * Math.abs(2 * (y / h) - 1) ** 2);
  const across = (u: number): number => 0.014 * (1 - u * u);
  const at = (u: number, v: number, lift = 0): P3 => { const y = v * h; const wide = v < 0.12 ? 0.62 + 3.1 * v : 1; return [u * x * wide, y, bend(y) + across(u) + lift]; };
  // The notch for the lance is at the bearer's right, the viewer's left, near the top.
  const left = (v: number): number => (v > 0.7 && v < 0.92 ? -1 + 0.5 * Math.sin((Math.PI * (v - 0.7)) / 0.22) : -1);
  const levels = 11;
  pen.use(border).skin(6, levels, (i, j) => { const v = j / levels; return at(left(v) + ((1 - left(v)) * i) / 6, v); });
  pen.skin(2, levels, (i, j) => { const v = j / levels; const [a, b, c] = at(left(v) + ((1 - left(v)) * i) / 2, v); return [a, b, c - 0.012]; }, true);
  pen.use(field).skin(3, levels, (i, j) => { const v = 0.05 + (0.9 * j) / levels; const from = left(v) + 0.16; return at(from + ((0.84 - from) * i) / 3, v, 0.0025); });
  const spot = (points: readonly P2[], tone: Tone, lift: number): void => { pen.use(tone); pen.face(points.map(([u, v]) => at(u, v, lift))); };
  // An owl on a branch, seen from the front, with a scroll at either side.
  const [plume, dusk, breast, disc, scroll] = ['#8a6a40', '#54391f', '#bf9f68', '#e2cd9c', '#e2d8bf'].map((colour) => stuff(colour, 0.6, 'plaster')) as [Tone, Tone, Tone, Tone, Tone];
  for (const s of [-1, 1]) {
    const way: readonly P2[] = [[0.4, 0.37], [0.66, 0.45], [0.5, 0.57], [0.7, 0.68], [0.52, 0.8]];
    way.slice(1).forEach((to, k) => { const from = way[k] ?? to; const band: P2[] = [[s * from[0], from[1] - 0.02], [s * to[0], to[1] - 0.02], [s * to[0], to[1] + 0.025], [s * from[0], from[1] + 0.025]]; spot(s > 0 ? band : band.reverse(), scroll, 0.004); });
  }
  spot([[-0.44, 0.375], [0.44, 0.36], [0.44, 0.385], [-0.44, 0.4]], dusk, 0.005);
  spot(round(0, 0.54, 0.25, 0.155, 12), plume, 0.006);
  for (const s of [-1, 1]) { const wing: P2[] = [[s * 0.2, 0.67], [s * 0.1, 0.52], [s * 0.13, 0.4], [s * 0.24, 0.44], [s * 0.29, 0.56]]; spot(s > 0 ? wing.reverse() : wing, dusk, 0.007); }
  spot(round(0, 0.535, 0.105, 0.11, 9), breast, 0.0075);
  spot(round(0, 0.72, 0.215, 0.07, 11), plume, 0.008);
  for (const s of [-1, 1]) { spot(round(s * 0.09, 0.725, 0.09, 0.043, 9), disc, 0.009); spot(round(s * 0.082, 0.73, 0.036, 0.017, 7), INK, 0.01); }
  spot([[-0.024, 0.725], [0, 0.692], [0.024, 0.725]], dusk, 0.011);
};
/** A games board of bone and horn squares in a gilt frame, folded flat, tipped up on a rest (469715). */
export const gameBoard: Draw = (pen, { w, h, d }) => {
  pen.use(WOOD).box(-w / 2, 0, -d / 2, w / 2, 0.85 * h, d / 2, 'y');
  pen.with(put(0, 0.85 * h, d / 2, 0, Math.PI / 2), () => {
    pen.use(GILT);
    plate(pen, -w / 2, 0, w / 2, d, 0.0004);
    for (let i = 0; i < 12; i += 1) for (let j = 0; j < 3; j += 1) { pen.use((i + j) % 2 === 0 ? IVORY : LEATHER); const [a, b] = [-0.47 * w + (0.94 * w * i) / 12, 0.08 * d + (0.84 * d * j) / 3]; plate(pen, a, b, a + (0.94 * w) / 12.4, b + (0.84 * d) / 3.1, 0.0008); }
  });
};

/** How the great window stands: a shallow cabinet with a lamp in it against the wall, the glass's foot this high, a stone-coloured frame round it. */
export const WINDOW = { sill: 0.95, wide: 1.105, tall: 3.734, box: 1.5, high: 4.95, deep: 0.24 } as const;
/** Saint Vincent's legend (466580): a lancet with a three-lobed head, scenes on blue in red-edged medallions, red knots between, a leafy border. */
export const vincent: Draw = (pen) => {
  const { sill, wide, tall, box, high, deep } = WINDOW;
  const z = deep / 2;
  const half = wide / 2;
  const top = sill + tall;
  const glass = (colour: string): Tone => stuff(colour, 0.25, 'pane');
  // Its outline: straight sides, two shoulders, a pointed lobe.
  const shape = (grow: number): P2[] => {
    const [a, y] = [half + grow, sill - grow];
    const shoulder = sill + 0.77 * tall;
    const right: P2[] = [[a, shoulder], [0.97 * a, shoulder + 0.055 * tall], [0.78 * a, shoulder + 0.1 * tall], [0.46 * a + grow * 0.4, shoulder + 0.118 * tall], [0.44 * a + grow * 0.4, shoulder + 0.165 * tall], [0.3 * a + grow * 0.3, shoulder + 0.205 * tall], [0, top + grow]];
    return [[-a, y], [a, y], ...right, ...right.slice(0, -1).reverse().map(([p, q]): P2 => [-p, q])];
  };
  const wall = stuff('#7f8c93', 0.82, 'plaster');
  pen.use(wall).board([[-box / 2, 0], [box / 2, 0], [box / 2, high], [-box / 2, high]], -z, z, 'fs', [shape(0.02)]);
  const rim = shape(0.02);
  rim.forEach((a, k) => { const b = rim[(k + 1) % rim.length] ?? a; pen.face([[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z - 0.1], [a[0], a[1], z - 0.1]]); });
  const lit = z - 0.09;
  pen.use(glass('#7d2422')).board(shape(0.02), lit, lit, 'f');
  const panes = (points: readonly P2[], colour: string, lift: number): void => { pen.use(glass(colour)); patch(pen, points, lit + lift); };
  pen.use(glass('#5f86a0')).board(shape(-0.11), lit + 0.002, lit + 0.002, 'f');
  // A border of leaves by turns green, gold and white, up both sides.
  for (let k = 0; k < 20; k += 1) for (const s of [-1, 1]) panes(round(s * (half - 0.05), sill + 0.09 + (k * 0.76 * tall) / 20, 0.03, 0.05, 5), ['#d9a63a', '#3f8a52', '#e6dcc0'][k % 3] ?? '#d9a63a', 0.004);
  const robes = ['#d8a03a', '#8c2a26', '#3d8150', '#e3d9bd', '#c0702d', '#5a3f78'];
  const saint = (x: number, y: number, h: number, k: number): void => {
    panes([[x - 0.14 * h, y], [x + 0.14 * h, y], [x + 0.11 * h, y + 0.56 * h], [x, y + 0.78 * h], [x - 0.11 * h, y + 0.56 * h]], robes[k % robes.length] ?? '#d8a03a', 0.008);
    panes([[x - 0.03 * h, y], [x + 0.08 * h, y], [x + 0.05 * h, y + 0.6 * h], [x - 0.02 * h, y + 0.6 * h]], robes[(k + 3) % robes.length] ?? '#e3d9bd', 0.01);
    panes(round(x, y + 0.86 * h, 0.1 * h, 0.11 * h, 7), k % 2 === 0 ? '#e0b040' : '#efc79a', 0.01);
    panes(round(x, y + 0.86 * h, 0.06 * h, 0.08 * h, 6), '#f0cba4', 0.012);
  };
  // Three big medallions up the middle, their scenes in pairs either side of the centre bar.
  const field = half - 0.12;
  [[0.02, 0.24, 2], [0.245, 0.29, 3], [0.55, 0.235, 4]].forEach(([from = 0, long = 0, count = 2], m) => {
    const [y0, y1] = [sill + from * tall, sill + (from + long) * tall];
    const c = (y0 + y1) / 2;
    const medal = (grow: number): P2[] => round(0, c, field * 0.97 + grow, (y1 - y0) / 2 + grow, 18);
    panes(medal(0.022), '#b3231f', 0.004);
    panes(medal(0), '#efe6cc', 0.005);
    panes(medal(-0.014), '#22409c', 0.006);
    const tall2 = 0.5 * (y1 - y0);
    for (let k = 0; k < count; k += 1) saint((((k + 0.5) / count) * 2 - 1) * field * 0.66, c - 0.26 * (y1 - y0), tall2 * (0.95 - 0.1 * (k % 2)), k + 2 * m);
    panes([[-0.66 * field, c - 0.31 * (y1 - y0)], [0.66 * field, c - 0.31 * (y1 - y0)], [0.72 * field, c - 0.255 * (y1 - y0)], [-0.72 * field, c - 0.255 * (y1 - y0)]], '#d2b04e', 0.008);
  });
  for (const v of [0.252, 0.54]) { panes(round(0, sill + v * tall, 0.15, 0.15, 4), '#c1271f', 0.012); panes(round(0, sill + v * tall, 0.075, 0.075, 8), '#d8a03a', 0.014); }
  // Two small rounds in the shoulders and one in the lobe over them.
  for (const [x, v, r, k] of [[-0.23, 0.825, 0.155, 1], [0.23, 0.825, 0.155, 3], [0, 0.94, 0.12, 0]] as const) {
    const y = sill + v * tall;
    panes(round(x, y, r + 0.02, r + 0.02, 12), '#b3231f', 0.004);
    panes(round(x, y, r, r, 12), '#22409c', 0.006);
    saint(x, y - 0.75 * r, 1.45 * r, k);
  }
  pen.use(stuff('#1b1b1c', 0.5, 'plaster'));
  for (const v of [0.015, 0.2, 0.365, 0.53, 0.695]) pen.box(-half - 0.02, sill + v * tall - 0.012, lit + 0.016, half + 0.02, sill + v * tall + 0.012, lit + 0.03, 'z');
  pen.box(-0.009, sill, lit + 0.016, 0.009, sill + 0.88 * tall, lit + 0.028, 'z');
};
