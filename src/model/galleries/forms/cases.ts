/** Tables, chests, cabinets, desks, bookcases, beds, coffins, clocks, mirrors, screens and doors: boards and mouldings with their drawers, doors and mounts. Metres. Worker-safe. */
import { I3, mix, rotX, rotY, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat, vine } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, frame, leg, moulding, pad, scroll, sectionOf, turned } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims, legOf } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';
import { stuffOf } from './words.js';

const BRASS = paintOf('gilt'), DARK = painted('#241c18', '#120d0a', 0.8), CREAM = painted('#eee6d2', '#b8a888', 0.5);
const CORNICE: readonly V2[] = [[0, 0], [0.004, 0], [0.006, 0.012], [0.016, 0.016], [0.02, 0.03], [0.036, 0.046], [0.042, 0.05], [0.042, 0.062], [0, 0.062]];
const PLINTH: readonly V2[] = [[0.022, 0], [0.022, 0.05], [0.014, 0.062], [0.006, 0.07], [0, 0.07]];

/** A moulding about the front and sides of a case. */
export const round3 = (cast: Cast, section: readonly V2[], w: number, d: number, y: number, k = 1): void => { moulding(cast, section.map(([a, b]): V2 => [a * k, b * k]), [[w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2], [-w / 2, y, -d / 2]]); };

/** A drawer front or a door panel on a case's face at `z`, with its beads and its pull. */
function drawer(cast: Cast, x0: number, x1: number, y0: number, y1: number, z: number, pull: 'bail' | 'knob' | 'ring' | 'none', brass: Paint, veneer?: Paint): void {
  const g = Math.min(0.008, 0.05 * (y1 - y0));
  cast.as(DARK, () => { cast.box([x0, y0, z - 0.004], [x1, y1, z + 0.0008], 'blrtd'); });
  const front = (): void => { board(cast, [x0 + g, y0 + g, z - 0.004], [x1 - g, y1 - g, z + 0.009], 0.004, 0.09); };
  if (veneer) cast.as(veneer, front); else front();
  if (pull === 'none') return;
  const spots = x1 - x0 > 0.42 ? [mix(x0, x1, 0.2), mix(x0, x1, 0.8)] : [(x0 + x1) / 2], y = (y0 + y1) / 2;
  cast.as(brass, () => {
    for (const x of spots) {
      if (pull === 'knob') { cast.put([x, y, z + 0.009], rotX(90), 1, () => { cast.turn([[0.013, 0], [0.006, 0.006], [0.015, 0.018], [0.01, 0.026], [0, 0.027]], 10); }); continue; }
      cast.blotted(x, y, z + 0.0105);
      cast.stem(pull === 'bail' ? [[x - 0.028, y + 0.006, z + 0.014], [x - 0.026, y - 0.014, z + 0.024], [x, y - 0.022, z + 0.026], [x + 0.026, y - 0.014, z + 0.024], [x + 0.028, y + 0.006, z + 0.014]] : Array.from({ length: 9 }, (_, i): V3 => [x + 0.017 * Math.sin((i / 8) * 2 * Math.PI), y - 0.014 + 0.017 * Math.cos((i / 8) * 2 * Math.PI), z + 0.018]), pull === 'bail' ? [0.0035, 0.003, 0.0035, 0.003, 0.0035] : Array.from({ length: 9 }, () => 0.003), 5, {}, 2);
    }
    if (spots.length > 1) cast.blotted((x0 + x1) / 2, mix(y0, y1, 0.62), z + 0.0105, 0.6);
  });
}
/** A door with a raised or an open panel. */
function door(cast: Cast, x0: number, x1: number, y0: number, y1: number, z: number, style: 'panel' | 'glass' | 'lattice' | 'plain', inner: Paint, brass: Paint, key: -1 | 1): void {
  const s = Math.min(0.055, 0.14 * (x1 - x0));
  board(cast, [x0 + 0.002, y0 + 0.002, z - 0.012], [x1 - 0.002, y1 - 0.002, z + (style === 'plain' ? 0.008 : -0.004)], 0.003, 0.14);
  if (style !== 'plain') {
    for (const [a, b] of [[[x0, y0], [x0 + s, y1]], [[x1 - s, y0], [x1, y1]], [[x0 + s, y0], [x1 - s, y0 + s]], [[x0 + s, y1 - s], [x1 - s, y1]]] as const) board(cast, [a[0] + 0.002, a[1] + 0.002, z - 0.004], [b[0] - 0.002, b[1] - 0.002, z + 0.01], 0.003, 0.2);
    cast.as(style === 'glass' ? DARK : inner, () => { if (style === 'panel') { board(cast, [x0 + s, y0 + s, z - 0.004], [x1 - s, y1 - s, z - 0.001], 0.001, 0.1); board(cast, [x0 + 1.7 * s, y0 + 1.7 * s, z - 0.004], [x1 - 1.7 * s, y1 - 1.7 * s, z + 0.008], 0.007, 0.1); } else cast.box([x0 + s, y0 + s, z - 0.004], [x1 - s, y1 - s, z - 0.002], 'blrtd'); });
    if (style === 'glass') { const n = Math.max(2, Math.round((y1 - y0) / 0.26)); for (let i = 1; i < n; i += 1) cast.box([x0 + s, mix(y0 + s, y1 - s, i / n) - 0.006, z - 0.003], [x1 - s, mix(y0 + s, y1 - s, i / n) + 0.006, z + 0.007], 'b'); cast.box([(x0 + x1) / 2 - 0.006, y0 + s, z - 0.003], [(x0 + x1) / 2 + 0.006, y1 - s, z + 0.007], 'b'); }
    if (style === 'lattice') for (let i = -4; i <= 8; i += 1) for (const q of [-1, 1]) { const w = x1 - x0 - 2 * s, h = y1 - y0 - 2 * s, a = (i / 5) * h, lo = Math.max(0, -a / w), hi = Math.min(1, (h - a) / w); if (hi > lo) cast.bar([[q > 0 ? x0 + s + lo * w : x1 - s - lo * w, y0 + s + a + lo * w, z], [q > 0 ? x0 + s + hi * w : x1 - s - hi * w, y0 + s + a + hi * w, z]], [0.003, 0.003], 4); }
  }
  cast.as(brass, () => { cast.blotted(key > 0 ? x1 - s * 0.5 : x0 + s * 0.5, (y0 + y1) / 2, z + 0.012, 0.6); });
}

const HANDLES = ['bail', 'knob', 'ring', 'none'] as const;
/** Gilt mounts at a case's corners. */
const mounts = (cast: Cast, gilt: Paint, w: number, z: number, y0: number, y1: number): void => { cast.as(gilt, () => { for (const s of [-1, 1]) { cast.stem([[s * w * 0.485, y1 - 0.01, z], [s * w * 0.49, mix(y1, y0, 0.25), z + 0.018], [s * w * 0.48, mix(y1, y0, 0.55), z + 0.004]], [0.012, 0.02, 0.005], 7); cast.ball([s * w * 0.485, y1 - 0.03, z + 0.012], [0.02, 0.028, 0.016], 8, 5); } }); };

