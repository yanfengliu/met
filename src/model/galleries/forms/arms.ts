/** Arms and armour: swords, daggers, pole arms, guns, bows, clubs, helmets, shields, breastplates, gauntlets, bits and spurs, each on the stand or the wall it is shown on. Metres. Worker-safe. */
import { I3, mix, rotX, rotY, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, vine } from './brush.js';
import type { Wall } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, turned } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const STAND = painted('#d9d4c8', '#b8b2a4', 0.7);
/** A long thing lies level on two pegs, hangs point down, or leans, as its measures say. */
const along = (cast: Cast, W: number, H: number, build: (long: number) => void): void => { if (W > H * 1.6) cast.put([-W / 2, H / 2, 0], rotZ(-90), 1, () => { build(W); }); else if (H > W * 1.6) cast.put([0, 0, 0], I3, 1, () => { build(H); }); else cast.put([-W / 2, 0, 0], rotZ(-Math.atan2(W, H) * 57.3), 1, () => { build(Math.hypot(W, H)); }); };
/** A blade up the y axis from `y0` to `y1`: a flat diamond, `bow` its curve. */
const blade = (cast: Cast, y0: number, y1: number, wide: number, bow: number, tip = 0.12): void => {
  const n = 12, line = Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return [bow * (y1 - y0) * 4 * t * (1 - t) * 0.5 + bow * (y1 - y0) * t * t, mix(y0, y1, t), 0]; });
  cast.bar(line, line.map((_, i) => { const t = i / n; return (wide / 2) * (1 - 0.3 * t) * Math.min(1, Math.sqrt((1 - t) / tip + 0.002)); }), 4, { front: [0, 0, 1], flat: 0.22 });
};

const sword: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.16, 0.05, 1.05), p = paintsOf(w, told, 'steel'), hilt = p.gilt ?? paintOf('brass'), grip = p.cloth ?? painted('#3a2a22', '#241a14', 0.6);
  cast.use(p.skin);
  along(cast, W, H, (L) => {
    const short = L < 0.55, g = short ? L * 0.3 : Math.min(0.2, L * 0.2), wide = L * (w.has('broad') ? 0.06 : short ? 0.075 : 0.036), bow = w.has('curved') ? 0.16 : 0;
    if (w.has('sheathed')) cast.as(grip, () => { const n = 9; cast.bar(Array.from({ length: n }, (_, i): V3 => { const t = i / (n - 1); return [bow * L * t * t, mix(g, L, t), 0]; }), Array.from({ length: n }, (_, i) => wide * 0.62 * (1 - 0.25 * (i / (n - 1)))), 9, { flat: 0.5 }); });
    else blade(cast, g, L, wide, bow * 0.6, w.has('point') ? 0.5 : 0.12);
    if (w.has('sheathed')) cast.as(hilt, () => { for (const t of [0.02, 0.3, 0.97]) cast.put([bow * L * t * t, mix(g, L, t), 0], I3, [1, 1, 0.55], () => { cast.turn([[wide * 0.7, -0.02 * L], [wide * 0.72, 0], [wide * 0.66, 0.02 * L]], 10); }); });
    if (w.has('katana')) { cast.as(hilt, () => { cast.put([0, g, 0], I3, [1, 1, 0.92], () => { cast.turn([[0, 0], [wide * 1.35, 0, 1], [wide * 1.35, 0.006, 1], [0, 0.006]], 20); }); }); cast.as(grip, () => { cast.bar([[0, 0, 0], [0, g * 0.5, 0], [0, g, 0]], [wide * 0.5, wide * 0.46, wide * 0.5], 9, { flat: 0.6 }); }); cast.as(hilt, () => { for (let i = 0; i < 6; i += 1) cast.put([0, g * (0.12 + 0.14 * i), wide * 0.29], rotZ(45), 1, () => { cast.box([-wide * 0.16, -wide * 0.16, 0], [wide * 0.16, wide * 0.16, 0.0015], 'b'); }); }); return; }
    cast.as(grip, () => { cast.stem([[0, g * 0.16, 0], [0, g * 0.55, 0], [0, g * 0.92, 0]], [wide * 0.4, wide * 0.5, wide * 0.38], 9, { flat: 0.75 }); });
    cast.as(hilt, () => {
      cast.ball([0, g * 0.08, 0], [wide * 0.62, g * 0.12, wide * 0.5], 10, 7);
      const x = w.has('cross') || !short ? L * (short ? 0.12 : 0.09) : wide * 0.9, drop = w.has('curved') ? -0.03 * L : 0.015 * L;
      cast.stem([[-x, g + drop, 0], [-x * 0.4, g, 0], [x * 0.4, g, 0], [x, g + (w.has('curved') ? 0.02 * L : drop), 0]], [wide * 0.24, wide * 0.2, wide * 0.2, wide * 0.24], 7);
      if (w.has('basket') || w.has('rapier')) { for (const s of [-1, 1]) for (const f of [0, 0.7]) cast.stem([[s * x * 0.2, g, 0], [s * x * (0.75 - 0.3 * f), g * 0.8, wide * (0.7 + f)], [s * x * 0.55, g * 0.4, wide * 0.9], [0, g * 0.14, 0]], [0.0045, 0.0045, 0.0045, 0.004], 6); if (w.has('rapier')) for (const f of [-1, 1]) cast.stem(Array.from({ length: 9 }, (_, i): V3 => [x * 0.42 * Math.cos((i / 8) * Math.PI), g + wide * 0.8, f * wide * 1.3 * Math.sin((i / 8) * Math.PI)]), Array.from({ length: 9 }, () => 0.0035), 5, {}, 1); }
      if (w.has('ring')) cast.stem(Array.from({ length: 13 }, (_, i): V3 => [wide * 0.8 * Math.sin((i / 6) * Math.PI), -wide * 0.4 + wide * 0.8 * Math.cos((i / 6) * Math.PI), 0]), Array.from({ length: 13 }, () => wide * 0.17), 6, {}, 1);
    });
  });
  if (H < W) cast.as(STAND, () => { for (const s of [-1, 1]) cast.bar([[s * W * 0.28, 0, -0.03], [s * W * 0.28, H * 0.4, -0.004], [s * W * 0.28, H * 0.44, 0.012]], [0.004, 0.004, 0.004], 5); });
};

