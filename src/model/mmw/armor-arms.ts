/**
 * Weapons and small pieces of armour of about 1450 to 1620 for the Arms and Armor Court's cases: generic pieces of the kinds that its photographs show
 * there (docs/research/interior-images.md #P7, #104 and #105), at their usual sizes (estimates), drawn few-sided for the armours' far material. Each stands
 * in the pen's frame, facing +Z: a pole arm's shaft from the origin up, a sword from its guard with the point up.
 */
import { Matrix4, ShapeUtils, Vector2 } from 'three';

import { Pen, tone } from './armor-mesh.js';
import type { P2, P3, Tone } from './armor-mesh.js';

export const STEEL = tone('#c2c5c8', 0.26, 1);
export const WORN = tone('#94928d', 0.4, 1);
export const DARK = tone('#3b3734', 0.42, 0.75);
export const GILT = tone('#cfa65c', 0.32, 0.9);
export const ASH = tone('#7d5a3a', 0.6);
export const EBONY = tone('#33241b', 0.5);
export const LEATHER = tone('#3a261b', 0.65);
export const BONE = tone('#ddd0b2', 0.5);
export const VELVET = tone('#7a1d22', 0.95);
export const CARD = tone('#efede6', 0.8);
const INK = tone('#77746e', 0.8);

/** A frame at (x, y, z), turned about the vertical, then tipped back about X and rolled about Z. */
export function frame(x: number, y: number, z: number, turn = 0, tip = 0, roll = 0, size = 1): Matrix4 {
  const m = new Matrix4().makeTranslation(x, y, z);
  if (turn !== 0) m.multiply(new Matrix4().makeRotationY(turn));
  if (tip !== 0) m.multiply(new Matrix4().makeRotationX(tip));
  if (roll !== 0) m.multiply(new Matrix4().makeRotationZ(roll));
  return size === 1 ? m : m.multiply(new Matrix4().makeScale(size, size, size));
}

function facet(pen: Pen, points: readonly P3[]): void {
  const own = points.filter((p, k) => {
    const q = points[(k + 1) % points.length];
    return q === undefined || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 1e-6;
  });
  if (own.length > 2) pen.face(own);
}

/**
 * A ground blade along +Y: at each height its left and right edges, its ridge and half its thickness there. Only its front is drawn, as a plate's is: the
 * armours' far material shows from both sides, and these stand before a wall.
 */
type Row = readonly [y: number, left: number, right: number, ridge: number, half: number];
function blade(pen: Pen, rows: readonly Row[]): void {
  for (let k = 0; k + 1 < rows.length; k += 1) {
    const [a, b] = [rows[k], rows[k + 1]];
    if (a === undefined || b === undefined) continue;
    const [ya, al, ar, am, at] = a;
    const [yb, bl, br, bm, bt] = b;
    facet(pen, [[am, ya, at], [ar, ya, 0], [br, yb, 0], [bm, yb, bt]]);
    facet(pen, [[al, ya, 0], [am, ya, at], [bm, yb, bt], [bl, yb, 0]]);
  }
}

/** A forged plate in the XY plane, its outline counter-clockwise from the front: flat, and shaded as if it swelled toward `hub`. */
function plate(pen: Pen, outline: readonly P2[], hub: P2): void {
  const base = pen.vertices;
  for (const [x, y] of outline) pen.vertex(x, y, 0, 2.2 * (x - hub[0]), 2.2 * (y - hub[1]), 1);
  for (const [a = 0, b = 0, c = 0] of ShapeUtils.triangulateShape(outline.map(([x, y]) => new Vector2(x, y)), [])) {
    const [p, q, r] = [outline[a] ?? hub, outline[b] ?? hub, outline[c] ?? hub];
    const left = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]) > 0;
    pen.tri(base + a, base + (left ? b : c), base + (left ? c : b));
  }
}
const mirrored = (outline: readonly P2[]): P2[] => outline.map(([x, y]): P2 => [-x, y]).reverse();

