/**
 * People for the easel (./easel.ts): a head with its features, and figures standing, seated and lying, modelled of masses under one lamp and dressed. Portraits,
 * mothers with children and interiors are made of them. Heights are in the picture's own height; a grown person is seven and a half heads tall.
 */
import { held, mixed, rgb, STUDIO, times } from './easel.js';
import type { Easel, Lamp, Mass, Rgb, V2 } from './easel.js';

export type Hair = 'bun' | 'short' | 'wig' | 'long' | 'bald' | 'cap' | 'straw' | 'cloth';
export interface Head {
  readonly skin?: string;
  readonly hair?: string;
  readonly style?: Hair;
  /** Turned to the picture's right (1) or left (−1). */
  readonly look?: number;
  readonly beard?: boolean;
  readonly child?: boolean;
  readonly eyes?: 'open' | 'down';
}
const SKIN = '#e0b08e', BROWN = '#4a3222';

/** A head whose middle is (x, y) and whose height is `H`, from crown to chin. */
export function head(e: Easel, x: number, y: number, H: number, o: Head = {}, lamp: Lamp = STUDIO): void {
  const skin = rgb(o.skin ?? SKIN), hair = rgb(o.hair ?? BROWN), style = o.style ?? 'short', look = o.look ?? 0, child = o.child === true, f = look * 0.13 * H;
  const jaw = child ? 0.31 : 0.265, back: Mass[] = [], front: Mass[] = [];
  const mass = (list: Mass[], ax: number, ay: number, ra: number, colour: Rgb, z = 0, folds?: Mass['folds']): void => {
    list.push({ a: [x + ax * H, y + ay * H], ra: ra * H, z: z * H, colour, ...(folds ? { folds } : {}) });
  };
  if (style !== 'bald') mass(back, -look * 0.07, -0.13, 0.425, hair, -0.2, [9, 0.04, 0.4]);
  if (style === 'bun') mass(back, -look * 0.3, -0.52, 0.17, hair, -0.1, [6, 0.06, 1]);
  // What hangs leaves the throat free.
  if (style === 'long') for (const s of [-1, 1]) back.push({ a: [x + (s * 0.27 - 0.08 * look) * H, y - 0.05 * H], b: [x + (s * 0.36 - 0.1 * look) * H, y + 0.62 * H], ra: 0.16 * H, rb: 0.13 * H, z: -0.12 * H, colour: hair, folds: [4, 0.09, 0.5] });
  if (style === 'wig') for (const s of [-1, 1]) for (const k of [0, 1, 2]) mass(back, s * 0.38, 0.02 + 0.13 * k, 0.095, hair, -0.05, [4, 0.08, 0]);
  if (style === 'cloth') for (const s of [-1, 1]) back.push({ a: [x + s * 0.12 * H, y - 0.12 * H], b: [x + s * 0.4 * H, y + 0.6 * H], ra: 0.36 * H, rb: 0.19 * H, z: -0.18 * H, colour: hair, folds: [5, 0.09, 0.3] });
  e.model(back, lamp);
  front.push({ a: [x + 0.3 * f, y - 0.12 * H], b: [x + 0.7 * f, y + 0.235 * H], ra: 0.35 * H, rb: jaw * H, colour: skin, round: 0.95 });
  if (style !== 'bald') {
    // The hair comes down over the brow and the temples.
    front.push({ a: [x - 0.2 * H - 0.4 * f, y - 0.33 * H], b: [x + 0.2 * H - 0.2 * f, y - 0.35 * H], ra: 0.165 * H, z: 0.17 * H, colour: hair, folds: [7, 0.06, 0.9] });
    front.push({ a: [x - 0.33 * H - 0.5 * f, y - 0.26 * H], b: [x - 0.35 * H - 0.6 * f, y + (style === 'long' ? 0.16 : 0.02) * H], ra: 0.085 * H, z: 0.05 * H, colour: hair });
    front.push({ a: [x + 0.33 * H - 0.5 * f, y - 0.26 * H], b: [x + 0.35 * H - 0.6 * f, y + (style === 'long' ? 0.16 : 0.02) * H], ra: 0.085 * H, z: 0.05 * H, colour: hair });
  }
  if (o.beard === true) front.push({ a: [x + 0.8 * f, y + 0.3 * H], b: [x + f, y + 0.47 * H], ra: 0.2 * H, rb: 0.12 * H, z: 0.13 * H, colour: hair, folds: [7, 0.07, 0] });
  e.model(front, lamp, 0.03 * H);
  face(e, x + f, y, H, skin, o.beard === true ? hair : mixed(hair, skin, 0.25), o, lamp);
  if (style === 'cap') e.shape([[x - 0.42 * H, y - 0.2 * H], [x - 0.36 * H, y - 0.5 * H], [x, y - 0.62 * H], [x + 0.36 * H, y - 0.5 * H], [x + 0.42 * H, y - 0.2 * H], [x, y - 0.3 * H]], (u) => times(rgb('#ece6da'), u > x + 0.1 * H ? 0.78 : 1));
  if (style === 'straw') {
    e.oval(x, y - 0.32 * H, 0.72 * H, 0.11 * H, (u) => times(rgb('#d9bd84'), u > x ? 0.86 : 1.05), 1, look * 0.12);
    e.shape([[x - 0.3 * H, y - 0.34 * H], [x - 0.27 * H, y - 0.6 * H], [x + 0.27 * H, y - 0.6 * H], [x + 0.3 * H, y - 0.34 * H]], (u) => times(rgb('#dcc28c'), u > x + 0.08 * H ? 0.8 : 1.05));
    e.line([[x - 0.3 * H, y - 0.38 * H], [x + 0.3 * H, y - 0.38 * H]], 0.07 * H, rgb('#22242e'));
  }
}

