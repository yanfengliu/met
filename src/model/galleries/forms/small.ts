/** Small things in cases: jewels on a stand, books, scrolls, boxes, baskets, boats, combs, fans, mirrors, amulets, seals, spoons, tools, tablets and games. Metres. Worker-safe. */
import { hash, I3, mix, noise, rotX, rotY, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat, vine } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, rounded, scroll, turned } from './joint.js';
import { between, lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { sauceboat, sugarTongs } from './table-silver.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const LINEN = painted('#d8d0bf', '#b8ae9a', 0.92), INK = painted('#2c241e', '#1a1512', 0.9), PAGE = painted('#ece3cd', '#c4b490', 0.9), GOLD = paintOf('gilt');
const GEMS = ['#a83238', '#2f5f9a', '#3a7a4f', '#c8a04a', '#7a4a90', '#4fa0a0', '#d8d0c0'];
const gem = (i: number): Paint => painted(GEMS[((i % GEMS.length) + GEMS.length) % GEMS.length] ?? '#a83238', '#2a1a1a', 0.12);
/** A bust or a slope covered in linen that a jewel is shown on. */
const slope = (cast: Cast, W: number, H: number, D: number): ((x: number, y: number) => V3) => { cast.as(LINEN, () => { board(cast, [-W * 0.5, 0, -D * 0.5], [W * 0.5, Math.max(0.006, H * 0.05), D * 0.5], 0.002, 0.3); cast.put([0, H * 0.05, D * 0.16], rotX(-14), 1, () => { board(cast, [-W * 0.48, 0, -0.006], [W * 0.48, H * 0.93, 0], 0.002, 0.2); }); }); return (x, y) => [x * W * 0.5, H * 0.06 + y * H * 0.9, D * 0.16 - y * H * 0.9 * 0.249 + 0.003]; };

/** Necklaces, pendants, earrings, bracelets, rings, brooches, clasps and medals. */
const jewel: Maker = (cast, w, told) => {
  const kind = w.one(['necklace', 'pendant', 'earrings', 'bracelet', 'ring', 'brooch', 'collar', 'clasp', 'medal', 'cameo', 'diadem'] as const, 'pendant'), [W, H, D] = dims(told, { necklace: 0.9, pendant: 0.62, earrings: 1, bracelet: 1.1, ring: 0.9, brooch: 0.8, collar: 1.3, clasp: 1.6, medal: 1, cameo: 0.8, diadem: 1.8 }[kind], 0.4, 0.16), p = paintsOf(w, told, 'gilt'), s = Math.min(W, H);
  cast.use(p.skin);
  if (w.has('bare') || kind === 'bracelet' || kind === 'diadem') { if (kind === 'bracelet' || kind === 'ring') { const r = Math.min(W, H) * 0.42; cast.as(p.skin, () => { cast.stem(Array.from({ length: 21 }, (_, i): V3 => [r * Math.sin((i / 20) * 2 * Math.PI), H * 0.5 + r * Math.cos((i / 20) * 2 * Math.PI), 0]), Array.from({ length: 21 }, (_, i) => r * (kind === 'ring' ? 0.1 + 0.05 * Math.max(0, Math.cos((i / 20) * 2 * Math.PI)) : 0.13)), 9, { flat: 0.6 }, 1); }); cast.as(gem(told.seed), () => { cast.ball([0, H * 0.5 + r * 1.08, 0], [r * 0.26, r * 0.18, r * 0.24], 9, 6); }); return; } if (kind === 'diadem') { const R = W * 0.48; cast.lattice(4, 33, (i, j) => { const a = ((j / 32) - 0.5) * 4.4, t = i / 3; return [R * Math.sin(a), H * (0.16 + t * (0.3 + 0.5 * Math.exp(-((a / 0.7) ** 2)))), (D * 0.5) * Math.cos(a)]; }); cast.lattice(4, 33, (i, j) => { const a = ((j / 32) - 0.5) * 4.4, t = i / 3; return [R * 0.98 * Math.sin(a), H * (0.16 + t * (0.3 + 0.5 * Math.exp(-((a / 0.7) ** 2)))), (D * 0.48) * Math.cos(a)]; }, { flip: true }); for (let i = -4; i <= 4; i += 1) cast.as(gem(i + told.seed), () => { cast.ball([R * Math.sin(i * 0.3), H * 0.32, D * 0.5 * Math.cos(i * 0.3)], [R * 0.04, H * 0.08, R * 0.03], 8, 5); }); cast.as(LINEN, () => { cast.put([0, 0, 0], I3, [W * 0.4, 1, D * 0.4], () => { cast.turn([[1, 0], [0.96, H * 0.4], [0.8, H * 0.5], [0, H * 0.52]], 24); }); }); return; } }
  const at = slope(cast, W, H, D);
  const beads = (line: readonly V2[], r: number, hue: (i: number) => Paint, n: number): void => { const pts = rounded(line.map(([x, y]) => at(x, y)), 3), lens = pts.map((q, i) => (i ? Math.hypot(q[0] - (pts[i - 1]?.[0] ?? 0), q[1] - (pts[i - 1]?.[1] ?? 0), q[2] - (pts[i - 1]?.[2] ?? 0)) : 0)), total = lens.reduce((a, b) => a + b, 0); let k = 1, run = 0; for (let i = 0; i < n; i += 1) { const want = (i / (n - 1)) * total; while (k < pts.length - 1 && run + (lens[k] ?? 0) < want) { run += lens[k] ?? 0; k += 1; } const a = pts[k - 1] ?? [0, 0, 0], b = pts[k] ?? a, t = Math.min(1, (want - run) / Math.max(1e-9, lens[k] ?? 1)); cast.as(hue(i), () => { cast.ball([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) + r * 0.6], [r, r, r], 7, 5); }); } };
  const drop = (x: number, y: number, k: number): void => { const [a, b, c] = at(x, y); cast.put([a, b, c], rotX(-14), 1, () => { cast.put([0, 0, 0.002], rotX(90), 1, () => { cast.turn([[k, 0], [k * 1.02, k * 0.12], [k * 0.9, k * 0.2, 1], [k * 0.72, k * 0.12], [k * 0.6, k * 0.14]], 20); }); cast.as(kind === 'cameo' ? painted('#8a4a34', '#5a2a1c', 0.2) : kind === 'medal' ? { ...p.skin, hex: lit(p.skin.hex, 0.8) } : gem(told.seed), () => { cast.put([0, 0, 0.002 + k * 0.08], rotX(90), 1, () => { cast.turn([[k * 0.72, 0], [k * 0.6, k * 0.14], [k * 0.3, k * 0.2], [0, k * 0.22]], 18); }); }); if (kind === 'cameo' || kind === 'medal') cast.as(kind === 'cameo' ? painted('#efe6d6', '#c8b8a0', 0.3) : { ...p.skin, hex: lit(p.skin.hex, 1.2) }, () => { cast.stem([[-k * 0.1, -k * 0.5, k * 0.24], [-k * 0.04, -k * 0.2, k * 0.26], [-k * 0.05, k * 0.12, k * 0.26], [0, k * 0.4, k * 0.22]], [k * 0.3, k * 0.14, k * 0.26, k * 0.12], 9, { flat: 0.4 }); cast.stem([[k * 0.18, k * 0.16, k * 0.28], [k * 0.3, k * 0.06, k * 0.27]], [k * 0.09, k * 0.02], 6, { flat: 0.5 }); }); else for (let i = 0; i < 10; i += 1) { const q = (i / 10) * 2 * Math.PI; cast.ball([k * 1.0 * Math.sin(q), k * 1.0 * Math.cos(q), k * 0.12], [k * 0.13, k * 0.13, k * 0.11], 6, 4); } }); };
  switch (kind) {
    case 'necklace': { const r = Math.min(0.012, s * 0.045), n = Math.min(44, Math.round((1.9 * H) / (2 * r))); beads([[-0.36, 0.98], [-0.66, 0.6], [-0.44, 0.22], [0, 0.1], [0.44, 0.22], [0.66, 0.6], [0.36, 0.98]], r, (i) => (w.has('gems') ? (i % 2 ? gem(i + told.seed) : p.skin) : p.skin), n); drop(0, 0.12, s * 0.1); break; }
    case 'collar': for (let q = 0; q < 5; q += 1) { const k = 1 - q * 0.13; beads([[-0.5 * k, 0.94], [-0.88 * k, 0.52 + 0.06 * q], [-0.5 * k, 0.16 + 0.09 * q], [0, 0.05 + 0.1 * q], [0.5 * k, 0.16 + 0.09 * q], [0.88 * k, 0.52 + 0.06 * q], [0.5 * k, 0.94]], s * 0.03, () => (q % 2 ? p.skin : p.cloth ?? gem(told.seed + q)), 30 - q * 2); } break;
    case 'earrings': for (const e of [-0.45, 0.45]) { drop(e, 0.72, s * 0.09); const [a, b, c] = at(e, 0.4); cast.stem([[a, b + s * 0.2, c + 0.003], [a, b, c + 0.006], [a, b - s * 0.18, c + 0.004]], [s * 0.015, s * 0.06, s * 0.1], 9, { flat: 0.6 }); for (const i of [-1, 0, 1]) cast.ball([a + i * s * 0.07, b - s * 0.24, c + 0.006], [s * 0.022, s * 0.045, s * 0.022], 6, 4); } break;
    case 'pendant': { cast.as(p.skin, () => { cast.bar(rounded([at(-0.5, 0.98), at(-0.3, 0.76), at(0, 0.58)]), rounded([at(-0.5, 0.98), at(-0.3, 0.76), at(0, 0.58)]).map(() => s * 0.009), 5); cast.bar(rounded([at(0.5, 0.98), at(0.3, 0.76), at(0, 0.58)]), rounded([at(0.5, 0.98), at(0.3, 0.76), at(0, 0.58)]).map(() => s * 0.009), 5); }); drop(0, 0.36, s * 0.2); const [a, b, c] = at(0, 0.36); cast.as(PAGE, () => { cast.ball([a, b - s * 0.28, c + 0.006], [s * 0.04, s * 0.055, s * 0.04], 8, 6); }); for (const e of [-1, 1]) cast.as(gem(told.seed + 2), () => { cast.ball([a + e * s * 0.15, b - s * 0.2, c + 0.004], [s * 0.028, s * 0.04, s * 0.028], 7, 5); }); break; }
    case 'clasp': { const [, b, c] = at(0, 0.5); for (const e of [-1, 1]) { cast.stem([[e * W * 0.44, b, c + 0.004], [e * W * 0.24, b + H * 0.05, c + 0.008], [e * W * 0.03, b, c + 0.004]], [H * 0.24, H * 0.3, H * 0.2], 10, { flat: 0.2 }); for (let i = 0; i < 3; i += 1) cast.as(p.cloth ?? gem(told.seed + i), () => { cast.ball([e * W * (0.12 + 0.12 * i), b, c + 0.014], [H * 0.07, H * 0.09, 0.005], 8, 5); }); } break; }
    default: drop(0, 0.5, s * 0.36);
  }
};

