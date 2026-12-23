/** The medieval galleries' stone: sarcophagi, a church doorway, columns, a keystone, heads, statues and floor mosaics (./works.ts). */
import type { P2, P3, Pen, Tone } from './pen.js';
import { stuff } from './tones.js';
import { ball, boss, FLESH, GILT, HAIR, head, hoop, patch, person, plate, put, round, WOOD } from './work-parts.js';
import type { Draw } from './work-parts.js';

const cut = (colour: string, rough = 0.68): Tone => stuff(colour, rough, 'carved');

/** An open stone tub without its front: walls 7 cm thick round a hollow. */
function tub(pen: Pen, w: number, h: number, d: number, front: number): void {
  const [x, z, t, deep] = [w / 2, d / 2, 0.075, 0.2];
  pen.box(-x, 0, -z, x, h, front, 'YyZ');
  for (const [x0, z0, x1, z1] of [[-x, front - t, x, front], [-x, -z, x, -z + t], [-x, -z + t, -x + t, front - t], [x - t, -z + t, x, front - t]] as const) pen.face([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]]);
  const [a, b, c, e] = [-x + t, x - t, -z + t, front - t];
  pen.face([[a, h - deep, e], [b, h - deep, e], [b, h - deep, c], [a, h - deep, c]]);
  pen.face([[a, h - deep, c], [b, h - deep, c], [b, h, c], [a, h, c]]);
  pen.face([[b, h - deep, e], [a, h - deep, e], [a, h, e], [b, h, e]]);
  pen.face([[a, h - deep, e], [a, h - deep, c], [a, h, c], [a, h, e]]);
  pen.face([[b, h - deep, c], [b, h - deep, e], [b, h, e], [b, h, c]]);
}

/** A frieze sarcophagus: a row of people in deep relief between two fillets (466220, early fourth century). */
export const friezeSarcophagus: Draw = (pen, { w, h, d }) => {
  const [marble, robe] = [cut('#c9bdae'), stuff('#cdc2b4', 0.66, 'pleated')];
  const front = d / 2 - 0.09;
  pen.use(marble);
  tub(pen, w, h, d, front);
  plate(pen, -w / 2, 0, w / 2, h, front);
  pen.box(-w / 2, 0, front, w / 2, 0.045, d / 2, 'z');
  pen.box(-w / 2, h - 0.05, front, w / 2, h, d / 2 - 0.02, 'z');
  const count = 13;
  for (let k = 0; k < count; k += 1) {
    const small = k === 0 || k === 7 || k === 11;
    const tall = (h - 0.1) * (small ? 0.62 : 0.97 - 0.05 * ((k * 0.618) % 1));
    person(pen, put(-w / 2 + 0.08 + ((w - 0.16) * (k + 0.5)) / count, 0.045, front - 0.005, 0.5 * Math.sin(2.4 * k)), { h: tall, robe, flesh: marble, half: true, wide: 0.92 + 0.35 * ((k * 0.382) % 1), arms: k % 3 === 1 ? 'none' : 'folded' });
  }
};

/** A sarcophagus with S-shaped flutes either side of its owner, a physician reading before his cabinet of scrolls (468268); its long side is its depth. */
export const flutedSarcophagus: Draw = (pen, { w, h, d }) => {
  const [marble, edge, hollow] = [cut('#c9b28d'), stuff('#dcc7a2', 0.62, 'plaster'), stuff('#6f5b3e', 0.8, 'plaster')];
  pen.with(put(0, 0, 0, Math.PI / 2), () => {
    const [long, deep, front] = [d, w, w / 2 - 0.03];
    pen.use(marble);
    tub(pen, long, h, deep, front);
    const [x, foot, top] = [long / 2, 0.05, h - 0.085];
    pen.box(-x, 0, front - 0.01, x, foot, front + 0.03, 'z');
    pen.box(-x, top, front - 0.01, x, h, front + 0.03, 'z');
    const heart = 0.21;
    for (const s of [-1, 1]) {
      pen.box(Math.min(s * heart, s * (heart + 0.03)), foot, front - 0.02, Math.max(s * heart, s * (heart + 0.03)), top, front + 0.03, 'zyY');
      pen.box(Math.min(s * x, s * (x - 0.03)), foot, front - 0.02, Math.max(s * x, s * (x - 0.03)), top, front + 0.03, 'zyY');
      const [a, b, flutes] = [s > 0 ? heart + 0.03 : -x + 0.03, s > 0 ? x - 0.03 : -heart - 0.03, 26];
      pen.skin(flutes, 6, (i, j) => {
        const t = j / 6;
        const loose = Math.min(1, i / 3, (flutes - i) / 3);
        return [a + ((b - a) * i) / flutes - s * 0.05 * loose * Math.sin(2 * Math.PI * t), foot + (top - foot) * t, front + (i % 2 === 0 ? 0.022 : -0.012)];
      }, false, (i) => { pen.use(i % 2 === 0 ? edge : hollow); return [0, 0]; });
      pen.use(marble);
    }
    plate(pen, -heart, foot, heart, top, front - 0.02);
    // He sits to the right, a scroll in his hands; the cabinet stands open before him.
    const z = front - 0.02;
    person(pen, put(-0.06, foot + 0.045, z, 0.9), { h: 0.4, robe: marble, flesh: marble, half: true, wide: 1.25 });
    pen.use(marble);
    pen.box(-0.14, foot, z, 0.0, foot + 0.13, z + 0.045, 'z');
    pen.box(0.09, foot, z, 0.2, foot + 0.3, z + 0.03, 'z');
    for (const y of [0.06, 0.14, 0.22]) pen.box(0.1, foot + y, z + 0.03, 0.19, foot + y + 0.05, z + 0.045, 'z');
    pen.box(0.08, foot + 0.31, z, 0.21, foot + 0.4, z + 0.035, 'z');
  });
};

