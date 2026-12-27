/**
 * Eleven carved and laid works that no other maker comes near: a Sawos board of openwork scrolls, the stela on which Horus stands on crocodiles, a tympanum with a
 * rider under a band of scrolls, the mosaic floor with four octagons, the small turned pieces of an Egyptian game, a weed vase, a silver epergne, a Maori
 * house post, a clock with an organ in it, the head of a Bakor monolith, a stone pestle that ends in a bird. Drawn after The Met's own pictures of them (docs/research/interior-images.md #220). Metres. Worker-safe.
 */
import { I3, mix, noise, rotX, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat } from './brush.js';
import { dial } from './cases.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, rounded, turned } from './joint.js';
import { lit, painted } from './palette.js';
import { dims } from './seats.js';
import { inner, paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, toned = (p: Paint, k: number): Paint => ({ ...p, hex: lit(p.hex, k) });

/** Half the board's width from its foot to its crown. */
const girth = (v: number): number => (0.43 + 0.07 * Math.sin(Math.PI * Math.min(1, v / 0.62) ** 0.8) - 0.13 * Math.max(0, (v - 0.45) / 0.55) ** 1.5) * Math.min(1, 0.72 + 0.28 * Math.sqrt(Math.min(1, v / 0.05))) * Math.min(1, 0.6 + 0.4 * Math.sqrt(Math.min(1, (1 - v) / 0.05)));
const malu: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.32, 0.087, 1.9), p = paintsOf(w, told, 'wood'), z = -D * 0.12, r = 0.016 * H, line = (pts: readonly V3[], k: number, sides = 5): void => { cast.bar(pts, pts.map(() => k), sides, { flat: 0.62 }); };
  const at = (u: number, v: number, lift = 0): V3 => [u * W, r + v * (H - 2 * r) * 0.97, z + lift * D];
  cast.use(p.skin);
  for (const s of [-1, 1]) line(Array.from({ length: 17 }, (_, i) => at(s * (girth(i / 16) - 0.03), i / 16)), r * 1.05, 6);
  line([at(-0.27, 0.004), at(0.27, 0.004)], r); line([at(-0.2, 0.996), at(0.2, 0.996)], r);
  // The face: a plate with a spiral round each eye, the nose a ridge that runs down to a beak.
  for (const s of [-1, 1]) cast.grid(5, 7, (i, j) => { const v = mix(0.735, 0.985, i / 4), u = j / 6; return at(s * mix(0, girth(v) - 0.03, u), v - 0.05 * Math.sin(Math.PI * u) * (1 - i / 4), 0.1 + 0.12 * Math.sin(Math.PI * u)); }, { flip: s < 0 });
  for (const s of [-1, 1]) { const mid: V2 = [s * 0.18, 0.86]; line(Array.from({ length: 19 }, (_, i) => { const a = i * 0.62, k = 0.14 * (1 - i / 21); return at(mid[0] + s * k * Math.cos(a), mid[1] + k * (W / H) * 1.25 * Math.sin(a), 0.26); }), r * 0.42, 4); line(Array.from({ length: 9 }, (_, i) => at(s * mix(0.03, girth(0.75) - 0.05, i / 8), 0.735 - 0.045 * Math.sin((Math.PI * i) / 8), 0.14)), r * 0.7); }
  cast.bar([at(0, 0.56, 0.2), at(0, 0.66, 0.55), at(0, 0.84, 0.66), at(0, 0.985, 0.62), at(0, 1.02, 0.2)], [r * 0.5, r * 0.9, r * 1.1, r * 1.5, r * 0.7], 6);
  // Two hornbills' heads, the great double spiral, a small head at the foot.
  for (const s of [-1, 1]) { cast.ball(at(s * 0.2, 0.665, 0.3), [0.05 * W, 0.022 * H, 0.2 * D], 9, 6); cast.bar([at(s * 0.2, 0.655, 0.42), at(s * 0.2, 0.61, 0.62), at(s * 0.2, 0.575, 0.36)], [r * 0.7, r * 0.6, r * 0.2], 5); }
  line(Array.from({ length: 33 }, (_, i) => { const t = i / 16 - 1, a = 4.1 * (1 - Math.abs(t)), k = 0.03 + 0.17 * (1 - Math.abs(t)) ** 0.8 * Math.abs(t) ** 0.35, s = Math.sign(t) || 1; return at(s * k * Math.cos(a + 0.6), 0.41 + (s * k * Math.sin(a + 0.6) * W * 1.5 + t * 0.07 * H) / H, 0.12); }), r * 0.95);
  cast.ball(at(0, 0.075, 0.35), [0.055 * W, 0.03 * H, 0.26 * D], 9, 6); cast.bar([at(0, 0.09, 0.5), at(0, 0.03, 0.6), at(0, 0.0, 0.2)], [r * 0.7, r * 0.7, r * 0.3], 5);
  // Openwork: hooked scrolls in rows, each caught by the next, and bars like teeth at the foot.
  const rows = 10; for (let i = 0; i < rows; i += 1) { const v = mix(0.15, 0.7, i / (rows - 1)), wide = girth(v) - 0.05, n = 5; for (let j = 0; j < n; j += 1) { const u = mix(-wide, wide, (j + 0.5) / n), s = (i + j) % 2 ? 1 : -1, k = (wide / n) * 1.12, turn = noise(told.seed, i, j) * 0.8 - 0.4; if (Math.hypot(u, (v - 0.41) * 2.4) < 0.17 || (v > 0.55 && Math.abs(u) < 0.05)) continue; line(Array.from({ length: 9 }, (_, q) => { const a = turn + s * (q * 0.72 - 1.2), c = k * (1.12 - 0.085 * q); return at(u + c * Math.cos(a), v + (c * Math.sin(a) * W) / H, 0.05 * (j % 2)); }), r * 0.5, 4); } }
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i += 1) { const u = s * mix(0.1, 0.34, i / 4); line([at(u, 0.008), at(u * 1.03, 0.1 + 0.012 * Math.sin((Math.PI * i) / 4))], r * 0.42, 4); } line(Array.from({ length: 7 }, (_, i) => at(s * mix(0.05, 0.42, i / 6), 0.1 + 0.02 * Math.sin((Math.PI * i) / 6), 0.05)), r * 0.6); }
};

/** Rows of signs cut in a stone: strokes, birds, eyes, reeds, water. */
function signs(b: Brush, paint: Paint, rows: number, cols: number, seed: number): void {
  const tall = 1 / rows, wide = 1 / cols;
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) {
    const u = (j + 0.5) * wide, v = 1 - (i + 0.5) * tall, a = 0.3 * wide, h = 0.32 * tall, kind = Math.floor(noise(seed, i * 31 + j, 3) * 6);
    if (kind === 0) b.stroke(paint, [[u - a * 0.4, v - h], [u - a * 0.4, v + h]], 0.16 * wide).stroke(paint, [[u + a * 0.6, v - h], [u + a * 0.6, v + h * 0.4]], 0.16 * wide);
    else if (kind === 1) b.stroke(paint, [[u - a, v + h * 0.5], [u + a, v + h * 0.5]], 0.16 * tall).stroke(paint, [[u - a, v - h * 0.4], [u + a, v - h * 0.4]], 0.16 * tall);
    else if (kind === 2) b.stroke(paint, [[u - a, v + h * 0.8], [u - a * 0.2, v + h * 0.2], [u + a, v - h * 0.5]], [0.14 * wide, 0.34 * wide, 0.1 * wide]).stroke(paint, [[u, v], [u, v - h]], 0.1 * wide);
    else if (kind === 3) b.blot(paint, u, v, () => 0.3 * tall, 6);
    else if (kind === 4) b.stroke(paint, [[u, v - h], [u + a * 0.2, v + h]], [0.3 * wide, 0.1 * wide]);
    else b.stroke(paint, [[u - a, v - h * 0.3], [u - a * 0.3, v + h * 0.3], [u + a * 0.3, v - h * 0.3], [u + a, v + h * 0.3]], 0.13 * wide);
  }
}