const polearm: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.13, 0.05, 2.3), p = paintsOf(w, told, 'steel'), wood = p.cloth ?? paintOf('wood', undefined, told.seed);
  cast.use(p.skin);
  along(cast, W, H, (L) => {
    const h = w.has('head') ? 0 : L * 0.72, l = L - h, x = Math.min(0.5 * Math.max(W, 0.08), l * 0.42);
    if (h > 0) cast.as(wood, () => { cast.bar([[0, 0, 0], [0, h + 0.05 * l, 0]], [0.014, 0.013], 8); });
    blade(cast, h + (w.has('spear') ? 0.06 * l : 0.44 * l), L, w.has('spear') ? l * 0.2 : l * 0.09, 0, 0.7);
    cast.bar([[0, h - 0.02 * l, 0], [0, h + 0.4 * l, 0]], [0.018, 0.014], 8);
    if (w.has('spear')) return;
    // An axe to one side, a fluke to the other, each a flat plate with a keen edge.
    const plate = (at: readonly V2[]): void => { for (const f of [1, -1]) { const o = cast.vertex(at[0]?.[0] ?? 0, at[0]?.[1] ?? 0, f * 0.006, 0, 0, f), rim = at.slice(1).map(([a, b]) => cast.vertex(a, b, f * 0.0008, a * 0.4, 0, f)); for (let i = 0; i + 1 < rim.length; i += 1) if (f > 0) cast.tri(o, rim[i + 1] ?? o, rim[i] ?? o); else cast.tri(o, rim[i] ?? o, rim[i + 1] ?? o); } };
    const y = h + 0.24 * l, c = w.has('crescent') ? 1.5 : 1;
    plate([[0, y], [-0.01, y + 0.12 * l], [-x * 0.6, y + 0.17 * l * c], [-x, y + 0.2 * l * c], [-x * 0.86, y], [-x, y - 0.2 * l * c], [-x * 0.6, y - 0.12 * l], [-0.01, y - 0.1 * l]]);
    plate([[0, y], [0.01, y - 0.08 * l], [x * 0.5, y - 0.05 * l], [x * 0.95, y - 0.14 * l], [x * 0.6, y + 0.04 * l], [0.01, y + 0.1 * l]]);
    if (w.has('gilt')) vineOn(cast, p.gilt ?? paintOf('gilt'), -x * 0.5, y, x * 0.4);
  });
};
const vineOn = (cast: Cast, paint: Paint, x: number, y: number, r: number): void => { cast.as(paint, () => { cast.put([x, y, 0.006], rotX(90), 1, () => { cast.turn([[r * 0.7, 0], [r * 0.6, 0.002], [0, 0.003]], 12); }); }); };

const gun: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 1.2, 0.06, 0.16), p = paintsOf(w, told, 'steel'), wood = p.cloth ?? paintOf('red wood', undefined, told.seed), gilt = p.gilt ?? paintOf('brass'), pistol = w.has('pistol') || W < 0.7, L = Math.max(W, 0.2), y = H * 0.76, b = w.has('revolver') ? 0.55 : pistol ? 0.62 : 0.68;
  // The butt to the left, the muzzle to the right.
  cast.as(p.skin, () => { cast.bar([[-L / 2 + L * (1 - b), y, 0], [L / 2, y, 0]], [L * (pistol ? 0.026 : 0.012), L * (pistol ? 0.022 : 0.009)], w.has('octagon') ? 8 : 10); cast.as(painted('#171412'), () => { cast.put([L / 2 + 0.0004, y, 0], rotY(90), 1, () => { cast.turnFlat(L * (pistol ? 0.012 : 0.005), 8, 1); }); }); });
  const s = pistol ? 0.1 : 0.05;
  cast.as(wood, () => {
    if (!w.has('revolver')) cast.stem([[L * 0.44, y - H * 0.08, 0], [0, y - H * 0.1, 0], [-L * 0.16, y - H * 0.12, 0]], [L * 0.012, L * 0.019, L * (pistol ? 0.04 : 0.024)], 8, { flat: 0.8 });
    cast.stem(pistol ? [[-L * 0.14, y - H * 0.12, 0], [-L * 0.28, y - H * 0.1, 0], [-L * 0.4, y - H * 0.34, 0], [-L * 0.46, H * 0.08, 0]] : [[-L * 0.15, y - H * 0.12, 0], [-L * 0.24, y - H * 0.16, 0], [-L * 0.34, y - H * 0.3, 0], [-L * 0.495, H * 0.36, 0]], pistol ? [L * 0.04, L * 0.045, L * 0.042, L * 0.06] : [L * 0.024, L * 0.022, L * 0.034, L * 0.052], 10, { flat: 0.6 }, 5);
  });
  cast.as(p.skin, () => {
    board(cast, [-L * (0.26), y - H * 0.16, 0.012], [-L * 0.1, y + H * 0.02, 0.012 + L * 0.008 + 0.004], 0.003, 0.2);
    cast.stem([[-L * 0.2, y, 0.02], [-L * 0.21, y + H * 0.2, 0.022], [-L * 0.19, y + H * 0.26, 0.022]], [L * 0.007 + 0.002, L * 0.006 + 0.002, L * 0.004 + 0.001], 6); cast.ball([-L * 0.13, y, 0.022], [L * 0.012, L * 0.012, 0.006], 8, 5);
    if (w.has('revolver')) cast.put([-L * 0.14, y - H * 0.1, 0], rotZ(-90), 1, () => { cast.turn([[0, -L * 0.07], [L * 0.05, -L * 0.07, 1], [L * 0.05, L * 0.07, 1], [0, L * 0.07]], 12); });
  });
  cast.as(gilt, () => {
    const gx = -L * (pistol ? 0.2 : 0.19); cast.stem([[gx + s * L * 0.6, y - H * 0.2, 0], [gx + s * L * 0.3, y - H * 0.46, 0], [gx - s * L * 0.4, y - H * 0.44, 0], [gx - s * L * 0.7, y - H * 0.2, 0]], [0.0035, 0.004, 0.004, 0.0035], 6); cast.stem([[gx, y - H * 0.18, 0], [gx + 0.004, y - H * 0.36, 0]], [0.003, 0.002], 5);
    if (pistol) cast.ball([-L * 0.465, H * 0.08, 0], [L * 0.055, L * 0.045, L * 0.04], 10, 7); else board(cast, [-L / 2, H * 0.04, -L * 0.022], [-L / 2 + 0.008, H * 0.62, L * 0.022], 0.003, 0.3);
    for (let i = 0; i < 7; i += 1) cast.ball([-L * (0.24 + 0.03 * i), y - H * (0.13 + 0.02 * i), L * 0.017], [L * 0.007, L * 0.005, 0.0015], 6, 4);
    if (!pistol) for (const t of [0.05, 0.2, 0.36]) cast.put([L * t, y - H * 0.03, 0], rotZ(-90), 1, () => { cast.turn([[L * 0.0145, -0.008], [L * 0.0145, 0.008]], 10); });
  });
};