/** The features, each a stroke or two: the smaller the head, the fewer. */
function face(e: Easel, x: number, y: number, H: number, skin: Rgb, brow: Rgb, o: Head, lamp: Lamp): void {
  const look = o.look ?? 0, dark = mixed(times(skin, 0.32), rgb('#2a1a18'), 0.5), shade = times(skin, 0.62), away = lamp.from[0] < 0 ? 1 : -1, low = o.child === true ? 0.09 : 0.03;
  for (const s of [-1, 1]) {
    const ex = x + s * (0.158 - 0.035 * s * look) * H, ey = y + low * H;
    e.oval(ex, ey - 0.005 * H, 0.1 * H, 0.062 * H, shade, 0.5, 0, 0.8);
    if (o.eyes === 'down') e.line([[ex - 0.07 * H, ey + 0.01 * H], [ex, ey + 0.028 * H], [ex + 0.07 * H, ey + 0.01 * H]], 0.022 * H, dark, 0.85);
    else {
      e.oval(ex, ey, 0.068 * H, 0.03 * H, mixed(skin, [0.95, 0.94, 0.92], 0.6), 0.85);
      e.oval(ex + 0.016 * look * H, ey, 0.031 * H, 0.033 * H, dark, 0.95);
      e.line([[ex - 0.078 * H, ey - 0.012 * H], [ex, ey - 0.042 * H], [ex + 0.078 * H, ey - 0.008 * H]], 0.022 * H, dark, 0.8);
    }
    e.line([[ex - s * 0.075 * H, ey - 0.105 * H], [ex + s * 0.02 * H, ey - 0.13 * H], [ex + s * 0.09 * H, ey - 0.1 * H]], [0.036 * H, 0.02 * H], brow, 0.7);
    e.oval(x + s * 0.19 * H, y + 0.2 * H, 0.085 * H, 0.065 * H, mixed(skin, rgb('#c8543f'), 0.42), 0.34, 0, 0.9);
  }
  const n = x + 0.05 * look * H;
  e.line([[n + away * 0.045 * H, y + 0.02 * H], [n + away * 0.062 * H, y + 0.17 * H]], [0.02 * H, 0.055 * H], shade, 0.55);
  e.line([[n, y + 0.0 * H], [n + 0.03 * look * H, y + 0.165 * H]], [0.022 * H, 0.05 * H], mixed(skin, [1, 0.95, 0.86], 0.6), 0.6);
  e.line([[n - 0.045 * H, y + 0.205 * H], [n + 0.05 * H, y + 0.205 * H]], 0.022 * H, times(shade, 0.75), 0.6);
  const m = y + 0.3 * H;
  e.oval(n, m + 0.005 * H, 0.088 * H, 0.032 * H, mixed(skin, rgb('#a8383a'), 0.62), 0.85);
  e.line([[n - 0.09 * H, m - 0.002 * H], [n, m + 0.006 * H], [n + 0.09 * H, m - 0.002 * H]], 0.014 * H, times(dark, 1.2), 0.75);
  e.oval(n, m + 0.07 * H, 0.06 * H, 0.018 * H, shade, 0.45, 0, 0.8);
}