const cippus: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.4, 0.17, 0.84), p = paintsOf(w, told, 'dark stone'), foot = 0.2 * H, half = 0.4 * W, z = 0.2 * D, cut = toned(p.skin, 1.9), top = H - half * 0.86, k = 0.21 * H;
  cast.use(p.skin); board(cast, [-W / 2, 0, -D / 2], [W / 2, foot, D / 2], 0.006, 0.12);
  // The slab, its head round.
  const n = 14, edge: V2[] = [[-half, foot], [-half, top], ...Array.from({ length: n - 1 }, (_, i): V2 => { const a = (Math.PI * (i + 1)) / n; return [-half * Math.cos(a), top + half * 0.86 * Math.sin(a)]; }), [half, top], [half, foot]], back = -0.32 * D;
  for (const f of [z, back]) { const s = f > 0 ? 1 : -1, c = cast.vertex(0, (foot + top) / 2, f, 0, 0, s), ring = edge.map(([x, y]) => cast.vertex(x, y, f, 0, 0, s)); ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length] ?? a; if (s > 0) cast.tri(c, b, a); else cast.tri(c, a, b); }); }
  cast.grid(2, edge.length, (i, j) => { const [x, y] = edge[Math.min(edge.length - 1, Math.floor(j))] ?? [0, 0], next = edge[Math.min(edge.length - 1, Math.floor(j) + 1)] ?? [x, y], t = j - Math.floor(j); return [mix(x, next[0], t), mix(y, next[1], t), mix(z, back, i)]; });
  // The panel with Horus on the crocodiles between two standards, under a ledge and over one.
  const y0 = 0.6 * H; cast.as(toned(p.skin, 1.3), () => { cast.box([-half * 0.9, y0, z], [half * 0.9, y0 + k, z + 0.004], 'b'); });
  for (const y of [y0 - 0.014 * H, y0 + k]) cast.box([-half * 0.98, y, z], [half * 0.98, y + 0.014 * H, z + 0.1 * D], 'b'); for (const s of [-1, 1]) cast.box([s * half * 0.94 - 0.012 * W, y0, z], [s * half * 0.94 + 0.012 * W, y0 + k, z + 0.08 * D], 'b');
  cast.as(toned(p.skin, 1.5), () => {
    cast.put([0, y0 + 0.16 * k, z + 0.09 * D], I3, [k * 0.72 / 1.7, k * 0.72 / 1.7, (0.16 * D) / 0.4], () => { inner(cast, 'stand r:down l:down nude child @egypt ~smooth ^polos _none', { ...told, fine: Math.min(told.fine ?? 1, 0.5) }); });
    for (const s of [-1, 1]) { cast.stem([[s * 0.44 * half, y0 + 0.12 * k, z + 0.04 * D], [s * 0.1 * half, y0 + 0.1 * k, z + 0.08 * D], [-s * 0.4 * half, y0 + 0.05 * k, z + 0.05 * D]], [0.012 * W, 0.024 * W, 0.006 * W], 6, { flat: 0.6 }); cast.bar([[s * 0.5 * half, y0 + 0.1 * k, z + 0.03 * D], [s * 0.5 * half, y0 + 0.9 * k, z + 0.03 * D]], [0.012 * W, 0.012 * W], 5); cast.ball([s * 0.5 * half, y0 + 0.9 * k, z + 0.03 * D], [0.03 * W, 0.02 * H, 0.04 * D], 7, 5); cast.stem([[s * 0.72 * half, y0 + 0.08 * k, z + 0.03 * D], [s * 0.8 * half, y0 + 0.3 * k, z + 0.04 * D], [s * 0.68 * half, y0 + 0.5 * k, z + 0.04 * D], [s * 0.78 * half, y0 + 0.72 * k, z + 0.04 * D], [s * 0.7 * half, y0 + 0.88 * k, z + 0.05 * D]], [0.008 * W, 0.014 * W, 0.014 * W, 0.013 * W, 0.02 * W], 5); }
  });
  signs(new Brush(cast, flat(half * 1.72, 0.34 * H, 0.235 * H, z), 0.0012), cut, 11, 15, told.seed); signs(new Brush(cast, flat(half * 1.5, top + 0.01 * H - (y0 + k + 0.02 * H), y0 + k + 0.024 * H, z), 0.0012), cut, 2, 12, told.seed + 5); signs(new Brush(cast, flat(W * 0.94, foot * 0.84, foot * 0.08, D / 2), 0.0012), cut, 4, 17, told.seed + 9);
  signs(new Brush(cast, flat(half * 1.0, half * 0.44, top + half * 0.06, z), 0.0012), cut, 2, 7, told.seed + 11);
};

/**
 * Kubachi, 449510 (interior-images.md #220). The horse looks left, one forefoot raised among the stems. The seated figure's boot,
 * the reins and the swept hem cross the horse in higher relief. Positions and depths estimated in centimetres on the stone face.
 */