/** Goury and Jones, Alhambra vol. 1. The Court of the Lions section crosses the fold (Met 931373, image 2348610). */
function goury(cast: Cast, W: number, h: number, page: (u: number) => number): void {
  // The ruled border follows the sixteen middle intervals of the two leaves, including the valley at the sewing.
  const k = (0.776 * W) / (0.84 * h);
  const b = new Brush(cast, { at: (u, v, lift) => {
    const q = Math.abs(16 * u - 8), i = Math.floor(q);
    return [(u - 0.5) * 0.776 * W, h * (0.08 + 0.84 * v), mix(page(i / 10), page((i + 1) / 10), q - i) + lift];
  }, round: () => k }, 0.0014);
  const wash = painted('#cec1af'), stone = painted('#a1988b'), pen = painted('#51483e'), light = painted('#eee2cc');
  for (const v of [0.055, 0.94]) b.field(pen, 0, 1, v, v + 0.009, 16, 2);
  for (const u of [0, 1]) b.stroke(pen, [[u, 0.064], [u, 0.94]], 0.009);
  const roof = (p: Paint, u: number, span: number, base: number, spring: number, top: number): void => {
    b.stroke(p, [[u, base], [u, spring], [u, top]], [span * k, span * k, 0.006]);
  };
  const hall = (u: number, span: number, spring: number, top: number): void => {
    roof(wash, u, span + 0.02, 0.21, spring + 0.048, top + 0.048);
    b.over();
    roof(stone, u, span, 0.21, spring, top);
    b.over().stroke(pen, [[u - span / 2, spring], [u, top], [u + span / 2, spring]], 0.013);
    for (const v of [spring - 0.016, spring - 0.042, 0.421]) b.field(pen, u - span / 2, u + span / 2, v, v + 0.01, 1, 2);
    for (let i = -3; i <= 3; i += 1) {
      const x = u + (i * span) / 8;
      b.stroke(light, [[x, spring + 0.014], [x, top - (top - spring) * Math.abs(i) / 4 - 0.01]], [0.012, 0.003]);
    }
    b.bare();
  };
  hall(0.264, 0.14, 0.595, 0.768);
  hall(0.868, 0.103, 0.632, 0.784);
  roof(stone, 0.085, 0.048, 0.21, 0.39, 0.442);
  roof(stone, 0.148, 0.064, 0.21, 0.413, 0.521);
  b.field(wash, 0.394, 0.754, 0.384, 0.565, 6, 2).field(stone, 0.345, 0.802, 0.21, 0.384, 8, 2).over();
  for (const u of [0.409, 0.738]) roof(stone, u, 0.038, 0.21, 0.505, 0.559);
  roof(stone, 0.574, 0.09, 0.389, 0.416, 0.469);
  b.over().field(pen, 0.345, 0.802, 0.369, 0.384, 8, 2);
  for (const u of [0.439, 0.455, 0.471, 0.487, 0.66, 0.676, 0.692, 0.708]) b.stroke(stone, [[u, 0.411], [u, 0.452]], [0.028, 0.017]);
  for (const u of [0.085, 0.148]) b.stroke(pen, [[u - 0.022, 0.354], [u + 0.022, 0.354]], 0.012);
  // Pointed openings in the courtyard, taller pairs at the right and the low vaults below the left hall.
  const arch = (u: number, span: number, base: number, top: number): void => {
    const spring = top - span * k * 0.53;
    if (span < 0.02) { roof(light, u, span, base, spring, top); return; }
    b.stroke(light, [[u, base], [u, spring], [u, top - (top - spring) * 0.34], [u, top]], [span * k, span * k, span * k * 0.68, 0.005]);
  };
  for (let i = 0; i < 11; i += 1) arch(0.444 + i * 0.026, 0.018, 0.21, i === 5 ? 0.358 : 0.335);
  for (const u of [0.085, 0.368, 0.409, 0.738, 0.78]) arch(u, 0.018, 0.21, 0.303);
  arch(0.264, 0.05, 0.21, 0.39);
  for (const u of [0.843, 0.893]) arch(u, 0.04, 0.21, 0.395);
  b.over();
  for (const u of [0.264, 0.843, 0.893]) {
    const span = u === 0.264 ? 0.026 : 0.021;
    b.stroke(pen, [[u - span, 0.213], [u - span, 0.317], [u, 0.397], [u + span, 0.317], [u + span, 0.213]], 0.009);
  }
  b.over().field(pen, 0.06, 0.94, 0.202, 0.212, 16, 2);
  for (const u of [0.109, 0.197, 0.268]) b.stroke(stone, [[u - 0.03, 0.104], [u - 0.03, 0.165], [u - 0.019, 0.191], [u, 0.198], [u + 0.019, 0.191], [u + 0.03, 0.165], [u + 0.03, 0.104]], 0.008);
  // The two engraved scales below the border.
  for (const u of [0.1, 0.74]) {
    b.stroke(stone, [[u, 0.014], [u + 0.16, 0.014]], 0.006);
    for (let i = 0; i <= 4; i += 1) {
      const x = u + i * 0.04;
      b.stroke(stone, [[x, 0.014], [x, i % 2 ? 0.024 : 0.031]], 0.007);
    }
  }
}