const table: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.5, 0.95, 0.75), p = paintsOf(w, told, 'wood'), gilt = p.gilt ?? p.skin, r = Math.min(0.036, 0.022 + 0.012 * W), surface = w.of('top') === undefined ? p.skin : stuffOf(w.of('top') ?? 'marble', undefined, told.seed), top = surface.age === 'wood' ? { ...surface, rough: 0.72 } : surface, t = w.has('slab') ? Math.min(0.12, H * 0.14) : 0.026;
  cast.use(p.skin);
  const drop = (): void => { cast.as(top, () => { if (w.has('round')) cast.put([0, 0, 0], I3, [W / 2, 1, D / 2], () => { cast.turn([[0.95, H - t * 1.3], [0.985, H - t * 0.8, 1], [1, H - t * 0.6], [1, H - 0.004], [0.985, H, 1], [0, H]], 40); }); else board(cast, [-W / 2, H - t, -D / 2], [W / 2, H, D / 2], 0.007, 0.16); }); };
  if (w.has('pedestal') || (w.has('round') && !w.has('legs4'))) {
    turned(cast, [0, 0, 0], [[r * 1.5, H * 0.16], [r * 1.9, H * 0.22], [r * 1.1, H * 0.28, 1], [r * 1.7, H * 0.36], [r * 1.9, H * 0.46], [r * 0.9, H * 0.62], [r * 0.85, H * 0.8], [r * 1.7, H * 0.87, 1], [r * 1.2, H * 0.89], [r * 3.4, H - t * 1.4]], 18);
    for (const a of [0, 120, 240]) cast.put([0, 0, 0], rotY(a + 180), 1, () => { const f = Math.min(W, D) * 0.4; cast.stem([[0, H * 0.27, r], [0, H * 0.25, f * 0.4], [0, H * 0.1, f * 0.7], [0, r * 0.9, f], [0, r * 0.6, f * 1.08]], [r * 1.1, r * 1.15, r * 0.8, r * 0.7, r * 0.85], 8, { front: [1, 0, 0], flat: 1.2 }); });
    drop();
    return;
  }
  const x = W / 2 - r * 2.2, z = D / 2 - r * 2.2, kind = legOf(w, 'taper'), low = H - t - (w.has('deep') ? 0.2 : 0.11), console = w.has('console');
  if (w.has('slab')) { for (let i = 0; i < Math.max(2, w.number('legs', 2)); i += 1) { const u = mix(-W * 0.36, W * 0.36, i / Math.max(1, w.number('legs', 2) - 1)); board(cast, [u - W * 0.05, 0.05, -D * 0.36], [u + W * 0.05, H - t, D * 0.36], 0.012, 0.12); board(cast, [u - W * 0.065, 0, -D * 0.4], [u + W * 0.065, 0.06, D * 0.4], 0.01, 0.2); for (const s of [-1, 1]) scroll(cast, [u + s * W * 0.05, H * 0.2, D * 0.37], [u + s * W * 0.05, H * 0.8, D * 0.37], 0.02, 0.2 * s); } drop(); cast.as(gilt, () => { const b = new Brush(cast, { at: (u, v, l) => [(u - 0.5) * W * 0.94, H + l, (0.5 - v) * D * 0.9], round: () => W / D }, 0.0015); b.stroke(gilt, [[0.02, 0.05], [0.98, 0.05], [0.98, 0.95], [0.02, 0.95], [0.02, 0.05]], 0.03); for (const u of [0.25, 0.5, 0.75]) b.blot(gilt, u, 0.5, (a) => 0.24 / Math.max(Math.abs(Math.sin(a)) * 0.8, Math.abs(Math.cos(a))), 20); vine(b, gilt, gilt, 0.1, 0.3, 6, 1); vine(b, gilt, gilt, 0.7, 0.9, 6, 2); }); return; }
  for (const s of [-1, 1]) { leg(cast, kind, s * x, z, low, r, s * 35); leg(cast, console && w.has('wall') ? kind : kind, s * x, -z, low, r, 180 - s * 35); }
  board(cast, [-W / 2 + r, low, -D / 2 + r], [W / 2 - r, H - t, D / 2 - r], 0.006, 0.2);
  const f = D / 2 - r, n = w.number('drawers', 0);
  for (let i = 0; i < n; i += 1) drawer(cast, mix(-W / 2 + 2.5 * r, W / 2 - 2.5 * r, i / n), mix(-W / 2 + 2.5 * r, W / 2 - 2.5 * r, (i + 1) / n), low + 0.012, H - t - 0.012, f, w.one(HANDLES, 'knob'), p.gilt ?? BRASS);
  if (w.has('carved') || console) cast.as(gilt, () => { cast.ball([0, low + 0.02, f + 0.008], [0.07, 0.06, 0.03], 12, 7); for (const s of [-1, 1]) { scroll(cast, [s * 0.06, low + 0.02, f + 0.008], [s * W * 0.24, low + 0.05, f + 0.008], 0.012, 0.18 * s); scroll(cast, [s * W * 0.24, low + 0.05, f + 0.008], [s * W * 0.42, low + 0.02, f + 0.008], 0.011, -0.18 * s); } });
  if (w.has('stretcher')) { for (const s of [-1, 1]) cast.stem([[s * x, 0.13, z], [0, 0.17, 0], [s * x, 0.13, -z]], [0.013, 0.02, 0.013], 7); cast.as(gilt, () => { turned(cast, [0, 0.17, 0], [[0.05, 0], [0.06, 0.02], [0.025, 0.05], [0.055, 0.1], [0.02, 0.16], [0, 0.18]]); }); }
  if (w.has('leaves')) for (const s of [-1, 1]) board(cast, [Math.min(s * W / 2, s * (W / 2 + 0.012)), H * 0.5, -D / 2], [Math.max(s * W / 2, s * (W / 2 + 0.012)), H - 0.01, D / 2], 0.004, 0.14);
  if (w.has('shelf')) board(cast, [-W / 2 + r, H * 0.2, -D / 2 + r], [W / 2 - r, H * 0.2 + 0.018, D / 2 - r], 0.004, 0.2);
  drop();
  // Where the catalogue specifies slate, tooled leather or lightwood inlay, carry the change of material to the top face.
  if (w.has('slate')) {
    cast.as(painted('#36383a', '#25262a', 0.77), () => { board(cast, [-W * 0.462, H - 0.004, -D * 0.452], [W * 0.462, H + 0.004, D * 0.452], 0.003, 0.3); });
  }
  if (w.has('inlaid') || w.has('leather')) {
    if (w.has('leather')) cast.as(painted('#364139', '#272f28', 0.87), () => {
      board(cast, [-W * 0.414, H - 0.004, -D * 0.414], [W * 0.414, H + 0.002, D * 0.414], 0.002, 0.15);
    });
    const trim = w.has('leather') ? BRASS : paintOf('pale wood');
    cast.as(trim, () => {
      for (const edge of [0.421, 0.445]) for (const side of [-1, 1]) {
        const x = W * edge, z = D * edge, r = edge > 0.43 ? 0.002 : 0.003;
        cast.box([-x, H - 0.002, side * z - r], [x, H + 0.002, side * z + r]);
        cast.box([side * x - r, H - 0.002, -z + r], [side * x + r, H + 0.002, z - r]);
      }
    });
  }
  if (w.has('gallery')) for (const [a, b] of [[[-W / 2, -D / 2], [W / 2, -D / 2]], [[-W / 2, -D / 2], [-W / 2, D * 0.2]], [[W / 2, -D / 2], [W / 2, D * 0.2]]] as const) board(cast, [Math.min(a[0], b[0]) - 0.006, H, Math.min(a[1], b[1]) - 0.006], [Math.max(a[0], b[0]) + 0.006, H + 0.06, Math.max(a[1], b[1]) + 0.006], 0.003, 0.2);
};