function horseAndRider(cast: Cast, stone: Paint): void {
  // A convex ridge returns to the field at both sides and both ends. Each point gives x, height and half breadth.
  const cut = (depth: number, ...line: V3[]): void => {
    if (line.some((p) => p[2] > 0.52)) line = rounded(line, 1);
    const ribs = line.map(([x, y, r], i) => {
      const a: V3 = line[i - 1] ?? [x, y, r], b: V3 = line[i + 1] ?? [x, y, r];
      const dx = b[0] - a[0], dy = b[1] - a[1], k = r / Math.hypot(dx, dy);
      return { x, y, u: dy * k, v: -dx * k, z: depth };
    });
    const first = ribs[0], last = ribs[ribs.length - 1];
    if (!first || !last) return;
    const end = ({ x, y, u, v }: (typeof ribs)[number], s: number) => ({ x: x - s * v * 0.65, y: y + s * u * 0.65, u: 0.45 * u, v: 0.45 * v, z: 0 });
    ribs.unshift(end(first, -1));
    ribs.push(end(last, 1));
    const across = line.some((p) => p[2] > 4) ? 10 : line.some((p) => p[2] > 1) ? 6 : 4;
    cast.lattice(ribs.length, across + 1, (i, j) => {
      const r = Math.floor(i), a = ribs[r] ?? last, b = ribs[r + 1] ?? a, t = i - r, angle = Math.PI * (j / across - 0.5), s = Math.sin(angle);
      return [mix(a.x, b.x, t) + s * mix(a.u, b.u, t), mix(a.y, b.y, t) + s * mix(a.v, b.v, t), mix(a.z, b.z, t) * Math.cos(angle) - 0.06];
    });
  };

  // The two leaves that curl back from the foot of the field.
  cast.as(toned(stone, 0.94), () => {
    for (const s of [-1, 1]) {
      cut(1.23, [s * 35, 8.9, 1.25], [s * 37.2, 13, 1.35], [s * 36.6, 18, 1.48], [s * 33.8, 21, 1.4], [s * 29, 21.5, 1.2], [s * 26, 19, 1.1], [s * 25.2, 15, 1], [s * 27, 12.9, 0.65]);
      cut(1.38, [s * 26, 13.4, 0.65], [s * 30, 13.6, 2.15], [s * 33.1, 15.4, 1.4], [s * 33.8, 17.7, 0.28]);
      cut(1.57, [s * 26, 15, 0.38], [s * 28.7, 17, 1.18], [s * 29.6, 19.3, 0.24]);
      cut(1.2, [s * 35, 20, 0.59], [s * 34.8, 24.6, 1.46], [s * 32.7, 27.6, 1.1], [s * 33, 30.5, 0.26]);
      cut(1.09, [s * 23.9, 10, 0.25], [s * 24.2, 14, 1.15], [s * 26.6, 19.2, 0.66]);
      cut(1.43, [s * 36.4, 12.7, 0.43], [s * 32.6, 10.1, 1.58], [s * 29, 10, 0.95], [s * 27.5, 11.1, 0.25]);
      cut(1.39, [s * 35, 21, 0.42], [s * 31.5, 24.2, 1.15], [s * 28.6, 24.1, 0.19]);
    }
  });

  // Far legs and tail, then breast, belly and hindquarters. The planted hooves meet the plinth at 7.3 cm.
  cut(1.32, [-16, 23.5, 2.6], [-20.4, 20.4, 1.81], [-22, 18.6, 1.21], [-20.3, 16.6, 0.9], [-18.4, 14.9, 0.81]);
  cut(1.56, [-18.4, 15, 0.92], [-18.1, 13.5, 1.15], [-19.3, 12.4, 0.56]);
  cut(1.38, [15, 23.8, 2.7], [19, 18, 1.5], [18.7, 15.8, 1.2], [15.7, 12, 0.96], [16.6, 10, 1.1]);
  cut(1.47, [14.9, 9.4, 0.55], [16, 9.55, 1.09], [17.2, 9.8, 0.89]);
  cut(1.67, [16, 30.5, 1.35], [21.5, 30.2, 1.76], [24.2, 27.6, 1.87], [24.7, 23.4, 1.7], [22.7, 20.4, 1.23], [21.6, 17.9, 0.3]);
  cut(1.98, [20, 30.8, 0.37], [24, 30, 0.76], [26, 27.4, 0.72], [27.6, 22.2, 0.25]);
  cut(2.44, [-20.6, 26.9, 2.6], [-18.4, 26.8, 5.3], [-14, 26.7, 6.3], [-6, 25.8, 6.3], [1, 25.3, 6.55], [9, 25.5, 5.9], [15, 26.2, 6.18], [18.3, 26.6, 4.47], [20, 26.7, 2.25]);
  cut(2.65, [-17.4, 26, 3.23], [-15, 21, 2.45], [-11.5, 17.9, 1.45], [-11.4, 15.7, 1.04], [-12.5, 10.1, 0.86], [-12.5, 8.95, 1.02]);
  cut(2.73, [-14.15, 8.09, 0.96], [-12.35, 8.55, 1.4]);
  cut(2.61, [14.8, 26.1, 4.4], [12.8, 20.7, 3], [13.6, 17.8, 1.53], [14.1, 15.7, 1.14], [12.1, 10.1, 0.94], [12.3, 8.8, 1.1]);
  cut(2.73, [10.25, 8.1, 1], [12.4, 8.6, 1.43]);

  // The swept neck and mane, ears, brow, long muzzle, noseband and cheek strap.
  cut(2.61, [-15.1, 25.4, 4.4], [-17, 31, 5.75], [-19.8, 36, 4.92], [-22, 39.8, 3.65], [-24, 41, 1.7]);
  cut(2.27, [-21.5, 42, 0.6], [-18.7, 41, 1.12], [-16.2, 38.6, 1.36], [-14, 35.1, 1.1], [-10.6, 31, 0.36]);
  cut(2.31, [-22, 40.2, 1.17], [-20.8, 43.4, 0.86], [-20, 44.9, 0.23]);
  cut(2.59, [-24.2, 40.6, 1.38], [-25.3, 43.6, 0.87], [-26.9, 43.75, 0.29]);
  cut(2.84, [-22.9, 39.3, 3.1], [-24.5, 37.8, 3.46], [-27.4, 34.8, 2.39], [-30.3, 32.1, 2.04], [-31.2, 31.2, 1.18]);
  cut(2.76, [-22.5, 40.8, 0.22], [-20.2, 39.25, 0.72], [-19.2, 37.35, 0.28]);
  cut(2.76, [-20.4, 40.02, 0.19], [-18.4, 38.7, 0.74], [-17.5, 36.7, 0.26]);
  cut(2.83, [-27.8, 32, 1.2], [-29.2, 30.47, 1.49], [-30.63, 30.05, 0.55]);
  cut(3, [-29, 34.8, 0.3], [-26.1, 32.1, 0.46]);
  cut(3, [-27, 33, 0.38], [-23, 36.8, 0.39], [-22.5, 41.3, 0.35]);
  cast.as(toned(stone, 0.6), () => {
    cut(3.07, [-26.63, 37.47, 0.36], [-25.63, 37.86, 0.82], [-24.6, 37.95, 0.26]);
    cut(3.04, [-31, 32, 0.38], [-30.35, 32.54, 0.52]);
  });

  // Saddle cloth, chest strap and reins meeting the outstretched hand.
  cut(2.92, [-7.5, 30.5, 1.4], [-3.6, 28.6, 4.2], [4, 28.2, 5.4], [10, 28.9, 4.35], [12.2, 31, 1.13]);
  cut(2.77, [-9.1, 29.6, 0.55], [-9.1, 23.7, 0.87], [-8.7, 20.48, 0.5]);
  cut(3.07, [-4.4, 25.1, 0.67], [1, 23.4, 0.94], [7.2, 23.85, 0.78], [10.6, 26.42, 0.52]);
  cut(3.15, [7.9, 25, 0.39], [11.9, 26.4, 0.57], [15.25, 29, 0.28]);
  cut(3.08, [-17.6, 25, 0.62], [-13, 26.3, 0.85], [-9, 30, 0.45]);
  cut(3.19, [-28.1, 32.2, 0.33], [-22.7, 31.8, 0.45], [-17.3, 32.3, 0.45], [-10.4, 34.7, 0.4]);
  cut(3.12, [-28.1, 32.9, 0.26], [-22.8, 33.1, 0.3], [-16.5, 34.6, 0.34], [-10.9, 35, 0.33]);

  // Long coat and cloud collar. A bent knee, boot and stirrup sit proud of the horse's flank.
  cut(3.5, [-5.5, 29.1, 2.3], [0.5, 29.3, 4.92], [6.6, 30, 4.4], [10.4, 31.85, 2.2], [14, 34.6, 0.35]);
  cut(3.84, [1.5, 29.1, 4.04], [0, 34, 4.65], [0, 38.7, 4.9], [-0.55, 42.3, 3.87], [-1.42, 44.03, 2.3]);
  cut(4.03, [-4.7, 41.3, 0.48], [-2.8, 40, 1.11], [-0.8, 40.5, 0.92], [1.15, 39.6, 1.05], [3.4, 41, 0.51]);
  cut(4.05, [-2.3, 30.1, 0.5], [1.8, 28.4, 0.77], [6.8, 28.6, 0.72], [10, 30.2, 0.25]);
  cut(3.89, [2.6, 33.9, 0.21], [6.8, 32.4, 1.12], [10.9, 33, 0.52], [12.68, 34.5, 0.22]);
  cut(3.92, [2.8, 31.52, 0.34], [6.46, 30.54, 0.53], [9.64, 31.45, 0.14]);
  cut(4.08, [-4.2, 33.4, 0.25], [0.6, 32.4, 0.55], [4.5, 32.8, 0.33]);
  cut(3.77, [-3.9, 30.1, 0.46], [-6, 23, 0.45], [-6.2, 17, 0.47]);
  cut(4.34, [0.5, 29.25, 2.7], [-3.7, 27.88, 2.44], [-7.34, 25.84, 1.96], [-7.5, 22.48, 1.71], [-5.8, 19.93, 1.4], [-5.45, 17.1, 1.18]);
  cut(4.43, [-8.54, 22.1, 0.26], [-6.5, 21.51, 0.47], [-5.04, 21.64, 0.31]);
  cut(4.49, [-5.3, 16.95, 1.15], [-7.7, 16.85, 1.1], [-9.36, 17.6, 0.38]);
  cut(4.58, [-7.96, 18.1, 0.35], [-8, 15.5, 0.4], [-5.65, 15.2, 0.41], [-5, 17.3, 0.32]);
  cut(4.21, [0.9, 40.6, 2.04], [-1.9, 37, 1.98], [-5.2, 35.4, 1.68], [-9.3, 35.3, 1.14]);
  cut(4.47, [-8.15, 36.32, 0.28], [-8.23, 35.04, 0.42], [-7.61, 34.41, 0.22]);
  cut(4.4, [-9.12, 35.31, 0.94], [-10.54, 35.39, 1.34], [-11.88, 35.15, 0.86]);

  // Low cap and worn profile.
  cut(3.78, [-1.17, 42.43, 1.9], [-2.49, 44.7, 2.96], [-2.84, 46.7, 3.46], [-2.36, 48.85, 2.8]);
  cut(3.92, [-4.7, 47.84, 0.79], [-5.06, 46.99, 1.0], [-5.97, 46.22, 0.43]);
  cut(3.83, [-4.39, 45.96, 1.43], [-4.25, 44.39, 1.41], [-3.29, 43.5, 1.28]);
  cut(4.07, [-1.03, 47.61, 0.34], [-0.52, 46.64, 0.56], [-0.7, 45.56, 0.37]);
  cut(3.91, [-5.14, 49.38, 1.07], [-2.6, 50.28, 2.29], [-0.46, 49.68, 1.9], [1.11, 47.56, 0.8]);
  cut(4.19, [-5.46, 48.7, 0.33], [-2.1, 49.05, 0.45], [0.48, 48.27, 0.32]);
  cast.as(toned(stone, 0.68), () => {
    cut(4.25, [-4.53, 47.67, 0.26], [-3.72, 47.84, 0.49], [-3.12, 47.72, 0.15]);
    cut(4.17, [-5.24, 45.24, 0.19], [-4.25, 45.34, 0.18]);
  });
}