/** Bound books and manuscripts, open or shut; loose leaves; hand scrolls and palm leaves. */
const book: Maker = (cast, w, told) => {
  const kind = w.one(['open', 'scroll', 'leaf', 'album', 'tablet', 'shut'] as const, 'open'), [W, H, D] = dims(told, { open: 1.3, scroll: 3, leaf: 0.75, album: 1.6, tablet: 0.7, shut: 0.74 }[kind], { open: 0.4, scroll: 0.3, leaf: 0.1, album: 0.3, tablet: 0.3, shut: 0.24 }[kind], 0.3), p = paintsOf(w, told, 'leather');
  cast.use(p.skin);
  // Suggest the rhythm of type or pen strokes without supplying a text. Keep the eight quads of each line.
  const lines = (b: Brush, u0: number, u1: number, v0: number, v1: number, n: number, side = 0): void => {
    const pitch = (v1 - v0) / n, seed = told.seed + 53 * side, stop = Math.floor(n * (0.4 + 0.23 * hash(seed)));
    const pen = w.has('gold') ? GOLD : painted('#503e33', '#382c24', 0.94), dry = { ...pen, hex: lit(pen.hex, 1.25) };
    for (let i = 0; i < n; i += 1) {
      const title = i === 0 && n > 4 && side !== 0, columns = !title && n > 4 && b.wall.round(0.5) > 1.4 ? 2 : 1;
      const v = v1 - pitch * (i + (title ? 0.36 : 0.58)), count = 8 / columns;
      for (let col = 0; col < columns; col += 1) {
        const row = 2 * i + col, short = i === n - 1 || (n > 4 && side !== 0 && i === stop + col);
        const inset = columns === 2 ? 0.05 : 0.02;
        const length = title ? 0.44 + 0.18 * hash(seed) : short ? 0.49 + 0.28 * hash(seed, row) : 1 - 2 * inset;
        const start = title ? (1 - length) / 2 : inset;
        const x = (k: number): number => {
          const drift = k > 0 && k < count ? 0.62 * (hash(seed, row, k) - 0.5) : 0;
          return mix(u0, u1, (col + start + length * (k + drift) / count) / columns);
        };
        for (let k = 0; k < count;) {
          const r = hash(seed, row, 12 + k), steps = k + 1 < count && r < 0.46 ? 2 : 1;
          const a = x(k), z = x(k + steps), gap = (z - a) * (0.045 + 0.09 * hash(seed, row, 24 + k));
          const rise = steps === 2 && r < 0.23, weight = pitch * (title ? 0.31 : 0.22);
          const line: V2[] = [[a + gap, v + (rise ? 0.25 * pitch : 0)]];
          const widths = [weight * (0.36 + r)];
          if (steps === 2) {
            line.push([rise ? mix(a, z, 0.27) : x(k + 1), v + (rise ? -0.04 : 0.1) * pitch]);
            widths.push(weight * 1.18);
          }
          line.push([z - gap, v + pitch * 0.13 * (r - 0.5)]);
          widths.push(weight * (1.28 - r));
          b.stroke(hash(seed, row, 36 + k) < 0.32 ? dry : pen, line, widths);
          k += steps;
        }
      }
    }
  };
  const picture = (b: Brush, u0: number, u1: number, v0: number, v1: number): void => {
    b.field(painted(['#a8473a', '#3f6a94', '#c8a050'][told.seed % 3] ?? '#a8473a'), u0, u1, v0, v1, 3, 2).over().field(painted('#d8c48a'), u0 + 0.02, u1 - 0.02, v0 + 0.02, v1 - 0.02, 3, 2);
    // Brush.person resets the coat, so lift each figure above both fields of the miniature.
    b.over().person(painted('#d8b48a'), INK, mix(u0, u1, 0.32), v0 + 0.04, (v1 - v0) * 0.8, told.seed, painted('#8c3a2e'));
    b.over().over().person(painted('#d8b48a'), INK, mix(u0, u1, 0.68), v0 + 0.04, (v1 - v0) * 0.76, told.seed + 3, painted('#3f6a94'));
  };
  if (kind === 'scroll') { const r = Math.min(0.03, H * 0.12); for (const s of [-1, 1]) { cast.as(PAGE, () => { cast.bar([[s * W * 0.47, H * 0.04, 0], [s * W * 0.47, H * 0.96, 0]], [r, r], 12); }); cast.bar([[s * W * 0.47, 0, 0], [s * W * 0.47, H, 0]], [r * 0.4, r * 0.4], 8); } cast.as(PAGE, () => { cast.grid(2, 14, (i, j) => [mix(-W * 0.46, W * 0.46, j / 13), mix(H * 0.05, H * 0.95, i), r * (0.7 + 0.3 * Math.cos((j / 13) * 2 * Math.PI))]); }); const b = new Brush(cast, flat(W * 0.86, H * 0.8, H * 0.1, r, (u) => -0.3 * r * (1 - Math.cos(u * 2 * Math.PI))), 0.002); if (w.has('text')) for (let i = 0; i < 26; i += 1) for (let k = 0; k < 8; k += 1) b.stroke(INK, [[0.02 + i * 0.037, 0.9 - k * 0.11], [0.03 + i * 0.037 + 0.004 * noise(i, k), 0.86 - k * 0.11], [0.018 + i * 0.037, 0.83 - k * 0.11]], 0.018); else { const hill = painted('#8a9488', '#6a7468', 0.9); for (let i = 0; i < 5; i += 1) b.curve(hill, [[0.02 + i * 0.2, 0.3], [0.1 + i * 0.2, 0.62 + 0.1 * (i % 2)], [0.2 + i * 0.2, 0.28]], [0.02, 0.08, 0.02], 5); b.stroke(INK, [[0.05, 0.12], [0.95, 0.16]], 0.012); for (let i = 0; i < 9; i += 1) { const u = 0.08 + i * 0.1; b.curve(INK, [[u, 0.12], [u + 0.006, 0.26], [u + 0.014, 0.4]], [0.016, 0.01, 0.004], 3); for (let k = 0; k < 4; k += 1) b.leaf(painted('#4f6a50'), u + 0.008, 0.26 + k * 0.04, k * 1.9, 0.09, 0.05); } } return; }
  if (kind === 'leaf') { const at = slope(cast, W, H, D); const o = at(0, 0); cast.put([0, o[1], o[2]], rotX(-14), 1, () => { cast.as(PAGE, () => { board(cast, [-W * 0.44, H * 0.01, 0], [W * 0.44, H * 0.9, 0.002], 0.0008, 0.3); }); const b = new Brush(cast, flat(W * 0.8, H * 0.82, H * 0.05, 0.0022), 0.0015); if (w.has('picture')) { picture(b, 0.06, 0.94, 0.4, 0.96); lines(b, 0.08, 0.92, 0.04, 0.34, 4); } else { b.stroke(GOLD, [[0.03, 0.03], [0.97, 0.03], [0.97, 0.97], [0.03, 0.97], [0.03, 0.03]], 0.02); if (w.has('bold')) for (let i = 0; i < 6; i += 1) { b.stroke(INK, [[0.1, 0.86 - i * 0.15], [0.88, 0.86 - i * 0.15]], 0.022); for (let k = 0; k < 7; k += 1) b.stroke(INK, [[0.13 + k * 0.11, 0.86 - i * 0.15], [0.14 + k * 0.11, (k + i) % 3 ? 0.9 - i * 0.15 : 0.955 - i * 0.15]], 0.02).over(); for (let k = 0; k < 4; k += 1) b.over().blot(k % 2 ? gem(0) : GOLD, 0.2 + k * 0.2, 0.92 - i * 0.15, () => 0.012, 7); } else lines(b, 0.09, 0.91, 0.08, 0.92, 13); } }); return; }
  if (kind === 'tablet') { board(cast, [-W / 2, 0, -D * 0.3], [W / 2, H, D * 0.3], Math.min(W, D) * 0.1, 0.2); const b = new Brush(cast, flat(W * 0.86, H * 0.9, H * 0.05, D * 0.3), 0.001), cut = { ...p.skin, hex: lit(p.skin.hex, 0.55) }; for (let i = 0; i < 11; i += 1) for (let k = 0; k < 11; k += 1) { const u = 0.05 + k * 0.088, v = 0.95 - i * 0.087; b.leaf(cut, u, v, 1.6 + noise(i, k), 0.05, 0.03).leaf(cut, u + 0.03, v + 0.012, 3 + noise(k, i), 0.045, 0.026); } return; }
  if (kind === 'shut' || kind === 'album') { const t = Math.min(D * 0.6, 0.08); cast.put([0, 0, 0], rotX(-8), 1, () => { board(cast, [-W / 2, 0, t * 0.4], [W / 2, H * 0.97, t * 0.5], 0.002, 0.2); board(cast, [-W / 2, 0, -t * 0.5], [W / 2, H * 0.97, -t * 0.4], 0.002, 0.2); cast.stem([[-W / 2, 0, 0], [-W / 2, H * 0.97, 0]], [t * 0.5, t * 0.5], 10); cast.as(PAGE, () => { cast.box([-W * 0.48, H * 0.012, -t * 0.4], [W * 0.475, H * 0.955, t * 0.4], ''); }); const b = new Brush(cast, flat(W * 0.86, H * 0.86, H * 0.055, t * 0.5), 0.002), g = p.gilt ?? GOLD; b.stroke(g, [[0.03, 0.02], [0.97, 0.02], [0.97, 0.98], [0.03, 0.98], [0.03, 0.02]], 0.014).stroke(g, [[0.09, 0.07], [0.91, 0.07], [0.91, 0.93], [0.09, 0.93], [0.09, 0.07]], 0.007); b.over().blot(g, 0.5, 0.5, (a) => (0.2 / Math.hypot(Math.sin(a) * 1.4, Math.cos(a))) * (0.9 + 0.1 * Math.cos(10 * a)), 40).over().blot(p.skin, 0.5, 0.5, (a) => (0.14 / Math.hypot(Math.sin(a) * 1.4, Math.cos(a))) * (0.9 + 0.1 * Math.cos(8 * a)), 32); for (const [u, v, a] of [[0.13, 0.11, 0.8], [0.87, 0.11, -0.8], [0.13, 0.89, 2.3], [0.87, 0.89, -2.3]] as const) for (const q of [-0.4, 0, 0.4]) b.leaf(g, u, v, a + q, 0.12, 0.03); }); return; }
  // Open on a cradle, two swelling leaves of text and picture.
  const t = Math.min(0.05, D * 0.14), lean = -34;
  cast.put([0, 0, D * 0.3], rotX(lean), 1, () => {
    const h = Math.min(H / Math.cos((lean * Math.PI) / 180) * 0.94, D * 1.3 + H * 0.2);
    const page = (u: number): number => t * (0.3 + 0.8 * Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.6) * (1 - 0.35 * u));
    board(cast, [-W / 2, 0, -0.008], [W / 2, h, 0], 0.002, 0.3);
    const paper = { ...PAGE, hex: between(PAGE.hex, told.sample ?? PAGE.hex, 0.1) };
    cast.as(paper, () => {
      for (const s of [-1, 1]) {
        // The hollow at the binding and a duller cut edge, on the existing page grid.
        cast.lattice(3, 11, (i, j) => {
          const u = s > 0 ? j / 10 : 1 - j / 10;
          return [s * u * W * 0.485, mix(h * 0.02, h * 0.98, i / 2), page(u)];
        }, { shade: (i, j) => j === (s > 0 ? 0 : 10) ? 0.72 : i === 1 && j > 0 && j < 10 ? 1 : 0.94 });
        cast.box([Math.min(0, s * W * 0.485), h * 0.02, 0], [Math.max(0, s * W * 0.485), h * 0.98, t * 0.62], 'bf');
      }
    });
    if (w.has('goury')) { goury(cast, W, h, page); return; }
    for (const s of [-1, 1]) {
      const b = new Brush(cast, { at: (u, v, l) => [s > 0 ? mix(W * 0.05, W * 0.44, u) : mix(-W * 0.44, -W * 0.05, u), mix(h * 0.08, h * 0.92, v), page(s > 0 ? mix(0.1, 0.9, u) : mix(0.9, 0.1, u)) + l], round: () => (W * 0.39) / (h * 0.84) }, 0.0018);
      if (s > 0 && !w.has('text')) { picture(b, 0, 1, 0.36, 1); lines(b, 0, 1, 0, 0.3, 4, s); }
      else lines(b, 0, 1, 0, 1, 12, s);
    }
  });
};