const bow: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.3, 0.06, 1.2), p = paintsOf(w, told, 'wood');
  cast.use(p.skin);
  if (w.has('crossbow')) { const L = Math.max(H, W); cast.put([0, 0, 0], I3, 1, () => { cast.stem([[0, 0, 0], [0, L * 0.3, 0], [0, L * 0.9, 0]], [L * 0.05, L * 0.035, L * 0.03], 8, { flat: 0.8 }); cast.as(p.gilt ?? paintOf('steel'), () => { cast.stem([[-W / 2, L * 0.72, 0], [-W * 0.3, L * 0.86, 0], [0, L * 0.92, 0], [W * 0.3, L * 0.86, 0], [W / 2, L * 0.72, 0]], [0.007, 0.013, 0.018, 0.013, 0.007], 7, { flat: 0.6 }); }); cast.as(painted('#d8ccb0'), () => { cast.bar([[-W / 2, L * 0.72, 0], [0, L * 0.6, 0.014], [W / 2, L * 0.72, 0]], [0.002, 0.002, 0.002], 4); }); }); return; }
  along(cast, W, H, (L) => { const d = Math.max(0.1 * L, Math.min(W, H) * 0.7); cast.stem([[d * 0.3, 0, 0], [0, L * 0.12, 0], [-d * 0.5, L * 0.32, 0], [-d * 0.3, L * 0.5, 0], [-d * 0.5, L * 0.68, 0], [0, L * 0.88, 0], [d * 0.3, L, 0]], [0.006, 0.012, 0.015, 0.017, 0.015, 0.012, 0.006], 8, { flat: 0.6 }, 4); cast.as(painted('#d8ccb0'), () => { cast.bar([[d * 0.3, 0, 0], [d * 0.3, L, 0]], [0.0016, 0.0016], 4); }); });
};

/** Clubs, paddles, maces and staffs, on their ends. */
const club: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.16, 0.05, 1), p = paintsOf(w, told, 'dark wood');
  cast.use(p.skin);
  along(cast, W, H, (L) => {
    const x = Math.min(Math.min(W, H) / 2, L * 0.16) || L * 0.06, ink = { ...p.skin, hex: lit(p.skin.hex, 0.55) }, wall = (r: (t: number) => number, k: number): Wall => ({ at: (u, v, lift) => [(u - 0.5) * 2 * r(v), v * L, k + lift], round: (v) => (2 * r(v)) / L });
    if (w.has('paddle')) { const wide = (t: number): number => (t < 0.45 ? 0.014 : 0.014 + (x - 0.014) * Math.sin(Math.min(1, (t - 0.45) / 0.5) * Math.PI * 0.62)); cast.stem([0, 0.2, 0.45, 0.6, 0.75, 0.9, 1].map((t): V3 => [0, t * L, 0]), [0, 0.2, 0.45, 0.6, 0.75, 0.9, 1].map((t) => (t === 1 ? x * 0.3 : wide(t))), 10, { flat: 0.24 }, 2); const b = new Brush(cast, wall((t) => wide(t) * 0.8, 0.012), 0.002); b.row(ink, 'zigzag', 0.62, 0.68, 5).row(ink, 'zigzag', 0.72, 0.78, 6); b.stroke(ink, [[0.5, 0.52], [0.5, 0.95]], 0.008); return; }
    if (w.has('mace')) { cast.bar([[0, 0, 0], [0, L * 0.8, 0]], [0.012, 0.012], 9); turned(cast, [0, L * 0.06, 0], [[0.013, 0], [0.018, 0.03], [0.018, L * 0.18], [0.013, L * 0.2]], 9); for (let i = 0; i < 7; i += 1) cast.put([0, L * 0.88, 0], rotY((i / 7) * 360), 1, () => { cast.stem([[0, -L * 0.09, 0.01], [0, 0, Math.max(x, 0.03) * 0.8], [0, L * 0.1, 0.008]], [0.01, 0.024, 0.008], 6, { front: [1, 0, 0], flat: 0.24 }); }); cast.ball([0, L * 0.985, 0], [0.012, L * 0.015, 0.012], 8, 5); return; }
    if (w.has('staff')) { cast.bar([[0, 0, 0], [0, L * 0.86, 0]], [0.011, 0.013], 9); turned(cast, [0, L * 0.84, 0], [[0.013, 0], [0.026, L * 0.02], [0.016, L * 0.04], [0.032, L * 0.08], [0.028, L * 0.12], [0, L * 0.16]], 12); return; }
    cast.stem([[0, 0, 0], [0, L * 0.3, 0], [0, L * 0.6, 0], [0, L * 0.84, 0], [0, L * 0.98, 0]], [0.017, 0.016, 0.02, x * 0.9, x * 0.55], 10, { flat: w.has('round') ? 1 : 0.42 }, 4);
    const b = new Brush(cast, wall(() => x * 0.6, w.has('round') ? x * 0.7 : x * 0.34), 0.002); b.row(ink, 'zigzag', 0.74, 0.79, 4).row(ink, 'zigzag', 0.82, 0.87, 4);
  });
};