/** A running scroll of a stem with a leaf in each turn, up a panel. */
function scroll(pen: Pen, x: number, y0: number, y1: number, z: number, half: number, turns: number): void {
  const step = (y1 - y0) / turns;
  pen.tube(Array.from({ length: 3 * turns + 1 }, (_, k): P3 => [x + 0.75 * half * Math.sin((Math.PI * k) / 3), y0 + (step * k) / 3, z]), 0.09 * half, 3);
  for (let k = 0; k < turns; k += 1) {
    const s = k % 2 === 0 ? 1 : -1;
    const [cx, cy] = [x - s * 0.18 * half, y0 + step * (k + 0.5)];
    hoop(pen, cx, cy, z, 0.6 * half, 0.4 * step, 0.1 * half, 6, 3);
    boss(pen, cx, cy, z, 0.36 * half, 0.25 * step, 0.2 * half, 5);
  }
}

/** The doorway of San Nicolò in San Gemini (468207), read on The Met's photograph of it in place: the way through is 1.05 by 2.04 m. */
export const DOORWAY = { half: 0.525, head: 2.04, jamb: 0.92, lintel: 2.46, spring: 2.69, block: 1.271, foot: 0.5, wall: -0.07 } as const;
export const doorway: Draw = (pen) => {
  const { half, head: top, jamb, lintel, spring, block, foot } = DOORWAY;
  const [marble, dark, plaster] = [cut('#c6b79c'), cut('#91867a', 0.8), stuff('#dccfae', 0.9, 'plaster')];
  const back = -0.4;
  pen.use(marble);
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * half, s * jamb), Math.max(s * half, s * jamb)];
    pen.box(a, foot, back, b, top, 0, 'y');
    for (const x of [a + 0.03, b - 0.03]) pen.box(x - 0.022, foot, 0, x + 0.022, top - 0.02, 0.022, 'zyY');
    const mid = (a + b) / 2;
    if (s < 0) scroll(pen, mid, foot + 0.04, top - 0.03, 0.004, 0.13, 6);
    else {
      // Lozenges, and a leaf scroll beside them.
      for (let k = 0; k < 8; k += 1) { const y = foot + 0.1 + k * 0.185; hoop(pen, mid - 0.075, y, 0.004, 0.062, 0.085, 0.011, 4, 3); boss(pen, mid - 0.075, y, 0, 0.026, 0.035, 0.02, 4); }
      scroll(pen, mid + 0.085, foot + 0.04, top - 0.03, 0.003, 0.07, 8);
    }
  }
  // The lintel, a row of palms under a string of beads.
  pen.box(-jamb - 0.015, top, back, jamb + 0.015, lintel, 0.02);
  for (let k = 0; k < 13; k += 1) {
    const x = -0.72 + 0.12 * k;
    boss(pen, x, top + 0.14, 0.02, 0.013, 0.11, 0.014, 4);
    for (const s of [-1, 1]) {
      const leaf: P3[] = [[x, top + 0.23, 0.026], [x + s * 0.062, top + 0.2, 0.024], [x + s * 0.034, top + 0.33, 0.04]];
      pen.face(s > 0 ? leaf : leaf.reverse());
    }
  }
  for (let k = 0; k < 22; k += 1) boss(pen, -0.84 + 0.08 * k, lintel - 0.04, 0.02, 0.028, 0.022, 0.018, 4);
  for (const s of [-1, 1]) hoop(pen, s * 0.8, top + 0.19, 0.02, 0.075, 0.09, 0.014, 8, 3);
  pen.use(dark);
  for (const s of [-1, 1]) {
    pen.box(s > 0 ? 0.55 : -1, lintel, back, s > 0 ? 1 : -0.55, spring, 0.035);
    pen.box(Math.min(s * half, s * block), 0, back, Math.max(s * half, s * block), foot, 0.03, 'y');
    // Lions lie before the jambs, their heads and paws out.
    pen.with(put(s * 0.7, 0, 0.02, s * -0.06), () => {
      pen.box(-0.15, 0, 0, 0.15, 0.07, 0.42, 'yz');
      pen.tube([[0, 0.2, -0.02], [0, 0.22, 0.12], [0, 0.31, 0.24], [0, 0.35, 0.31]], [0.12, 0.135, 0.13, 0.1], 6);
      pen.tube([[0, 0.31, 0.3], [0, 0.275, 0.4], [0, 0.265, 0.44]], [0.075, 0.066, 0.05], 5);
      for (const e of [-1, 1]) {
        ball(pen, e * 0.085, 0.43, 0.26, 0.032, 4);
        pen.tube([[e * 0.09, 0.18, 0.16], [e * 0.095, 0.08, 0.28], [e * 0.095, 0.085, 0.42]], [0.05, 0.045, 0.05], 4);
      }
    });
  }
  person(pen, put(0.72, 0.5, 0.02), { h: 0.24, robe: dark, flesh: dark, half: true, wide: 1.3 });
  // The arch: plain stones, an outer moulding, and the plastered half-round below it.
  const [r0, r1, r2] = [0.55, 0.79, 0.895];
  const stones = 13;
  const on = (r: number, k: number, z: number): P3 => { const a = Math.PI - (Math.PI * k) / stones; return [r * Math.cos(a), spring + r * Math.sin(a), z]; };
  for (let k = 0; k < stones; k += 1) {
    pen.use(cut(['#c9bba2', '#bcae98', '#cfc2ab', '#b8a78c'][(k * 3) % 4] ?? '#c9bba2'));
    pen.face([on(r0, k, 0), on(r0, k + 1, 0), on(r1, k + 1, 0), on(r1, k, 0)].reverse());
    pen.face([on(r1, k, 0), on(r1, k + 1, 0), on(r1 + 0.03, k + 1, 0.05), on(r1 + 0.03, k, 0.05)].reverse());
    pen.face([on(r1 + 0.03, k, 0.05), on(r1 + 0.03, k + 1, 0.05), on(r2, k + 1, 0.05), on(r2, k, 0.05)].reverse());
    pen.face([on(r2, k, 0.05), on(r2, k + 1, 0.05), on(r2, k + 1, -0.1), on(r2, k, -0.1)].reverse());
    pen.face([on(r0, k, -0.05), on(r0, k + 1, -0.05), on(r0, k + 1, 0), on(r0, k, 0)].reverse());
  }
  pen.use(plaster);
  patch(pen, [[-r0, lintel], [r0, lintel], ...Array.from({ length: stones + 1 }, (_, k): P2 => { const p = on(r0, stones - k, 0); return [p[0], p[1]]; })], -0.03);
};