const box: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.6, 1.1, 0.14), p = paintsOf(w, told, 'wood'), gilt = p.gilt ?? GOLD, x = W / 2, z = D / 2, e = Math.min(0.008, 0.06 * Math.min(W, H, D)), g = 0.72 * H;
  cast.use(p.skin);
  if (w.has('round')) { cast.put([0, 0, 0], I3, [x, 1, z], () => { cast.turn([[0.9, 0], [0.98, H * 0.06, 1], [1, H * 0.1], [1, g, 1], [0.95, g + 0.0045]], 34); cast.turn([[1.01, g + 0.004], [1.01, H * 0.9, 1], [0.9, H * 0.98], [0, H]], 34); }); const b = new Brush(cast, { at: (u, v, l) => { const a = u * 2 * Math.PI; return [(x + l) * Math.sin(a), mix(H * 0.12, g * 0.96, v), (z + l) * Math.cos(a)]; }, round: () => (2 * Math.PI * x) / (0.58 * H) }, 0.004), top = new Brush(cast, { at: (u, v, l) => { const a = u * 2 * Math.PI, r = Math.max(0, 1 - v); return [x * 0.92 * r * Math.sin(a), H * (1 - 0.02 * r) + l, z * 0.92 * r * Math.cos(a)]; }, round: (v) => 2 * Math.PI * Math.max(0.05, 1 - v) }, 0.004); if (!w.has('plain')) { vine(b, gilt, gilt, 0.1, 0.9, 5, told.seed); vine(top, gilt, gilt, 0.16, 0.6, 5, told.seed + 1); top.over().blot(gilt, 0, 0.996, (a) => 0.24 + 0.05 * Math.cos(6 * a), 30); } return; }
  board(cast, [-x, w.has('feet') ? H * 0.08 : 0, -z], [x, g, z], e, 0.16); if (w.has('dome')) { cast.lattice(9, 7, (i, j) => { const a = (Math.max(0, Math.min(1, i / 8)) - 0.5) * Math.PI; return [mix(-x, x, j / 6), g + 0.004 + (H - g) * Math.cos(a), -z * Math.sin(a)]; }); for (const s of [-1, 1]) { const o = cast.vertex(s * x, g, 0, s, 0, 0), rim = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI; return cast.vertex(s * x, g + 0.004 + (H - g) * Math.cos(a), z * Math.sin(a), s, 0, 0); }); for (let i = 0; i < 8; i += 1) if (s > 0) cast.tri(o, rim[i] ?? o, rim[i + 1] ?? o); else cast.tri(o, rim[i + 1] ?? o, rim[i] ?? o); } } else { board(cast, [-x * 1.012, g + 0.003, -z * 1.012], [x * 1.012, H * 0.94, z * 1.012], e, 0.16); board(cast, [-x * 0.94, H * 0.93, -z * 0.92], [x * 0.94, H, z * 0.92], e, 0.16); }
  if (w.has('feet')) cast.as(gilt, () => { for (const s of [-1, 1]) for (const f of [-1, 1]) cast.ball([s * x * 0.88, H * 0.05, f * z * 0.86], [H * 0.06, H * 0.055, H * 0.06], 9, 6); });
  if (w.has('bound')) cast.as(gilt, () => { for (const s of [-0.62, 0, 0.62]) { cast.box([s * x - W * 0.02, 0, z], [s * x + W * 0.02, H * 0.94, z * 1.02 + 0.002], 'b'); cast.box([s * x - W * 0.02, H * 0.99, -z], [s * x + W * 0.02, H * 1.004, z * 0.94], 'd'); } });
  const b = new Brush(cast, flat(W * 0.92, g * 0.8, g * 0.12, z), 0.003); if (w.has('figures')) for (let i = 0; i < 6; i += 1) b.person({ ...p.skin, hex: lit(p.skin.hex, 1.2) }, { ...p.skin, hex: lit(p.skin.hex, 0.5) }, 0.1 + i * 0.16, 0.05, 0.88, told.seed + i, p.cloth); else if (!w.has('plain')) { vine(b, gilt, p.cloth ?? gilt, 0.08, 0.92, Math.max(2, Math.round(W / g)), told.seed); vine(new Brush(cast, { at: (u, v, l) => [mix(-x * 0.86, x * 0.86, u), H + l, mix(z * 0.84, -z * 0.84, v)], round: () => W / D }, 0.003), gilt, p.cloth ?? gilt, 0.1, 0.9, Math.max(1, Math.round(W / D)), told.seed + 1); }
  cast.as(gilt, () => { board(cast, [-W * 0.035, g * 0.8, z], [W * 0.035, H * 0.84, z + 0.004], 0.002, 0.4); cast.ball([0, g * 0.84, z + 0.005], [W * 0.014, W * 0.018, 0.004], 7, 4); });
  if (w.has('handle')) cast.as(gilt, () => { cast.stem([[-x * 0.3, H, 0], [-x * 0.26, H * 1.16, 0], [x * 0.26, H * 1.16, 0], [x * 0.3, H, 0]], [0.004, 0.005, 0.005, 0.004], 6); });
};