const tympanum: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.77, 0.14, 0.73), p = paintsOf(w, told, 'limestone'), z = D / 2, low = toned(p.skin, 1), high = toned(p.skin, 1.14), n = 30, y0 = 0.16 * H, bend = (k: number, a: number): V2 => [-(W / 2) * k * Math.cos(a), y0 + (H - y0) * k * Math.sin(a)];
  cast.use(p.skin);
  // The field lies back under the arch, whose two feet stand lower.
  cast.as(low, () => { const c = cast.vertex(0, y0 * 0.6, 0, 0, 0, 1), rim = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = bend(0.76, (i / n) * Math.PI); return cast.vertex(x, i === 0 || i === n ? y0 * 0.6 : y, 0, 0, 0, 1); }); for (let i = 0; i < n; i += 1) cast.tri(c, rim[i + 1] ?? c, rim[i] ?? c); });
  const ring = (a: number, b: number, za: number, zb: number): void => { cast.grid(2, n + 1, (i, j) => { const t = Math.min(1, i), [x, y] = bend(mix(a, b, t), (Math.min(n, j) / n) * Math.PI); return [x, y, mix(za, zb, t)]; }); };
  ring(0.7, 0.74, 0, z * 0.7); ring(0.74, 0.76, z * 0.7, z * 0.5); ring(0.76, 0.96, z * 0.5, z * 0.5); ring(0.96, 0.97, z * 0.5, z); ring(0.97, 1, z, z); ring(1, 1, z, -z);
  cast.grid(2, n + 1, (i, j) => { const [x, y] = bend(1, (Math.min(n, j) / n) * Math.PI); return [x, mix(0.04 * H, y, i), -z]; }, { flip: true });
  for (const s of [-1, 1]) board(cast, [Math.min(s * W * 0.35, s * W * 0.5), 0, -z], [Math.max(s * W * 0.35, s * W * 0.5), y0, z * 0.9], 0.012, 0.12);
  board(cast, [-0.12 * W, 0, -z], [0.12 * W, 0.1 * H, z], 0.01, 0.12); cast.box([-W * 0.36, 0.04 * H, -z], [W * 0.36, y0, 0], 'b');
  cast.as(high, () => {
    // A runner of scrolls round the arch, a leaf in each.
    const loops = 11; for (let i = 0; i < loops; i += 1) { const a = ((i + 0.5) / loops) * Math.PI, [x, y] = bend(0.86, a), r = 0.088 * H; cast.bar(Array.from({ length: 13 }, (_, q): V3 => { const t = (q / 12) * TAU; return [x + r * Math.cos(t), y + r * Math.sin(t), z * 0.56]; }), Array.from({ length: 13 }, () => 0.011 * H), 5, { flat: 0.8 }); for (let q = 0; q < 3; q += 1) { const t = a + i + (q * TAU) / 3; cast.bar([[x, y, z * 0.58], [x + r * 0.45 * Math.cos(t), y + r * 0.45 * Math.sin(t), z * 0.72], [x + r * 0.86 * Math.cos(t + 0.3), y + r * 0.86 * Math.sin(t + 0.3), z * 0.56]], [0.008 * H, 0.02 * H, 0.006 * H], 5, { flat: 0.6 }); } }
    cast.put([0, 0, 0], I3, [W / 129.5, H / 73, D / 10.2], () => { horseAndRider(cast, high); });
  });
};