/** A marble column carved with a vine up its shaft, under a leafy capital and a wide block (466332 and 466333, from La Daurade in Toulouse). */
export const vineColumn: Draw = (pen, { w, h }, colour) => {
  const stone = cut(colour === '#574a35' ? '#8f7f66' : '#ab9c84');
  const r = 0.235 * w;
  pen.use(stone).box(-0.3 * w, 0, -0.3 * w, 0.3 * w, 0.045 * h, 0.3 * w, 'y');
  pen.lathe([[1.24 * r, 0.045 * h], [1.3 * r, 0.06 * h], [1.22 * r, 0.078 * h], [1.08 * r, 0.09 * h], [1.17 * r, 0.105 * h], [1.02 * r, 0.12 * h], [r, 0.13 * h], [0.92 * r, 0.78 * h], [1.06 * r, 0.785 * h], [1.06 * r, 0.8 * h], [0.94 * r, 0.81 * h], [1.15 * r, 0.9 * h], [1.45 * r, 0.945 * h]], 14, 60);
  const [y0, y1, turns] = [0.145 * h, 0.765 * h, 3];
  for (const from of [0, Math.PI]) {
    pen.tube(Array.from({ length: 22 }, (_, k): P3 => { const a = from + (2 * Math.PI * turns * k) / 21; const q = 0.99 * r - (0.07 * r * k) / 21; return [q * Math.cos(a), y0 + ((y1 - y0) * k) / 21, q * Math.sin(a)]; }), 0.016, 3);
    for (let k = 0; k < 12; k += 1) { const a = Math.PI / 2 - from - (2 * Math.PI * turns * (k + 0.5)) / 12 - 0.6; pen.with(put(0.92 * r * Math.sin(a), y0 + ((y1 - y0) * (k + 0.5)) / 12, 0.92 * r * Math.cos(a), a), () => { boss(pen, 0, 0, 0, 0.034, 0.042, 0.022, 5); }); }
  }
  // Leaves stand round the bell, and scrolls curl out under the block's corners.
  for (let k = 0; k < 8; k += 1) { const a = (Math.PI * k) / 4; pen.tube([[1.0 * r * Math.cos(a), 0.815 * h, 1.0 * r * Math.sin(a)], [1.2 * r * Math.cos(a), 0.86 * h, 1.2 * r * Math.sin(a)], [1.55 * r * Math.cos(a), 0.875 * h, 1.55 * r * Math.sin(a)]], [0.035, 0.04, 0.012], 3); }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) ball(pen, sx * 1.16 * r, 0.915 * h, sz * 1.16 * r, 0.042, 5);
  const [a, b, y, top] = [0.36 * w, 0.5 * w, 0.945 * h, 0.985 * h];
  for (const turn of [0, 1, 2, 3]) pen.with(put(0, 0, 0, (turn * Math.PI) / 2), () => { pen.face([[-a, y, a], [a, y, a], [b, top, b], [-b, top, b]]); pen.face([[-b, top, b], [b, top, b], [b, h, b], [-b, h, b]]); });
  pen.face([[-a, y, -a], [a, y, -a], [a, y, a], [-a, y, a]]);
  pen.face([[-b, h, b], [b, h, b], [b, h, -b], [-b, h, -b]]);
};