const basket: Maker = (cast, w, told) => {
  // A square one, wider at its mouth, its canes held by a dark lattice.
  if (w.has('square')) {
    const [w0, h0, d0] = dims(told, 1.2, 1.1, 0.24), W = w.number('w', w0), H = w.number('h', h0), D = w.number('d', d0), p = paintsOf(w, told, 'straw'), dye = p.cloth ?? { ...p.skin, hex: lit(p.skin.hex, 0.35) }, side = (i: number, u: number, t: number, l = 0): V3 => { const r = mix(0.33, 0.5, t) + l; return [[u * r * 2 * W, t * H, r * D], [r * W, t * H, -u * r * 2 * D], [-u * r * 2 * W, t * H, -r * D], [-r * W, t * H, u * r * 2 * D]][i] as unknown as V3; };
    for (let i = 0; i < 4; i += 1) {
      cast.as(p.skin, () => { cast.lattice(9, 3, (r, c) => side(i, Math.min(1, c / 2) - 0.5, r / 8, r % 2 === 1 ? 0.008 : 0)); cast.lattice(2, 2, (r, c) => side(i, 0.5 - Math.min(1, c), mix(0.2, 1, Math.min(1, r)), -0.02), { shade: () => 0.6 }); });
      cast.as(dye, () => { for (let c = 0; c < 6; c += 1) cast.bar([side(i, c / 5 - 0.5, 0, 0.008), side(i, c / 5 - 0.5, 1, 0.008)], [W * 0.012, W * 0.012], 4); for (const t of [0.02, 0.36, 0.7, 0.98]) cast.bar([side(i, -0.5, t, 0.012), side(i, 0.5, t, 0.012)], [W * 0.016, W * 0.016], 4); });
    }
    cast.as(p.skin, () => { cast.box([-0.44 * W, 0.7 * H, -0.44 * D], [0.44 * W, 0.86 * H, 0.44 * D], 'd'); for (let i = 0; i < 5; i += 1) cast.ball([(i % 2 ? 0.2 : -0.2) * W * (1 - 0.2 * i), 0.9 * H, (i - 2) * 0.16 * D], [0.16 * W, 0.15 * H, 0.15 * D], 9, 6); });
    return;
  }
  const [W, H, D] = dims(told, 1.15, 1.1, 0.24), p = paintsOf(w, told, 'straw'), dye = p.cloth ?? { ...p.skin, hex: lit(p.skin.hex, 0.4) }, line: (t: number) => number = w.has('tray') ? (t) => 0.3 + 0.7 * t ** 0.6 : w.has('bottle') ? (t) => (t < 0.6 ? 0.7 + 0.3 * Math.sin((t / 0.6) * Math.PI * 0.9) : 1 - 0.62 * Math.sin(((t - 0.6) / 0.4) * Math.PI * 0.5)) : (t) => 0.62 + 0.38 * Math.sin(t * Math.PI * 0.62), k = D / W, rows = 24, cols = 56, h = w.has('handle') ? H * 0.68 : H;
  cast.use(p.skin); const at = (t: number, a: number, r = 0): V3 => [(W / 2) * (line(t) + r) * Math.sin(a), h * t, (W / 2) * k * (line(t) + r) * Math.cos(a)];
  cast.lattice(rows, cols, (i, j) => at(i / (rows - 1), (j / cols) * 2 * Math.PI, 0.006 + 0.006 * Math.cos(Math.PI * i) * Math.cos((Math.PI * j) / 2)), { wrap: true, paint: (i: number, j: number) => { const t = i / (rows - 1), q = Math.abs((((j / cols) * 10 + (w.has('spiral') ? t * 2 : 0)) % 1) - 0.5) * 2; return (t > 0.3 && t < 0.72 && Math.abs(q - (1 - Math.abs((t - 0.51) / 0.21))) < 0.32) || (t > 0.86 && t < 0.93) ? dye : p.skin; }, bumps: true });
  cast.lattice(7, 30, (i, j) => at(mix(1, 0.1, Math.min(1, i / 5)), (j / 30) * 2 * Math.PI, -0.03 - (line(0.1) - 0.03) * Math.max(0, i - 5)), { wrap: true, shade: () => 0.5 }); cast.stem(Array.from({ length: 33 }, (_, i) => at(1, (i / 32) * 2 * Math.PI)), Array.from({ length: 33 }, () => W * 0.022), 6, {}, 1);
  if (w.has('handle')) cast.stem([[-W * 0.46, h * 0.96, 0], [-W * 0.42, H * 0.86, 0], [0, H, 0], [W * 0.42, H * 0.86, 0], [W * 0.46, h * 0.96, 0]], [W * 0.026, W * 0.024, W * 0.028, W * 0.024, W * 0.026], 8, { flat: 0.6 }, 4);
  if (w.has('lid')) cast.turn([[W * 0.48, h], [W * 0.5, h * 1.02, 1], [W * 0.3, h * 1.14], [W * 0.05, h * 1.2, 1], [W * 0.06, h * 1.26], [0, h * 1.28]], 30);
};

/** A boat with its oarsmen, or a ship; Egyptian and Asian models. */
const boat: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 2.6, 0.7, 0.4), p = paintsOf(w, told, 'wood'), n = 21, deck = p.cloth ?? { ...p.skin, hex: lit(p.skin.hex, 1.2) }, low = H * 0.3, up = (u: number): number => low * (0.5 + 1.1 * Math.abs(2 * u - 1) ** 3.2), wide = (u: number): number => (D / 2) * Math.max(0.03, 1 - Math.abs(2 * u - 1) ** 2.6);
  cast.use(p.skin); cast.lattice(7, n, (i, j) => { const u = Math.max(0, Math.min(1, j / (n - 1))), a = (i / 6 - 0.5) * Math.PI; return [mix(-W / 2, W / 2, u), up(u) + low * 0.6 * (1 - Math.cos(a)) - low * 0.1 * (1 - Math.abs(2 * u - 1)), wide(u) * Math.sin(a)]; }); cast.as(deck, () => { cast.grid(3, n, (i, j) => { const u = j / (n - 1); return [mix(-W / 2, W / 2, u) * 0.98, up(u) + low * 0.5, wide(u) * (1 - i) * 0.94]; }); });
  for (const s of [-1, 1]) cast.stem([[s * W * 0.48, up(1) + low * 0.4, 0], [s * W * 0.5, H * 0.62, 0], [s * W * 0.44, H * 0.78, 0]], [D * 0.07, D * 0.05, D * 0.07], 7);
  const skin = painted('#a4603c', '#6a3a24', 0.7), kilt = painted('#ece6d8', '#c8bca4', 0.9), hair = painted('#1f1916'), rows = w.has('ship') ? 0 : 5; for (let i = 0; i < rows; i += 1) for (const s of [-1, 1]) { const x = mix(-W * 0.3, W * 0.22, i / (rows - 1)), y = up(0.5) + low * 0.5, h = H * 0.42; cast.as(kilt, () => { cast.ball([x, y + h * 0.18, s * D * 0.2], [h * 0.17, h * 0.2, h * 0.17], 7, 5); }); cast.as(skin, () => { cast.stem([[x, y + h * 0.3, s * D * 0.2], [x + h * 0.03, y + h * 0.6, s * D * 0.2], [x + h * 0.04, y + h * 0.74, s * D * 0.2]], [h * 0.1, h * 0.14, h * 0.05], 7); cast.ball([x + h * 0.06, y + h * 0.86, s * D * 0.2], [h * 0.09, h * 0.11, h * 0.09], 7, 5); cast.stem([[x + h * 0.04, y + h * 0.62, s * D * 0.28], [x + h * 0.3, y + h * 0.5, s * D * 0.34]], [h * 0.04, h * 0.035], 5); }); cast.as(hair, () => { cast.ball([x + h * 0.035, y + h * 0.9, s * D * 0.2], [h * 0.1, h * 0.11, h * 0.1], 7, 5); }); cast.as(deck, () => { cast.bar([[x + h * 0.24, y + h * 0.66, s * D * 0.3], [x + h * 0.5, low * 0.2, s * D * 0.62]], [0.0035, 0.0035], 5); cast.stem([[x + h * 0.44, low * 0.7, s * D * 0.56], [x + h * 0.52, low * 0.05, s * D * 0.64]], [h * 0.05, h * 0.03], 5, { flat: 0.3 }); }); }
  cast.as(p.skin, () => { cast.bar([[0.05 * W, up(0.5) + low * 0.4, 0], [0.05 * W, H, 0]], [0.007, 0.005], 7); if (w.has('sail') || w.has('ship')) cast.as(kilt, () => { cast.lattice(5, 7, (i, j) => [0.05 * W + D * 0.2 * Math.sin((j / 6) * Math.PI), mix(H * 0.42, H * 0.96, i / 4), mix(-D * 0.7, D * 0.7, j / 6)], { lined: 1 }); }); else board(cast, [-W * 0.02, H * 0.6, -D * 0.4], [W * 0.13, H * 0.62, D * 0.4], 0.003, 0.3); });
};