const POST = painted('#26211e', '#171311', 0.7);
const helmet: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.72, 0.95, 0.32), p = paintsOf(w, told, 'steel'), gilt = p.gilt ?? paintOf('gilt'), x = W / 2, z = D / 2, kind = w.one(['greek', 'corinthian', 'attic', 'morion', 'burgonet', 'closed', 'basinet', 'sallet', 'turban', 'kabuto', 'pickel', 'kettle'] as const, 'burgonet');
  cast.use(p.skin);
  const skirt = kind === 'kabuto' || kind === 'turban' ? 0.34 : 0.3, dome = (from: number, ridge: number, k = 1): void => { cast.lattice(13, 32, (i, j) => { const t = Math.max(0, Math.min(1, i / 12)), a = (j / 32) * 2 * Math.PI, y = mix(from, 1, Math.sin(t * Math.PI * 0.5)), r = Math.cos(t * Math.PI * 0.5) ** 0.72 * k, comb = ridge * Math.exp(-((Math.sin(a) / 0.16) ** 2)) * (1 - t * 0.4) * (t > 0.05 ? 1 : 0); return [x * r * Math.sin(a) * 0.94, H * (y + 0 * comb), z * (r + comb) * Math.cos(a) * 0.94]; }, { wrap: true }); };
  if (kind === 'morion' || kind === 'kettle') {
    dome(0.26, 0); cast.lattice(3, 40, (i, j) => { const a = (j / 40) * 2 * Math.PI, t = i / 2, up = kind === 'morion' ? 0.24 * Math.cos(2 * a) : -0.04; return [x * mix(1, 0.8, t) * Math.sin(a), H * (0.26 + (1 - t) * up - (1 - t) * 0.04), z * mix(1.05, 0.86, t) * Math.cos(a)]; }, { wrap: true }); cast.lattice(3, 40, (i, j) => { const a = (j / 40) * 2 * Math.PI, t = i / 2, up = kind === 'morion' ? 0.24 * Math.cos(2 * a) : -0.04; return [x * mix(1, 0.8, t) * Math.sin(a), H * (0.255 + (1 - t) * up - (1 - t) * 0.04), z * mix(1.05, 0.86, t) * Math.cos(a)]; }, { wrap: true, flip: true });
    if (kind === 'morion') cast.stem([[0, H * 0.42, z * 0.86], [0, H * 0.86, z * 0.6], [0, H * 0.98, 0], [0, H * 0.86, -z * 0.6], [0, H * 0.42, -z * 0.86]], [0.006, H * 0.07, H * 0.1, H * 0.07, 0.006], 6, { front: [1, 0, 0], flat: 0.24 });
  } else {
    dome(skirt, kind === 'burgonet' || kind === 'closed' ? 0.05 : 0);
    // The neck and cheeks: a skirt open at the face, or shut by a visor.
    const open = kind === 'closed' || kind === 'basinet' ? 0 : kind === 'corinthian' || kind === 'greek' ? 0.34 : kind === 'sallet' ? 0.8 : 0.95, down = (a: number): number => (Math.abs(a) < open ? skirt : kind === 'sallet' ? skirt - 0.12 - 0.1 * Math.abs(a) / Math.PI : 0.02 + (a > 2 ? 0.06 : 0));
    const flare = (a: number, t: number): number => 0.94 * (1 + (kind === 'sallet' || kind === 'kabuto' ? 0.35 * (1 - t) * Math.max(0, 0.7 - Math.abs(a) / Math.PI) : kind === 'closed' || kind === 'burgonet' ? -0.14 * Math.sin(t * Math.PI) + 0.06 * (1 - t) : -0.04 * (1 - t)));
    cast.lattice(6, 45, (i, j) => { const a = ((j / 44) * 2 - 1) * Math.PI, t = i / 5, y = mix(down(Math.PI - Math.abs(a)), skirt, t), r = flare(a, t); return [x * r * Math.sin(a + Math.PI), H * y, z * r * Math.cos(a + Math.PI)]; }, { flip: false });
    cast.lattice(6, 45, (i, j) => { const a = ((j / 44) * 2 - 1) * Math.PI, t = i / 5, y = mix(down(Math.PI - Math.abs(a)), skirt, t), r = flare(a, t) - 0.05 * Math.min(1, 3 * t); return [x * r * Math.sin(a + Math.PI), H * y, z * r * Math.cos(a + Math.PI)]; }, { flip: true });
    if (open > 0) cast.as(painted('#1a1614'), () => { cast.lattice(3, 9, (i, j) => { const a = ((j / 8) * 2 - 1) * open; return [x * 0.8 * Math.sin(a), H * mix(0.06, skirt + 0.02, i / 2), z * 0.78 * Math.cos(a)]; }); });
    if (kind === 'greek' || kind === 'corinthian') cast.stem([[0, H * (skirt + 0.03), z * 0.96], [0, H * 0.2, z * 1.0]], [x * 0.09, x * 0.07], 6, { flat: 0.4 });
    if (kind === 'closed' || kind === 'basinet') { cast.stem([[0, H * 0.14, z * 0.8], [0, H * 0.34, z * (kind === 'basinet' ? 1.3 : 1.05)], [0, H * 0.52, z * 0.92]], [x * 0.5, x * 0.4, x * 0.5], 12, { flat: 0.5 }, 4); cast.as(painted('#0f0c0b'), () => { for (const s of [-1, 1]) cast.bar([[s * x * 0.12, H * 0.53, z * 1.12], [s * x * 0.66, H * 0.53, z * 0.92]], [0.005, 0.005], 4, { flat: 0.5 }); for (let i = 0; i < 5; i += 1) for (const s of [-1, 1]) cast.ball([s * x * (0.16 + 0.09 * (i % 3)), H * (0.24 + 0.05 * i), z * 1.06], [0.004, 0.004, 0.004], 5, 4); }); }
    if (kind === 'burgonet' || kind === 'attic') { cast.lattice(2, 13, (i, j) => { const a = ((j / 12) * 2 - 1) * 1.1; return [x * mix(1.02, 0.92, i) * Math.sin(a), H * (skirt + 0.02 + 0.02 * i), z * (mix(1.5, 0.9, i)) * Math.cos(a)]; }); cast.lattice(2, 13, (i, j) => { const a = ((j / 12) * 2 - 1) * 1.1; return [x * mix(1.02, 0.92, i) * Math.sin(a), H * (skirt + 0.012 + 0.02 * i), z * (mix(1.5, 0.9, i)) * Math.cos(a)]; }, { flip: true }); cast.stem([[0, H * 0.6, z * 0.9], [0, H * 1.0, z * 0.4], [0, H * 1.04, -z * 0.2], [0, H * 0.7, -z * 0.92]], [0.004, H * 0.07, H * 0.08, 0.004], 6, { front: [1, 0, 0], flat: 0.2 }); }
    if (kind === 'turban' || kind === 'pickel') { turned(cast, [0, H * 0.96, 0], [[x * 0.12, 0], [x * 0.09, H * 0.03], [x * 0.03, H * 0.06], [0, H * 0.2]], 8); if (kind === 'turban') { cast.bar([[0, H * 0.58, z * 0.98], [0, H * 0.2, z * 1.02]], [x * 0.045, x * 0.06], 6, { flat: 0.4 }); cast.as({ ...p.skin, hex: lit(p.skin.hex, 0.7) }, () => { for (let r = 0; r < 4; r += 1) for (let i = 0; i < 26; i += 1) { const a = 0.9 + ((i + 0.5 * (r % 2)) / 26) * (2 * Math.PI - 1.8); cast.ball([x * 0.99 * Math.sin(a), H * (0.05 + 0.07 * r), z * 0.99 * Math.cos(a)], [0.006, 0.007, 0.004], 5, 3); } }); } }
    if (kind === 'kabuto') { for (let i = 0; i < 16; i += 1) cast.put([0, 0, 0], rotY((i / 16) * 360), 1, () => { cast.bar([[0, H * skirt, z * 0.95], [0, H * 0.72, z * 0.78], [0, H * 0.97, z * 0.16]], [0.003, 0.003, 0.002], 4); }); cast.as(gilt, () => { for (const s of [-1, 1]) cast.stem([[s * x * 0.1, H * 0.5, z * 1.0], [s * x * 0.52, H * 0.66, z * 1.12], [s * x * 0.66, H * 0.94, z * 1.08], [s * x * 0.56, H * 1.16, z * 1.02]], [0.006, 0.011, 0.009, 0.002], 6, { flat: 0.3 }); }); }
  }
  // A band of gilding or etching about the skull, and the post it stands on.
  const band: Wall = { at: (u, v, lift) => { const a = u * 2 * Math.PI; return [x * (0.945 + lift * 6) * Math.sin(a), H * mix(skirt + 0.01, skirt + 0.13, v), z * (0.945 + lift * 6) * Math.cos(a)]; }, round: () => (2 * Math.PI * x) / (H * 0.12) }, b = new Brush(cast, band, 0.002);
  if (w.has('etched') || w.has('gilded')) vine(b, gilt, gilt, 0.05, 0.95, 6, told.seed);
  if (w.has('plume')) cast.as(painted('#8c2f2a', '#5a1c1a', 0.9), () => { cast.stem([[0, H * 0.96, z * 0.3], [0, H * 1.24, 0], [0, H * 1.1, -z * 0.9], [0, H * 0.5, -z * 1.3]], [0.01, 0.04, 0.045, 0.01], 8); });
  cast.as(POST, () => { cast.bar([[0, 0, -z * 0.1], [0, H * 0.5, -z * 0.1]], [0.012, 0.012], 7); });
};