/** What a cell of the floor shows, `u` and `v` from its middle to its edge at .5: 0 ground, 1 line, 2 red, 3 blue, 4 ochre, 5 green, 6 skin. */
function cell(u: number, v: number): number {
  const a = Math.abs(u), b = Math.abs(v), far = Math.max(a, b), near = Math.min(a, b);
  if (far > 0.488) return 1;
  // The panel in the middle: Hermanubis and another before a green ground, in a plait.
  if (far < 0.17) {
    if (far > 0.158 || (far < 0.112 && far > 0.1)) return 1;
    if (far > 0.112) return Math.sin((u + v) * 150) * Math.sin((u - v) * 150) > -0.1 ? 0 : 1;
    if (v < -0.07) return v < -0.085 ? 5 : 3;
    if (Math.abs(u + 0.042) < 0.012 && v < 0.045) return 3; if (Math.hypot(u + 0.042, v - 0.055) < 0.013) return 6; if (Math.abs(v - 0.012) < 0.006 && u < -0.01 && u > -0.05) return 6;
    if (Math.abs(u - 0.042) < 0.021 && v < 0.02 && v > -0.05) return 2; if (Math.hypot(u - 0.04, v - 0.045) < 0.014) return 6; if (u > 0.055 && u < 0.066 && v < 0.05) return 1; if (Math.hypot(u, v + 0.05) < 0.014) return 4;
    return 0;
  }
  // Four octagons with a flower each.
  const du = far - 0.345, o = Math.max(Math.abs(du), near, (Math.abs(du) + near) * 0.707);
  if (o < 0.147) {
    if (o > 0.136) return 1;
    const r = Math.hypot(du, near), turn = Math.atan2(near, du), petal = Math.cos(turn * 8);
    if (r < 0.018) return 4; if (r < 0.06 && petal > 0.1 - r) return Math.round((turn * 4) / Math.PI) % 2 ? 2 : 3; if (Math.abs(o - 0.106) < 0.006 && Math.sin(turn * 9) > -0.5) return 5; return 0;
  }
  // The corners: plaited hooks in frames of lines, spindles between.
  if (near > 0.18) { const e = Math.min(0.47 - far, near - 0.2), inside = near > 0.33 && far > 0.33 ? 1 : 0; if (inside) return Math.abs(a - b) < 0.012 || Math.abs(near - 0.34) < 0.008 ? 1 : Math.abs(far + near - 0.81) < 0.02 ? 4 : 0; if (e < 0.012) return 1; if (e < 0.03) return 0; return Math.sin((u + v) * 130) * Math.sin((u - v) * 130) > 0 ? 0 : 1; }
  const s = Math.abs(far - near - 0.19); return s < 0.008 || Math.abs(far - 0.176) < 0.006 ? 1 : Math.abs(far - near - 0.24) < 0.006 ? 1 : 0;
}
const pavement: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 52, 52, 0.06), n = 82, hues = ['#d9ccb1', '#5c5148', '#b2553a', '#4f7f8c', '#c4974a', '#6f8a55', '#9a5f42'], p = paintsOf(w, told, 'limestone');
  cast.as(p.skin, () => { cast.box([-W / 2, 0, -D / 2], [W / 2, H - 0.001, D / 2]); });
  for (let k = 0; k < hues.length; k += 1) cast.as(painted(hues[k] ?? '#d9ccb1', '#8a7a62', 0.55), () => {
    for (let i = 0; i < n; i += 1) { const v = 0.5 - (i + 0.5) / n; for (let j = 0; j < n;) { let end = j; while (end < n && cell((end + 0.5) / n - 0.5, v) === k) end += 1; if (end === j) { j += 1; continue; } const x0 = (j / n - 0.5) * W, x1 = (end / n - 0.5) * W, z0 = (i / n - 0.5) * D, z1 = ((i + 1) / n - 0.5) * D, ids = ([[x0, z1], [x1, z1], [x1, z0], [x0, z0]] as const).map(([x, z]) => cast.vertex(x, H, z, 0, 1, 0)) as [number, number, number, number]; cast.tri(ids[0], ids[1], ids[2]); cast.tri(ids[0], ids[2], ids[3]); j = end; } }
  });
};

/** A turned piece of a board game: a spool, or a cone with a knob. */
const piece: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.74, 0.74, 0.03), p = paintsOf(w, told, 'glaze'); cast.use(p.skin);
  cast.put([0, 0, 0], I3, [W / 2, H, D / 2], () => { cast.turn(w.has('spool') ? [[0, 0], [0.9, 0, 1], [1, 0.05], [0.98, 0.12], [0.72, 0.3], [0.64, 0.5], [0.72, 0.7], [0.98, 0.88], [1, 0.95], [0.9, 1, 1], [0, 0.97]] : [[0, 0], [0.92, 0, 1], [1, 0.05], [0.92, 0.16], [0.56, 0.5], [0.34, 0.74], [0.3, 0.8, 1], [0.4, 0.86], [0.36, 0.94], [0.2, 0.99], [0, 1]], 32); });
};

/** A weed vase of sheet copper: a square pyramid for its foot, a short stem, and a long square shaft that narrows to its lip. */
const weedvase: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.142, 0.142, 0.74), p = paintsOf(w, told, 'bronze'), line: readonly V2[] = [[1, 0], [1, 0.016], [0.42, 0.115], [0.4, 0.13], [0.36, 0.2], [0.7, 0.232], [0.66, 0.3], [0.52, 0.62], [0.4, 0.9], [0.36, 0.965], [0.54, 0.976], [0.54, 1]];
  cast.use(p.skin);
  for (let k = 0; k < 4; k += 1) cast.put([0, 0, 0], rotY(90 * k), k % 2 === 0 ? [W / 2, H, D / 2] : [D / 2, H, W / 2], () => { line.forEach(([r, y], i) => { const next = line[i + 1]; if (next) cast.grid(2, 3, (a, b) => { const t = Math.min(1, a), half = mix(r, next[0], t); return [(Math.min(2, b) - 1) * half, mix(y, next[1], t), half]; }); }); });
  const top = 0.27 * W, dark = toned(p.skin, 0.35); cast.box([-W / 2, 0, -D / 2], [W / 2, 0.004 * H, D / 2]); cast.as(dark, () => { cast.box([-top, 0.985 * H, -top], [top, H, top]); });
};

/** A silver epergne: a basket under a pagoda's roof on four garlanded posts, and small baskets on branches all round. */
const epergne: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.16, 1.19, 0.63), p = paintsOf(w, told, 'silver'), pan = (sides: number): void => { cast.turn([[0.3, 0], [0.32, 0.06], [0.24, 0.1], [0.7, 0.3], [0.94, 0.8], [1, 1, 1], [0.92, 0.94], [0.6, 0.4], [0, 0.3]], sides); };
  cast.use(p.skin);
  cast.put([0, 0, 0], I3, [W / 2, H, D / 2], () => {
    for (const a of [45, 135, 225, 315]) cast.put([0, 0, 0], rotY(a), 1, () => {
      cast.stem([[0, 0.02, 0.56], [0, 0.03, 0.62], [0, 0.1, 0.54], [0, 0.15, 0.42], [0, 0.24, 0.4], [0, 0.44, 0.4], [0, 0.63, 0.4]], [0.03, 0.04, 0.03, 0.045, 0.028, 0.024, 0.03], 8);
      for (const s of [-1, 1]) { cast.stem([[0, 0.14, 0.44], [s * 0.12, 0.09, 0.4], [s * 0.26, 0.13, 0.32]], [0.02, 0.032, 0.012], 6); cast.stem([[s * 0.02, 0.6, 0.4], [s * 0.14, 0.545, 0.36], [s * 0.27, 0.6, 0.29]], [0.012, 0.03, 0.012], 6); cast.ball([s * 0.27, 0.115, 0.31], [0.045, 0.026, 0.03], 7, 5); }
    });
    // The great basket, its rim in points.
    cast.put([0, 0.2, 0], I3, [0.38, 0.24, 0.34], () => { pan(28); }); for (let i = 0; i < 16; i += 1) { const a = (i / 16) * TAU; cast.ball([0.38 * Math.sin(a), 0.445, 0.34 * Math.cos(a)], [0.028, 0.016, 0.028], 6, 4); }
    // The roof, scalloped, and the pineapple on it.
    cast.lattice(9, 48, (i, j) => { const row = ([[0.5, 0.6], [0.52, 0.625], [0.44, 0.66], [0.34, 0.7], [0.25, 0.755], [0.2, 0.79], [0.225, 0.8], [0.2, 0.83], [0.1, 0.87]] as const)[Math.max(0, Math.min(8, Math.round(i)))] ?? [0.1, 0.87], a = (j / 48) * TAU, k = 1 + (i < 2 ? 0.05 : 0.02) * Math.cos(a * 12); return [row[0] * k * Math.sin(a), row[1] - (i < 1.5 ? 0.02 * Math.cos(a * 12) : 0), row[0] * k * Math.cos(a)]; }, { wrap: true });
    cast.ball([0, 0.92, 0], [0.09, 0.055, 0.09], 12, 7); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; cast.stem([[0.03 * Math.sin(a), 0.955, 0.03 * Math.cos(a)], [0.06 * Math.sin(a), 0.985, 0.06 * Math.cos(a)], [0.09 * Math.sin(a), 1, 0.09 * Math.cos(a)]], [0.016, 0.018, 0.004], 5); }
    for (let i = 0; i < 8; i += 1) { const a = 22.5 + 45 * i, high = i % 2 === 0 ? 0.42 : 0.28, far = i % 2 === 0 ? 0.83 : 0.72; cast.put([0, 0, 0], rotY(a), 1, () => { cast.stem([[0, 0.17, 0.36], [0, 0.2, 0.52], [0, high - 0.09, far - 0.06], [0, high - 0.02, far]], [0.022, 0.016, 0.014, 0.018], 6); cast.put([0, high - 0.02, far], I3, [0.165, 0.08, 0.165], () => { pan(14); }); if (i % 2 === 0) cast.bar(Array.from({ length: 9 }, (_, q): V3 => { const b = (q / 8) * Math.PI; return [0.155 * Math.cos(b), high + 0.055 + 0.1 * Math.sin(b), far]; }), Array.from({ length: 9 }, () => 0.01), 5); }); }
  });
};