/** Combs, fans, hand mirrors, spoons, knives, keys, needles, whisks, pipes: things with a handle, stood upright. */
const handled: Maker = (cast, w, told) => {
  const kind = w.one(['comb', 'fan', 'glass', 'spoon', 'knife', 'key', 'whisk', 'pipe', 'pin', 'ladle', 'scissors', 'axe'] as const, 'spoon'), [W, H, D] = dims(told, { comb: 0.8, fan: 1.7, glass: 0.52, spoon: 0.24, knife: 0.12, key: 0.34, whisk: 0.24, pipe: 2, pin: 0.12, ladle: 0.3, scissors: 0.4, axe: 0.6 }[kind], 0.12, 0.2), p = paintsOf(w, told, 'bronze'), x = W / 2, ink = { ...p.skin, hex: lit(p.skin.hex, 0.55) }, t = Math.max(0.004, Math.min(D, 0.05 * H + 0.004));
  cast.use(p.skin);
  switch (kind) {
    case 'comb': { board(cast, [-x, H * 0.42, -t / 2], [x, H * 0.84, t / 2], t * 0.3, 0.2); const n = Math.max(9, Math.min(26, Math.round(W / 0.006))); for (let i = 0; i < n; i += 1) cast.bar([[mix(-x * 0.94, x * 0.94, i / (n - 1)), 0, 0], [mix(-x * 0.94, x * 0.94, i / (n - 1)), H * 0.44, 0]], [t * 0.16, t * 0.34], 4); if (w.has('figures')) for (const s of [-1, 0, 1]) { cast.stem([[s * x * 0.6, H * 0.83, 0], [s * x * 0.6, H * 0.92, 0]], [t * 0.8, t * 0.6], 7); cast.ball([s * x * 0.6, H * 0.96, 0], [t * 0.55, H * 0.04, t * 0.55], 8, 6); } else cast.stem([[-x, H * 0.84, 0], [-x * 0.5, H * 0.93, 0], [0, H * 0.98, 0], [x * 0.5, H * 0.93, 0], [x, H * 0.84, 0]], [t * 0.4, t * 0.6, t * 0.8, t * 0.6, t * 0.4], 7, { flat: 0.6 }); for (const f of [1]) { const b = new Brush(cast, flat(W * 0.9, H * 0.36, H * 0.45, (f * t) / 2), 0.004); b.row(ink, 'zigzag', 0.12, 0.34, 7).row(ink, 'dot', 0.44, 0.58, 9).row(ink, 'zigzag', 0.68, 0.9, 7); } break; }
    case 'fan': { const n = 13, o: V3 = [0, H * 0.04, 0], R = Math.min(H * 0.95, x * 1.05); for (let i = 0; i < n; i += 1) { const a = mix(-1.25, 1.25, i / (n - 1)); cast.put([o[0], o[1], i * 0.0006], rotZ((-a * 180) / Math.PI), 1, () => { cast.bar([[0, 0, 0], [0, R * 0.62, 0]], [R * 0.012, R * 0.028], 4, { flat: 0.12 }); }); } cast.as(p.cloth ?? PAGE, () => { const m = 26; cast.lattice(3, m + 1, (i, j) => { const a = mix(-1.25, 1.25, j / m), r = R * mix(0.5, 1, i / 2); return [r * Math.sin(a), o[1] + r * Math.cos(a), 0.006 - 0.002 * Math.cos(Math.PI * j)]; }, { lined: 1 }); }); const b = new Brush(cast, { at: (u, v, l) => { const a = mix(-1.2, 1.2, u), r = R * mix(0.53, 0.97, v); return [r * Math.sin(a), o[1] + r * Math.cos(a), 0.008 + l]; }, round: () => 2.4 * 0.75 / 0.44 }, 0.002); vine(b, GOLD, GOLD, 0.8, 0.97, 9, told.seed); for (let i = 0; i < 5; i += 1) b.person(painted('#e0b890'), INK, 0.16 + i * 0.17, 0.12, 0.6, told.seed + i, gem(i + told.seed)); break; }
    case 'glass': { const r = Math.min(x, H * 0.3); cast.put([0, H - r, 0], rotX(90), 1, () => { cast.turn([[0, -t * 0.4], [r * 0.96, -t * 0.4], [r, 0], [r * 0.98, t * 0.4, 1], [r * 0.9, t * 0.34]], 30); cast.as(p.white ?? painted('#b8b094', '#8a8268', 0.16), () => { cast.turn([[r * 0.9, t * 0.32], [0, t * 0.36]], 30); }); }); cast.stem([[0, H - 2 * r + 0.004, 0], [0, H * 0.3, 0], [0, H * 0.06, 0], [0, 0, 0]], [r * 0.16, r * 0.11, r * 0.13, r * 0.2], 8, { flat: 0.6 }); scroll(cast, [-r * 0.5, H - 2 * r - 0.004, 0], [r * 0.5, H - 2 * r - 0.004, 0], r * 0.08, 0.2); if (w.has('back')) { const b = new Brush(cast, { at: (u, v, l) => [r * 0.86 * (1 - v) * Math.sin(-u * 2 * Math.PI), H - r + r * 0.86 * (1 - v) * Math.cos(u * 2 * Math.PI), t * 0.37 + l], round: (v) => 2 * Math.PI * Math.max(0.05, 1 - v) }, 0.003); vine(b, ink, ink, 0.1, 0.5, 5, told.seed); b.over().blot(ink, 0, 0.995, () => 0.3, 16); } break; }
    case 'spoon': case 'ladle': { cast.put([0, H * 0.84, 0], I3, 1, () => { cast.lattice(6, 20, (i, j) => { const k = 1 - i / 5, a = (j / 20) * 2 * Math.PI; return [x * 0.96 * k * Math.sin(a), H * 0.15 * k * Math.cos(a), -t * 1.2 * (1 - k * k)]; }, { wrap: true, flip: true }); cast.lattice(6, 20, (i, j) => { const k = 1 - i / 5, a = (j / 20) * 2 * Math.PI; return [x * mix(k, 0.96 * k, Math.max(0, 1 - i)) * Math.sin(a), H * mix(0.155, 0.15, Math.max(0, 1 - i)) * k * Math.cos(a), -t * 1.2 * (1 - k * k) - t * 0.3 * Math.min(1, i)]; }, { wrap: true }); }); cast.stem([[0, H * 0.7, 0], [0, H * 0.4, t * 0.4], [0, H * 0.08, 0], [0, 0, 0]], [t * 0.6, t * 0.4, t * 0.5, t * 0.9], 8, { flat: 0.8 }); if (w.has('figures')) { cast.ball([0, H * 0.02, 0], [t * 1.1, H * 0.03, t], 9, 6); } break; }
    case 'knife': { const g = H * 0.42; cast.as(p.cloth ?? paintOf('ivory'), () => { cast.stem([[0, 0, 0], [0, g * 0.5, 0], [0, g, 0]], [x * 0.7, x * 0.56, x * 0.5], 8, { flat: 0.5 }); }); cast.bar([[0, g, 0], [0, H * 0.7, 0], [x * 0.1, H * 0.9, 0], [x * 0.3, H, 0]], [x * 0.5, x * 0.6, x * 0.44, x * 0.05], 4, { flat: 0.16 }); break; }
    case 'key': { cast.bar([[0, H * 0.06, 0], [0, H * 0.72, 0]], [t * 0.4, t * 0.4], 8); cast.stem(Array.from({ length: 15 }, (_, i): V3 => [x * 0.8 * Math.sin((i / 14) * 2 * Math.PI), H * 0.85 - H * 0.13 * Math.cos((i / 14) * 2 * Math.PI), 0]), Array.from({ length: 15 }, () => t * 0.4), 7, {}, 1); board(cast, [0, H * 0.06, -t * 0.2], [x * 0.9, H * 0.2, t * 0.2], 0.001, 0.4); scroll(cast, [-x * 0.4, H * 0.85, 0], [x * 0.4, H * 0.85, 0], t * 0.24, 0.3); break; }
    case 'whisk': { turned(cast, [0, 0, 0], [[t * 0.5, 0], [t * 0.7, H * 0.06], [t * 0.4, H * 0.1], [t * 0.5, H * 0.3], [t * 0.8, H * 0.34], [t * 0.6, H * 0.38, 1], [0, H * 0.385]], 10); cast.as(p.cloth ?? painted('#3a2f26', '#2a211b', 0.95), () => { for (let i = 0; i < 22; i += 1) { const a = i * 2.4, r = Math.sqrt(i / 22); cast.stem([[0, H * 0.37, 0], [x * 0.5 * r * Math.sin(a), H * 0.7, x * 0.4 * r * Math.cos(a)], [x * r * Math.sin(a), H * (0.96 - 0.1 * r), x * 0.7 * r * Math.cos(a)]], [0.0035, 0.004, 0.0015], 4); } }); break; }
    case 'pipe': { cast.stem([[-x, H * 0.55, 0], [0, H * 0.5, 0], [x * 0.74, H * 0.44, 0]], [t * 0.3, t * 0.4, t * 0.6], 8); turned(cast, [x * 0.8, H * 0.2, 0], [[t * 0.5, 0], [t * 1.2, H * 0.1], [t * 1.3, H * 0.5], [t * 1.6, H * 0.78, 1], [t * 1.2, H * 0.78], [t, H * 0.5]], 14); break; }
    case 'pin': { cast.stem([[0, 0, 0], [0, H * 0.7, 0]], [t * 0.1, t * 0.28], 7); cast.ball([0, H * 0.78, 0], [x * 0.7, H * 0.07, t * 0.7], 10, 6); cast.stem([[0, H * 0.82, 0], [0, H * 0.92, 0], [0, H, 0]], [x * 0.3, x * 0.8, x * 0.1], 8, { flat: 0.4 }); break; }
    case 'scissors': for (const s of [-1, 1]) { cast.stem([[-s * x * 0.5, 0, 0], [0, H * 0.55, s * 0.001], [s * x * 0.4, H * 0.76, 0]], [t * 0.1, t * 0.6, t * 0.4], 5, { flat: 0.3 }); cast.stem(Array.from({ length: 13 }, (_, i): V3 => [s * x * 0.56 + x * 0.36 * Math.sin((i / 12) * 2 * Math.PI), H * 0.87 + H * 0.11 * Math.cos((i / 12) * 2 * Math.PI), 0]), Array.from({ length: 13 }, () => t * 0.32), 6, {}, 1); } break;
    case 'axe': { cast.as(p.cloth ?? paintOf('wood'), () => { cast.stem([[-x * 0.4, 0, 0], [-x * 0.4, H * 0.5, 0], [-x * 0.4, H, 0]], [t * 0.7, t * 0.55, t * 0.7], 8); }); cast.stem([[-x * 0.5, H * 0.82, 0], [x * 0.1, H * 0.82, 0], [x * 0.7, H * 0.82, 0], [x * 0.95, H * 0.82, 0]], [H * 0.07, H * 0.09, H * 0.16, H * 0.17], 6, { flat: 0.12 }); break; }
  }
};