/** A shield: round, oval, kite, heater or a long carved board, its face to the front. */
const shield: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, w.has('round') ? 1 : 0.6, 0.12, 0.6), p = paintsOf(w, told, 'steel'), gilt = p.gilt ?? paintOf('gilt'), shape = w.one(['round', 'oval', 'heater', 'kite', 'long', 'square'] as const, 'round'), deep = Math.min(D * 0.9, 0.16 * W), ink = p.cloth ?? { ...p.skin, hex: lit(p.skin.hex, 0.45) };
  cast.use(p.skin);
  // The edge by the turn's angle: 1 is the frame's side.
  const edge = (a: number): V2 => { const s = Math.sin(a), c = Math.cos(a); if (w.has('arched')) { let lo = 0, hi = 3; for (let i = 0; i < 18; i += 1) { const r = (lo + hi) / 2, y = c * r; if (y < -1 || Math.abs(s) * r > (y < 0.1 ? 1 : 1 - Math.max(0, (y - 0.1) / 0.9) ** 1.9)) hi = r; else lo = r; } return [s * lo, c * lo]; } if (shape === 'round' || shape === 'oval') return [s, c]; if (shape === 'square') { const k = 1 / Math.max(Math.abs(s), Math.abs(c)); return [s * k, c * k]; } if (shape === 'long') return [Math.sign(s) * Math.abs(s) ** 0.8, c]; const q = c > 0.35 ? [s / Math.max(0.94, Math.abs(s)) * 1, shape === 'kite' ? c * 1 : 0.94] : [s * (1 + 0.12 * (1 + c)), c]; return [Math.max(-1, Math.min(1, (q[0] ?? 0) * (c > 0.35 ? 1.06 : 1))), q[1] ?? 0]; };
  const at = (t: number, u: number, lift = 0): V3 => { const [ex, ey] = edge(u * 2 * Math.PI); return [(W / 2) * ex * t, H / 2 + (H / 2) * ey * t, -D / 2 + 0.01 + deep * (1 - t * t) + (w.has('boss') && t < 0.24 ? 0.035 * Math.cos((t / 0.24) * Math.PI * 0.5) : 0) + lift]; };
  cast.lattice(10, 44, (i, j) => at(1 - i / 9, j / 44), { wrap: true, flip: true });
  cast.lattice(3, 44, (i, j) => at(1 - i / 2, j / 44, -0.012), { wrap: true });
  cast.stem(Array.from({ length: 45 }, (_, i) => at(1, i / 44, 0.002)), Array.from({ length: 45 }, () => 0.008), 6, {}, 1);
  const b = new Brush(cast, { at: (u, v, lift) => at(Math.max(0, 1 - v), -u, lift), round: (v) => 2 * Math.PI * Math.max(0.05, 1 - v) }, 0.003);
  if (w.has('mask')) { const g = (x: number, y: number): V2 => { const a = Math.atan2(x, y) / (2 * Math.PI); return [a, 1 - Math.hypot(x, y)]; }; for (const s of [-1, 1]) { b.over().blot(ink, ...g(s * 0.36, 0.42), () => 0.17, 16).over().blot(p.gilt ?? painted('#e8dcc0'), ...g(s * 0.36, 0.42), () => 0.08, 12); b.curve(ink, [g(s * 0.14, -0.38), g(s * 0.4, -0.5), g(s * 0.52, -0.3)], [0.05, 0.08, 0.04], 5); } b.stroke(ink, [g(0, 0.3), g(0.001, -0.16)], 0.08); for (const y of [0.72, -0.72]) for (let i = -3; i <= 3; i += 1) b.stroke(ink, [g(i * 0.12, y - 0.1), g(i * 0.12 + 0.05, y), g(i * 0.12, y + 0.1)], 0.035); return; }
  if (w.has('hide')) {
    // An ox's hide, white with black clouds, sewn round its edge.
    const g = (x: number, y: number): V2 => [Math.atan2(x, y) / (2 * Math.PI), 1 - Math.hypot(x, y)], spot = painted('#1d1a19', '#3a302a', 0.7);
    for (const [i, [x, y, r]] of ([[0.02, -0.12, 0.2], [0.62, 0.62, 0.24], [-0.6, 0.6, 0.22], [0.08, 0.5, 0.17], [-0.72, -0.08, 0.24], [0.74, 0.1, 0.19], [-0.42, -0.62, 0.22], [0.52, -0.52, 0.25], [0.02, 0.86, 0.12], [-0.3, 0.18, 0.12], [0.36, 0.2, 0.13]] as const).entries()) b.blot(spot, ...g(x, y), (a) => r * (0.74 + 0.2 * Math.sin(2 * a + i * 2.1) + 0.14 * Math.sin(3 * a + i)), 18);
    b.over().ring(ink, 0.0, 0.06, 44); return;
  }
  if (w.has('plain')) return;
  b.ring(gilt, 0.05, 0.075, 44).ring(gilt, 0.27, 0.285, 44); vine(b, gilt, gilt, 0.08, 0.265, 7, told.seed);
  if (w.has('battle')) for (let i = 0; i < 7; i += 1) b.person(gilt, ink, i / 7, 0.32, 0.36, told.seed + i); else { b.row(gilt, 'tongue', 0.32, 0.5, 12); b.over().blot(gilt, 0, 0.995, (a) => 0.2 + 0.05 * Math.cos(8 * a), 32); }
};