export interface Dress {
  readonly kind: 'gown' | 'coat' | 'smock' | 'none';
  readonly colour: string;
  readonly trim?: string;
  /** Trousers or breeches under a coat. */
  readonly legs?: string;
  /** A jacket over a gown. */
  readonly jacket?: string;
  readonly low?: boolean;
  readonly sleeves?: 'full' | 'plain' | 'bare';
}
export interface Sitter extends Head {
  /** The middle of the figure, its lowest height, and how tall it would stand. */
  readonly x: number;
  readonly foot: number;
  readonly tall: number;
  readonly pose?: 'stand' | 'sit' | 'half';
  readonly dress: Dress;
  /** Where each hand is, in heads from the chin's middle: across and down. */
  readonly hands?: readonly [V2, V2];
  readonly lean?: number;
}

/** Where an elbow is between a shoulder and a hand: outward, `k` telling which side is out. */
const bent = (a: V2, b: V2, l1: number, l2: number, k: number): V2 => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = held(Math.hypot(dx, dy), 0.02, (l1 + l2) * 0.999), t = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - t * t)), c = Math.hypot(dx, dy) || 1, side = -dy * k > 0 ? 1 : -1;
  return [a[0] + (dx * t + side * -dy * h) / c, a[1] + (dy * t + side * dx * h) / c];
};