/** A round section bent in plan: at each height the half width, the reach before and behind, and the lift of front and back over the sides. */
type Ring = readonly [y: number, half: number, front: number, back: number, lift?: number];
function shell(pen: Pen, sides: number, rings: readonly Ring[]): void {
  pen.skin(sides, rings.length - 1, (i, j): P3 => {
    const angle = Math.PI + (2 * Math.PI * i) / sides;
    const s = Math.sin(angle), c = Math.cos(angle);
    const { 0: y, 1: half, 2: front, 3: back, 4: lift = 0 } = rings[j] ?? [0, 0, 0, 0];
    return [half * s, y + lift * Math.abs(c) ** 3, (c > 0 ? front : back) * c];
  });
}

const spike = (pen: Pen, length: number, half: number): void => { blade(pen, [[-0.02, -half, half, 0, half * 0.7], [length * 0.2, -half * 0.8, half * 0.8, 0, half * 0.7], [length, 0, 0, 0, 0]]); };
const beak: readonly P2[] = [[-0.012, -0.1], [-0.012, 0], [-0.07, -0.004], [-0.19, -0.08], [-0.08, -0.064]];
const wing: readonly P2[] = [[0.01, -0.03], [0.08, 0.01], [0.15, 0.09], [0.18, 0.21], [0.115, 0.13], [0.05, 0.07], [0.01, 0.06]];

/** Heads of pole arms, on the top of a shaft at the origin. */
const HEADS = {
  halberd(pen: Pen): void {
    pen.use(WORN);
    plate(pen, [[0.012, -0.13], [0.05, -0.12], [0.1, -0.165], [0.175, -0.21], [0.205, -0.1], [0.205, 0.02], [0.17, 0.115], [0.1, 0.045], [0.05, 0.02], [0.012, 0.03]], [0.1, -0.045]);
    plate(pen, beak, [-0.06, -0.045]);
    spike(pen, 0.42, 0.017);
  },
  axe(pen: Pen): void {
    pen.use(WORN);
    plate(pen, [[0.012, -0.17], [0.07, -0.15], [0.185, -0.24], [0.15, -0.06], [0.21, 0.12], [0.08, 0.05], [0.012, 0.07]], [0.08, -0.05]);
    plate(pen, [[-0.012, -0.08], [-0.012, 0.01], [-0.06, 0.03], [-0.14, -0.02], [-0.1, -0.05], [-0.15, -0.12], [-0.06, -0.07]], [-0.06, -0.025]);
    spike(pen, 0.55, 0.014);
  },
  partisan(pen: Pen): void {
    pen.use(GILT);
    blade(pen, [[-0.02, -0.02, 0.02, 0, 0.013], [0.05, -0.055, 0.055, 0, 0.008], [0.105, -0.12, 0.12, 0, 0.002]]);
    pen.use(STEEL);
    blade(pen, [[0.085, -0.068, 0.068, 0, 0.009], [0.34, -0.036, 0.036, 0, 0.007], [0.52, 0, 0, 0, 0]]);
  },
  glaive(pen: Pen): void {
    pen.use(STEEL);
    blade(pen, [[-0.02, -0.016, 0.018, 0, 0.009], [0.08, -0.034, 0.055, -0.012, 0.005], [0.34, -0.026, 0.082, -0.012, 0.004], [0.56, -0.004, 0.092, 0.012, 0.004], [0.7, 0.05, 0.085, 0.064, 0.003], [0.77, 0.084, 0.084, 0.084, 0]]);
    plate(pen, [[-0.02, 0.1], [-0.026, 0.2], [-0.075, 0.235], [-0.05, 0.16]], [-0.04, 0.17]);
  },
  bill(pen: Pen): void {
    pen.use(WORN);
    plate(pen, [[0.012, -0.08], [0.09, -0.01], [0.165, 0.1], [0.12, 0.27], [0.1, 0.13], [0.045, 0.07], [0.012, 0.07]], [0.07, 0.03]);
    plate(pen, beak, [-0.06, -0.045]);
    spike(pen, 0.5, 0.018);
  },
  corseque(pen: Pen): void {
    pen.use(STEEL);
    plate(pen, wing, [0.08, 0.06]);
    plate(pen, mirrored(wing), [-0.08, 0.06]);
    spike(pen, 0.5, 0.022);
  },
  spear(pen: Pen): void {
    pen.use(STEEL);
    blade(pen, [[-0.02, -0.014, 0.014, 0, 0.012], [0.07, -0.042, 0.042, 0, 0.009], [0.2, -0.034, 0.034, 0, 0.007], [0.34, 0, 0, 0, 0]]);
  },
  star(pen: Pen): void {
    pen.use(DARK).lathe([[0, -0.06], [0.05, -0.035], [0.062, 0.01], [0.045, 0.055], [0, 0.075]], 7, 80);
    pen.use(STEEL);
    for (let k = 0; k < 10; k += 1) {
      const [turn, y] = [(2 * Math.PI * k) / 5 + (k > 4 ? 0.6 : 0), k > 4 ? 0.04 : -0.012];
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      pen.tube([[0.05 * s, y, 0.05 * c], [0.125 * s, y + (k > 4 ? 0.05 : 0), 0.125 * c]], [0.013, 0], 3);
    }
    spike(pen, 0.2, 0.012);
  },
} as const;
export type Head = keyof typeof HEADS;