/** Chests, commodes, cabinets, bookcases, desks and wardrobes, by their tiers: `drawers:n`, `doors:n`, an upper part `upper`, a slant front, feet. */
const chest: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.1, 0.5, 1), p = paintsOf(w, told, 'wood'), brass = p.gilt ?? BRASS, inner = p.cloth ?? p.skin, kind = legOf(w, 'cabriole'), foot = w.number('feet', 0.12) * Math.min(1, H), z = D / 2, pull = w.one(HANDLES, 'bail'), style = w.one(['glass', 'lattice', 'plain', 'panel'] as const, 'panel');
  const split = w.has('upper') ? w.number('at', 0.42) * H : H, crown = w.has('pediment') ? 0.1 * H : 0, top = H - crown;
  cast.use(p.skin);
  if (foot > 0.03 && !w.has('plinth')) for (const s of [-1, 1]) { leg(cast, kind, s * (W / 2 - 0.05), z - 0.05, foot, Math.min(0.04, foot * 0.36), s * 40); leg(cast, 'taper', s * (W / 2 - 0.05), -z + 0.05, foot, Math.min(0.035, foot * 0.36), 180); }
  const base = w.has('plinth') ? 0 : foot, bombe = w.has('bombe');
  // A gilt mount wraps each front foot. Keep its centre on the leg as the width and depth change.
  if (base > 0.03 && (bombe || w.has('mounts'))) cast.as(brass, () => {
    const r = Math.min(0.04, base * 0.36);
    for (const s of [-1, 1]) cast.ball([s * (W / 2 - 0.05 + 0.45 * r), r * 0.61, z - 0.05 + 0.66 * r], [1.06 * r, 0.6 * r, 1.08 * r], 8, 5);
  });
  // The lower case; a swelling front bows both ways.
  if (bombe) {
    const face = (s: number, t: number): number => 0.1 * D * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - 0.6 * (2 * s - 1) ** 2), y = (t: number): number => mix(base, split - 0.03, t);
    cast.lattice(13, 21, (i, j) => { const s = Math.max(0, Math.min(1, j / 20)), t = Math.max(0, Math.min(1, i / 12)); return [mix(-W / 2, W / 2, s) * (1 - 0.05 * (1 - Math.sin(Math.PI * t))), y(t), z * 0.86 + face(s, t)]; });
    for (const s of [-1, 1]) cast.lattice(13, 5, (i, j) => { const t = Math.max(0, Math.min(1, i / 12)), u = Math.max(0, Math.min(1, j / 4)); return [s * (W / 2) * (1 - 0.05 * (1 - Math.sin(Math.PI * t))), y(t), s > 0 ? mix(z * 0.86 + face(1, t), -z, u) : mix(-z, z * 0.86 + face(0, t), u)]; });
    const b = new Brush(cast, { at: (u, v, l) => [mix(-W / 2, W / 2, u), y(v), z * 0.86 + face(u, v) + l], round: () => W / (split - base) }, 0.002);
    for (const v of [0.5, 0.06, 0.94]) b.stroke(DARK, Array.from({ length: 13 }, (_, i): V2 => [0.06 + 0.88 * (i / 12), v]), 0.012);
    vine(b, brass, brass, 0.56, 0.9, 2, told.seed); vine(b, brass, brass, 0.1, 0.46, 2, told.seed + 1);
    mounts(cast, brass, W, z * 0.9, base, split - 0.03);
  } else board(cast, [-W / 2, base, -z], [W / 2, split - 0.02, z], 0.006, 0.16);
  const slant = w.has('slant'), rows = w.number('drawers', 0), doors = w.number('doors', 0), x0 = -W / 2 + 0.03, x1 = W / 2 - 0.03, y0 = base + 0.03, y1 = split - (slant ? 0.3 * (split - base) : 0.05);
  if (!bombe) for (let i = 0; i < rows; i += 1) { const a = mix(y0, y1, i / rows), b = mix(y0, y1, (i + 1) / rows) - 0.008; if (i === rows - 1 && w.has('pair')) { drawer(cast, x0, -0.004, a, b, z, pull, brass, p.cloth); drawer(cast, 0.004, x1, a, b, z, pull, brass, p.cloth); } else drawer(cast, x0, x1, a, b, z, pull, brass, p.cloth); }
  if (rows === 0 && doors > 0 && !w.has('upper')) for (let i = 0; i < doors; i += 1) door(cast, mix(x0, x1, i / doors) + 0.002, mix(x0, x1, (i + 1) / doors) - 0.002, y0, y1, z, style, inner, brass, i % 2 ? -1 : 1);
  if (slant) { const s0 = y1 + 0.01, s1 = split - 0.02, l = Math.hypot(s1 - s0, D * 0.45); cast.put([0, s0, z], rotX(-Math.atan2(D * 0.45, s1 - s0) * 57.3), 1, () => { board(cast, [x0, 0, -0.01], [x1, l, 0.012], 0.005, 0.12); cast.as(brass, () => { cast.blotted(0, l * 0.88, 0.014, 0.8); }); }); }
  if (w.has('mounts') && !bombe) mounts(cast, brass, W, z, base, split - 0.03);
  if (w.has('painted')) {
    // Lacquer panels. A separate branch on each door, alternating red and pale blossom against the dark field.
    const gold = painted('#aa7b38'), green = painted('#4c6342'), pale = painted('#ccb97e'), red = painted('#994336'), deep = painted('#713723');
    const count = Math.max(1, doors);
    for (let i = 0; i < count; i += 1) {
      const a = mix(x0, x1, (i + 0.062) / count), b = mix(x0, x1, (i + 0.938) / count);
      const W1 = b - a, H1 = (y1 - y0) * 0.84, start = y0 + 0.08 * (y1 - y0), k = W1 / H1;
      const art = new Brush(cast, { at: (u, v, l) => [mix(a, b, u), start + H1 * v, z + 0.011 + l], round: () => k }, 0.00065);
      art.field(gold, 0, 1, 0, 1, 2, 2).over().field(inner, 0.011, 0.989, 0.011 * k, 1 - 0.011 * k, 2, 2).over();
      const sign = i % 2 ? 1 : -1, turn = (u: number): number => 0.5 + sign * (u - 0.5);
      art.curve(gold, [[turn(0.22), 0.07], [turn(0.51), 0.24], [turn(0.46), 0.48], [turn(0.67), 0.71], [turn(0.63), 0.91]], [0.023, 0.009, 0.002], 6);
      for (let j = 0; j < 8; j += 1) {
        const phase = 2.39 * j + told.seed + i, s = j % 2 ? -1 : 1;
        const u = turn(0.47 + 0.14 * j / 8 + s * (0.19 + 0.055 * Math.cos(phase))), v = 0.29 + 0.079 * j;
        const start: V2 = [turn(0.44 + 0.027 * j), v - 0.21];
        art.curve(gold, [start, [mix(start[0], u, 0.68), v - 0.12], [u, v]], [0.011, 0.007, 0.002], 4);
        art.leaf(green, mix(start[0], u, 0.52), v - 0.14, s * sign * 1.36, 0.1, 0.025, s * 0.6);
        art.leaf(gold, mix(start[0], u, 0.85), v - 0.078, -s * sign * 0.73, 0.086, 0.016, -s * 0.5);
        const r = (0.055 + 0.02 * Math.sin(phase)) * Math.min(1, k);
        art.over().blot(j % 3 ? red : pale, u, v, (a) => r * (0.77 + 0.23 * Math.cos(5 * a + phase)), 20);
        art.over().blot(j % 3 ? pale : deep, u, v, (a) => r * (0.27 + 0.1 * Math.cos(4 * a + phase)), 12);
      }
    }
  }
  // Flowers laid in pale woods on ebony, a nosegay tied with a ribbon to each door, sprays round about them.
  if (w.has('marquetry')) {
    const woods = ['#d08a3c', '#e0b266', '#a9602c', '#c9a878', '#b5742e'].map((h) => painted(h, '#4a2a16', 0.4)), wood = (i: number): Paint => woods[i % woods.length] ?? p.skin, night = painted('#1c1410', '#2c1c12', 0.32), rail = lighter(p.skin, 1.5), n = Math.max(1, doors);
    for (let i = 0; i < n; i += 1) {
      const u0 = mix(x0, x1, i / n) + 0.045, u1 = mix(x0, x1, (i + 1) / n) - 0.045, v0 = y0 + 0.05, v1 = y1 - 0.05, W1 = u1 - u0, H1 = v1 - v0, b = new Brush(cast, { at: (u, v, l) => [mix(u0, u1, u), mix(v0, v1, v), z + 0.0095 + l], round: () => W1 / H1 }, 0.0011), k = W1 / H1;
      b.field(rail, 0, 1, 0, 1, 2, 2).over().field(night, 0.05, 0.95, 0.05 * k, 1 - 0.05 * k, 2, 2).over();
      const top = (q: number): V2 => { const a = q * 2.4 + told.seed, r = Math.sqrt((q + 0.4) / 15); return [0.5 + 0.36 * r * Math.sin(a), 0.6 + 0.31 * r * Math.cos(a)]; };
      for (let q = 0; q < 15; q += 1) { const [u, v] = top(q); b.curve(wood(2), [[0.5, 0.2], [mix(0.5, u, 0.5) + 0.02 * Math.sin(q), mix(0.2, v, 0.55)], [u, v]], [0.007, 0.007, 0.004], 4); }
      for (let q = 0; q < 22; q += 1) { const a = q * 2.4, r = 0.2 + 0.2 * ((q * 0.618) % 1); b.leaf(wood(q % 2 ? 2 : 4), 0.5 + 0.88 * r * Math.sin(a), 0.57 + 0.82 * r * Math.cos(a), a, 0.07, 0.03, 0.5); }
      b.over(); for (let q = 14; q >= 0; q -= 1) { const [u, v] = top(q), r = 0.052 + 0.02 * ((q * 0.37) % 1); b.over().blot(wood(q % 2 ? 1 : 3), u, v, (a) => r * (0.76 + 0.24 * Math.cos((5 + (q % 3)) * a + q)), 24).over().blot(wood(q + 2), u, v, (a) => r * 0.5 * (0.8 + 0.2 * Math.cos(5 * a)), 15); }
      for (const s of [-1, 1]) b.curve(wood(1), [[0.5, 0.2], [0.5 + s * 0.16, 0.25], [0.5 + s * 0.2, 0.17], [0.5 + s * 0.05, 0.17], [0.5 + s * 0.22, 0.09]], [0.02, 0.026, 0.008], 4);
    }
    const strip = (lo: number, hi: number, at: number): void => { const b = new Brush(cast, flat(W * 0.95, hi - lo, lo, at), 0.0012); b.field(night, 0, 1, 0, 1, 2, 2).over(); vine(b, wood(2), wood(1), 0.06, 0.94, Math.max(4, Math.round((W * 0.95) / (hi - lo) / 2.6)), told.seed, wood(0)); };
    strip(y1 + 0.012, y1 + 0.05, z + 0.0125); if (foot > 0.2) { board(cast, [-W / 2 + 0.01, foot - 0.13, -z + 0.01], [W / 2 - 0.01, foot + 0.004, z - 0.004], 0.004, 0.2); strip(foot - 0.115, foot - 0.02, z - 0.0035); }
  }
  if (w.has('carved')) cast.as(lighter(p.skin), () => { const b = new Brush(cast, flat(W * 0.9, (y1 - y0) * 0.8, y0 + 0.1 * (y1 - y0), z + 0.011), 0.004), rows = Math.max(1, Math.round((y1 - y0) / W / 0.7)); for (let i = 0; i < rows; i += 1) vine(b, lighter(p.skin), lighter(p.skin), 0.06 + (0.88 * i) / rows, 0.06 + (0.88 * (i + 0.86)) / rows, Math.max(2, Math.round((W * rows) / (y1 - y0) / 1.2)), told.seed + i, lighter(p.skin, 1.4)); });
  // Stories: carved in the wood, or inlaid in shell and stone.
  if (w.has('people')) { const b = new Brush(cast, flat(W * 0.9, (y1 - y0) * 0.8, y0 + 0.1 * (y1 - y0), z + 0.011), 0.005), n = Math.max(3, Math.round((W * 0.9) / (y1 - y0) / 0.42)), rows = Math.max(1, Math.round((y1 - y0) / W / 0.6)); for (let r = 0; r < rows; r += 1) for (let i = 0; i < n; i += 1) { const u = (i + 0.5) / n, v = 0.05 + (0.92 * r) / rows, h = 0.76 / rows; if (w.has('inlaid')) b.over().courtier(painted('#e9e0c8'), painted('#c8b890'), u, v, h, told.seed + 3 * i + r, painted(['#d9cfae', '#7fa08a', '#b8704a'][(i + r) % 3] ?? '#d9cfae', '#8a7a5a', 0.3), painted('#e9e0c8', '#a89a78', 0.3)); else b.over().person(lighter(p.skin, 1.35), DARK, u, v, h, told.seed + 3 * i + r, lighter(p.skin, 1.18)); } }
  if (split < H) {
    const uz = z - 0.05, ud = -z, uh = top - 0.05, uw = W / 2 - 0.02;
    board(cast, [-uw, split - 0.02, ud], [uw, uh, uz], 0.005, 0.18);
    const n = Math.max(1, doors), shelves = w.number('over', 0);
    if (shelves > 0) for (let i = 0; i < shelves; i += 1) drawer(cast, -uw + 0.02, uw - 0.02, mix(split + 0.02, uh - 0.03, i / shelves), mix(split + 0.02, uh - 0.03, (i + 1) / shelves) - 0.008, uz, pull, brass, p.cloth);
    else for (let i = 0; i < n; i += 1) door(cast, mix(-uw + 0.015, uw - 0.015, i / n), mix(-uw + 0.015, uw - 0.015, (i + 1) / n), split + 0.01, uh - 0.02, uz, style, inner, brass, i % 2 ? -1 : 1);
    round3(cast, CORNICE, 2 * uw, uz - ud, uh, Math.min(1.4, 0.7 + 0.3 * H));
    if (style === 'glass') cast.as(painted('#7a3a2a', '#4a2a20', 0.7), () => { for (let r = 0; r < 4; r += 1) for (let i = 0; i < 16; i += 1) { const u = mix(-uw + 0.06, uw - 0.06, i / 16), yb = mix(split + 0.04, uh - 0.06, r / 4); cast.box([u, yb, uz - 0.004], [u + (uw / 9), yb + 0.13 * (uh - split) * (0.9 + 0.1 * Math.sin(i * 7 + r)), uz + 0.0005], 'blrtd'); } });
  } else if (!w.has('flat')) round3(cast, CORNICE, W, D, H - crown - 0.062, 1);
  if (w.has('marble')) cast.as(paintOf('marble', undefined, told.seed), () => { board(cast, [-W / 2 - 0.012, H - 0.026, -z], [W / 2 + 0.012, H, z + (bombe ? 0.02 : 0.012)], 0.007, 0.16); }); else if (!w.has('upper')) board(cast, [-W / 2 - 0.012, H - 0.024 - crown, -z], [W / 2 + 0.012, H - crown, z + 0.012], 0.006, 0.18);
  if (crown > 0) { const uz = z - 0.06; for (const s of [-1, 1]) { cast.stem([[s * W * 0.48, top - 0.01, uz], [s * W * 0.3, top + crown * 0.3, uz], [s * W * 0.14, top + crown * 0.86, uz], [s * W * 0.07, top + crown * 0.8, uz]], [0.018, 0.024, 0.024, 0.02], 7); cast.put([s * W * 0.075, top + crown * 0.78, uz], rotX(90), 1, () => { cast.turn([[0, -0.018], [0.034, -0.018], [0.036, 0, 1], [0.034, 0.018], [0, 0.018]], 14); }); turned(cast, [s * W * 0.47, top + 0.01, uz], [[0.014, 0], [0.024, 0.02], [0.03, 0.05], [0.012, 0.07], [0.018, 0.09], [0, 0.13]], 10); } turned(cast, [0, top, uz], [[0.02, 0], [0.034, 0.03], [0.03, 0.06], [0.012, 0.08], [0.02, 0.1], [0, crown + 0.02]], 12); }
  if (w.has('plinth')) round3(cast, PLINTH, W, D, 0, 1.2);
};
const lighter = (p: Paint, k = 1.24): Paint => ({ ...p, hex: lit(p.hex, k) });