/** A whole figure. Returns the middle of its head. */
export function sitter(e: Easel, s: Sitter, lamp: Lamp = STUDIO): V2 {
  const H = (s.tall / 7.5) * (s.child === true ? 1.35 : 1), { x, foot, dress } = s, pose = s.pose ?? 'stand', lean = (s.lean ?? 0) * H, skin = rgb(s.skin ?? SKIN), cloth = rgb(dress.colour), upper = rgb(dress.jacket ?? dress.colour), trim = rgb(dress.trim ?? '#efe8da');
  const legs = pose === 'stand' ? s.tall * 0.5 : pose === 'sit' ? s.tall * 0.3 : 0;
  const hip = foot - legs, chest = hip - (pose === 'half' ? 1.35 : 1.9) * H, neck = chest - 0.62 * H, cx = x + lean, head0: V2 = [cx + (s.look ?? 0) * 0.07 * H, neck - 0.6 * H];
  const gown = dress.kind === 'gown', nude = dress.kind === 'none', body: Mass[] = [], w = gown || nude ? 0.86 : 1;
  const push = (a: V2, b: V2, ra: number, rb: number, colour: Rgb, z = 0, folds?: Mass['folds'], round = 0.8, hem = 9): void => {
    body.push({ a, b, ra: ra * H, rb: rb * H, z: z * H, colour, round, hem, ...(folds ? { folds } : {}), ...(gown ? { shine: 0.12 } : {}) });
  };
  // Below the waist.
  if (pose === 'stand') {
    if (gown || dress.kind === 'smock') push([x, hip - 0.4 * H], [x + 0.1 * H, foot], 0.62, gown ? 1.45 : 0.95, cloth, 0, [8, 0.1, 0.05], 0.62, foot);
    else for (const k of [-1, 1]) {
      const c = nude ? skin : rgb(dress.legs ?? dress.colour);
      push([x + k * 0.24 * H, hip], [x + k * 0.3 * H, foot - 1.9 * H], 0.42, 0.26, c, -0.1);
      push([x + k * 0.3 * H, foot - 1.9 * H], [x + k * 0.33 * H, foot - 0.2 * H], 0.27, 0.14, dress.legs !== undefined ? c : times(c, 0.9), -0.12);
      push([x + k * 0.36 * H, foot - 0.1 * H], [x + k * 0.55 * H, foot - 0.04 * H], 0.13, 0.12, nude ? skin : rgb('#1d1a1a'), 0);
    }
    if (dress.kind === 'coat') push([cx, hip - 0.7 * H], [cx, hip + 0.75 * H], 0.62, 0.72, cloth, 0, [5, 0.05, 0], 0.7, hip + 0.8 * H);
  } else if (pose === 'sit') {
    const c = nude ? skin : dress.kind === 'coat' ? rgb(dress.legs ?? dress.colour) : cloth;
    if (gown || dress.kind === 'smock') {
      push([x + 0.1 * H, hip + 0.5 * H], [x + 0.28 * H, foot], 1.02, 1.5, cloth, 0, [7, 0.12, 0.12], 0.55, foot);
      push([x - 0.5 * H, hip + 0.18 * H], [x + 0.6 * H, hip + 0.42 * H], 0.44, 0.44, cloth, 0.3, [3, 0.08, 0.6], 0.34);
    } else for (const k of [-1, 1]) {
      push([x + k * 0.3 * H, hip], [x + k * 0.62 * H, hip + 0.42 * H], 0.42, 0.36, c, 0.4);
      push([x + k * 0.62 * H, hip + 0.42 * H], [x + k * 0.5 * H, foot], 0.3, 0.16, times(c, 0.92), 0.25, undefined, 0.8, foot);
    }
  }
  // The trunk, its shoulders and neck.
  const waist = gown ? 0.52 : 0.62;
  push([x, hip - 0.1 * H], [cx, hip - 0.85 * H], pose === 'half' ? 0.9 : gown ? 0.6 : 0.66, waist, nude ? skin : upper, 0.05, nude ? undefined : [4, 0.05, 0.4]);
  push([cx, hip - 0.85 * H], [cx, chest - 0.1 * H], waist, 0.72 * w, nude ? skin : upper, 0.08, nude ? undefined : [3, 0.03, 0.5]);
  const bare = dress.low === true || nude, top = bare ? skin : upper;
  for (const k of [-1, 1]) push([cx + k * 0.1 * H, chest - 0.3 * H], [cx + k * 0.74 * w * H, chest - 0.14 * H], 0.34, 0.25, top, 0.02);
  if (nude || gown) for (const k of [-1, 1]) push([cx + k * 0.3 * H, chest + 0.26 * H], [cx + k * 0.28 * H, chest + 0.34 * H], 0.3, 0.27, nude ? skin : upper, 0.26, undefined, 0.6);
  push([cx, chest - 0.3 * H], head0, 0.21, 0.19, skin, 0.08);
  e.model(body, lamp, 0.16 * H);
  if (dress.jacket !== undefined) e.shape([[cx - 0.16 * H, chest - 0.4 * H], [cx + 0.16 * H, chest - 0.4 * H], [cx + 0.2 * H, hip - 0.5 * H], [cx - 0.2 * H, hip - 0.5 * H]], (u) => times(trim, u > cx + 0.06 * H ? 0.85 : 1));
  if (dress.kind === 'coat') {
    // The shirt between the lapels, and the neckcloth.
    e.shape([[cx - 0.19 * H, chest - 0.4 * H], [cx + 0.19 * H, chest - 0.4 * H], [cx + 0.04 * H, chest + 0.6 * H]], trim);
    e.line([[cx - 0.24 * H, chest - 0.42 * H], [cx, chest + 0.62 * H]], 0.09 * H, times(cloth, 1.35));
    e.line([[cx + 0.24 * H, chest - 0.42 * H], [cx + 0.06 * H, chest + 0.62 * H]], 0.09 * H, times(cloth, 0.72));
    e.oval(cx, chest - 0.34 * H, 0.13 * H, 0.15 * H, times(trim, 1.02));
  } else if (!bare) e.line([[cx - 0.22 * H, chest - 0.45 * H], [cx, chest - 0.34 * H], [cx + 0.22 * H, chest - 0.45 * H]], 0.1 * H, trim);
  else if (gown) e.line([[cx - 0.66 * H, chest - 0.02 * H], [cx - 0.24 * H, chest + 0.12 * H], [cx + 0.24 * H, chest + 0.12 * H], [cx + 0.66 * H, chest - 0.02 * H]], 0.1 * H, mixed(cloth, trim, 0.6));
  const hands = s.hands ?? (pose === 'sit' ? [[-0.25, 2.75], [0.4, 2.85]] : pose === 'half' ? [[-0.45, 2.75], [0.5, 2.8]] : [[-1.0, 3.1], [1.0, 3.1]]);
  const limbs: Mass[] = [];
  hands.forEach(([hx, hy], i) => {
    const k = i === 0 ? -1 : 1, shoulder: V2 = [cx + k * 0.76 * w * H, chest - 0.1 * H], hand: V2 = [cx + hx * H, neck + hy * H], elbow = bent(shoulder, hand, 1.3 * H, 1.1 * H, k);
    const covered = !nude && dress.sleeves !== 'bare', c = covered ? upper : skin, full = dress.sleeves === 'full';
    limbs.push({ a: shoulder, b: elbow, ra: (full ? 0.38 : 0.25) * H, rb: (full ? 0.32 : 0.185) * H, z: 0.14 * H, colour: c, ...(covered ? { folds: [3, 0.07, 0.8] as const } : {}) });
    limbs.push({ a: elbow, b: [hand[0] + (elbow[0] - hand[0]) * 0.14, hand[1] + (elbow[1] - hand[1]) * 0.14], ra: (full ? 0.23 : 0.18) * H, rb: 0.11 * H, z: 0.34 * H, colour: gown && !full ? skin : c });
    limbs.push({ a: hand, b: [hand[0] + (hand[0] - elbow[0]) * 0.18, hand[1] + (hand[1] - elbow[1]) * 0.18], ra: 0.11 * H, rb: 0.075 * H, z: 0.42 * H, colour: skin });
  });
  e.model(limbs, lamp, 0.08 * H);
  head(e, head0[0], head0[1], H, s, lamp);
  return head0;
}