/** What `draw` draws, drawn once: its copies cost a tenth (./armor-mesh.ts `join`). */
export function penned(draw: (pen: Pen) => void): Pen {
  const pen = new Pen();
  draw(pen);
  return pen;
}
const heads = new Map<Head, Pen>();
function headOf(head: Head): Pen {
  const own = heads.get(head) ?? penned((pen) => { HEADS[head](pen); });
  heads.set(head, own);
  return own;
}

/** A pole arm standing `height` to the top of its shaft; `fringe` ties a tassel under its head. */
export function poleArm(pen: Pen, put: (y: number) => void, head: Head, height: number, wood: Tone, fringe?: Tone): void {
  put(0);
  pen.use(wood).tube([[0, 0, 0], [0, height, 0]], 0.0155, 5);
  put(height);
  pen.use(WORN).tube([[0, -0.2, 0], [0, 0, 0]], [0.0185, 0.021], 4);
  if (fringe !== undefined) {
    // Threads in and out of the light, their ends uneven.
    const shade: Tone = { ...fringe, rgb: [0.3 * fringe.rgb[0], 0.3 * fringe.rgb[1], 0.3 * fringe.rgb[2]] };
    pen.skin(14, 2, (i, j): P3 => {
      const out = (j === 0 ? 0.04 : j === 1 ? 0.036 : 0.021) * (1 - 0.14 * (i % 2)), a = (Math.PI * i) / 7;
      return [out * Math.cos(a), j === 0 ? -0.31 - 0.012 * (i % 3) : j === 1 ? -0.225 : -0.175, -out * Math.sin(a)];
    }, false, (i) => {
      pen.use(i % 2 === 0 ? fringe : shade);
      return [0, 0];
    });
  }
  pen.join(headOf(head));
}

/** A sword for one hand or two: `length` of blade, `grip` of hilt; a `gilt` one has a gilded guard and pommel. */
export function sword(pen: Pen, length: number, grip: number, gilt = false, wide = 0.026): void {
  pen.use(STEEL);
  blade(pen, [[0, -wide, wide, 0, 0.0045], [0.86 * length, -0.55 * wide, 0.55 * wide, 0, 0.0035], [length, 0, 0, 0, 0]]);
  const hilt = gilt ? GILT : DARK;
  const reach = 0.075 + 0.35 * grip;
  pen.use(hilt).tube([[-reach, 0.012, 0], [0, 0, 0], [reach, 0.012, 0]], [0.01, 0.0075, 0.01], 4);
  pen.lathe([[0, -grip - 0.058], [0.022, -grip - 0.045], [0.026, -grip - 0.025], [0, -grip]], 6, 80);
  pen.use(LEATHER).tube([[0, 0, 0], [0, -0.45 * grip, 0], [0, -grip - 0.004, 0]], [0.012, 0.0155, 0.011], 5);
}