/** A breastplate, a cuirass or a coat of mail on its stand; `full` stands a whole harness, `half` one to the thighs. */
const armour: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, w.has('full') ? 0.4 : 0.8, w.has('full') ? 0.28 : 0.5, w.has('full') ? 1.8 : 0.6), p = paintsOf(w, told, 'steel'), gilt = p.gilt ?? paintOf('gilt'), y0 = w.has('full') ? H * 0.52 : 0.06 * H, y1 = w.has('full') ? H * 0.83 : H * 0.98, x = (w.has('full') ? 0.34 : 0.42) * W, z = 0.36 * D, h = y1 - y0;
  cast.use(p.skin);
  cast.lattice(13, 30, (i, j) => { const t = Math.max(0, Math.min(1, i / 12)), a = (j / 30) * 2 * Math.PI, r = t < 0.22 ? mix(0.92, 0.72, t / 0.22) : t < 0.7 ? mix(0.72, 1, Math.sin(((t - 0.22) / 0.48) * Math.PI * 0.5)) : mix(1, 0.42, ((t - 0.7) / 0.3) ** 2.4), keel = 0.12 * Math.max(0, Math.cos(a)) ** 6 * Math.sin(t * Math.PI); return [x * r * Math.sin(a), y0 + h * t, z * (r + keel) * Math.cos(a)]; }, { wrap: true });
  cast.as(gilt, () => { cast.stem(Array.from({ length: 17 }, (_, i): V3 => [x * 0.44 * Math.sin((i / 8) * Math.PI), y1 - 0.004, z * 0.46 * Math.cos((i / 8) * Math.PI)]), Array.from({ length: 17 }, () => 0.012), 6, {}, 1); if (w.has('etched') || w.has('gilded')) { const b = new Brush(cast, { at: (u, v, lift) => [x * 0.98 * Math.sin((u - 0.5) * 2.2), y0 + h * mix(0.4, 0.8, v), z * (1.02 + 0.1 * Math.max(0, Math.cos((u - 0.5) * 2.2)) ** 6) * Math.cos((u - 0.5) * 2.2) + lift + 0.004], round: () => (2.2 * x) / (0.4 * h) }, 0.002); vine(b, gilt, gilt, 0.05, 0.95, 3, told.seed); } });
  if (w.has('full') || w.has('arms')) {
    for (const s of [-1, 1]) { const sy = y1 - 0.12 * h; cast.ball([s * x * 1.12, sy, 0], [x * 0.34, h * 0.16, z * 0.62], 14, 9); for (let i = 0; i < 3; i += 1) cast.put([s * x * 1.2, sy - h * (0.1 + 0.06 * i), 0], rotZ(-s * 12), 1, () => { cast.turn([[x * 0.27, 0], [x * 0.3, h * 0.07]], 12); }); cast.stem([[s * x * 1.24, sy - h * 0.1, 0], [s * x * 1.34, sy - h * 0.42, 0.02], [s * x * 1.32, sy - h * 0.5, 0.04], [s * x * 1.2, sy - h * 0.86, z * 0.5]], [x * 0.2, x * 0.19, x * 0.23, x * 0.15], 10, {}, 3); cast.ball([s * x * 1.18, sy - h * 0.95, z * 0.56], [x * 0.14, h * 0.09, x * 0.17], 10, 7); }
  }
  if (w.has('full')) {
    for (let i = 0; i < 4; i += 1) cast.put([0, y0 - H * 0.02 * i, 0], I3, [x * (0.94 + 0.05 * i), H * 0.025, z * (1 + 0.05 * i)], () => { cast.turn([[1.05, 0], [0.98, 1]], 24); });
    for (const s of [-1, 1]) { const lx = s * x * 0.48; cast.stem([[lx, y0 - 0.02, 0], [lx, H * 0.4, 0.01], [lx, H * 0.29, 0.02], [lx, H * 0.2, -0.01], [lx, H * 0.06, 0]], [x * 0.4, x * 0.35, x * 0.27, x * 0.29, x * 0.17], 12, {}, 4); cast.ball([lx, H * 0.29, 0.03], [x * 0.29, H * 0.035, x * 0.32], 12, 7); cast.stem([[lx, H * 0.03, -0.02], [lx * 1.1, H * 0.03, z * 0.5], [lx * 1.2, H * 0.018, z * 1.0]], [x * 0.19, x * 0.2, x * 0.1], 9, { flat: 0.8 }); }
    const c = y1 + H * 0.085; cast.lattice(9, 24, (i, j) => { const t = Math.max(0, Math.min(1, i / 8)), a = (j / 24) * 2 * Math.PI, r = t < 0.3 ? mix(0.8, 0.95, t / 0.3) : Math.cos(((t - 0.3) / 0.7) * Math.PI * 0.5) ** 0.6; return [H * 0.055 * r * Math.sin(a), y1 - H * 0.01 + H * 0.18 * t, H * 0.07 * r * Math.cos(a)]; }, { wrap: true }); cast.stem([[0, c - H * 0.045, H * 0.05], [0, c, H * 0.088], [0, c + H * 0.03, H * 0.06]], [H * 0.032, H * 0.024, H * 0.034], 10, { flat: 0.6 }); cast.as(painted('#0f0c0b'), () => { cast.bar([[-H * 0.03, c + H * 0.028, H * 0.078], [H * 0.03, c + H * 0.028, H * 0.078]], [0.004, 0.004], 4); });
    cast.stem([[0, y1 + H * 0.17, H * 0.05], [0, y1 + H * 0.19, 0], [0, y1 + H * 0.14, -H * 0.065]], [0.004, H * 0.012, 0.004], 5, { front: [1, 0, 0], flat: 0.3 });
  } else cast.as(POST, () => { cast.bar([[0, 0, 0], [0, y0 + 0.02, 0]], [0.014, 0.014], 7); cast.put([0, 0, 0], I3, [W * 0.3, 1, D * 0.3], () => { cast.turn([[1, 0], [1, 0.014, 1], [0, 0.016]], 20); }); });
};