/** A vault's keystone (466803): a cross-shaped block with a wreath of round-tipped leaves on its face. */
export const keystone: Draw = (pen, { w, h, d }) => {
  const stone = cut('#cdb796', 0.8);
  const [x, a, y0, y1] = [w / 2, 0.29 * w, 0.24 * h, 0.78 * h];
  const front = d / 2 - 0.09;
  pen.use(stone).board([[-a, 0], [a, 0], [a, y0], [x, y0], [x, y1], [a, y1], [a, h], [-a, h], [-a, y1], [-x, y1], [-x, y0], [-a, y0]], -d / 2, front);
  const c = 0.5 * h;
  boss(pen, 0, c, front, 0.36 * w, 0.36 * w, 0.02, 14);
  for (let k = 0; k < 12; k += 1) {
    const t = (2 * Math.PI * k) / 12;
    const [r, bent] = k % 3 === 0 ? [0.17 * w, 0.02] : [0.31 * w, 0];
    pen.tube([[0.05 * w * Math.cos(t), c + 0.05 * w * Math.sin(t), front + 0.05], [0.6 * r * Math.cos(t), c + 0.6 * r * Math.sin(t), front + 0.035 + bent], [r * Math.cos(t), c + r * Math.sin(t), front + 0.045 + bent]], [0.02, 0.022, 0.03], 3);
    ball(pen, r * Math.cos(t), c + r * Math.sin(t), front + 0.05 + bent, 0.04, 5);
  }
};

/** A table's base (468759): sailors' ship, Jonah, and the sea monster's coils, on a stem. */
export const jonah: Draw = (pen, { w, h, d }) => {
  const marble = cut('#bfae8f');
  const x = w / 2;
  pen.use(marble).box(-0.42 * x, 0, -0.33 * d, 0.42 * x, 0.12 * h, 0.33 * d, 'y');
  pen.box(-0.3 * x, 0.12 * h, -0.24 * d, 0.3 * x, 0.38 * h, 0.24 * d, 'yY');
  const wave = (i: number): number => 0.38 * h + 0.012 * Math.sin(2.2 * i);
  pen.box(-x, 0.38 * h, -0.42 * d, x, 0.45 * h, 0.42 * d);
  for (let k = 0; k < 5; k += 1) pen.tube([[-x + 0.02, wave(k) + 0.05, -0.36 * d + 0.18 * d * k], [0, wave(k + 1) + 0.06, -0.36 * d + 0.18 * d * k], [x - 0.02, wave(k) + 0.05, -0.36 * d + 0.18 * d * k]], 0.022, 4);
  // The hull, its rail and a bank of oars.
  pen.skin(10, 4, (i, j) => { const [t, b] = [-1 + i / 5, (Math.PI * j) / 4]; const wide = 0.32 * d * Math.sqrt(Math.max(0.02, 1 - t * t)); return [0.86 * x * t, 0.8 * h - 0.3 * h * Math.sin(b) * (1 - 0.35 * t * t) + 0.12 * h * t * t, wide * Math.cos(b)]; });
  pen.tube(Array.from({ length: 7 }, (_, k): P3 => { const t = -1 + k / 3; return [0.86 * x * t, 0.8 * h + 0.12 * h * t * t, 0.32 * d * Math.sqrt(Math.max(0.02, 1 - t * t))]; }), 0.014, 4);
  for (const s of [-1, 0.6]) pen.tube([[s * 0.4 * x, 0.72 * h, 0], [s * 0.4 * x + 0.02, h - 0.01, 0]], [0.07, 0.05], 6);
  // Two monsters, coiled, one with a man's legs at its mouth.
  for (const [at, s] of [[-0.42 * x, 1], [0.44 * x, -1]] as const) {
    pen.tube([[at - s * 0.12, 0.52 * h, 0.38 * d], [at, 0.47 * h, 0.42 * d], [at + s * 0.09, 0.53 * h, 0.4 * d], [at + s * 0.07, 0.68 * h, 0.38 * d], [at - s * 0.02, 0.66 * h, 0.4 * d], [at - s * 0.03, 0.57 * h, 0.42 * d]], [0.03, 0.045, 0.05, 0.044, 0.03, 0.012], 6);
  }
  person(pen, put(0.06 * x, 0.5 * h, 0.3 * d, 0.3, -0.25), { h: 0.44 * h, robe: marble, flesh: marble, wide: 0.7, arms: 'out', half: true });
  person(pen, put(-0.92 * x, 0.47 * h, 0.33 * d, 0.2, 1.2), { h: 0.3 * h, robe: marble, flesh: marble, wide: 0.8, half: true });
};