/** A rapier with a swept hilt. */
export function rapier(pen: Pen, length: number, gilt = false): void {
  pen.use(STEEL);
  blade(pen, [[0, -0.013, 0.013, 0, 0.005], [0.9 * length, -0.007, 0.007, 0, 0.0035], [length, 0, 0, 0, 0]]);
  pen.use(gilt ? GILT : DARK);
  pen.tube([[-0.13, -0.012, 0], [-0.06, 0.004, 0], [0.06, -0.004, 0], [0.13, 0.012, 0]], [0.009, 0.006, 0.006, 0.009], 4);
  const ring = (y: number, r: number, out: number): void => {
    pen.tube(Array.from({ length: 6 }, (_, k): P3 => {
      const a = (Math.PI * k) / 5;
      return [r * Math.cos(a), y + 0.3 * r * Math.sin(a), out * Math.sin(a)];
    }), 0.0042, 3);
  };
  ring(0.012, 0.05, 0.05);
  ring(0.045, 0.034, 0.038);
  pen.tube([[0.055, -0.002, 0], [0.066, -0.045, 0.004], [0.05, -0.095, 0.004], [0.012, -0.125, 0]], 0.0045, 3);
  pen.lathe([[0, -0.172], [0.018, -0.158], [0.022, -0.138], [0, -0.118]], 6, 80);
  pen.use(LEATHER).tube([[0, 0, 0], [0, -0.05, 0], [0, -0.12, 0]], [0.011, 0.0145, 0.01], 5);
}

/** A dagger with a disc at each end of its grip. */
export function dagger(pen: Pen, length = 0.32): void {
  pen.use(STEEL);
  blade(pen, [[0, -0.014, 0.014, 0, 0.004], [length, 0, 0, 0, 0]]);
  pen.use(EBONY).tube([[0, 0, 0], [0, -0.1, 0]], 0.012, 5);
  pen.use(WORN);
  for (const y of [-0.005, -0.106]) pen.lathe([[0, y - 0.005], [0.029, y - 0.004], [0.029, y + 0.004], [0, y + 0.005]], 7);
}

/** A flanged mace, its shaft from the origin up. */
export function mace(pen: Pen): void {
  pen.use(WORN).tube([[0, 0, 0], [0, 0.46, 0]], 0.0115, 6);
  pen.use(LEATHER).tube([[0, 0.02, 0], [0, 0.15, 0]], 0.0145, 6);
  pen.use(STEEL);
  const held = [[0.008, 0.42], [0.034, 0.44], [0.056, 0.49], [0.034, 0.535], [0.008, 0.56]] as const;
  for (let k = 0; k < 6; k += 1) {
    const [s, c] = [Math.sin((Math.PI * k) / 3), Math.cos((Math.PI * k) / 3)];
    const [a, b, d, e, f] = held.map(([r, y]): P3 => [r * s, y, r * c]);
    if (a === undefined || b === undefined || d === undefined || e === undefined || f === undefined) continue;
    pen.face([a, b, d, e, f]);
    pen.face([f, e, d, b, a]);
  }
  pen.lathe([[0.01, 0.555], [0.014, 0.57], [0, 0.6]], 6, 80);
}