/** Amulets, beads and seals: a scarab, an eye, a pillar, a plain seal with its impression, a tag. */
const amulet: Maker = (cast, w, told) => {
  const kind = w.one(['scarab', 'eye', 'djed', 'seal', 'tag', 'ankh', 'disc', 'plaquette', 'celt', 'hook', 'bi', 'cong'] as const, 'tag'), [W, H, D] = dims(told, { scarab: 0.74, eye: 1.4, djed: 0.45, seal: 1, tag: 0.62, ankh: 0.6, disc: 1, plaquette: 1, celt: 0.4, hook: 0.3, bi: 1, cong: 0.5 }[kind], 0.3, 0.06), p = paintsOf(w, told, w.has('stone') ? 'schist' : 'alabaster'), x = W / 2, z = D / 2, ink = { ...p.skin, hex: lit(p.skin.hex, 0.5) };
  cast.use(p.skin);
  switch (kind) {
    case 'scarab': { cast.ball([0, H * 0.42, 0], [x * 0.96, H * 0.42, z], 20, 12); cast.ball([0, H * 0.84, 0], [x * 0.62, H * 0.13, z * 0.8], 14, 8); const b = new Brush(cast, { at: (u, v, l) => { const a = (u - 0.5) * 2, q = Math.sqrt(Math.max(0.01, 1 - (a * 0.8) ** 2 - ((v - 0.5) * 1.7) ** 2)); return [x * 0.8 * a * 0.96, H * mix(0.06, 0.78, v), z * q * 1.02 + l]; }, round: () => W / (0.72 * H) }, 0.003); b.stroke(ink, [[0.5, 0.06], [0.5, 0.66]], 0.03).curve(ink, [[0.08, 0.6], [0.3, 0.7], [0.5, 0.68], [0.7, 0.7], [0.92, 0.6]], 0.03, 4); for (const s of [-1, 1]) for (const q of [0.2, 0.45, 0.72]) cast.stem([[s * x * 0.8, H * q, z * 0.2], [s * x * 1.0, H * (q + 0.08), 0], [s * x * 0.94, H * (q - 0.1), -z * 0.3]], [z * 0.14, z * 0.12, z * 0.06], 5); break; }
    case 'eye': { cast.stem([[-x, H * 0.6, 0], [-x * 0.4, H * 0.72, 0], [x * 0.3, H * 0.7, 0], [x, H * 0.55, 0]], [H * 0.03, H * 0.06, H * 0.06, H * 0.02], 7, { flat: 0.6 }); cast.stem([[-x, H * 0.92, 0], [0, H * 0.98, 0], [x, H * 0.8, 0]], [H * 0.04, H * 0.05, H * 0.03], 7, { flat: 0.6 }); cast.ball([-x * 0.04, H * 0.55, 0], [H * 0.15, H * 0.15, z], 12, 8); cast.stem([[-x, H * 0.55, 0], [-x * 0.3, H * 0.4, 0], [x * 0.4, H * 0.42, 0], [x, H * 0.55, 0]], [H * 0.03, H * 0.05, H * 0.05, H * 0.02], 7, { flat: 0.6 }); cast.stem([[-x * 0.1, H * 0.4, 0], [-x * 0.14, H * 0.02, 0]], [H * 0.05, H * 0.03], 6); cast.stem([[x * 0.2, H * 0.4, 0], [x * 0.5, H * 0.12, 0], [x * 0.82, H * 0.14, 0], [x * 0.74, H * 0.26, 0]], [H * 0.05, H * 0.04, H * 0.035, H * 0.03], 6); break; }
    case 'djed': turned(cast, [0, 0, 0], [[x * 0.7, 0], [x * 0.5, H * 0.1], [x * 0.42, H * 0.5, 1], ...[0, 1, 2, 3].flatMap((i): [number, number, 1][] => [[x, H * (0.54 + 0.11 * i), 1], [x, H * (0.6 + 0.11 * i), 1], [x * 0.5, H * (0.61 + 0.11 * i), 1]]), [x * 0.5, H], [0, H]], 18); break;
    case 'ankh': cast.stem([[0, 0, 0], [0, H * 0.5, 0]], [x * 0.26, x * 0.18], 8, { flat: 0.6 }); cast.stem([[-x, H * 0.52, 0], [0, H * 0.52, 0], [x, H * 0.52, 0]], [x * 0.24, x * 0.15, x * 0.24], 8, { flat: 0.6 }); cast.stem(Array.from({ length: 15 }, (_, i): V3 => [x * 0.5 * Math.sin((i / 14) * 2 * Math.PI) * (0.8 + 0.2 * Math.cos((i / 14) * Math.PI)), H * 0.76 - H * 0.22 * Math.cos((i / 14) * 2 * Math.PI), 0]), Array.from({ length: 15 }, () => x * 0.17), 7, { flat: 0.6 }, 1); break;
    // A lens of agate, a bull cut into its face.
    case 'seal': cast.put([0, H / 2, 0], rotX(90), 1, () => { const r = Math.min(x, H / 2), at = (q: number): number => z * Math.sqrt(Math.max(0, 1 - q * q)); cast.turn([[0, -z], ...[0.35, 0.65, 0.88].map((q) => [r * q, -at(q)] as const), [r, 0, 1], ...[0.88, 0.65, 0.35].map((q) => [r * q, at(q)] as const), [0, z]], 34); const b = new Brush(cast, { at: (u, v, l) => { const a = (u - 0.5) * 1.8, c = (0.5 - v) * 1.8, q = Math.hypot(a, c); return [r * a, at(Math.min(0.98, q)) + l, r * c]; }, round: () => 1 }, 0.0006); b.blot(ink, 0.5, 0.52, (a) => 0.13 * (1 + 0.75 * Math.sin(a) ** 2), 16).blot(ink, 0.76, 0.66, () => 0.075, 10).stroke(ink, [[0.62, 0.58], [0.76, 0.66]], [0.13, 0.08]).curve(ink, [[0.76, 0.72], [0.82, 0.84], [0.72, 0.9]], 0.022, 4).curve(ink, [[0.28, 0.58], [0.18, 0.5], [0.16, 0.32]], 0.018, 4); for (const [u, d] of [[0.34, -0.05], [0.42, 0.03], [0.58, 0], [0.66, 0.08]] as const) b.stroke(ink, [[u, 0.46], [u + d * 0.4, 0.3], [u + d, 0.16]], [0.05, 0.024, 0.02]); for (const s of [0, 1]) b.stroke(ink, [[0.22 + 0.5 * s, 0.1], [0.32 + 0.5 * s, 0.1]], 0.014); }); break;
    case 'bi': case 'disc': cast.put([0, H / 2, 0], rotX(90), 1, () => { const r = Math.min(x, H / 2), hole = kind === 'bi' ? 0.24 : 0.06; cast.turn([[r * hole, -z * 0.4], [r * 0.98, -z * 0.4, 1], [r, 0], [r * 0.98, z * 0.4, 1], [r * hole, z * 0.4, 1], [r * hole, -z * 0.4]], 36); const b = new Brush(cast, { at: (u, v, l) => { const a = u * 2 * Math.PI, q = r * mix(0.94, hole + 0.08, v); return [q * Math.sin(a), z * 0.4 + l, q * Math.cos(a)]; }, round: (v) => (2 * Math.PI * mix(0.94, hole + 0.08, v)) / 0.7 }, 0.003); for (let k = 0; k < 4; k += 1) for (let i = 0; i < 26 - 5 * k; i += 1) b.blot(ink, (i + 0.5 * (k % 2)) / (26 - 5 * k), 0.16 + k * 0.22, () => 0.045, 6); }); break;
    case 'cong': cast.stem([[0, 0, 0], [0, H, 0]], [x * 0.7, x * 0.7], 20); { const n = Math.max(2, Math.round(H / W / 0.36)); for (let i = 0; i < n; i += 1) for (const a of [0, 90, 180, 270]) cast.put([0, 0, 0], rotY(a), 1, () => { const y0 = mix(H * 0.05, H * 0.95, i / n) + H * 0.008, y1 = mix(H * 0.05, H * 0.95, (i + 1) / n) - H * 0.008; board(cast, [x * 0.4, y0, x * 0.4], [x * 0.98, y1, x * 0.98], x * 0.03, 0.2); }); } break;
    case 'celt': cast.stem([[0, 0, 0], [0, H * 0.3, 0], [0, H * 0.75, 0], [0, H * 0.96, 0]], [x, x * 0.92, x * 0.66, x * 0.44], 14, { flat: z / x }, 4); break;
    case 'hook': cast.stem([[0, H * 0.02, 0], [0, H * 0.3, z * 0.6], [0, H * 0.7, z * 0.5], [0, H * 0.94, 0], [0, H * 0.99, z * 1.2], [0, H * 0.9, z * 1.5]], [x * 0.7, x, x * 0.6, x * 0.34, x * 0.5, x * 0.24], 10, { flat: 0.6 }, 4); break;
    case 'tag': case 'plaquette': { board(cast, [-x, 0, -z * 0.6], [x, H, z * 0.4], Math.min(W, H, D) * 0.12, 0.2); const b = new Brush(cast, flat(W * 0.88, H * 0.88, H * 0.06, z * 0.4), 0.003); b.stroke(ink, [[0.02, 0.02], [0.98, 0.02], [0.98, 0.98], [0.02, 0.98], [0.02, 0.02]], 0.03); if (told.seed % 3 === 0) vine(b, ink, ink, 0.12, 0.88, Math.max(1, Math.round(W / H)), told.seed); else { const n = Math.max(1, Math.round((W / H) * 2)); for (let i = 0; i < n; i += 1) b.person(ink, p.skin, (i + 0.5) / n, 0.08, 0.82, told.seed + i, ink); } break; }
  }
};