/** A house post of the Te Arawa, a plank with a man on it: slanting brows, ringed eyes, a mouth like an eight with the tongue out, open ribs, spirals at shoulder and hip, and lines cut close over all of it. */
const amo: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.257, 0.119, 1.09), p = paintsOf(w, told, 'dark wood'), bell = (v: number, s: number): number => Math.exp(-((v / s) ** 2)), step = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // `x` from the middle to the edge, 0 to 1; `y` from the foot to the crown; heights in shares of the depth, and how dark.
  const cut = (x: number, y: number): readonly [number, number] => {
    let o = 0.42 + 0.1 * Math.sqrt(Math.max(0, 1 - x * x)), dark = 0;
    const ridge = (d: number, wide: number, high: number): void => { o += high * bell(d, wide); }, disc = (cx: number, cy: number, r: number, turns: number, high: number): void => { const dx = (x - cx) * 0.5, dy = (y - cy) * (H / W), q = Math.hypot(dx, dy) / r; if (q > 1.05) return; const a = Math.atan2(dy, dx); o += high * step(1.05, 0.7, q) + 0.035 * Math.cos(2 * Math.PI * q * turns + a); dark = Math.max(dark, 0.4 * Math.max(0, -Math.cos(2 * Math.PI * q * turns + a)) * step(1.05, 0.9, q)); };
    if (y > 0.69) {
      const v = (y - 0.69) / 0.31, brow = 0.42 + 0.44 * x;
      o += 0.1; ridge(v - brow - 0.06, 0.1, 0.24); o += 0.03 * Math.cos((v - brow) * 90) * bell(v - brow - 0.08, 0.16); dark = Math.max(dark, 0.35 * Math.max(0, -Math.cos((v - brow) * 90)) * bell(v - brow - 0.08, 0.16));
      const e = Math.hypot((x - 0.56) / 0.36, (v - 0.47) / 0.17); if (e < 1.15) { o += 0.12 * step(1.1, 0.8, e) + 0.06 * Math.cos(e * 13); dark = Math.max(dark, 0.7 * bell(e - 0.52, 0.13), 0.5 * bell(e - 1.02, 0.1)); }
      ridge(Math.hypot(x / 0.2, (v - 0.36) / 0.17), 0.9, 0.3); ridge(Math.hypot((x - 0.17) / 0.1, (v - 0.27) / 0.07), 0.9, 0.16);
      const lip = Math.abs(v - 0.09 - 0.05 * Math.cos(Math.min(1, x) * Math.PI * 2 + Math.PI)) - 0.075; ridge(lip, 0.035, 0.18); if (lip < 0 && x > 0.16) { o -= 0.2; dark = Math.max(dark, 0.85); }
    } else if (y > 0.42) {
      const v = (y - 0.42) / 0.27, tongue = step(0.62, 0.72, v) * step(0.17, 0.12, x); o += 0.26 * tongue;
      if (v > 0.52 && x > 0.2 && x < 0.86 && tongue < 0.1) { const bar = Math.cos((v - 0.52) * 2 * Math.PI * 8.4); o += bar > -0.1 ? 0.05 : -0.42; if (bar <= -0.1) dark = 0.95; }
      disc(0.66, 0.525, 0.21, 3.2, 0.16); disc(0.92, 0.655, 0.13, 2.2, 0.12); disc(0.6, 0.445, 0.15, 2.4, 0.12);
      ridge(Math.hypot(x / 0.5, (v - 0.3) / 0.36), 0.8, 0.1); for (const c of [0.1, 0.24, 0.38]) ridge(Math.hypot((x - c) / 0.05, (v - 0.24) / 0.14), 0.9, 0.1);
    } else {
      const v = y / 0.42, legs = Math.min(1, Math.hypot((x - 0.62) / 0.3, 0)), mid = x / 0.24; disc(0.62, 0.36, 0.2, 2.8, 0.14);
      o += 0.24 * Math.sqrt(Math.max(0, 1 - legs * legs)) + 0.2 * Math.sqrt(Math.max(0, 1 - mid * mid)) * step(0.95, 0.75, v); if (x > 0.26 && x < 0.33 && v < 0.78 && v > 0.08) { o -= 0.34; dark = 0.92; }
      o += 0.03 * Math.cos(v * 70 + x * 9); dark = Math.max(dark, 0.3 * Math.max(0, -Math.cos(v * 70 + x * 9)), 0.5 * bell(v - 0.1, 0.02)); if (v < 0.09) o += 0.12;
    }
    return [Math.max(0.05, Math.min(1, o)), dark];
  };
  const rows = 92, cols = 33, side = (y: number): number => 0.94 + 0.06 * Math.abs(Math.sin(y * 13 + 0.6)) - 0.12 * step(0.965, 1, y), of = (i: number, j: number): readonly [number, number, number] => { const y = Math.max(0, Math.min(1, i / (rows - 1))), u = Math.max(-1, Math.min(1, (2 * j) / (cols - 1) - 1)); return [u, y, side(y)]; };
  cast.use(p.skin);
  cast.lattice(rows, cols, (i, j) => { const [u, y, s] = of(i, j); return [(u * s * W) / 2, y * H, -D / 2 + D * cut(Math.abs(u), y)[0]]; }, { shade: (i, j) => { const [u, y] = of(i, j); return 1 - 0.82 * cut(Math.abs(u), y)[1]; } });
  cast.lattice(12, 3, (i, j) => { const y = Math.max(0, Math.min(1, i / 11)); return [((Math.max(0, Math.min(2, j)) - 1) * side(y) * W) / 2, y * H, -D / 2]; }, { flip: true });
  cast.lattice(2, 17, (i, j) => { const u = Math.max(-1, Math.min(1, j / 8 - 1)); return [(u * side(1) * W) / 2, H, mix(-D / 2 + D * cut(Math.abs(u), 1)[0], -D / 2, i)]; });
  for (const s of [-1, 1]) cast.lattice(rows, 2, (i, j) => { const y = Math.max(0, Math.min(1, i / (rows - 1))); return [(s * side(y) * W) / 2, y * H, mix(-D / 2, -D / 2 + D * cut(1, y)[0], Math.max(0, Math.min(1, j)))]; }, { flip: s > 0 });
};