const gauntlet: Maker = (cast, w, told) => { const [, H] = dims(told, 0.45, 0.5, 0.3), p = paintsOf(w, told, 'steel'); cast.use(p.skin); cast.turn([[H * 0.26, 0], [H * 0.25, H * 0.02, 1], [H * 0.16, H * 0.4], [H * 0.14, H * 0.46]], 16); for (let i = 0; i < 4; i += 1) cast.put([0, H * (0.44 + 0.05 * i), 0], I3, [1, 1, 0.6], () => { cast.turn([[H * 0.17, 0], [H * 0.165, H * 0.06]], 14); }); for (let i = 0; i < 4; i += 1) cast.stem([[H * (-0.115 + 0.077 * i), H * 0.64, 0], [H * (-0.12 + 0.08 * i), H * 0.8, 0.012], [H * (-0.12 + 0.08 * i), H * (0.95 + (i === 1 ? 0.04 : 0)), 0.03]], [H * 0.042, H * 0.038, H * 0.026], 7); cast.stem([[H * 0.16, H * 0.52, 0], [H * 0.25, H * 0.64, 0.02], [H * 0.25, H * 0.76, 0.035]], [H * 0.045, H * 0.04, H * 0.026], 7); };

/** Bits, spurs, stirrups and harness mounts. */
const tack: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 1.1, 0.4, 0.16), p = paintsOf(w, told, 'steel'), r = 0.03 * Math.min(W, H) + 0.002;
  cast.use(p.skin);
  if (w.has('spur')) { cast.stem([[-W * 0.36, H * 0.4, 0.08 * W], [-W * 0.3, H * 0.46, -0.1 * W], [0, H * 0.5, -0.24 * W], [W * 0.3, H * 0.46, -0.1 * W], [W * 0.36, H * 0.4, 0.08 * W]], [r, r * 1.2, r * 1.6, r * 1.2, r], 8, {}, 5); cast.stem([[0, H * 0.5, -0.24 * W], [0, H * 0.62, -0.42 * W], [0, H * 0.6, -0.56 * W]], [r * 1.4, r, r * 0.8], 7); cast.put([0, H * 0.6, -0.6 * W], rotY(90), 1, () => { for (let i = 0; i < 8; i += 1) cast.put([0, 0, 0], rotZ(i * 45), 1, () => { cast.stem([[0, 0, 0], [0, 0.1 * W, 0]], [r * 0.8, r * 0.1], 5, { flat: 0.4 }); }); }); return; }
  if (w.has('stirrup')) { cast.stem([[0, H, 0], [-W * 0.3, H * 0.86, 0], [-W * 0.48, H * 0.3, 0], [-W * 0.42, H * 0.04, 0], [W * 0.42, H * 0.04, 0], [W * 0.48, H * 0.3, 0], [W * 0.3, H * 0.86, 0], [0, H, 0]], [r, r * 1.2, r * 1.6, r * 2, r * 2, r * 1.6, r * 1.2, r], 8, {}, 3); return; }
  // The mouth bar between two cheek pieces, each worked as a beast or a scroll.
  cast.bar([[-W * 0.4, H * 0.5, 0], [0, H * 0.46, 0.02], [W * 0.4, H * 0.5, 0]], [r, r * 1.2, r], 8);
  for (const s of [-1, 1]) cast.put([s * W * 0.4, H * 0.5, 0], rotY(s * 25), 1, () => { if (w.has('beast')) { cast.stem([[-0.18 * W, 0, 0], [0, H * 0.06, 0], [0.16 * W, H * 0.04, 0], [0.22 * W, H * 0.24, 0]], [r * 2, r * 2.8, r * 2.6, r * 1.6], 8, { flat: 0.6 }); for (const q of [-0.16, -0.08, 0.08, 0.16]) cast.stem([[q * W, 0, 0], [q * W * 1.1, -H * 0.36, 0]], [r * 1.2, r * 0.7], 6); cast.stem([[0.22 * W, H * 0.24, 0], [0.29 * W, H * 0.2, 0]], [r * 1.7, r], 7); cast.stem([[-0.18 * W, H * 0.02, 0], [-0.26 * W, H * 0.16, 0], [-0.2 * W, H * 0.3, 0]], [r, r * 0.8, r * 0.5], 6); } else { cast.stem([[0, H * 0.46, 0], [0.04 * W, H * 0.2, 0], [0, 0, 0], [-0.04 * W, -H * 0.24, 0], [0.03 * W, -H * 0.48, 0]], [r, r * 1.3, r * 1.7, r * 1.2, r], 8, { flat: 0.6 }, 4); cast.ball([0, 0, 0.004], [r * 3, r * 3, r * 1.2], 10, 6); } });
};