/** A hunting crossbow standing on its butt, its bow uppermost. */
export function crossbow(pen: Pen): void {
  pen.use(EBONY).board([[-0.026, 0], [0.026, 0], [0.03, 0.18], [0.024, 0.34], [0.021, 0.62], [-0.021, 0.62], [-0.024, 0.34], [-0.022, 0.18]], -0.02, 0.022, 'fbs');
  pen.use(BONE);
  pen.box(-0.012, 0.02, 0.022, 0.012, 0.3, 0.024, 'z');
  pen.box(-0.007, 0.36, 0.022, 0.007, 0.6, 0.024, 'z');
  pen.use(STEEL).tube(Array.from({ length: 9 }, (_, k): P3 => {
    const x = (0.34 * (k - 4)) / 4;
    return [x, 0.6 - 1.05 * x * x, 0.002];
  }), [0.007, 0.011, 0.014, 0.016, 0.017, 0.016, 0.014, 0.011, 0.007], 4);
  pen.use(BONE).tube([[-0.335, 0.478, 0.012], [0.335, 0.478, 0.012]], 0.0035, 3);
  pen.use(WORN).tube(Array.from({ length: 7 }, (_, k): P3 => [0.035 * Math.cos((Math.PI * k) / 6), 0.62 + 0.07 * Math.sin((Math.PI * k) / 6), 0]), 0.0045, 3);
  pen.tube([[0, 0.34, -0.02], [0.004, 0.2, -0.05], [0, 0.06, -0.055]], 0.005, 3);
}

/** A wheel-lock firearm lying along +X, `length` of barrel, its lock facing +Z. */
export function wheelLock(pen: Pen, length: number): void {
  pen.use(ASH).board([[-0.34, -0.1], [-0.2, -0.062], [-0.08, -0.05], [0.1, -0.034], [0.78 * length, -0.02], [0.78 * length, 0.004], [0.02, 0.012], [-0.1, 0.004], [-0.22, -0.014], [-0.36, -0.024]], -0.019, 0.019, 'fbs');
  pen.use(STEEL).tube([[0, 0.012, 0], [0.4 * length, 0.012, 0], [length, 0.012, 0]], [0.0165, 0.013, 0.0115], 7);
  pen.use(WORN).box(-0.1, -0.034, 0.019, 0.09, 0.004, 0.023, 'z');
  pen.skin(8, 1, (i, j): P3 => [0.01 + (j === 0 ? 0.026 : 0.018) * Math.cos((Math.PI * i) / 4), -0.02 + (j === 0 ? 0.026 : 0.018) * Math.sin((Math.PI * i) / 4), j === 0 ? 0.023 : 0.033]);
  pen.tube([[0.075, -0.004, 0.028], [0.06, 0.035, 0.028], [0.03, 0.03, 0.028]], 0.0055, 4);
  pen.use(BONE);
  for (const x of [-0.31, -0.26, -0.21, 0.16, 0.3]) pen.box(x, -0.058 + (x > 0 ? 0.034 : 0), 0.019, x + 0.03, -0.045 + (x > 0 ? 0.034 : 0), 0.0205, 'z');
}

/** A morion: a bowl under a high comb, its brim turned up to a point before and behind; `comb` 0 makes the plain pear-shaped cabasset. */
export function morion(pen: Pen, metal: Tone, trim: Tone, comb = 0.085): void {
  pen.use(metal);
  shell(pen, 20, [[0.012, 0.135, 0.2, 0.19, 0.085], [0, 0.098, 0.125, 0.118], [0.075, 0.098, 0.122, 0.118], [0.135, 0.075, 0.095, 0.095], [0.172, 0.028, 0.04, 0.045], [0.185, 0, 0, comb > 0 ? 0 : 0.03]]);
  if (comb > 0) {
    const arc = (i: number, j: number, s: number): P3 => {
      const a = -0.12 + ((Math.PI + 0.24) * i) / 10;
      const r = j === 0 ? 0 : comb * Math.sin((Math.PI * i) / 10);
      return [s * 0.009 * (1 - j), 0.03 + (0.15 + r) * Math.sin(a), (0.123 + 0.8 * r) * Math.cos(a)];
    };
    for (const s of [1, -1]) pen.skin(10, 1, (i, j) => arc(i, j, s), s < 0);
  }
  pen.use(trim);
  shell(pen, 20, [[0.004, 0.1005, 0.128, 0.121], [0.018, 0.1005, 0.127, 0.121]]);
}