/** A house for music, of ebony: a case with an organ, its silver pipes in an arch, gilt figures at its corners; over it a clock, a stage of small players between painted shutters, and a dome with a gilt finial. */
const musicclock: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.64, 0.41, 0.78), p = paintsOf(w, told, 'black wood'), gilt = p.gilt ?? painted('#c79a46'), silver = p.white ?? painted('#c4c8cc'), z = D / 2, dark = toned(p.skin, 0.35);
  const slab = (half: number, y0: number, y1: number, deep: number, cell = 0.16): void => { board(cast, [-half * W, y0 * H, -deep * z], [half * W, y1 * H, deep * z], 0.004, cell); };
  cast.use(p.skin);
  for (const s of [-1, 1]) board(cast, [s * W * 0.43 - W * 0.06, 0, -z * 0.9], [s * W * 0.43 + W * 0.06, H * 0.035, z * 0.97], 0.004, 0.2);
  slab(0.49, 0.035, 0.075, 0.98); slab(0.46, 0.075, 0.36, 0.92); slab(0.5, 0.36, 0.39, 1); slab(0.43, 0.39, 0.418, 0.86); slab(0.36, 0.418, 0.442, 0.7); slab(0.29, 0.442, 0.47, 0.58);
  // A panel to either side, sunk in its mould, and a gilt figure at the corner.
  for (const s of [-1, 1]) {
    const x = s * W * 0.27;
    board(cast, [x - W * 0.1, H * 0.11, z * 0.915], [x + W * 0.1, H * 0.32, z * 0.945], 0.006, 0.12); cast.as(dark, () => { cast.box([x - W * 0.075, H * 0.135, z * 0.94], [x + W * 0.075, H * 0.295, z * 0.95], 'b'); });
    cast.as(gilt, () => {
      const q = s * W * 0.468; turned(cast, [q, H * 0.12, z * 0.94], [[0.03 * W, 0], [0.034 * W, 0.012 * H, 1], [0.018 * W, 0.03 * H], [0.03 * W, 0.075 * H], [0.02 * W, 0.115 * H], [0.034 * W, 0.15 * H], [0.03 * W, 0.17 * H], [0.01 * W, 0.18 * H], [0, 0.182 * H]], 9);
      cast.ball([q, H * 0.318, z * 0.945], [0.019 * W, 0.021 * H, 0.021 * W], 9, 7); cast.stem([[q - s * 0.03 * W, H * 0.283, z * 0.95], [q - s * 0.045 * W, H * 0.24, z * 0.97], [q, H * 0.215, z * 1.0]], [0.009 * W, 0.009 * W, 0.007 * W], 6);
    });
    turned(cast, [s * W * 0.37, H * 0.418, z * 0.35], [[0.075 * W, 0], [0.075 * W, 0.045 * H, 1], [0.088 * W, 0.052 * H, 1], [0.07 * W, 0.066 * H], [0.045 * W, 0.092 * H], [0.012 * W, 0.104 * H], [0, 0.106 * H]], 12); cast.as(gilt, () => { cast.ball([s * W * 0.37, H * 0.535, z * 0.35], [0.014 * W, 0.014 * W, 0.014 * W], 8, 6); });
  }
  // The organ: silver pipes, the tallest in the middle, under gilt tracery.
  const ax = W * 0.1, foot = H * 0.115, high = H * 0.245, front = z * 0.925;
  cast.as(dark, () => { cast.box([-ax, foot, front - 0.004], [ax, high, front], 'b'); cast.put([0, high, front - 0.0005], rotX(90), 1, () => { cast.turn([[ax, 0], [0, 0.001]], 22); }); });
  cast.as(gilt, () => {
    const arch = Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * Math.PI; return [ax * 1.06 * Math.cos(a), high + ax * 1.06 * Math.sin(a), front + 0.003]; });
    cast.bar([[ax * 1.06, foot, front + 0.003], ...arch, [-ax * 1.06, foot, front + 0.003]], Array.from({ length: 15 }, () => W * 0.011), 6);
    for (let i = 0; i < 5; i += 1) { const a = ((i + 0.5) / 5) * Math.PI; cast.stem([[0, high + ax * 0.2, front + 0.004], [ax * 0.45 * Math.cos(a - 0.25), high + ax * (0.2 + 0.4 * Math.sin(a)), front + 0.006], [ax * 0.92 * Math.cos(a), high + ax * 0.92 * Math.sin(a), front + 0.004]], [0.008 * W, 0.011 * W, 0.006 * W], 5); }
    board(cast, [-W * 0.055, H * 0.327, z * 0.92], [W * 0.055, H * 0.353, z * 0.94], 0.002, 0.3);
  });
  cast.as(silver, () => { for (let i = -4; i <= 4; i += 1) turned(cast, [i * ax * 0.215, foot, front + 0.006], [[0.004 * W, 0], [0.0095 * W, 0.022 * H], [0.0095 * W, (0.155 - 0.012 * Math.abs(i)) * H], [0, (0.156 - 0.012 * Math.abs(i)) * H]], 7); });
  // The clock, then the stage and its players.
  slab(0.19, 0.47, 0.615, 0.5); cast.as(gilt, () => { board(cast, [-W * 0.16, H * 0.485, z * 0.49], [W * 0.16, H * 0.605, z * 0.515], 0.003, 0.2); }); dial(cast, [0, H * 0.545, z * 0.52], H * 0.047, gilt);
  slab(0.22, 0.615, 0.632, 0.6); cast.as(dark, () => { cast.box([-W * 0.18, H * 0.632, -z * 0.5], [W * 0.18, H * 0.77, -z * 0.25]); });
  for (const s of [-1, 1]) for (const f of [-1, 1]) turned(cast, [s * W * 0.19, H * 0.632, f * z * 0.5], [[0.016 * W, 0], [0.012 * W, 0.014 * H], [0.011 * W, 0.12 * H], [0.017 * W, 0.138 * H]], 8);
  const coats = ['#a8443a', '#4d7a56', '#3f5f96', '#c79a46', '#d8cdb4', '#8a3f5e'];
  for (let i = 0; i < 7; i += 1) {
    const x = (i - 3) * 0.047 * W, f = (i % 2 === 0 ? 0.3 : 0.02) * z, tall = (0.082 + 0.006 * (i % 3)) * H;
    cast.as(painted(coats[(i * 5) % coats.length] ?? '#a8443a'), () => { turned(cast, [x, H * 0.632, f], [[0.024 * W, 0], [0.02 * W, tall * 0.3], [0.012 * W, tall * 0.56], [0.02 * W, tall * 0.8], [0.007 * W, tall * 0.94]], 7); cast.stem([[x - 0.018 * W, H * 0.632 + tall * 0.78, f], [x, H * 0.632 + tall * 0.58, f + 0.03 * W], [x + 0.02 * W, H * 0.632 + tall * 0.8, f + 0.012 * W]], [0.006 * W, 0.006 * W, 0.005 * W], 5); });
    cast.as(painted('#d9b48e'), () => { cast.ball([x, H * 0.632 + tall * 1.06, f], [0.012 * W, 0.014 * W, 0.012 * W], 7, 5); });
  }
  for (const s of [-1, 1]) cast.put([s * W * 0.2, H * 0.638, z * 0.5], rotY(s * -24), 1, () => {
    const lo = Math.min(0, s * W * 0.2), hi = Math.max(0, s * W * 0.2); board(cast, [lo, 0, -0.006], [hi, H * 0.13, 0.002], 0.002, 0.2);
    // A landscape in greys on the shutter.
    cast.as(painted('#8d959a', '#2c3236'), () => { cast.grid(9, 9, (i, j) => [mix(lo + 0.05 * W * 0.2, hi - 0.05 * W * 0.2, j / 8), mix(H * 0.008, H * 0.122, i / 8), 0.0028], { shade: (i, j) => 0.4 + 0.45 * (i / 8) + 0.4 * noise(j * 0.8 + s * 7, i * 0.9, told.seed % 13) }); });
  });
  slab(0.22, 0.77, 0.797, 0.6);
  cast.put([0, H * 0.797, 0], I3, [1, 1, (z * 0.56) / (W * 0.205)], () => { cast.turn([[W * 0.205, 0], [W * 0.2, H * 0.022], [W * 0.17, H * 0.055], [W * 0.1, H * 0.085], [W * 0.05, H * 0.1], [W * 0.05, H * 0.108], [0, H * 0.11]], 22); });
  cast.as(gilt, () => { turned(cast, [0, H * 0.905, 0], [[0.022 * W, 0], [0.04 * W, 0.012 * H], [0.012 * W, 0.026 * H], [0.03 * W, 0.046 * H], [0.008 * W, 0.066 * H], [0, 0.095 * H]], 12); });
};