/** A clock face with its hours and hands. */
export function dial(cast: Cast, o: V3, r: number, ring: Paint, hour = 10): void {
  cast.put(o, I3, 1, () => {
    cast.as(CREAM, () => { cast.put([0, 0, 0], rotX(90), 1, () => { cast.turn([[r, 0], [r * 0.6, 0.02 * r], [0, 0.03 * r]], 30); }); });
    cast.as(ring, () => { cast.put([0, 0, 0], rotX(90), 1, () => { cast.turn([[r * 1.14, -0.05 * r], [r * 1.16, 0.06 * r, 1], [r * 1.05, 0.1 * r], [r * 0.99, 0.02 * r]], 30); }); });
    cast.as(DARK, () => {
      for (let i = 0; i < 12; i += 1) cast.put([0, 0, 0.045 * r], rotZ(i * 30), 1, () => { cast.box([-0.03 * r, 0.72 * r, 0], [0.03 * r, 0.92 * r, 0.004 * r], 'blrtd'); });
      cast.put([0, 0, 0.06 * r], rotZ(-hour * 30 - 5), 1, () => { cast.bar([[0, -0.08 * r, 0], [0, 0.3 * r, 0], [0, 0.52 * r, 0]], [0.03 * r, 0.05 * r, 0.004 * r], 4, { flat: 0.2 }); });
      cast.put([0, 0, 0.07 * r], rotZ(-60), 1, () => { cast.bar([[0, -0.12 * r, 0], [0, 0.5 * r, 0], [0, 0.84 * r, 0]], [0.022 * r, 0.032 * r, 0.004 * r], 4, { flat: 0.2 }); });
    });
  });
}