/** A slab with leaves in a round and a border (a lintel's or a frieze's fragment). */
export const carvedSlab: Draw = (pen, { w, h, d }, colour) => {
  const stone = cut(colour === '#6d6155' ? '#9c8c74' : colour, 0.85);
  const [x, z] = [w / 2, d / 2 - 0.02];
  pen.use(stone).board([[-x, 0], [0.72 * x, 0], [x, 0.24 * h], [0.94 * x, 0.8 * h], [0.5 * x, h], [-0.86 * x, 0.93 * h], [-x, 0.55 * h]], -d / 2, z);
  const [r, c] = [0.36 * Math.min(w, h), 0.47 * h];
  hoop(pen, 0, c, z, r, r, 0.016, 14, 4);
  for (let k = 0; k < 8; k += 1) { const t = (Math.PI * k) / 4; pen.with(put(0, c, z), () => { boss(pen, 0.55 * r * Math.cos(t), 0.55 * r * Math.sin(t), 0, 0.2 * r, 0.2 * r, 0.018, 5); }); }
  boss(pen, 0, c, z, 0.24 * r, 0.24 * r, 0.03, 8);
  for (const y of [0.05 * h, 0.89 * h]) pen.box(-0.8 * x, y - 0.012, z, 0.6 * x, y + 0.012, z + 0.014, 'z');
};

const CURLS = (colour: string): Tone => stuff(colour, 0.75, 'carved');

/** An emperor's head with a fringe and a diadem (468717). */
export const constans: Draw = (pen, { h }) => {
  const marble = cut('#c9b18b', 0.5);
  head(pen, 0.82 * h, 0.18 * h, { flesh: marble, hair: CURLS('#bda37c'), full: 0.05 });
  pen.use(marble);
  pen.with(put(0, 0.83 * h, -0.02 * h), () => { pen.tube(round(0, 0, 0.335 * h, 0.4 * h, 14).map(([x, z]): P3 => [x, 0.02 * h * Math.sin(z * 9), -z]), 0.018 * h * 1.6, 5, true); });
  for (let k = -2; k <= 2; k += 1) ball(pen, 0.12 * h * k, 0.84 * h, 0.36 * h * Math.sqrt(1 - (0.3 * k) ** 2), 0.03 * h, 5);
};

/** A crown with leaves, about the frame's upright. */
export function crown(pen: Pen, y: number, r: number, tall: number, metal: Tone, points = 8): void {
  pen.use(metal).lathe([[r, y], [1.02 * r, y + 0.45 * tall], [0.97 * r, y + 0.45 * tall], [0.95 * r, y]], 14, 30);
  for (let k = 0; k < points; k += 1) { const a = (2 * Math.PI * k) / points; pen.with(put(r * Math.sin(a), y + 0.4 * tall, r * Math.cos(a), a), () => { pen.board([[-0.17 * r, 0], [0.17 * r, 0], [0.12 * r, 0.3 * tall], [0.2 * r, 0.42 * tall], [0, 0.62 * tall], [-0.2 * r, 0.42 * tall], [-0.12 * r, 0.3 * tall]], -0.02 * r, 0.02 * r, 'fb'); }); }
}

/** King David's head from Notre-Dame in Paris (467647): a crown over waved hair, and long eyes. */
export const david: Draw = (pen, { h }) => {
  const stone = cut('#cfb899', 0.6);
  head(pen, 0.78 * h, 0.08 * h, { flesh: stone, hair: CURLS('#c0a684'), eyes: stuff('#8b7a66', 0.6, 'plaster'), full: 0.07 });
  crown(pen, 0.72 * h, 0.35 * h, 0.27 * h, cut('#c5ac8a', 0.6));
};

/** A woman's bust with a scroll in her hand (468716). */
export const scrollBust: Draw = (pen, { w, h, d }) => {
  const marble = cut('#d2c4ac', 0.5);
  pen.with(put(0, 0.55 * h, 0.02), () => { head(pen, 0.4 * h, 0.06 * h, { flesh: marble, hair: CURLS('#c3b294'), full: 0.09 }); });
  pen.use(marble).skin(12, 6, (i, j) => {
    const [rx, y, rz] = ([[0.3, 0, 0.34], [0.43, 0.12, 0.42], [0.5, 0.26, 0.46], [0.49, 0.38, 0.42], [0.36, 0.5, 0.32], [0.17, 0.57, 0.18], [0.13, 0.62, 0.15]] as const)[j] ?? [0, 0, 0];
    const a = (Math.PI * i) / 6;
    const fold = j > 0 && j < 5 && i % 2 === 1 ? 1.07 : 1;
    return [rx * w * fold * Math.cos(a), y * h, rz * d * fold * Math.sin(a)];
  }, true);
  pen.face(round(0, 0, 0.3 * w, 0.34 * d, 10).map(([x, z]): P3 => [x, 0, z]));
  // The hand, and the scroll held upright in it.
  pen.tube([[0.4 * w, 0.22 * h, 0.2 * d], [0.2 * w, 0.2 * h, 0.5 * d], [0.02 * w, 0.24 * h, 0.52 * d]], [0.035, 0.03, 0.024], 5);
  pen.tube([[0, 0.13 * h, 0.54 * d], [-0.03 * w, 0.36 * h, 0.53 * d]], 0.022, 7);
  for (const t of [-0.55, -0.1, 0.35]) pen.tube([[-0.42 * w, (0.34 + 0.1 * t) * h, 0.25 * d], [0, (0.2 + 0.1 * t) * h, 0.5 * d], [0.4 * w, (0.36 + 0.1 * t) * h, 0.22 * d]], 0.009, 3);
};