/** A sallet, or with `open` false a barbute: a bowl drawn down over the face or out into a tail. */
export function sallet(pen: Pen, metal: Tone, tail: boolean): void {
  pen.use(metal);
  shell(pen, 18, tail
    ? [[-0.055, 0.112, 0.128, 0.235, -0.02], [0.01, 0.102, 0.13, 0.15], [0.09, 0.1, 0.125, 0.125], [0.15, 0.07, 0.088, 0.09], [0.182, 0.026, 0.035, 0.035], [0.188, 0, 0, 0]]
    : [[-0.15, 0.078, 0.118, 0.1], [-0.06, 0.082, 0.122, 0.095], [0.05, 0.1, 0.125, 0.125], [0.12, 0.084, 0.102, 0.108], [0.17, 0.036, 0.045, 0.05], [0.185, 0, 0, 0]]);
  pen.use(LEATHER);
  if (tail) pen.box(-0.075, 0.005, 0.118, 0.075, 0.017, 0.1335, 'z');
  else {
    pen.box(-0.066, -0.012, 0.09, 0.066, 0.02, 0.1265, 'z');
    pen.box(-0.012, -0.15, 0.1, 0.012, -0.012, 0.1265, 'z');
  }
}

/** A target: a round shield bossed and spiked, its rays gilt and blackened by turns, facing +Z. */
export function target(pen: Pen, r = 0.28): void {
  const rays = 12;
  const rings = [[1, 0], [0.94, 0.012], [0.3, 0.05], [0.12, 0.075]] as const;
  for (let k = 0; k < rays; k += 1) {
    pen.use(k % 2 === 0 ? WORN : GILT);
    pen.skin(1, 3, (i, j): P3 => {
      const a = (2 * Math.PI * (k + i)) / rays;
      const { 0: q, 1: z } = rings[j] ?? [1, 0];
      return [r * q * Math.sin(a), r * q * Math.cos(a), z];
    }, true);
  }
  pen.use(DARK).tube([[0, 0, 0.05], [0, 0, 0.085], [0, 0, 0.15]], [0.14 * r, 0.09 * r, 0], 6);
}

/** A gauntlet standing on its cuff, the palm behind; `side` 1 is the left hand's. */
export function gauntlet(pen: Pen, metal: Tone, side: 1 | -1): void {
  pen.use(metal);
  shell(pen, 8, [[0, 0.062, 0.06, 0.055], [0.09, 0.04, 0.04, 0.036], [0.15, 0.034, 0.03, 0.028], [0.165, 0.044, 0.026, 0.02], [0.24, 0.046, 0.028, 0.016], [0.3, 0.042, 0.022, 0.014], [0.335, 0.036, 0.012, 0.022], [0.345, 0, 0, 0.01]]);
  pen.tube([[side * 0.042, 0.17, 0.004], [side * 0.066, 0.22, 0.014], [side * 0.062, 0.262, 0.022]], [0.013, 0.013, 0.009], 5);
}

/** A white card with lines of print, `w` by `h`, leaning back on a thin post `y` high, or lying on its wedge where `y` is 0. */
export function card(pen: Pen, w: number, h: number, y: number): void {
  const [c, s] = [Math.cos(0.7), Math.sin(0.7)];
  const at = (x: number, v: number, out: number): P3 => [x, y + 0.012 + v * h * c + out * s, 0.5 * h * s - v * h * s + out * c];
  pen.use(CARD);
  pen.face([at(-w / 2, 0, 0.004), at(w / 2, 0, 0.004), at(w / 2, 1, 0.004), at(-w / 2, 1, 0.004)]);
  pen.face([at(w / 2, 0, 0), at(-w / 2, 0, 0), at(-w / 2, 1, 0), at(w / 2, 1, 0)]);
  if (y > 0) pen.use(WORN).tube([[0, 0, 0], [0, y + 0.3 * h, 0]], 0.004, 4);
  pen.use(INK);
  for (let k = 0; k < 4; k += 1) {
    const v = 0.78 - 0.17 * k;
    const end = k === 0 ? 0.05 : k === 3 ? -0.05 : 0.38;
    pen.face([at(-0.4 * w, v, 0.0052), at(end * w, v, 0.0052), at(end * w, v + 0.055, 0.0052), at(-0.4 * w, v + 0.055, 0.0052)]);
  }
}