const clock: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'wood'), gilt = p.gilt ?? BRASS;
  cast.use(p.skin);
  if (w.has('tall')) {
    const [W, H, D] = dims(told, 0.23, 0.12, 2.3), z = D / 2, hood = H * 0.74, waist = H * 0.27, a = W * 0.4;
    board(cast, [-W * 0.46, 0.03, -z], [W * 0.46, waist, z * 0.9], 0.006, 0.16); round3(cast, PLINTH, W * 0.92, D * 0.95, 0, 1.2); board(cast, [-W * 0.34, 0.1, z * 0.9 - 0.004], [W * 0.34, waist - 0.07, z * 0.9 + 0.008], 0.007, 0.12); round3(cast, CORNICE.map(([o, u]): V2 => [0.05 - o, u]), W * 0.86, D * 0.9, waist - 0.02);
    board(cast, [-a, waist, -z], [a, hood, z * 0.72], 0.005, 0.18); door(cast, -a * 0.72, a * 0.72, waist + 0.07, hood - 0.07, z * 0.72, 'panel', p.cloth ?? p.skin, gilt, 1);
    board(cast, [-W * 0.47, hood, -z], [W * 0.47, H * 0.93, z * 0.9], 0.005, 0.18); round3(cast, CORNICE, W * 0.86, D * 0.92, hood - 0.03);
    for (const s of [-1, 1]) turned(cast, [s * W * 0.41, hood + 0.02, z * 0.95], [[0.018, 0], [0.018, 0.016, 1], [0.012, 0.02], [0.012, H * 0.15], [0.018, H * 0.156, 1], [0.018, H * 0.166]], 10);
    cast.as(gilt, () => { cast.box([-W * 0.33, hood + 0.03, z * 0.9], [W * 0.33, hood + 0.03 + W * 0.66, z * 0.9 + 0.004], 'b'); }); dial(cast, [0, hood + 0.03 + W * 0.33, z * 0.9 + 0.006], W * 0.28, gilt);
    cast.as(gilt, () => { cast.put([0, hood + 0.03 + W * 0.74, z * 0.9 + 0.006], rotX(90), 1, () => { cast.turn([[W * 0.1, 0], [W * 0.09, 0.006], [0, 0.008]], 16); }); });
    round3(cast, CORNICE, W * 0.94, D * 0.95, H * 0.93 - 0.05);
    for (const s of [-1, 1]) { cast.stem([[s * W * 0.46, H * 0.94, z * 0.8], [s * W * 0.26, H * 0.955, z * 0.8], [s * W * 0.12, H * 0.985, z * 0.8]], [0.016, 0.024, 0.02], 7); cast.as(gilt, () => { turned(cast, [s * W * 0.44, H * 0.94, z * 0.8], [[0.012, 0], [0.022, 0.02], [0.02, 0.04], [0, H * 0.045]], 10); }); }
    cast.as(gilt, () => { turned(cast, [0, H * 0.94, z * 0.8], [[0.014, 0], [0.026, 0.03], [0.022, 0.05], [0, H * 0.06]], 10); });
    return;
  }
  const [W, H, D] = dims(told, w.has('wall') ? 0.45 : 0.62, 0.32, 0.5), z = D / 2, r = Math.min(W * 0.27, H * 0.19), y = H * (w.has('wall') ? 0.62 : 0.56);
  if (w.has('lyre') || w.has('figures')) {
    // A gilt mantel clock: a drum on a stepped base between scrolls, an urn over it.
    board(cast, [-W / 2, 0, -z], [W / 2, H * 0.1, z], 0.008, 0.14); board(cast, [-W * 0.42, H * 0.1, -z * 0.8], [W * 0.42, H * 0.2, z * 0.8], 0.01, 0.14);
    cast.as(gilt, () => { for (const s of [-1, 1]) { scroll(cast, [s * W * 0.36, H * 0.2, 0], [s * W * 0.17, H * 0.72, 0], W * 0.045, 0.24 * s); cast.ball([s * W * 0.36, H * 0.25, z * 0.3], [W * 0.05, H * 0.05, z * 0.3], 10, 6); } cast.put([0, y, 0], rotX(90), 1, () => { cast.turn([[0, -z * 0.7], [r, -z * 0.66], [r * 1.1, 0], [r, z * 0.6], [0, z * 0.6]], 26); }); turned(cast, [0, y + r * 1.05, 0], [[W * 0.05, 0], [W * 0.1, H * 0.04], [W * 0.11, H * 0.1], [W * 0.05, H * 0.13], [W * 0.07, H * 0.15], [0, H - y - r * 1.05]], 14); vine(new Brush(cast, flat(W * 0.8, H * 0.08, H * 0.11, z * 0.8), 0.003), gilt, gilt, 0, 1, 4, told.seed); });
    dial(cast, [0, y, z * 0.62], r * 0.86, gilt, 8);
    return;
  }
  // A case with a door, an arched or domed top, feet and a handle.
  board(cast, [-W * 0.46, H * 0.06, -z * 0.94], [W * 0.46, H * 0.82, z * 0.94], 0.006, 0.14); board(cast, [-W / 2, H * 0.02, -z], [W / 2, H * 0.09, z], 0.008, 0.2); round3(cast, CORNICE, W * 0.9, D * 0.92, H * 0.8, 0.5);
  cast.lattice(7, 13, (i, j) => { const t = Math.max(0, Math.min(1, i / 6)), a = (Math.max(0, Math.min(1, j / 12)) - 0.5) * Math.PI; return [W * 0.43 * Math.sin(a), H * 0.83 + H * 0.12 * Math.cos(a), mix(z * 0.86, -z * 0.86, t)]; });
  for (const f of [-1, 1]) cast.lattice(2, 13, (i, j) => { const a = (Math.max(0, Math.min(1, j / 12)) - 0.5) * Math.PI, k = Math.max(0, Math.min(1, i)); return [f * W * 0.43 * Math.sin(a), H * 0.83 + k * H * 0.12 * Math.cos(a), f * z * 0.86]; });
  cast.as(gilt, () => { for (const s of [-1, 1]) for (const f of [-1, 1]) { cast.ball([s * W * 0.42, H * 0.02, f * z * 0.86], [0.022, H * 0.022, 0.022], 8, 5); turned(cast, [s * W * 0.42, H * 0.83, f * z * 0.8], [[0.01, 0], [0.018, 0.016], [0.004, 0.034], [0, 0.05]], 8); } cast.stem([[-W * 0.12, H * 0.94, 0], [-W * 0.1, H * 0.985, 0], [0, H * 0.994, 0], [W * 0.1, H * 0.985, 0], [W * 0.12, H * 0.94, 0]], [0.007, 0.007, 0.009, 0.007, 0.007], 6); cast.box([-W * 0.36, y - W * 0.36, z * 0.94], [W * 0.36, y + W * 0.36, z * 0.94 + 0.004], 'b'); });
  dial(cast, [0, y, z * 0.94 + 0.006], Math.min(r, W * 0.31), gilt);
  if (p.cloth) vine(new Brush(cast, flat(W * 0.8, H * 0.18, H * 0.12, z * 0.94), 0.002), gilt, p.cloth, 0, 1, 2, told.seed);
};