/** A king from a church's door, as narrow as the column behind him (466311). */
export const columnKing: Draw = (pen, { w, h, d }) => {
  const stone = cut('#bda88c', 0.78);
  pen.use(stone).with(put(0, 0, -0.2 * d), () => { pen.lathe([[0.26 * w, 0], [0.26 * w, 0.97 * h]], 8, 40); });
  pen.box(-0.42 * w, 0, -0.3 * d, 0.42 * w, 0.05 * h, 0.5 * d, 'y');
  pen.with(put(0, 0.05 * h, 0.06 * d), () => {
    // Long pleats, close together.
    pen.skin(16, 4, (i, j) => {
      const a = (2 * Math.PI * i) / 16;
      const [r, y] = ([[0.42, 0], [0.38, 0.3], [0.34, 0.55], [0.42, 0.72], [0.2, 0.8]] as const)[j] ?? [0, 0];
      const pleat = i % 2 === 0 ? 1 : 0.88;
      return [r * w * pleat * Math.cos(a), y * h, 0.8 * r * d * pleat * Math.sin(a)];
    }, true);
    pen.twin(() => { pen.tube([[0.36 * w, 0.72 * h, 0], [0.42 * w, 0.56 * h, 0.16 * d], [0.08 * w, 0.6 * h, 0.4 * d]], [0.05 * w * 1.6, 0.075 * w, 0.055 * w], 4); });
    pen.tube([[0.05 * w, 0.42 * h, 0.4 * d], [0.05 * w, 0.66 * h, 0.38 * d]], 0.035 * w * 1.4, 6);
    pen.with(put(0, 0.775 * h, 0.04 * d), () => { head(pen, 0.145 * h, 0.012 * h, { flesh: stone, hair: stone, beard: CURLS('#ab957a'), full: 0.05 }); });
  });
  pen.with(put(0, 0.94 * h, 0.08 * d), () => { crown(pen, 0, 0.245 * w, 0.05 * h, stone, 6); });
};

/** The Virgin enthroned with the Child on her knee, in walnut with traces of paint (463795). */
export const majesty: Draw = (pen, { w, h, d }) => {
  const [wood, pale] = [stuff('#8a5c37', 0.55, 'wood'), stuff('#a5714a', 0.5, 'wood')];
  pen.use(wood).box(-0.42 * w, 0, -0.42 * d, 0.42 * w, 0.045 * h, 0.5 * d, 'y');
  for (const x of [-0.45, 0.45]) for (const z of [-0.3, 0.12]) {
    pen.tube([[x * w, 0.02 * h, z * d], [x * w, 0.36 * h, z * d]], 0.052 * w, 6);
    ball(pen, x * w, 0.385 * h, z * d, 0.065 * w, 5);
  }
  for (const s of [-1, 1]) pen.box(Math.min(s * 0.42 * w, s * 0.47 * w), 0.16 * h, -0.3 * d, Math.max(s * 0.42 * w, s * 0.47 * w), 0.31 * h, 0.12 * d);
  // Her robe falls straight from the knees; mantle and sleeves in close curved folds.
  const [levels, rows] = [[[0.3, 0.045, 0.44, 0.02], [0.32, 0.22, 0.44, 0.02], [0.35, 0.36, 0.44, 0.02], [0.36, 0.43, 0.3, -0.02], [0.36, 0.55, 0.26, -0.08], [0.33, 0.68, 0.24, -0.08], [0.16, 0.75, 0.18, -0.06]] as const, 6];
  pen.skin(16, rows, (i, j) => {
    const a = (2 * Math.PI * i) / 16;
    const [rx, y, rz, dz] = levels[j] ?? [0, 0, 0, 0];
    const fold = j < 5 && i % 2 === 0 ? 0.93 : 1;
    return [rx * w * fold * Math.cos(a), y * h, dz * d + rz * d * fold * Math.sin(a)];
  }, true);
  for (let k = 0; k < 4; k += 1) pen.twin(() => { pen.tube([[0.33 * w, (0.67 - 0.05 * k) * h, -0.1 * d], [0.37 * w, (0.61 - 0.05 * k) * h, 0.08 * d], [0.25 * w, (0.55 - 0.045 * k) * h, 0.26 * d]], 0.02 * w, 3); });
  pen.with(put(0, 0.735 * h, -0.03 * d), () => { head(pen, 0.17 * h, 0.03 * h, { flesh: pale, hair: wood, full: 0.075 }); });
  pen.with(put(0, 0.39 * h, 0.34 * d), () => {
    person(pen, put(0, 0, 0), { h: 0.29 * h, robe: pale, flesh: pale, hair: HAIR, wide: 0.95 });
  });
  pen.use(pale);
  pen.twin(() => { pen.tube([[0.3 * w, 0.5 * h, 0.12 * d], [0.24 * w, 0.44 * h, 0.4 * d], [0.12 * w, 0.46 * h, 0.52 * d]], [0.075 * w, 0.06 * w, 0.03 * w], 5); });
};