/** A shaffron, the plate over a horse's face. */
const shaffron: Maker = (cast, w, told) => { const [W, H, D] = dims(told, 0.45, 0.45, 0.6), p = paintsOf(w, told, 'steel'), gilt = p.gilt ?? paintOf('gilt'); cast.use(p.skin); const at = (t: number, a: number, k = 1): V3 => { const r = mix(0.62, 1, Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.5)); return [(W / 2) * r * Math.sin(a) * k, H * t, -D / 2 + D * 0.86 * Math.cos(a) * r * k]; }; cast.lattice(11, 17, (i, j) => at(i / 10, ((j / 16) * 2 - 1) * 1.45)); cast.lattice(11, 17, (i, j) => at(i / 10, ((j / 16) * 2 - 1) * 1.45, 0.95), { flip: true }); for (const s of [-1, 1]) { cast.ball([s * W * 0.36, H * 0.66, -D * 0.05], [W * 0.13, H * 0.05, D * 0.16], 12, 7); cast.stem([[s * W * 0.26, H * 0.97, -D * 0.1], [s * W * 0.3, H * 1.12, -D * 0.14]], [W * 0.09, W * 0.02], 8, { flat: 0.6 }); } cast.as(gilt, () => { vine(new Brush(cast, { at: (u, v, l) => at(mix(0.05, 0.6, v), (u - 0.5) * 1.1, 1.012 + l), round: () => W / (0.55 * H) }, 0.002), gilt, gilt, 0, 1, 1, told.seed); cast.ball([0, H * 0.78, D * 0.36], [W * 0.09, W * 0.09, D * 0.05], 12, 6); }); };

export const ARMS: Readonly<Record<string, Maker>> = { sword, polearm, gun, 'war-bow': bow, warclub: club, helm: helmet, buckler: shield, armour, gauntlet, tack, shaffron };