/** Looking glasses, framed: the pane holds a pale room; the crest carved. */
const mirror: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.58, 0.06, 1), p = paintsOf(w, told, 'gilt'), s = Math.min(0.11, 0.13 * Math.min(W, H)) * w.number('wide', 1), crest = w.has('crest') ? 0.2 * H : w.has('eagle') ? 0.18 * H : 0, foot = w.has('crest') ? 0.07 * H : 0, oval = w.has('oval') || w.has('round'), z = -D * 0.2, h = H - crest - foot, y = foot + h / 2;
  const glass = painted('#aeb4b4', '#8f9898', 0.05);
  cast.use(p.skin);
  const pane = { ...glass, metal: 0.4 }, sheen = (u: number, v: number): number => 0.55 + 0.35 * v + 0.28 * Math.exp(-(((u + 0.6 * v - 0.8) / 0.14) ** 2)) + 0.12 * Math.exp(-(((u + 0.6 * v - 1.15) / 0.06) ** 2));
  if (w.has('cheval')) {
    // A swinging glass between two posts on arched feet, or over a box with a drawer.
    const box = w.has('box') ? 0.2 * H : 0, e = 0.03 * W + 0.006, y0 = box + (box > 0 ? 0.02 * H : 0.1 * H), gw = W - 5 * e, gh = H - y0 - 0.02 * H;
    if (box > 0) { board(cast, [-W / 2, 0, -D / 2], [W / 2, box, D / 2], 0.004, 0.1); drawer(cast, -W / 2 + 0.01, W / 2 - 0.01, 0.012, box - 0.012, D / 2, 'knob', p.gilt ?? BRASS); }
    for (const q of [-1, 1]) { turned(cast, [q * (W / 2 - e), box, 0], [[e * 0.9, 0], [e * 0.6, 0.02 * H], [e * 0.75, (H - box) * 0.4], [e * 0.5, (H - box) * 0.78], [e * 0.9, (H - box) * 0.82], [0, (H - box) * 0.9]], 10); if (box === 0) cast.stem([[q * (W / 2 - e), e * 0.6, D / 2], [q * (W / 2 - e), H * 0.09, 0], [q * (W / 2 - e), e * 0.6, -D / 2]], [e * 0.8, e * 1.3, e * 0.8], 8); }
    if (box === 0) board(cast, [-W / 2 + e, H * 0.06, -e * 0.5], [W / 2 - e, H * 0.085, e * 0.5], 0.004, 0.3);
    cast.put([0, y0, 0], rotX(-5), 1, () => { frame(cast, [0, gh / 2, 0], gw - 2 * e, gh - 2 * e, sectionOf('flat', e)); cast.as(pane, () => { cast.grid(13, 11, (i, j) => [mix(-gw / 2 + e, gw / 2 - e, j / 10), mix(e, gh - e, i / 12), 0.002], { shade: (i, j) => sheen(j / 10, i / 12) }); }); cast.box([-gw * 0.46, gh * 0.03, -e * 0.5], [gw * 0.46, gh * 0.97, 0], 'f'); });
    return;
  }
  if (oval) {
    const ring = (k: number, a: number, q: number): V3 => [(W / 2 - s + k) * Math.sin(a), y + (h / 2 - s + k) * Math.cos(a), z + q], sect = sectionOf('hollow', s);
    cast.lattice(sect.length, 48, (i, j) => { const q = Math.max(0, Math.min(sect.length - 1, sect.length - 1 - i)), n = Math.min(sect.length - 2, Math.floor(q)), a = sect[n] ?? [0, 0], b = sect[n + 1] ?? a; return ring(mix(a[0], b[0], q - n), (j / 48) * 2 * Math.PI, mix(a[1], b[1], q - n)); }, { wrap: true, flip: true });
    cast.as(pane, () => { cast.lattice(6, 40, (i, j) => { const k = Math.max(0, Math.min(1, i / 5)); return [(W / 2 - s) * k * Math.sin((j / 40) * 2 * Math.PI), y + (h / 2 - s) * k * Math.cos((j / 40) * 2 * Math.PI), z + (w.has('round') ? 0.05 * W * (1 - k * k) : 0)]; }, { wrap: true, shade: (i, j) => sheen(0.5 + 0.1 * i * Math.sin((j / 40) * 2 * Math.PI), 0.5 + 0.1 * i * Math.cos((j / 40) * 2 * Math.PI)) }); });
    if (w.has('round')) for (let i = 0; i < 24; i += 1) { const [bx, by, bz] = ring(s * 0.55, (i / 24) * 2 * Math.PI, s * 0.4); cast.ball([bx, by, bz], [s * 0.16, s * 0.16, s * 0.16], 7, 5); }
  } else {
    frame(cast, [0, y, z], W - 2 * s, h - 2 * s, sectionOf(w.one(['flat', 'hollow', 'ripple', 'ogee'] as const, 'ogee'), s));
    cast.as(pane, () => { cast.grid(13, 11, (i, j) => [mix(-W / 2 + s, W / 2 - s, j / 10), mix(y - h / 2 + s, y + h / 2 - s, i / 12), z], { shade: (i, j) => sheen(j / 10, i / 12) }); });
    if (w.has('carved')) { for (const q of [-1, 1]) for (const v of [-1, 1]) { cast.put([q * (W / 2 - s * 0.5), y + v * (h / 2 - s * 0.5), z + s * 0.4], rotZ(q * v > 0 ? 45 : -45), 1, () => { for (let i = -2; i <= 2; i += 1) cast.put([0, 0, 0], rotZ(i * 26), 1, () => { cast.stem([[0, -s * 0.2, 0], [0, v * s * 0.45, s * 0.12], [0, v * s * 0.95, 0]], [s * 0.1, s * 0.16, s * 0.03], 6, { flat: 0.6 }); }); }); } const n = Math.max(2, Math.round(h / (3 * s))); for (const q of [-1, 1]) for (let i = 0; i < n; i += 1) scroll(cast, [q * (W / 2 - s * 0.5), y - h / 2 + s + ((h - 2 * s) * (i + 0.12)) / n, z + s * 0.36], [q * (W / 2 - s * 0.5), y - h / 2 + s + ((h - 2 * s) * (i + 0.88)) / n, z + s * 0.36], s * 0.1, 0.16 * (i % 2 ? 1 : -1)); }
  }
  { const k = oval ? 0.3 : 0.44; cast.box([-W * k, y - h * k, z - D * 0.3], [W * k, y + h * k, z - 0.004], 'f'); }
  if (w.has('crest')) { const t = foot + h; for (const q of [-1, 1]) { scroll(cast, [q * W * 0.05, t + crest * 0.3, z + 0.01], [q * W * 0.42, t + 0.01, z + 0.01], s * 0.22, 0.2 * q); scroll(cast, [q * W * 0.03, t + crest * 0.86, z + 0.01], [q * W * 0.24, t + crest * 0.2, z + 0.01], s * 0.18, -0.2 * q); scroll(cast, [q * W * 0.04, foot * 0.5, z + 0.01], [q * W * 0.38, foot, z + 0.01], s * 0.18, 0.12 * q); } for (let i = -3; i <= 3; i += 1) cast.put([0, t + crest * 0.2, z + 0.02], rotZ(-i * 22), 1, () => { cast.stem([[0, 0, 0], [0, crest * 0.4, 0.014], [0, crest * (0.78 - 0.04 * Math.abs(i)), 0]], [s * 0.1, s * 0.2, s * 0.04], 6, { flat: 0.5 }); }); cast.ball([0, t + crest * 0.2, z + 0.03], [s * 0.4, s * 0.4, s * 0.2], 12, 7); }
  if (w.has('eagle')) { const t = foot + h; cast.stem([[0, t, z + 0.03], [0, t + crest * 0.4, z + 0.06], [0, t + crest * 0.72, z + 0.05], [0, t + crest * 0.86, z + 0.08]], [crest * 0.12, crest * 0.2, crest * 0.1, crest * 0.06], 9); for (const q of [-1, 1]) for (let i = 0; i < 6; i += 1) cast.stem([[q * crest * 0.1, t + crest * 0.55, z + 0.04], [q * crest * (0.4 + 0.05 * i), t + crest * (0.86 - 0.1 * i), z + 0.03], [q * crest * (0.95 - 0.09 * i), t + crest * (0.8 - 0.15 * i), z + 0.02]], [crest * 0.08, crest * 0.08, crest * 0.02], 5, { flat: 0.4 }); }
};