/** Saint George in gilt armour, his lance raised to the dragon at his foot (463787). */
export const george: Draw = (pen, { w, h, d }) => {
  const [mail, plateGold] = [stuff('#6b5636', 0.5, 'carved'), GILT];
  pen.use(WOOD).box(-0.46 * w, 0, -0.45 * d, 0.46 * w, 0.06 * h, 0.45 * d, 'y');
  const foot = 0.06 * h;
  pen.twin(() => {
    pen.use(mail).tube([[0.1 * w, 0.5 * h, 0], [0.14 * w, 0.32 * h, 0.05 * d], [0.15 * w, 0.3 * h, 0.05 * d]], [0.15 * w, 0.115 * w, 0.1 * w], 7);
    pen.use(plateGold).tube([[0.14 * w, 0.335 * h, 0.05 * d], [0.15 * w, 0.29 * h, 0.07 * d], [0.16 * w, 0.2 * h, 0.0], [0.17 * w, foot + 0.02, -0.02 * d]], [0.115 * w, 0.125 * w, 0.115 * w, 0.075 * w], 7);
    pen.tube([[0.17 * w, foot + 0.03, -0.03 * d], [0.19 * w, foot + 0.02, 0.18 * d], [0.21 * w, foot + 0.012, 0.36 * d]], [0.07 * w, 0.065 * w, 0.015 * w], 6);
  });
  pen.use(plateGold).skin(12, 5, (i, j) => { const a = (Math.PI * i) / 6; const [rx, y, rz] = ([[0.27, 0.46, 0.27], [0.2, 0.55, 0.22], [0.17, 0.59, 0.19], [0.28, 0.69, 0.29], [0.25, 0.76, 0.22], [0.1, 0.795, 0.12]] as const)[j] ?? [0, 0, 0]; return [rx * w * Math.cos(a), y * h, rz * d * Math.sin(a)]; }, true);
  for (const s of [-1, 1]) ball(pen, s * 0.29 * w, 0.75 * h, 0, 0.1 * w, 6);
  // The left hand steadies the lance, the right is raised high on it.
  pen.use(mail).tube([[0.3 * w, 0.74 * h, 0], [0.4 * w, 0.61 * h, 0.08 * d], [0.22 * w, 0.55 * h, 0.3 * d]], [0.085 * w, 0.08 * w, 0.055 * w], 6);
  pen.tube([[-0.3 * w, 0.75 * h, 0], [-0.4 * w, 0.84 * h, 0.1 * d], [-0.24 * w, 0.93 * h, 0.26 * d]], [0.085 * w, 0.075 * w, 0.055 * w], 6);
  pen.use(plateGold);
  ball(pen, 0.2 * w, 0.55 * h, 0.31 * d, 0.06 * w, 6);
  ball(pen, -0.23 * w, 0.935 * h, 0.27 * d, 0.06 * w, 6);
  pen.tube([[-0.33 * w, h, 0.22 * d], [0.44 * w, foot + 0.16 * h, 0.42 * d]], 0.011, 5);
  pen.tube([[0.44 * w, foot + 0.16 * h, 0.42 * d], [0.47 * w, foot + 0.135 * h, 0.428 * d], [0.5 * w, foot + 0.09 * h, 0.44 * d]], [0.012, 0.028, 0.001], 4);
  pen.with(put(0, 0.79 * h, 0.01), () => { head(pen, 0.125 * h, 0.012 * h, { flesh: FLESH, hair: GILT, full: 0.13 }); });
  pen.use(GILT).with(put(0, 0.895 * h, 0), () => { pen.tube(round(0, 0, 0.155 * w, 0.18 * w, 10).map(([x, z]): P3 => [x, 0.008 * Math.sin(5 * x * 30), z]), 0.045 * w, 5, true); });
};

const tessera = (colour: string): Tone => stuff(colour, 0.55, 'tesserae');

/** A mosaic floor's field set up as a panel in a narrow frame: rows of rosebuds over a border of brown stripes (470267). */
export const rosebuds: Draw = (pen, { w, h, d }) => {
  const frame = stuff('#b9b9b6', 0.6, 'plaster');
  const [x, t, z] = [w / 2, 0.05, d / 2];
  pen.use(frame);
  pen.box(-x, 0, -z, x, h, z - 0.02, 'Z');
  for (const [x0, y0, x1, y1] of [[-x, 0, x, t], [-x, h - t, x, h], [-x, t, -x + t, h - t], [x - t, t, x, h - t]] as const) pen.box(x0, y0, z - 0.02, x1, y1, z, 'z');
  const back = z - 0.012;
  pen.use(tessera('#c9b893'));
  plate(pen, -x + t, 0.38, x - t, h - t, back);
  [['#a8875f', t, 0.13], ['#c9b893', 0.13, 0.16], ['#8f6a4a', 0.16, 0.24], ['#c2a377', 0.24, 0.3], ['#6f4f3a', 0.3, 0.38]].forEach(([colour, y0, y1]) => { pen.use(tessera(String(colour))); plate(pen, -x + t, Number(y0), x - t, Number(y1), back); });
  const [rose, stem] = [tessera('#9c4f43'), tessera('#5f5a3c')];
  const [columns, rows] = [8, 10];
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < columns; i += 1) {
    const [cx, cy] = [-x + 0.17 + (i + (j % 2) * 0.5) * ((w - 0.3) / columns), 0.5 + j * ((h - 0.66) / rows)];
    if (cx > x - 0.14) continue;
    pen.use(rose);
    patch(pen, [[cx, cy], [cx + 0.045, cy + 0.045], [cx + 0.04, cy + 0.085], [cx, cy + 0.068], [cx - 0.04, cy + 0.085], [cx - 0.045, cy + 0.045]], back + 0.002);
    pen.use(stem);
    patch(pen, [[cx - 0.006, cy - 0.06], [cx + 0.006, cy - 0.06], [cx + 0.006, cy + 0.01], [cx - 0.006, cy + 0.01]], back + 0.002);
    patch(pen, [[cx, cy - 0.045], [cx + 0.038, cy - 0.012], [cx + 0.03, cy - 0.004]], back + 0.002);
    patch(pen, [[cx, cy - 0.045], [cx - 0.03, cy - 0.004], [cx - 0.038, cy - 0.012]], back + 0.002);
  }
};