/** A linen mark is a small square of cloth with a stamped sign; a papyrus a wide sheet; an ostracon a sherd with writing. */
const sheet: Maker = (cast, w, told) => {
  const kind = w.one(['ostracon', 'papyrus', 'linen'] as const, 'linen'), [W, H, D] = dims(told, { ostracon: 0.95, papyrus: 1.6, linen: 1.1 }[kind], 0.12, 0.2), p = kind === 'linen' ? { skin: LINEN } : paintsOf(w, told, kind === 'ostracon' ? 'limestone' : 'straw');
  const n = 26, edge = (i: number): V2 => { const a = (i / n) * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a), sq = 1 / Math.max(Math.abs(s), Math.abs(c)), k = kind === 'ostracon' ? 0.86 + 0.12 * noise(i * 1.7, told.seed) : mix(1, sq, 0.96) * (0.97 + 0.03 * noise(i * 5, told.seed)); return [Math.max(-1, Math.min(1, s * k)), Math.max(-1, Math.min(1, c * k))]; }, t = kind === 'ostracon' ? Math.min(D * 0.5, 0.03) : 0.003;
  cast.use(p.skin); cast.put([0, 0, 0], rotX(-10), 1, () => { const o = cast.vertex(0, H / 2, t, 0, 0, 1), f = Array.from({ length: n }, (_, i) => { const [a, b] = edge(i); return cast.vertex((a * W) / 2, H / 2 + (b * H) / 2, t * 0.86, a * 0.2, b * 0.2, 1); }), back = Array.from({ length: n }, (_, i) => { const [a, b] = edge(i); return cast.vertex((a * W) / 2, H / 2 + (b * H) / 2, 0, a, b, -0.2); }), c = cast.vertex(0, H / 2, 0, 0, 0, -1); for (let i = 0; i < n; i += 1) { const j = (i + 1) % n; cast.tri(o, f[j] ?? o, f[i] ?? o); cast.quad(f[i] ?? o, f[j] ?? o, back[j] ?? o, back[i] ?? o); cast.tri(c, back[i] ?? c, back[j] ?? c); }
    const b = new Brush(cast, flat(W * 0.72, H * 0.7, H * 0.15, t), 0.002); if (kind === 'linen') { b.stroke(INK, [[0.3, 0.3], [0.3, 0.8], [0.62, 0.8]], 0.05).stroke(INK, [[0.42, 0.62], [0.7, 0.55]], 0.045).curve(INK, [[0.42, 0.3], [0.56, 0.44], [0.74, 0.3]], 0.045, 4); } else if (w.has('drawing') && kind === 'ostracon') { b.person(painted('#a3533a'), INK, 0.4, 0.04, 0.88, [1, 2, 3, 7][told.seed % 4] ?? 2, painted('#e6dcc4')); } else { if (kind === 'papyrus') { b.person(painted('#a3533a'), INK, 0.12, 0.08, 0.76, 2, painted('#e6dcc4')).person(painted('#a3533a'), INK, 0.26, 0.08, 0.76, 1, painted('#4f7a68')); } const u0 = kind === 'papyrus' ? 0.4 : 0.04; for (let i = 0; i < 8; i += 1) for (let k = 0; k < (kind === 'papyrus' ? 22 : 13); k += 1) { const u = mix(u0, 0.97, k / (kind === 'papyrus' ? 22 : 13)), v = 0.94 - i * 0.12; b.curve(INK, [[u, v], [u + 0.012, v - 0.05 * noise(i, k)], [u + 0.024, v + 0.02 * noise(k, i)]], 0.02, 2); } } });
};

/** A game board or a chess set; coins; a puppet; tools in a row. */
const game: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, w.has('set') ? 5 : 3, w.has('set') ? 5 : 2.4, 0.09), p = paintsOf(w, told, 'wood'), a = p.cloth ?? paintOf('ivory'), b = p.gilt ?? painted('#7a2f28', '#4a1c18', 0.5), t = H * (w.has('set') ? 0.24 : 0.7), n = 8, z = D / 2, x = W / 2;
  cast.use(p.skin); board(cast, [-x, 0, -z], [x, t, z], 0.004, 0.2); for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) cast.as((i + j) % 2 ? a : p.skin, () => { cast.box([mix(-x * 0.88, x * 0.88, j / n), t, mix(-z * 0.88, z * 0.88, i / n)], [mix(-x * 0.88, x * 0.88, (j + 1) / n), t + 0.0008, mix(-z * 0.88, z * 0.88, (i + 1) / n)], 'blrfd'); });
  for (const [row, paint] of [[0, a], [1, a], [6, b], [7, b]] as const) for (let j = 0; j < n; j += w.has('set') ? 1 : 2) cast.as(paint, () => { const h = (H - t) * (row === 1 || row === 6 ? 0.55 : 0.8 + 0.2 * Math.sin(j * 2.1)), r = (x * 0.62) / n; cast.put([mix(-x * 0.88, x * 0.88, (j + 0.5) / n), t, mix(-z * 0.88, z * 0.88, (row + 0.5) / n)], I3, 1, () => { cast.turn([[r, 0], [r * 0.9, h * 0.1, 1], [r * 0.42, h * 0.26], [r * 0.36, h * 0.62], [r * 0.7, h * 0.7, 1], [r * 0.3, h * 0.76], [r * 0.52, h * 0.88], [0, h]], 9); }); });
};

export const SMALL: Readonly<Record<string, Maker>> = { jewel, book, casket: box, basketry: basket, boat, handled, amulet, sheet, game, sauceboat, 'sugar-tongs': sugarTongs };