/** A folding screen; its leaves painted with a scene that runs across them. */
const screen: Maker = (cast, w, told) => {
  const leaves = w.number('leaves', 4), [W, H] = dims(told, 0.36 * leaves, 0.12, 1.75), p = paintsOf(w, told, 'dark wood'), field = p.cloth ?? painted('#c9a55a', '#8a6a3a', 0.5), a = 24, step = W / leaves;
  cast.use(p.skin);
  for (let i = 0; i < leaves; i += 1) {
    const s = i % 2 ? 1 : -1, l = step / Math.cos((a * Math.PI) / 180);
    cast.put([-W / 2 + step * (i + 0.5), 0, 0], rotY(s * a), 1, () => {
      const e = 0.022, foot = w.has('feet') ? 0.09 : 0;
      for (const q of [-1, 1]) board(cast, [Math.min(q * l / 2, q * (l / 2 - e)), 0, -0.012], [Math.max(q * l / 2, q * (l / 2 - e)), H, 0.012], 0.003, 0.3);
      board(cast, [-l / 2 + e, H - e, -0.012], [l / 2 - e, H, 0.012], 0.003, 0.3); board(cast, [-l / 2 + e, foot, -0.012], [l / 2 - e, foot + e, 0.012], 0.003, 0.3);
      cast.as(field, () => { cast.grid(6, 4, (r, c) => [mix(-l / 2 + e, l / 2 - e, c / 3), mix(foot + e, H - e, r / 5), 0.004]); cast.grid(2, 2, (r, c) => [mix(l / 2 - e, -l / 2 + e, c), mix(foot + e, H - e, r), -0.004]); });
      const b = new Brush(cast, flat(l - 2 * e, H - foot - 2 * e, foot + e, 0.004), 0.0012), ink = painted('#4a3a2a'), leaf = painted('#4f6f4a'), bloom = painted(i % 2 ? '#b8483a' : '#e6dcc8');
      if (w.has('people')) { b.person(painted('#d8b48a'), ink, 0.35, 0.12, 0.34, told.seed + i, painted(['#8c3a2e', '#3f5f7d', '#5b7350'][i % 3] ?? '#8c3a2e')).person(painted('#d8b48a'), ink, 0.72, 0.42, 0.3, told.seed + i * 3 + 1, painted('#a9742f')); }
      b.curve(ink, [[0.05, 0.08 + 0.2 * (i % 2)], [0.3, 0.3], [0.45, 0.58], [0.95, 0.86]], [0.03, 0.022, 0.008], 6).curve(ink, [[0.32, 0.34], [0.62, 0.42], [0.92, 0.34]], [0.016, 0.012, 0.006], 5);
      for (let k = 0; k < 9; k += 1) { const u = 0.12 + 0.8 * ((k * 0.618) % 1), v = 0.22 + 0.62 * ((k * 0.37 + 0.13 * i) % 1); b.leaf(leaf, u, v, k * 1.7, 0.09, 0.034, 0.4); if (k % 2) b.over().blot(bloom, u + 0.05, v + 0.03, (t) => 0.032 * (0.75 + 0.25 * Math.cos(5 * t)), 20); }
    });
  }
};

const bed: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.62, 0.78, 2.4), p = paintsOf(w, told, 'wood'), cloth = p.cloth ?? painted('#8c3a3a', '#5a2424', 0.94), x = W / 2 - 0.05, z = D / 2 - 0.05, four = H > 1.7;
  cast.use(p.skin);
  for (const s of [-1, 1]) for (const f of [-1, 1]) { const tall = four ? H - 0.1 : f > 0 ? H * 0.72 : H * 0.96; turned(cast, [s * x, 0, f * z], [[0.045, 0], [0.05, 0.04], [0.035, 0.1], [0.05, 0.2, 1], [0.05, 0.62, 1], [0.03, 0.66], [0.045, 0.8], [0.03, tall * 0.7], [0.026, tall]], 12); }
  board(cast, [-x, 0.28, -z], [x, 0.5, z], 0.01, 0.3); board(cast, [-x, 0.5, -z - 0.02], [x, four ? 1.25 : H * 0.92, -z + 0.02], 0.01, 0.2);
  cast.as(cloth, () => { pad(cast, [-x + 0.02, 0.44, -z + 0.03], [x - 0.02, 0.68, z - 0.02], 0.5); });
  cast.as(CREAM, () => { for (const s of [-1, 1]) pad(cast, [Math.min(s * 0.03, s * x * 0.86), 0.62, -z + 0.05], [Math.max(s * 0.03, s * x * 0.86), 0.8, -z + 0.42], 0.7); });
  if (!four) return;
  board(cast, [-W / 2, H - 0.12, -D / 2], [W / 2, H, D / 2], 0.012, 0.3);
  cast.as(cloth, () => { for (const s of [-1, 1]) { curtain(cast, [s * x, 0.3, -z + 0.08], [s * x, 0.3, -z + 0.5], H - 0.42, 0.03); } for (const [a, b] of [[[-W / 2, D / 2], [W / 2, D / 2]], [[W / 2, D / 2], [W / 2, -D / 2]], [[-W / 2, -D / 2], [-W / 2, D / 2]]] as const) cast.lattice(4, 25, (i, j) => { const t = Math.max(0, Math.min(1, j / 24)), v = Math.max(0, Math.min(1, i / 3)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ox = (a[1] - b[1]) / l, oz = (b[0] - a[0]) / l, wave = 0.014 * Math.sin(t * l * 34) + 0.012; return [mix(a[0], b[0], t) + ox * wave, H - 0.12 - 0.26 * (1 - v) + (1 - v) * 0.03 * Math.cos(t * l * 17), mix(a[1], b[1], t) + oz * wave]; }); });
};
/** Hanging cloth from one place to another, `h` high, in folds. */
export function curtain(cast: Cast, a: V3, b: V3, h: number, deep: number, tied = false): void {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), ox = (a[2] - b[2]) / l, oz = (b[0] - a[0]) / l, n = Math.max(12, Math.min(48, Math.round(l * 60)));
  for (const flip of [false, true]) cast.lattice(9, n + 1, (i, j) => { const v = Math.max(0, Math.min(1, i / 8)), t = Math.max(0, Math.min(1, j / n)), k = tied ? mix(1, 0.32, Math.exp(-(((v - 0.42) / 0.2) ** 2))) : 1, u = tied ? t * k : t, w = deep * (Math.sin(t * l * 40) + 0.4 * Math.sin(t * l * 23 + 1)) * (0.75 + 0.25 * v); return [mix(a[0], b[0], u) + ox * w, a[1] + h * v, mix(a[2], b[2], u) + oz * w]; }, { flip });
}

/** Coffins and sarcophagi. */
const coffin: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.7, 2.6, 0.7), p = paintsOf(w, told, 'pale wood'), along = D >= W, L = Math.max(W, D), T = Math.min(W, D);
  cast.use(p.skin);
  cast.put([0, 0, 0], along ? rotY(90) : I3, 1, () => {
    if (w.has('mummy')) return;
    board(cast, [-L / 2, H * 0.06, -T / 2], [L / 2, H * 0.78, T / 2], 0.012, 0.16); board(cast, [-L / 2 - 0.01, H * 0.78, -T / 2 - 0.01], [L / 2 + 0.01, H * 0.86, T / 2 + 0.01], 0.01, 0.2);
    if (w.has('vault')) cast.lattice(9, 7, (i, j) => { const a = (Math.max(0, Math.min(1, i / 8)) - 0.5) * Math.PI; return [mix(-L / 2, L / 2, Math.max(0, Math.min(1, j / 6))), H * 0.86 + H * 0.14 * Math.cos(a), -T * 0.48 * Math.sin(a)]; }); if (w.has('vault')) for (const s of [-1, 1]) cast.lattice(2, 9, (i, j) => { const a = (Math.max(0, Math.min(1, j / 8)) - 0.5) * Math.PI, k = Math.max(0, Math.min(1, i)); return [(s * L) / 2, H * 0.86 + H * 0.14 * Math.cos(a) * k, -s * T * 0.48 * Math.sin(a)]; }); if (!w.has('vault')) board(cast, [-L / 2 + 0.02, H * 0.86, -T / 2 + 0.02], [L / 2 - 0.02, H, T / 2 - 0.02], 0.02, 0.2);
    for (const s of [-1, 1]) board(cast, [s * L * 0.34 - 0.04, 0, -T / 2 + 0.01], [s * L * 0.34 + 0.04, H * 0.07, T / 2 - 0.01], 0.005, 0.3);
    const b = new Brush(cast, flat(L * 0.94, H * 0.62, H * 0.11, T / 2), 0.002), ink = p.cloth ?? painted('#3f6a78');
    if (w.has('strigil')) for (let i = 0; i < 34; i += 1) b.curve({ ...p.skin, hex: lit(p.skin.hex, 0.62) }, [[0.03 + i * 0.0285, 0.06], [0.045 + i * 0.0285, 0.35], [0.025 + i * 0.0285, 0.65], [0.04 + i * 0.0285, 0.94]], 0.03, 4);
    else if (w.has('people')) { const hi = lighter(p.skin, 1.14), lo = { ...p.skin, hex: lit(p.skin.hex, 0.55) }; b.field({ ...p.skin, hex: lit(p.skin.hex, 0.78) }, 0.01, 0.99, 0.04, 0.96, 12, 3).over(); for (let i = 0; i < 9; i += 1) b.person(hi, lo, 0.07 + i * 0.107, 0.07, 0.82, told.seed + i * 2, hi); }
    else if (w.has('garland')) { const hi = lighter(p.skin, 1.14), lo = { ...p.skin, hex: lit(p.skin.hex, 0.55) }; for (let i = 0; i < 3; i += 1) { b.curve(hi, [[0.04 + i * 0.32, 0.86], [0.12 + i * 0.32, 0.36], [0.2 + i * 0.32, 0.28], [0.28 + i * 0.32, 0.36], [0.35 + i * 0.32, 0.86]], [0.1, 0.26, 0.1], 5); for (let k = 0; k < 9; k += 1) b.over().blot(k % 2 ? lo : lighter(p.skin, 1.3), 0.08 + i * 0.32 + k * 0.028, 0.42 - 0.1 * Math.sin((k / 8) * Math.PI), () => 0.05, 7); b.over().person(hi, lo, 0.2 + i * 0.32, 0.55, 0.36, i * 3 + 1, hi); } }
    else { b.stroke(ink, [[0.01, 0.94], [0.99, 0.94]], 0.05).stroke(ink, [[0.01, 0.06], [0.99, 0.06]], 0.03); for (let i = 0; i < 5; i += 1) b.stroke(ink, [[0.1 + i * 0.2, 0.08], [0.1 + i * 0.2, 0.9]], 0.05); for (let i = 0; i < 46; i += 1) b.stroke(DARK, [[0.02 + i * 0.021, 0.915], [0.02 + i * 0.021 + 0.006 * (i % 3), 0.965]], 0.012); for (const u of [0.05, 0.085]) { b.over().stroke(DARK, [[u - 0.014, 0.62], [u, 0.665], [u + 0.014, 0.62], [u, 0.585], [u - 0.014, 0.62]], 0.014).blot(DARK, u, 0.622, () => 0.026, 8); } }
  });
};