/** The founder's spirit, Ktisis, with a man who brings her a horn of plenty (469960), drawn as patches of tesserae on a plastered panel. */
export const ktisis: Draw = (pen, { w, h, d }) => {
  const z = d / 2;
  pen.use(stuff('#d9cdb4', 0.85, 'plaster')).box(-w / 2, 0, -z, w / 2, h, z - 0.006);
  const [sx, sy] = [w / 406, h / 355];
  // Corners as read on The Met's picture, x from its left and y from its top.
  const area = (colour: string, points: readonly P2[], lift = 0): void => { pen.use(tessera(colour)); pen.board(points.map(([x, y]): P2 => [(x - 203) * sx * 1.02, (350 - y) * sy]).reverse(), z - 0.006 + lift, z - 0.004 + lift, 'f'); };
  const oval = (colour: string, x: number, y: number, rx: number, ry: number, n: number, lift: number): void => { area(colour, round(x, y, rx, ry, n), lift); };
  area('#d3c19a', [[34, 28], [283, 28], [340, 150], [356, 240], [345, 318], [120, 318], [34, 312]]);
  area('#a98552', [[118, 292], [135, 232], [180, 196], [232, 184], [290, 192], [335, 222], [356, 262], [345, 318], [130, 318]], 0.001);
  area('#c49a5c', [[150, 290], [190, 235], [232, 262], [268, 235], [322, 270], [330, 316], [150, 316]], 0.0015);
  area('#c9905f', [[214, 160], [262, 160], [268, 196], [238, 214], [208, 196]], 0.002);
  area('#7f3d2b', [[190, 200], [238, 226], [286, 200], [292, 212], [238, 242], [184, 212]], 0.003);
  oval('#4a3527', 238, 88, 60, 62, 14, 0.002);
  oval('#d9a878', 238, 108, 41, 58, 14, 0.004);
  area('#8a6a3e', [[196, 62], [238, 42], [280, 62], [282, 78], [238, 58], [194, 78]], 0.005);
  for (const s of [-1, 1]) {
    oval('#f2ead8', 238 + s * 17, 102, 10, 6, 8, 0.005);
    oval('#2b1c14', 238 + s * 17, 102, 5, 5.5, 7, 0.006);
    area('#3c281b', s > 0 ? [[246, 91], [266, 88], [267, 91], [247, 95]] : [[230, 91], [229, 95], [209, 91], [210, 88]], 0.006);
  }
  area('#b97c55', [[234, 104], [241, 104], [246, 130], [232, 130]], 0.006);
  area('#a04436', [[226, 142], [250, 142], [238, 150]], 0.006);
  // The man, in a white tunic and a red cloak, and his horn of fruit.
  area('#e0d2b4', [[84, 122], [118, 122], [134, 168], [126, 222], [70, 222], [66, 168]], 0.002);
  area('#9d3d2f', [[62, 130], [88, 112], [108, 122], [84, 140], [76, 190], [58, 186]], 0.003);
  oval('#4a3022', 109, 90, 16, 17, 10, 0.002);
  oval('#d49a6c', 109, 97, 11, 14, 9, 0.003);
  area('#5a4030', [[76, 222], [92, 222], [84, 262], [66, 288], [58, 284], [72, 258]], 0.002);
  area('#5a4030', [[104, 222], [122, 222], [120, 262], [112, 290], [102, 290], [106, 260]], 0.002);
  area('#b98a45', [[136, 98], [170, 98], [164, 140], [146, 196], [140, 194], [146, 140]], 0.003);
  area('#6d6b35', [[134, 98], [142, 78], [156, 72], [170, 82], [174, 98]], 0.004);
  for (const [x, y] of [[52, 46], [84, 42], [116, 52], [48, 82], [52, 130], [140, 46], [180, 152], [52, 240], [100, 272], [300, 156], [318, 178], [292, 130], [330, 204]] as const) area('#a5493c', [[x, y + 8], [x + 9, y], [x, y - 8], [x - 9, y]], 0.001);
};