/** A dark or light room behind a sitter: a wall that lightens beside the head, a floor, perhaps a curtain. */
export function room(e: Easel, wall: string, floor: string, line = 0.8, curtain?: string): void {
  const w = rgb(wall);
  e.lay(0, 0, e.a, line, () => 1, (x, y) => times(w, 0.72 + 0.5 * held(1 - 1.5 * Math.hypot(x - e.a * 0.35, y - 0.42)) + 0.05 * Math.sin(x * 9 + y * 5)));
  if (line < 1) e.lay(0, line, e.a, 1, () => 1, (x, y) => times(rgb(floor), 0.75 + 0.5 * (y - line) / (1 - line)));
  if (curtain !== undefined) {
    const c = rgb(curtain);
    e.shape([[e.a * 0.66, 0], [e.a, 0], [e.a, 0.9], [e.a * 0.86, 0.62], [e.a * 0.8, 0.3]], (x) => times(c, 0.75 + 0.35 * Math.sin(x * 46)));
  }
}

/** A chair's back and arms behind a seated figure. */
export function chair(e: Easel, x: number, foot: number, tall: number, colour: string): void {
  const c = rgb(colour), H = tall / 7.5, top = foot - tall * 0.3 - 2.3 * H;
  e.shape([[x - 1.15 * H, foot - 0.3 * tall], [x - 1.05 * H, top + 0.2 * H], [x, top - 0.12 * H], [x + 1.05 * H, top + 0.2 * H], [x + 1.15 * H, foot - 0.3 * tall]], (u, v) => times(c, 0.95 + 0.25 * Math.cos((u - x) * 3 / H) - 0.4 * (v - top)));
  for (const k of [-1, 1]) e.line([[x + k * 1.3 * H, foot], [x + k * 1.3 * H, foot - tall * 0.3 - 0.75 * H], [x + k * 0.95 * H, foot - tall * 0.3 - 0.8 * H]], 0.2 * H, times(c, 0.7));
}