/** Doors, doorways and window grilles. */
const doorway: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, w.has('single') ? 0.42 : 0.6, 0.06, 2.4), p = paintsOf(w, told, 'wood'), z = Math.min(0.06, D * 0.4), s = w.has('case') ? 0.13 * W : 0, n = w.has('single') ? 1 : 2, top = w.has('case') ? 0.16 * H : 0;
  cast.use(p.skin);
  for (let i = 0; i < n; i += 1) { const x0 = mix(-W / 2 + s, W / 2 - s, i / n) + 0.002, x1 = mix(-W / 2 + s, W / 2 - s, (i + 1) / n) - 0.002, y1 = H - top, rows = w.number('panels', 3); board(cast, [x0, 0, -z * 0.6], [x1, y1, z * 0.3], 0.003, 0.2); for (let r = 0; r < rows; r += 1) { const a = mix(0.05, y1 - 0.03, r / rows) + 0.03, b = mix(0.05, y1 - 0.03, (r + 1) / rows) - 0.03, m = 0.07 * (x1 - x0) + 0.02; cast.as({ ...p.skin, hex: lit(p.skin.hex, 0.5) }, () => { cast.box([x0 + m, a, z * 0.3], [x1 - m, b, z * 0.3 + 0.001], 'blrtd'); }); cast.as(p.cloth ?? p.skin, () => { board(cast, [x0 + m + 0.008, a + 0.008, z * 0.28], [x1 - m - 0.008, b - 0.008, z * 0.3 + 0.012], 0.01, 0.12); }); if (w.has('star')) { const br = new Brush(cast, flat(x1 - x0 - 2 * m - 0.03, b - a - 0.03, a + 0.015, z * 0.3 + 0.012), 0.0015), ink = p.gilt ?? { ...p.skin, hex: lit(p.skin.hex, 1.5) }; const k = (b - a - 0.03) / (x1 - x0 - 2 * m - 0.03); for (let g = 0; g < 8; g += 1) br.stroke(ink, [[0.5, 0.5], [0.5 + 0.48 * Math.sin((g * Math.PI) / 4), 0.5 + (0.48 / Math.max(1, k)) * Math.cos((g * Math.PI) / 4)]], 0.02); br.blot(ink, 0.5, 0.5, (t) => (0.24 / Math.max(1, k)) * (0.7 + 0.3 * Math.cos(8 * t)), 32); } if (w.has('carved')) vine(new Brush(cast, flat(x1 - x0 - 2 * m - 0.04, b - a - 0.04, a + 0.02, z * 0.3 + 0.012), 0.003), lighter(p.skin), lighter(p.skin), 0.05, 0.95, 1, told.seed + r); } cast.as(p.gilt ?? BRASS, () => { cast.ball([i === 0 ? x1 - 0.05 : x0 + 0.05, 1.0 * (H / 2.4), z * 0.3 + 0.03], [0.022, 0.022, 0.022], 9, 6); }); }
  if (s > 0) { for (const q of [-1, 1]) { board(cast, [Math.min(q * W / 2, q * (W / 2 - s)), 0, -z], [Math.max(q * W / 2, q * (W / 2 - s)), H - top, z], 0.006, 0.2); board(cast, [Math.min(q * (W / 2 - s * 0.15), q * (W / 2 - s * 0.85)), 0.24, z], [Math.max(q * (W / 2 - s * 0.15), q * (W / 2 - s * 0.85)), H - top - 0.06, z + 0.012], 0.006, 0.2); } board(cast, [-W / 2, H - top, -z], [W / 2, H - 0.06, z], 0.006, 0.2); round3(cast, CORNICE, W * 0.98, 2 * z, H - 0.08, 1.3); if (w.has('pediment')) for (const q of [-1, 1]) cast.bar([[q * W * 0.52, H - 0.02, z * 0.6], [0, H + 0.2 * W, z * 0.6]], [0.035, 0.035], 4, { front: [1, 1, 0] }); }
};

/** Grilles and windows of bars or leaded glass. */
const grille: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.6, 0.04, 1.5), p = paintsOf(w, told, 'iron'), e = Math.min(0.05, 0.05 * W), z = Math.min(0.03, D / 2);
  cast.use(p.skin);
  if (w.has('glass')) {
    // Leaded panes in the colours of its picture, brighter toward the middle.
    const hues = ['#6f9a5a', '#c8a04a', '#4f7fa8', '#b8583a', '#d8cfa8', '#7a5a98', '#86b0b0'], nx = Math.max(3, Math.round(W / 0.14)), ny = Math.max(4, Math.round(H / 0.16));
    for (let i = 0; i < ny; i += 1) for (let j = 0; j < nx; j += 1) { const x0 = mix(-W / 2 + e, W / 2 - e, j / nx), x1 = mix(-W / 2 + e, W / 2 - e, (j + 1) / nx), y0 = mix(e, H - e, i / ny), y1 = mix(e, H - e, (i + 1) / ny), g = 0.004; const edge = (Math.abs(j - (nx - 1) / 2) / nx > 0.38 || i === 0 || i === ny - 1); cast.as({ ...painted(hues[(edge ? 0 : i * 3 + j * 5 + told.seed) % hues.length] ?? '#d8cfa8', '#5a5040', 0.12) }, () => { cast.grid(2, 2, (r, c) => [mix(x0 + g, x1 - g, c), mix(y0 + g, y1 - g, r), z * 0.4]); }); }
    cast.as(DARK, () => { cast.box([-W / 2 + e, e, -z * 0.2], [W / 2 - e, H - e, z * 0.3], 'lrtd'); });
  } else { const n = Math.max(3, Math.min(7, Math.round(W / 0.16))); for (let i = 1; i < n; i += 1) { const x = mix(-W / 2 + e, W / 2 - e, i / n); cast.bar([[x, 0, 0], [x, H, 0]], [0.008, 0.008], 6); } const m = Math.max(2, Math.min(4, Math.round(H / 0.45))); for (let i = 0; i < m; i += 1) for (let j = 0; j < n; j += 1) for (const q of [-1, 1]) scroll(cast, [mix(-W / 2 + e, W / 2 - e, (j + 0.5) / n), mix(e, H - e, (i + 0.1) / m), 0], [mix(-W / 2 + e, W / 2 - e, (j + 0.5 + q * 0.3) / n), mix(e, H - e, (i + 0.9) / m), 0], 0.005, 0.2 * q); }
  for (const [a, b] of [[[-W / 2, 0], [-W / 2 + e, H]], [[W / 2 - e, 0], [W / 2, H]], [[-W / 2 + e, 0], [W / 2 - e, e]], [[-W / 2 + e, H - e], [W / 2 - e, H]]] as const) board(cast, [a[0], a[1], -z], [b[0], b[1], z], 0.004, 0.3);
};

export const CASES: Readonly<Record<string, Maker>> = { table, chest, clock, mirror, screen, bed, coffin, door: doorway, grille };