/** The head of a Bakor monolith: a boulder dressed to a blunt dome, narrower to the front, where a face is pecked: rings about the eyes, a long nose, an open mouth, rows of points down the cheeks. */
const monolith: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.6, 0.66), p = paintsOf(w, told, 'grey-stone'), high = toned(p.skin, 1.22), deep = toned(p.skin, 0.5);
  const girthAt = (v: number): number => (1 - 0.24 * v) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.72) / 0.28) ** 2.3));
  const at = (a: number, v: number, lift = 0): V3 => { const c = Math.cos(a), s = Math.sin(a), k = girthAt(v), front = Math.max(0, c), rough = 1 + 0.012 * noise(a * 2, v * 6, told.seed); return [(W / 2) * k * s * (1 - 0.34 * front ** 1.6) * rough + lift * s, H * v, (D / 2) * k * c * (c > 0 ? 1 : 0.94) * rough + lift * c]; };
  cast.use(p.skin);
  cast.lattice(23, 40, (i, j) => at((j / 40) * TAU, Math.min(1, Math.max(0, i / 22)) ** 0.86), { wrap: true });
  cast.lattice(2, 40, (i, j) => { const o = at((j / 40) * TAU, 0); return [o[0] * Math.min(1, i), 0, o[2] * Math.min(1, i)]; }, { wrap: true });
  const b = new Brush(cast, { at: (u, v, lift) => at(u * 1.5, v, lift), round: () => (1.5 * W * 0.36) / H }, 0.004 * H), k = b.wall.round(0.5);
  const oval = (u: number, v: number, rx: number, ry: number, wide: number, paint: Paint, tilt = 0): void => { b.stroke(paint, Array.from({ length: 21 }, (_, i): V2 => { const a = (i / 20) * TAU, x = rx * Math.cos(a), y = ry * Math.sin(a); return [u + (x * Math.cos(tilt) - y * Math.sin(tilt)) / k, v + x * Math.sin(tilt) + y * Math.cos(tilt)]; }), wide); };
  for (const s of [-1, 1]) { const u = (s * 0.115) / k; for (const [q, m] of [[1, 0.012], [0.72, 0.012], [0.44, 0.012]] as const) oval(u, 0.57, 0.085 * q, 0.055 * q, m, high, s * 0.18); b.blot(deep, u, 0.57, (a) => 0.026 * (0.5 + 0.5 * Math.abs(Math.cos(a))), 10); for (let i = 0; i < 11; i += 1) for (const e of [0, 1]) b.blot(high, (s * (0.115 + 0.045 * e)) / k, 0.46 - i * 0.022, () => 0.009, 6); }
  b.stroke(high, [[-0.2 / k, 0.74], [-0.09 / k, 0.72], [0, 0.85], [0.09 / k, 0.72], [0.2 / k, 0.74]], 0.011);
  cast.as(high, () => { cast.stem([at(0, 0.8, -0.01 * H), at(0, 0.66, 0.012 * H), at(0, 0.5, 0.028 * H), at(0, 0.47, 0.006 * H)], [0.014 * H, 0.02 * H, 0.032 * H, 0.03 * H], 8, { flat: 0.8 }); });
  oval(0, 0.4, 0.052, 0.032, 0.02, high); b.blot(deep, 0, 0.4, (a) => 0.026 * (0.55 + 0.45 * Math.abs(Math.cos(a))), 12);
  for (const q of [1, 0.62, 0.28]) oval(0, 0.13, 0.085 * q, 0.075 * q, 0.012, high);
};

/** A pestle from the highlands of New Guinea: a blunt column with a ring about it, its end the bent neck of a bird over folded wings. */
const pestle: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.27, 0.32), p = paintsOf(w, told, 'sandstone'), r = W * 0.46;
  cast.use(p.skin);
  turned(cast, [0, 0, -D * 0.06], [[r * 0.4, 0], [r * 0.74, H * 0.03], [r * 0.92, H * 0.14], [r * 0.98, H * 0.36], [r * 0.95, H * 0.5], [r * 1.07, H * 0.51, 1], [r * 1.1, H * 0.53], [r * 1.07, H * 0.55, 1], [r * 0.95, H * 0.56], [r * 0.92, H * 0.68], [r * 0.8, H * 0.77], [r * 0.4, H * 0.82], [0, H * 0.83]], 22);
  cast.stem([[0, H * 0.66, -D * 0.12], [0, H * 0.84, -D * 0.16], [0, H * 0.945, -D * 0.04], [0, H * 0.94, D * 0.2], [0, H * 0.86, D * 0.4]], [r * 0.8, r * 0.6, r * 0.5, r * 0.46, r * 0.4], 12);
  cast.stem([[0, H * 0.885, D * 0.32], [0, H * 0.85, D * 0.44], [0, H * 0.832, D * 0.5]], [r * 0.4, r * 0.24, r * 0.05], 9);
  for (const s of [-1, 1]) {
    cast.ball([s * r * 0.36, H * 0.878, D * 0.35], [r * 0.12, r * 0.13, r * 0.13], 8, 5);
    cast.stem([[s * r * 0.86, H * 0.66, 0], [s * r * 0.72, H * 0.75, D * 0.2], [s * r * 0.2, H * 0.755, D * 0.34]], [r * 0.22, r * 0.26, r * 0.14], 8);
    for (let i = 0; i < 3; i += 1) cast.stem([[s * r * 0.3, H * (0.745 + i * 0.012), D * 0.33], [s * r * 0.1, H * (0.768 + i * 0.012), D * 0.38]], [r * 0.09, r * 0.05], 6, {}, 2);
  }
};

export const CARVED: Readonly<Record<string, Maker>> = { malu, cippus, tympanum, pavement, piece, weedvase, epergne, amo, musicclock, monolith, pestle };
