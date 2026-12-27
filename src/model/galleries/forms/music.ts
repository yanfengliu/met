/** Musical instruments, each upright on its foot or stand as its case shows it. Metres. Worker-safe. */
import { I3, mix, rotX, rotY, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat, vine } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, leg, scroll, turned } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims, legOf } from './seats.js';
import { paintsOf, Words } from './work.js';
import type { Maker } from './work.js';

const EBONY = painted('#1d1917', '#0f0c0b', 0.35), IVORY = painted('#ece4cf', '#c4b48c', 0.35), GUT = painted('#e4dcc4', '#c4b48c', 0.5), BRASS = paintOf('brass'), HOLE = painted('#120e0c', '#0a0807', 0.9), SKIN = painted('#dccdaa', '#a08a5a', 0.8);
/** A flat plate of the outline `at(t)` (`t` once round, front side), `z0` to `z1`, its edge between them; the faces swell by `arch`, a waisted body's from its edge to its middle line at every height. */
function plate(cast: Cast, at: (t: number) => V2, n: number, z0: number, z1: number, arch: number, belly?: Paint, waisted = false): void {
  const rim = Array.from({ length: n }, (_, i) => at(i / n)), cy = rim.reduce((s, p) => s + p[1], 0) / n, cx = rim.reduce((s, p) => s + p[0], 0) / n;
  const tall = Math.max(...rim.map((p) => p[1])), swell = (y: number): number => (waisted ? 1 - Math.abs((2 * y) / tall - 1) ** 5 : 1);
  const face = (z: number, way: 1 | -1): void => { cast.lattice(5, n, (i, j) => { const k = 1 - i / 4, p = at(j / n); return [cx + (p[0] - cx) * k, waisted ? p[1] : cy + (p[1] - cy) * k, z + way * arch * (1 - k ** 3) * swell(p[1])]; }, { wrap: true, flip: way > 0 }); };
  if (belly) cast.as(belly, () => { face(z1, 1); }); else face(z1, 1);
  face(z0, -1);
  cast.lattice(3, n, (i, j) => { const p = at(j / n); return [p[0], p[1], mix(z0, z1, i / 2)]; }, { wrap: true, flip: true });
}
const strings = (cast: Cast, n: number, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, paint = GUT): void => { cast.as(paint, () => { for (let i = 0; i < n; i += 1) { const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; cast.bar([[u * x0, y0, z0], [u * x1, y1, z1]], [0.0011, 0.0011], 3); } }); };

/** Half the breadth of a waisted body, a share of its broadest, at shares of its height from the foot up: a violin with its four corners, a viol with sloping shoulders, a guitar. */
const BOUTS: Readonly<Record<'violin' | 'viol' | 'guitar', readonly V2[]>> = {
  violin: [[0, 0], [0.36, 0.004], [0.64, 0.03], [0.82, 0.065], [0.94, 0.115], [1, 0.19], [0.985, 0.26], [0.91, 0.33], [0.83, 0.375], [0.86, 0.4], [0.93, 0.42], [0.8, 0.437], [0.66, 0.47], [0.56, 0.53], [0.54, 0.58], [0.58, 0.63], [0.67, 0.67], [0.8, 0.695], [0.735, 0.712], [0.72, 0.74], [0.78, 0.79], [0.8, 0.84], [0.76, 0.9], [0.64, 0.95], [0.42, 0.985], [0.16, 1], [0, 1]],
  viol: [[0, 0], [0.42, 0.006], [0.68, 0.03], [0.85, 0.07], [0.96, 0.13], [1, 0.2], [0.97, 0.28], [0.88, 0.36], [0.86, 0.39], [0.92, 0.405], [0.76, 0.43], [0.63, 0.48], [0.57, 0.54], [0.59, 0.6], [0.68, 0.645], [0.82, 0.665], [0.76, 0.69], [0.75, 0.74], [0.72, 0.8], [0.6, 0.87], [0.4, 0.935], [0.22, 0.98], [0.14, 1], [0, 1]],
  guitar: [[0, 0], [0.4, 0.004], [0.66, 0.026], [0.84, 0.066], [0.96, 0.13], [1, 0.21], [0.97, 0.3], [0.88, 0.39], [0.77, 0.47], [0.71, 0.54], [0.7, 0.6], [0.735, 0.68], [0.775, 0.76], [0.775, 0.83], [0.73, 0.9], [0.6, 0.956], [0.38, 0.99], [0.16, 1], [0, 1]],
};
/** Once round such a body, `t` from the top down one side and up the other, in even steps along its edge. */
function along(half: readonly V2[], x: number, b: number): (t: number) => V2 {
  const pts = [...half].reverse().map(([u, v]): V2 => [u * x, v * b]), far = [0];
  for (let i = 1; i < pts.length; i += 1) { const a = pts[i - 1] ?? [0, 0], c = pts[i] ?? a; far.push((far[i - 1] ?? 0) + Math.hypot(c[0] - a[0], c[1] - a[1])); }
  const whole = far.at(-1) ?? 1;
  return (t) => {
    const u = t - Math.floor(t), down = u <= 0.5, want = (down ? 2 * u : 2 - 2 * u) * whole;
    let k = 1; while (k < far.length - 1 && (far[k] ?? 0) < want) k += 1;
    const a = pts[k - 1] ?? [0, 0], c = pts[k] ?? a, f = Math.max(0, Math.min(1, (want - (far[k - 1] ?? 0)) / Math.max(1e-6, (far[k] ?? 0) - (far[k - 1] ?? 0))));
    return [(down ? 1 : -1) * mix(a[0], c[0], f), mix(a[1], c[1], f)];
  };
}

/** Bowed and plucked strings: a body's outline, a neck, a head. */
const strung: Maker = (cast, w, told) => {
  const kind = w.one(['violin', 'viol', 'guitar', 'lute', 'archlute', 'banjo', 'sitar', 'mandolin', 'spike', 'rebab', 'zither'] as const, 'violin'), bodyWide = { violin: 0.35, viol: 0.36, guitar: 0.37, lute: 0.42, archlute: 0.22, banjo: 0.33, sitar: 0.3, mandolin: 0.32, spike: 0.16, rebab: 0.22, zither: 0.24 }[kind];
  const [W, H, D] = dims(told, bodyWide, kind === 'viol' ? 0.22 : 0.14, 0.6), p = paintsOf(w, told, 'red wood'), belly = p.white ?? { ...p.skin, hex: lit(p.skin.hex, 1.2) }, low = { violin: 0.6, viol: 0.56, guitar: 0.49, lute: 0.62, archlute: 0.34, banjo: 0.36, sitar: 0.3, mandolin: 0.56, spike: 0.2, rebab: 0.55, zither: 0.98 }[kind], x = W / 2, b = H * low, deep = Math.min(D, 0.24 * W + 0.01);
  cast.use(p.skin);
  if (kind === 'zither') { plate(cast, (t) => { const a = t * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a); return [x * Math.sign(s) * Math.abs(s) ** 0.3, H / 2 + (H / 2) * Math.sign(c) * Math.abs(c) ** 0.3]; }, 40, -deep / 2, deep / 2, 0.012, belly); strings(cast, 13, x * 0.8, H * 0.05, x * 0.8, H * 0.95, deep * 0.62, deep * 0.62); cast.as(IVORY, () => { for (let i = -5; i <= 5; i += 2) cast.stem([[i * x * 0.15, H * (0.45 + 0.035 * i), deep / 2], [i * x * 0.15, H * (0.45 + 0.035 * i), deep / 2 + 0.02]], [0.012, 0.004], 4); }); return; }
  const waisted = kind === 'violin' || kind === 'viol' || kind === 'guitar' ? along(BOUTS[kind], x, b) : null;
  const outline = (t: number): V2 => {
    if (waisted) return waisted(t);
    const a = t * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a), y = b / 2 + (b / 2) * c, v = y / b;
    return [x * Math.sign(s) * Math.abs(s) ** 0.9 * (1 - 0.72 * Math.max(0, v - 0.35) ** 1.5), y];
  };
  if (kind === 'banjo' || kind === 'spike') {
    const r = Math.min(x, b / 2); cast.put([0, r, 0], rotX(90), 1, () => { cast.turn([[r * 0.9, -deep / 2], [r, -deep * 0.3], [r, deep * 0.4], [r * 1.02, deep / 2, 1], [r * 0.95, deep / 2]], 28); cast.as(SKIN, () => { cast.turn([[r * 0.95, deep / 2], [0, deep / 2 + 0.001]], 28); }); });
    if (kind === 'spike') cast.bar([[0, 0, 0], [0, -0.0001, 0]], [0.004, 0.004], 5);
  } else if (kind === 'lute' || kind === 'archlute' || kind === 'mandolin' || kind === 'sitar' || kind === 'rebab') {
    // A ribbed bowl behind a flat belly.
    cast.lattice(9, 41, (i, j) => { const t = i / 8, a = ((j / 40) - 0.5) * Math.PI, [ox, y] = outline(t * 0.5 + 0.0001), r = Math.max(0.002, Math.abs(ox)); return [r * Math.sin(-a), y, -r * Math.cos(a) * Math.min(1, D / W * 1.5)]; }, { flip: true, shade: (_, j) => (Math.round(j) % 4 === 0 ? 0.62 : 1) });
    plate(cast, outline, 48, -0.006, 0.003, 0.004, kind === 'rebab' ? SKIN : belly);
  } else plate(cast, outline, 96, -deep / 2, deep / 2, kind === 'guitar' ? 0.001 : 0.012, belly, true);
  const f = kind === 'violin' || kind === 'viol' || kind === 'guitar' ? deep / 2 : kind === 'banjo' || kind === 'spike' ? deep / 2 : 0.004, br = new Brush(cast, flat(W, b, 0, f + (kind === 'violin' || kind === 'viol' ? 0.009 : 0.003)), 0.002);
  if (kind === 'violin' || kind === 'viol') for (const s of [-1, 1]) br.curve(HOLE, [[0.5 + s * 0.17, 0.62], [0.5 + s * 0.2, 0.56], [0.5 + s * 0.24, 0.44], [0.5 + s * 0.29, 0.4]], [0.028, 0.012, 0.028], 4); else if (kind !== 'banjo' && kind !== 'spike') { const at = kind === 'guitar' ? 0.66 : 0.6; br.blot(EBONY, 0.5, at, () => 0.11, 26).over().blot(HOLE, 0.5, at, () => 0.09, 24).over(); for (let i = 0; i < 6; i += 1) br.stroke(belly, [[0.5 + ((0.09 * b) / W) * Math.sin((i / 6) * Math.PI), at + 0.09 * Math.cos((i / 6) * Math.PI)], [0.5 - ((0.09 * b) / W) * Math.sin((i / 6) * Math.PI), at - 0.09 * Math.cos((i / 6) * Math.PI)]], 0.008); }
  // Neck, fingerboard, head with its pegs.
  const n = Math.max(0.012, 0.09 * W) * (kind === 'sitar' ? 1.5 : 1), top = H * (kind === 'lute' || kind === 'mandolin' ? 0.9 : kind === 'archlute' ? 0.99 : 0.88), head = f + 0.006;
  cast.stem([[0, b * 0.97, f - n * 0.6], [0, mix(b, top, 0.5), f - n * 0.45], [0, top, f - n * 0.5]], [n * 1.1, n * 0.85, n * 0.8], 8);
  if (kind === 'violin' || kind === 'viol') {
    // Carry the ebony fingerboard over the arched belly on the front of the maple neck.
    board(cast, [-n * 0.69, b * 0.95, f - 0.003], [n * 0.69, top, f + 0.016], 0.002, 0.16);
    cast.as(EBONY, () => { cast.box([-n * 0.85, top - 0.004, f + 0.017], [n * 0.85, top + 0.001, f + 0.023]); });
  }
  cast.as(EBONY, () => { board(cast, [-n * 0.85, b * (kind === 'violin' || kind === 'viol' ? 0.66 : 0.98), f + (kind === 'violin' || kind === 'viol' ? 0.014 : 0.002)], [n * 0.85, top, f + 0.02], 0.002, 0.4); });
  if (kind !== 'violin' && kind !== 'viol') cast.as(IVORY, () => { for (let i = 1; i < 9; i += 1) cast.box([-n * 0.86, mix(b, top, i / 9.5), f + 0.02], [n * 0.86, mix(b, top, i / 9.5) + 0.002, f + 0.0212], 'b'); });
  if (kind === 'violin' || kind === 'viol') cast.stem([[0, top, f - n * 0.3], [0, H * 0.95, f - n * 1.0], [0, H * 0.985, f - n * 0.4], [0, H * 0.99, f + n * 0.5], [0, H * 0.965, f + n * 0.4]], [n * 0.75, n * 0.65, n * 0.6, n * 0.5, n * 0.35], 8, { front: [1, 0, 0], flat: 1.1 }, 4);
  else if (kind === 'lute' || kind === 'mandolin') cast.put([0, top, f - n * 0.3], rotX(-78), 1, () => { board(cast, [-n * 0.8, 0, -0.012], [n * 0.8, H * 0.16, 0.008], 0.003, 0.4); });
  else board(cast, [-n, top, f - n * 0.7], [n, H, f + 0.004], 0.004, 0.4);
  const pegs = kind === 'violin' || kind === 'viol' ? 4 : kind === 'spike' ? 2 : 6;
  cast.as(EBONY, () => { for (let i = 0; i < pegs; i += 1) { const s = i % 2 ? 1 : -1, y = kind === 'lute' || kind === 'mandolin' ? top : mix(top, H, (i + 0.8) / (pegs + 0.8)), z = kind === 'lute' || kind === 'mandolin' ? f - n * 0.3 - H * 0.02 * (i + 1) : f - n * 0.4; cast.stem([[s * n * 0.6, y, z], [s * n * 1.7, y, z], [s * n * 2.4, y, z]], [n * 0.14, n * 0.13, n * 0.34], 6, { front: [0, 0, 1], flat: 1.6 }); } });
  const y0 = b * (kind === 'violin' || kind === 'viol' ? 0.17 : 0.14), yb = b * (kind === 'violin' || kind === 'viol' ? 0.46 : 0.24), z = f + (kind === 'violin' || kind === 'viol' ? 0.034 : 0.014);
  cast.as(EBONY, () => { if (kind === 'violin' || kind === 'viol') cast.stem([[0, b * 0.02, f + 0.008], [0, y0 + b * 0.1, z - 0.006]], [n * 0.45, n * 0.95], 6, { flat: 0.24 }); });
  cast.as({ ...p.skin, hex: lit(p.skin.hex, 0.8) }, () => { board(cast, [-n * 1.25, yb - 0.003, f], [n * 1.25, yb + 0.003, z - 0.001], 0.0015, 0.4); });
  const m = kind === 'violin' ? 4 : kind === 'spike' || kind === 'rebab' ? 2 : 6; strings(cast, m, n * 0.8, yb, n * 0.6, top, z, f + 0.022); if (kind === 'violin' || kind === 'viol') strings(cast, m, n * 0.6, y0 + b * 0.08, n * 0.8, yb, z - 0.006, z);
  if (kind === 'archlute') strings(cast, 6, x * 0.35, yb, n * 0.7, H * 0.97, z, head);
  // Inlay: a check of ivory just within the edge.
  if (kind === 'violin' || kind === 'viol') {
    const check = w.has('inlaid');
    // Follow the arched table, including its four points. The Amati alternates dark and pale strips.
    cast.as(EBONY, () => {
      cast.lattice(2, 192, (i, j) => {
        const [u, v] = outline(j / 192), k = 0.949 + 0.025 * i, y = b * 0.5 + (v - b * 0.5) * k;
        return [u * k, y, f + 0.0024 + 0.012 * (1 - k ** 3) * (1 - Math.abs(2 * y / b - 1) ** 5)];
      }, { wrap: true, paint: (_, j) => check && Math.floor(j / 2) % 2 === 0 ? IVORY : EBONY });
    });
  } else if (w.has('inlaid')) for (let i = 0; i < 64; i += 1) { const [px, py] = outline((i + 0.5) / 64); if (py < b * 0.97) br.blot(i % 2 ? IVORY : EBONY, 0.5 + (0.93 * px) / W, 0.45 + 0.945 * (py / b - 0.45), () => 0.016, 4); }
};

const harp: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.5, 0.22, 1), p = paintsOf(w, told, 'gilt'), x = W / 2;
  cast.use(p.skin);
  if (w.has('arched')) { cast.stem([[-x * 0.7, H * 0.12, 0], [0, H * 0.06, 0], [x * 0.5, H * 0.16, 0]], [D * 0.3, D * 0.42, D * 0.3], 10, { flat: 0.8 }); cast.stem([[x * 0.4, H * 0.14, 0], [x * 0.9, H * 0.45, 0], [x * 0.7, H * 0.86, 0], [x * 0.2, H, 0]], [0.018, 0.015, 0.012, 0.008], 8, {}, 4); for (let i = 0; i < 9; i += 1) { const t = i / 8; cast.as(GUT, () => { cast.bar([[mix(x * 0.2, -x * 0.6, t), H * 0.13, 0], [mix(x * 0.78, x * 0.26, t), mix(H * 0.5, H * 0.96, t), 0]], [0.0011, 0.0011], 3); }); } return; }
  // The box slopes up from the foot, the neck curves back to the pillar.
  const box0: V3 = [-x * 0.55, H * 0.06, 0], box1: V3 = [x * 0.78, H * 0.86, 0], pillar = -x * 0.72;
  cast.stem([box0, [mix(box0[0], box1[0], 0.5), mix(box0[1], box1[1], 0.5), 0], box1], [D * 0.42, D * 0.32, D * 0.16], 9, { flat: 0.7 });
  turned(cast, [pillar, H * 0.04, 0], [[0.05, 0], [0.036, H * 0.05, 1], [0.026, H * 0.08], [0.022, H * 0.74, 1], [0.036, H * 0.77], [0.045, H * 0.82, 1], [0.03, H * 0.84]], 14);
  cast.stem([[pillar, H * 0.88, 0], [-x * 0.4, H * 0.99, 0], [x * 0.05, H * 0.86, 0], [x * 0.45, H * 0.82, 0], [x * 0.78, H * 0.88, 0]], [0.036, 0.034, 0.028, 0.026, 0.024], 8, { flat: 0.7 }, 4); scroll(cast, [pillar - 0.03, H * 0.9, 0.012], [pillar + 0.1, H * 0.99, 0.012], 0.012, -0.24);
  board(cast, [pillar - 0.05, 0, -D * 0.4], [box0[0] + 0.12, H * 0.07, D * 0.4], 0.01, 0.2);
  cast.as(GUT, () => { for (let i = 0; i < 22; i += 1) { const t = (i + 1) / 23, bx = mix(box0[0], box1[0], t) - 0.01, by = mix(box0[1], box1[1], t), nx = mix(pillar + 0.05, x * 0.72, t), ny = H * (0.86 + 0.09 * Math.max(0, 1 - t * 2.4) - 0.04 * Math.sin(t * Math.PI)); cast.bar([[bx, by, 0], [mix(nx, bx, 0.25), ny, 0]], [0.0011, 0.0011], 3); } });
};

/** Pianos, harpsichords, clavichords, virginals and organs. */
const keyboard: Maker = (cast, w, told) => {
  const upright = w.has('organ') || w.has('upright'), [W, H, D] = dims(told, upright ? 0.55 : 1.05, w.has('grand') ? 2 : 0.5, upright ? 2.2 : 0.95), p = paintsOf(w, told, 'red wood'), gilt = p.gilt ?? BRASS;
  cast.use(p.skin);
  const keys = (x0: number, x1: number, y: number, z0: number, z1: number): void => {
    cast.as(IVORY, () => { cast.box([x0, y - 0.012, z0], [x1, y, z1], 'bd'); });
    const n = Math.max(12, Math.round((x1 - x0) / 0.0235)); cast.as(HOLE, () => { for (let i = 1; i < n; i += 1) cast.box([mix(x0, x1, i / n) - 0.0008, y, z0], [mix(x0, x1, i / n) + 0.0008, y + 0.0005, z1], 'blrd'); }); cast.as(EBONY, () => { for (let i = 0; i < n; i += 1) if (![2, 6].includes(i % 7)) cast.box([mix(x0, x1, (i + 0.72) / n), y, z0], [mix(x0, x1, (i + 1.28) / n), y + 0.01, mix(z0, z1, 0.62)], 'b'); });
  };
  if (upright) {
    // A case with its keys at the waist and a screen of pipes over them.
    const y = Math.min(0.75, H * 0.38), z = D / 2; board(cast, [-W / 2, 0, -z], [W / 2, y - 0.05, z * 0.6], 0.008, 0.2); board(cast, [-W / 2, y - 0.05, -z], [W / 2, y, z], 0.006, 0.2); board(cast, [-W / 2, y, -z], [W / 2, H * 0.98, 0], 0.008, 0.2); keys(-W * 0.4, W * 0.4, y + 0.013, z * 0.1, z * 0.7);
    cast.as(w.has('organ') ? paintOf('pewter') : gilt, () => { const n = Math.round(W / 0.075); for (let i = 0; i < n; i += 1) { const u = (i + 0.5) / n, k = 0.55 + 0.4 * Math.abs(Math.cos(u * Math.PI * 2)), r = (W * 0.42) / n; cast.put([mix(-W * 0.45, W * 0.45, u), y + 0.06, r * 0.8], I3, 1, () => { cast.turn([[r * 0.3, 0], [r, 0.07, 1], [r, (H * 0.94 - y) * k], [r * 0.7, (H * 0.94 - y) * k, 1], [0, (H * 0.94 - y) * k - 0.01]], 9); cast.as(HOLE, () => { cast.box([-r * 0.5, 0.075, r * 0.86], [r * 0.5, 0.1, r * 1.01], ''); }); }); } });
    board(cast, [-W * 0.52, H * 0.95, -z], [W * 0.52, H, z * 0.3], 0.01, 0.2); for (const s of [-1, 1]) scroll(cast, [s * W * 0.1, H * 0.985, z * 0.32], [s * W * 0.46, H * 0.96, z * 0.32], 0.014, 0.12 * s); return;
  }
  const y = H * (w.has('open') ? 0.62 : 0.84), t = Math.min(0.24, H * 0.24), turn = W >= D * 1.25 && w.has('grand') ? 90 : 0, bw = w.has('grand') ? (turn ? D : W) : W, bd = w.has('grand') ? (turn ? W : D) : D;
  cast.put([0, 0, 0], rotY(turn), 1, () => {
    if (w.has('grand')) {
      const side = (u: number): V2 => u < 0.16 ? [bw / 2, bd / 2 - (u / 0.16) * bd * 0.3] : u < 0.62 ? (() => { const s = (u - 0.16) / 0.46; return [mix(bw / 2, -bw * 0.18, s * s * (3 - 2 * s)), bd * 0.2 - s * bd * 0.68] as const; })() : u < 0.7 ? [mix(-bw * 0.18, -bw / 2, (u - 0.62) / 0.08), -bd / 2 + 0.02 * bd * (1 - (u - 0.62) / 0.08)] : [-bw / 2, mix(-bd / 2, bd / 2, (u - 0.7) / 0.3)];
      cast.grid(2, 41, (i, j) => { const [a, b] = side(j / 40); return [a, mix(y - t, y, i), b]; }); cast.grid(2, 41, (i, j) => { const [a, b] = side(j / 40); return [a * 0.97, mix(y - 0.06, y, i), b * 0.98]; }, { flip: true });
      cast.as(p.white ?? paintOf('pale wood'), () => { const c = cast.vertex(-bw * 0.12, y - 0.06, 0, 0, 1, 0), rim = Array.from({ length: 41 }, (_, j) => { const [a, b] = side(j / 40); return cast.vertex(a * 0.97, y - 0.06, b * 0.98, 0, 1, 0); }); for (let j = 0; j < 40; j += 1) cast.tri(c, rim[j] ?? c, rim[j + 1] ?? c); });
      cast.box([-bw / 2, y - t, bd / 2 - 0.02], [bw / 2, y - 0.09, bd / 2], 'd'); board(cast, [-bw / 2, y - 0.1, bd * 0.32], [bw / 2, y - 0.085, bd / 2], 0.003, 0.3); keys(-bw * 0.42, bw * 0.42, y - 0.06, bd * 0.36, bd * 0.485); cast.as(EBONY, () => { board(cast, [-bw * 0.46, y - 0.085, bd * 0.32], [bw * 0.46, y + 0.01, bd * 0.355], 0.003, 0.3); });
      cast.as(BRASS, () => { for (let i = 0; i < 30; i += 1) { const xx = mix(-bw * 0.42, bw * 0.4, i / 29), end = mix(-bd * 0.42, bd * 0.12, (i / 29) ** 1.4); cast.box([xx, y - 0.042, end], [xx + 0.0012, y - 0.0408, bd * 0.3], 'lrbd'); } });
      if (w.has('open')) cast.put([-bw / 2, y, 0], rotZ(68), 1, () => { cast.grid(2, 41, (i, j) => { const [a, b] = side(j / 40); return [(a + bw / 2) * i, 0, b]; }); cast.grid(2, 41, (i, j) => { const [a, b] = side(j / 40); return [(a + bw / 2) * i, 0.012, b]; }, { flip: true }); cast.grid(2, 41, (i, j) => { const [a, b] = side(j / 40); return [a + bw / 2, 0.012 * i, b]; }); });
      for (const [lx, lz] of [[-bw * 0.42, bd * 0.4], [bw * 0.42, bd * 0.4], [-bw * 0.3, -bd * 0.36], [bw * 0.06, -bd * 0.2]] as const) leg(cast, legOf(w, 'turned'), lx, lz, y - t, 0.036, 0);
      if (w.has('painted') || w.has('gilt')) { const b = new Brush(cast, { at: (u, v, l) => [-bw / 2 - l, mix(y - t, y, v), mix(-bd / 2, bd / 2, u)], round: () => bd / t }, 0.002); vine(b, gilt, gilt, 0.1, 0.9, Math.round(bd / t / 1.6), told.seed); const c = new Brush(cast, flat(bw * 0.94, 0.09, y - t, bd / 2), 0.002); vine(c, gilt, gilt, 0.1, 0.9, 5, told.seed + 1); }
      return;
    }
    board(cast, [-bw / 2, y - t, -bd / 2], [bw / 2, y - 0.07, bd / 2], 0.006, 0.2); for (const q of [[-bw / 2, -bd / 2, bw / 2, -bd / 2 + 0.014], [-bw / 2, -bd / 2, -bw / 2 + 0.014, bd / 2], [bw / 2 - 0.014, -bd / 2, bw / 2, bd / 2]] as const) board(cast, [q[0], y - 0.08, q[1]], [q[2], y, q[3]], 0.002, 0.3);
    keys(-bw * 0.4, bw * 0.24, y - 0.045, bd * 0.12, bd * 0.42); cast.as(p.white ?? paintOf('pale wood'), () => { cast.box([-bw / 2 + 0.014, y - 0.071, -bd / 2 + 0.014], [bw / 2 - 0.014, y - 0.068, bd * 0.08], 'blrfd'); }); cast.as(BRASS, () => { for (let i = 0; i < 16; i += 1) cast.box([-bw * 0.46, y - 0.05, mix(-bd * 0.42, bd * 0.02, i / 15)], [bw * 0.42, y - 0.049, mix(-bd * 0.42, bd * 0.02, i / 15) + 0.0012], 'lrdb'); });
    if (w.has('open')) cast.put([0, y, -bd / 2], rotX(-14), 1, () => { board(cast, [-bw / 2, 0, -0.008], [bw / 2, bd * 0.86, 0.004], 0.003, 0.2); if (w.has('painted')) { const b = new Brush(cast, flat(bw * 0.94, bd * 0.78, bd * 0.04, 0.004), 0.002); vine(b, gilt, gilt, 0.05, 0.2, 8, told.seed); for (let i = 0; i < 7; i += 1) b.person(painted('#d8b48a'), EBONY, 0.1 + i * 0.13, 0.25, 0.5, told.seed + i, painted(['#a84a3a', '#4f6f8c', '#6f8a4a'][i % 3] ?? '#a84a3a')); } });
    if (!w.has('table')) for (const s of [-1, 1]) for (const f of [-1, 1]) leg(cast, legOf(w, 'taper'), s * bw * 0.45, f * bd * 0.4, y - t, 0.026, 0);
  });
};

const drum: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.6, 0.6, 0.6), p = paintsOf(w, told, 'wood'), R = W / 2, k = D / W;
  cast.use(p.skin);
  const lace = (y0: number, y1: number, r0: number, r1: number): void => { cast.as(p.white ?? SKIN, () => { for (let i = 0; i < 20; i += 1) { const a = (i / 20) * 2 * Math.PI, b = ((i + 0.5 * (i % 2 ? 1 : -1)) / 20) * 2 * Math.PI; cast.bar([[r1 * Math.sin(a), y1, r1 * k * Math.cos(a)], [r0 * Math.sin(b), y0, r0 * k * Math.cos(b)]], [0.0035, 0.0035], 4); } }); };
  if (w.has('slit') && W > 1.5 * H) { cast.put([-W / 2, H / 2, 0], rotZ(-90), 1, () => { drum(cast, w, { ...told, size: { w: H, h: W, d: D } }); }); return; }
  if (w.has('slit')) { cast.stem([[0, 0, 0], [0, H * 0.5, 0], [0, H, 0]], [W * 0.42, W * 0.5, W * 0.4], 16, { flat: k }); cast.as(HOLE, () => { cast.box([-W * 0.045, H * 0.12, D * 0.4], [W * 0.045, H * 0.8, D * 0.505], 'b'); }); return; }
  if (w.has('pair')) { const one = new Words(w.list.filter((q) => q !== 'pair').join(' ')); for (const s of [-1, 1]) cast.put([s * W * 0.262, 0, 0], I3, 1, () => { drum(cast, one, { ...told, size: { w: W * 0.47, h: H, d: D } }); }); return; }
  // A cavalry drum wears a banner: a skirt of silk about its front half, a gold braid along its edges.
  if (w.has('kettle') && p.cloth) { const at = (u: number, v: number, l: number): V3 => { const a = mix(-1.75, 1.75, u), r = R * (1.045 + 0.05 * (1 - v) + 0.02 * (1 - v) * Math.sin(u * 40)) + l; return [r * Math.sin(a), mix(H * 0.14, H * 0.93, v), r * k * Math.cos(a)]; }; cast.as(p.cloth, () => { cast.lattice(7, 41, (i, j) => at(Math.max(0, Math.min(1, j / 40)), Math.max(0, Math.min(1, i / 6)), 0), { lined: 1 }); }); const b = new Brush(cast, { at, round: () => (3.5 * R) / (0.79 * H) }, 0.003), braid = p.gilt ?? painted('#d8a840', '#8a6420', 0.4); b.stroke(braid, Array.from({ length: 33 }, (_, i): readonly [number, number] => [i / 32, 0.05]), 0.09).stroke(braid, Array.from({ length: 33 }, (_, i): readonly [number, number] => [i / 32, 0.95]), 0.06); for (const u of [0.2, 0.5, 0.8]) { b.blot(braid, u, 0.5, (a) => 0.24 * (0.86 + 0.14 * Math.cos(6 * a)), 18).over().blot(p.cloth, u, 0.5, () => 0.14, 14).over().blot(braid, u, 0.5, (a) => 0.09 * (0.7 + 0.3 * Math.cos(4 * a)), 12).bare(); for (const s of [-1, 1]) b.leaf(braid, u + s * 0.09, 0.5, s * 1.2, 0.3, 0.09, 0.3); } }
  if (w.has('kettle')) { cast.put([0, 0, 0], I3, [1, 1, k], () => { cast.turn([[R * 0.2, 0], [R * 0.66, H * 0.16], [R * 0.95, H * 0.52], [R, H * 0.94, 1], [R * 1.02, H * 0.97]], 28); cast.as(SKIN, () => { cast.turn([[R * 1.03, H * 0.9], [R * 1.03, H * 0.985, 1], [R * 0.98, H], [0, H]], 28); }); }); lace(H * 0.3, H * 0.92, R * 0.86, R * 1.03); return; }
  const goblet = w.has('goblet'), foot = w.has('footed'), line: readonly (readonly [number, number, 1?])[] = goblet ? [[R * 0.7, 0], [R * 0.5, H * 0.3], [R * 0.42, H * 0.5], [R * 0.9, H * 0.76], [R, H * 0.94]] : foot ? [[R * 0.72, 0], [R * 0.6, H * 0.08], [R * 0.58, H * 0.22, 1], [R * 0.9, H * 0.3], [R, H * 0.94]] : [[R * 0.88, 0], [R * 0.98, H * 0.4], [R, H * 0.6], [R * 0.94, H * 0.95]];
  cast.put([0, 0, 0], I3, [1, 1, k], () => { cast.turn(line, 28); cast.as(SKIN, () => { cast.turn([[R * 0.985, H * 0.9], [R * 0.99, H * 0.985, 1], [R * 0.95, H], [0, H]], 28); }); });
  lace(H * (foot ? 0.36 : goblet ? 0.6 : 0.12), H * 0.9, R * (goblet ? 0.66 : 0.96), R * 1.0); const b = new Brush(cast, { at: (u, v, l) => { const a = u * 2 * Math.PI, y = mix(foot ? 0.34 : 0.1, 0.88, v), n = Math.max(1, line.findIndex((q) => q[1] >= y * H)), [r0, y0] = line[n - 1] ?? [R, 0], [r1, y1] = line[n] ?? [R, H], r = mix(r0, r1, (y * H - y0) / Math.max(1e-6, y1 - y0)) + l; return [r * Math.sin(a), y * H, r * k * Math.cos(a)]; }, round: () => (2 * Math.PI * R) / (0.7 * H) }, 0.004), ink = p.cloth ?? { ...p.skin, hex: lit(p.skin.hex, 0.55) };
  if (w.has('carved') || w.has('painted')) b.row(ink, 'zigzag', 0.1, 0.26, 10).row(ink, 'key', 0.36, 0.6, 7).row(ink, 'zigzag', 0.7, 0.86, 10);
};

/** Enamel in cells: rows of scrolls, buds and dots close over the whole ground, a dark line between every few. */
function enamel(b: Brush, inks: readonly Paint[]): void {
  const n = 34, edge = painted('#23324f', '#141c2c', 0.3);
  for (let i = 0; i < n; i += 1) { const v = i / n, h = 0.92 / n, ink = inks[i % inks.length]; if (!ink) continue; b.bare().row(ink, i % 4 === 1 ? 'dot' : i % 4 === 3 ? 'wave' : 'leaf', v + 0.1 * h, v + 0.9 * h, i < 8 ? 9 : 6); if (i % 4 === 0) b.ring(edge, v - 0.002, v + 0.001); }
}

/** Winds: horns, trumpets, flutes, recorders, oboes, bassoons, bagpipes, sets of pipes. */
const wind: Maker = (cast, w, told) => {
  const kind = w.one(['trumpet', 'horn', 'tuba', 'curved', 'bagpipe', 'pan', 'bassoon', 'conch', 'recorder'] as const, 'recorder'), [W, H] = dims(told, { trumpet: 0.24, horn: 1.21, tuba: 0.62, curved: 0.4, bagpipe: 0.8, pan: 1.1, bassoon: 0.2, conch: 0.7, recorder: 0.12 }[kind], 0.24, 0.5), p = paintsOf(w, told, kind === 'recorder' || kind === 'bassoon' ? 'red wood' : kind === 'conch' ? 'shell' : 'brass'), L = Math.max(W, H);
  cast.use(p.skin);
  const lay = (build: () => void): void => { if (W > H * 1.5) cast.put([-W / 2, H / 2, 0], rotZ(-90), 1, build); else build(); };
  const bell = (o: V3, m: ReturnType<typeof rotX>, r: number, l: number): void => { cast.put(o, m, 1, () => { cast.turn([[r * 0.12, 0], [r * 0.2, l * 0.4], [r * 0.42, l * 0.76], [r, l], [r * 0.98, l * 1.004, 1], [r * 0.4, l * 0.8], [r * 0.18, l * 0.5], [0, l * 0.45]], 22); }); };
  switch (kind) {
    case 'recorder': lay(() => { const r = Math.min(0.022, L * 0.032 + 0.003); turned(cast, [0, 0, 0], [[r * 0.9, 0], [r * 1.25, L * 0.02], [r * 1.05, L * 0.05], [r * 1.3, L * 0.1, 1], [r * 0.85, L * 0.13], [r, L * 0.7, 1], [r * 1.35, L * 0.72], [r * 1.35, L * 0.77, 1], [r * 1.05, L * 0.8], [r, L * 0.93], [r * 0.5, L]], 14); cast.as(HOLE, () => { for (let i = 0; i < 7; i += 1) cast.ball([0, L * (0.2 + 0.065 * i), r * 0.93], [r * 0.28, r * 0.34, r * 0.1], 7, 4); cast.box([-r * 0.4, L * 0.835, r * 0.8], [r * 0.4, L * 0.86, r * 1.03], 'b'); }); if (w.has('keys')) cast.as(p.gilt ?? BRASS, () => { for (const y of [0.16, 0.55]) { cast.bar([[r, L * y, r * 0.5], [r, L * (y + 0.12), r * 0.5]], [0.002, 0.002], 5); cast.ball([r * 0.5, L * y, r], [r * 0.4, r * 0.5, r * 0.14], 8, 4); } }); }); break;
    case 'bassoon': { const r = L * 0.022; for (const s of [-1, 1]) turned(cast, [s * r * 1.05, 0, 0], s > 0 ? [[r * 1.1, 0], [r, L * 0.08], [r * 0.95, L * 0.6, 1], [r * 1.2, L * 0.62], [r * 0.9, L * 0.66], [r * 0.8, L * 0.94], [r * 1.25, L, 1], [0, L * 0.995]] : [[r * 1.1, 0], [r, L * 0.08], [r * 0.9, L * 0.62], [r * 0.4, L * 0.66]], 14); cast.as(p.gilt ?? BRASS, () => { cast.stem([[-r, L * 0.66, 0], [-r, L * 0.74, 0], [-r * 3, L * 0.79, 0], [-r * 4.4, L * 0.72, 0]], [r * 0.24, r * 0.22, r * 0.18, r * 0.14], 6, {}, 4); for (const y of [0.05, 0.3, 0.5]) { cast.put([0, L * y, 0], I3, [2.05, 1, 1.05], () => { cast.turn([[r * 1.06, 0], [r * 1.06, L * 0.012]], 14); }); cast.bar([[r, L * y, r], [r, L * (y + 0.14), r]], [0.0025, 0.0025], 5); } }); break; }
    // A straight one stands on its bell: tubes that slide into one another, a boss at each joint.
    case 'trumpet': if (w.has('straight')) { const R = W / 2, n = w.number('rings', 3), line: [number, number, 1?][] = [[R * 0.97, 0, 1], [R, H * 0.006], [R * 0.72, H * 0.05], [R * 0.46, H * 0.12], [R * 0.34, H * 0.2]]; cast.turn([...line, [R * 0.12, H * 0.97], [R * 0.1, H * 0.975, 1], [R * 0.24, H * 0.985], [R * 0.24, H, 1], [0, H * 0.99]], 22); cast.as(p.gilt ?? p.skin, () => { for (let i = 0; i < n; i += 1) { const y = H * mix(0.21, 0.8, n < 2 ? 0 : i / (n - 1)), r = R * mix(0.34, 0.16, (y / H - 0.2) / 0.75); cast.turn([[r, y - H * 0.02], [r * 1.16, y - H * 0.016, 1], [r * 1.12, y - H * 0.008], [r * 1.5, y], [r * 1.12, y + H * 0.008], [r * 1.16, y + H * 0.016, 1], [r * 0.9, y + H * 0.02]], 20); } }); if (p.cloth) enamel(new Brush(cast, { at: (u, v, l) => { const a = u * 2 * Math.PI, y = mix(0.03, 0.96, v), r = R * (y < 0.2 ? mix(0.82, 0.35, Math.sqrt(Math.max(0, (y - 0.03) / 0.17))) : mix(0.34, 0.125, (y - 0.2) / 0.77)) + l; return [r * Math.sin(a), y * H, r * Math.cos(a)]; }, round: () => (1.5 * R) / H }, 0.0016), [p.cloth, p.cloak ?? p.cloth, p.white ?? p.cloth]); break; }
      lay(() => { const r = L * 0.075, t = L * 0.011; cast.stem([[-r, L * 0.98, 0], [-r, L * 0.5, 0], [-r, L * 0.12, 0], [0, L * 0.05, 0], [r, L * 0.12, 0], [r, L * 0.7, 0], [r * 0.5, L * 0.8, 0], [0, L * 0.74, 0], [0, L * 0.5, 0], [0, L * 0.3, 0]], Array.from({ length: 10 }, () => t), 8, {}, 4); bell([0, L * 0.34, 0.001], rotX(180), L * 0.075, L * 0.34); cast.turn([[0, 0], [0, 0.0001]], 3); cast.put([-r, L * 0.97, 0], I3, 1, () => { cast.turn([[t, 0], [t * 1.2, L * 0.014], [t * 1.9, L * 0.03], [t * 1.4, L * 0.028]], 10); }); }); break;
    // One turn of tube, the bell flaring up at its side, the mouthpiece on the far one.
    case 'horn': {
      const t = 0.018 * H, u = W / 1.21, path = [[-0.49, 0.76], [-0.43, 0.6], [-0.375, 0.45]].map(([x = 0, y = 0], i): V3 => [x * u, y * H, (-1.6 + 0.2 * i) * t]), n = 30;
      for (let i = 0; i <= n; i += 1) { const a = mix(200, 612, i / n) * (Math.PI / 180); path.push([0.37 * u * Math.cos(a), (0.44 + 0.37 * Math.sin(a)) * H, mix(-1.2, 1.2, i / n) * t]); }
      path.push([0.1 * u, 0.075 * H, 1.4 * t], [0.24 * u, 0.13 * H, 1.6 * t], [0.33 * u, 0.24 * H, 1.6 * t], [0.375 * u, 0.4 * H, 1.6 * t], [0.4 * u, 0.6 * H, 1.6 * t]);
      cast.bar(path, path.map((_, i) => (i < 3 ? 0.62 : mix(0.72, 1, Math.min(1, i / n)) + (i > n + 4 ? (i - n - 4) * 0.22 : 0)) * t), 9);
      cast.put([0.4 * u, 0.58 * H, 1.6 * t], rotZ(-7), 1, () => { const r = 0.235 * u, l = 0.36 * H, line: [number, number, 1?][] = [[1.9 * t, 0], [2.3 * t, 0.3 * l], [0.2 * r + 1.6 * t, 0.58 * l], [0.46 * r + t, 0.8 * l], [0.76 * r, 0.94 * l], [r, l, 1]]; cast.turn(line, 30); cast.as({ ...p.skin, hex: lit(p.skin.hex, 0.5) }, () => { cast.turn([[r, l], [0.74 * r, 0.945 * l], [0.42 * r, 0.8 * l], [0, 0.6 * l]], 30); }); cast.turn([[r, l * 0.985], [1.02 * r, l], [0.97 * r, l * 1.008]], 30); });
      cast.put([-0.49 * u, 0.75 * H, -1.6 * t], rotZ(20), 1, () => { cast.turn([[0.6 * t, 0], [0.75 * t, 0.02 * H], [1.5 * t, 0.055 * H], [1.7 * t, 0.06 * H, 1], [0.8 * t, 0.05 * H], [0, 0.03 * H]], 12); });
      for (const [a, b] of [[[-0.43, 0.6], [-0.345, 0.575]], [[0.34, 0.585], [0.4, 0.6]]] as const) cast.bar([[a[0] * u, a[1] * H, 0], [b[0] * u, b[1] * H, 0]], [0.45 * t, 0.45 * t], 5);
      break;
    }
    case 'tuba': { const R = Math.min(W, H) * 0.25, c: V3 = [-W * 0.08, H * 0.32, 0], t = R * 0.16, turns = 1.6, n = 36; cast.bar(Array.from({ length: n + 1 }, (_, i): V3 => { const a = -(i / n) * turns * 2 * Math.PI, k = 1 - 0.04 * Math.sin(i); return [c[0] + R * k * Math.sin(a), c[1] + R * k * Math.cos(a) * 1.2, t * 1.5 * ((i / n) * 2 - 1)]; }), Array.from({ length: n + 1 }, (_, i) => t * mix(0.55, 1.3, i / n)), 9);  bell([c[0] + R * 1.0, c[1] + R * 0.2, 0], rotZ(-6), W * 0.3, H * 0.62); cast.as(p.gilt ?? BRASS, () => { for (const i of [-1, 0, 1]) turned(cast, [c[0] + i * t * 2.1, c[1] - R * 0.5, t * 2], [[t * 0.9, 0], [t * 0.9, R * 0.8, 1], [t * 0.2, R * 0.82], [t * 0.2, R * 0.95], [t * 0.5, R * 0.98, 1], [0, R]], 10); }); cast.stem([[c[0], c[1] + R, -t], [c[0] - W * 0.3, c[1] + R * 1.05, -t], [c[0] - W * 0.36, c[1] + R * 1.02, -t]], [t * 0.5, t * 0.5, t * 1.2], 8); break; }
    case 'curved': { const r = Math.min(W, H) * 0.14; cast.stem([[-W * 0.46, H * 0.92, 0], [-W * 0.3, H * 0.4, 0], [0.06 * W, H * 0.12, 0], [W * 0.46, H * 0.2, 0]], [r * 0.24, r * 0.5, r * 0.85, r * 1.2], 14, {}, 6); cast.as(HOLE, () => { cast.put([W * 0.462, H * 0.203, 0], rotY(90), 1, () => { cast.turnFlat(r * 1.0, 14, 1); }); }); cast.as(p.gilt ?? { ...p.skin, hex: lit(p.skin.hex, 0.6) }, () => { for (const [x0, y0, a, q] of [[-W * 0.41, H * 0.75, 20, 0.36], [-W * 0.12, H * 0.22, 55, 0.74], [W * 0.38, H * 0.165, 95, 1.16]] as const) cast.put([x0, y0, 0], rotZ(a), 1, () => { cast.turn([[r * q * 1.06, -r * 0.2], [r * q * 1.14, 0], [r * q * 1.06, r * 0.2]], 14); }); }); break; }
    case 'conch': { cast.stem([[0, 0, 0], [W * 0.05, H * 0.3, 0], [0, H * 0.62, 0], [-W * 0.05, H * 0.82, 0], [0, H, 0]], [W * 0.05, W * 0.36, W * 0.48, W * 0.2, W * 0.02], 16, {}, 5); for (let i = 0; i < 9; i += 1) { const a = i * 0.9; cast.ball([W * 0.42 * Math.sin(a) * (1 - i * 0.09), H * (0.6 + 0.045 * i), W * 0.42 * Math.cos(a) * (1 - i * 0.09)], [W * 0.09, W * 0.08, W * 0.09], 7, 5); } break; }
    case 'pan': { const n = 9; for (let i = 0; i < n; i += 1) { const l = H * mix(1, 0.42, i / (n - 1)), r = (W * 0.48) / n; turned(cast, [mix(-W * 0.45, W * 0.45, i / (n - 1)), H - l, 0], [[r * 0.6, 0], [r, l * 0.03], [r, l, 1], [r * 0.7, l], [r * 0.66, l * 0.96]], 9); } cast.as(p.cloth ?? GUT, () => { cast.bar([[-W * 0.5, H * 0.72, 0], [W * 0.5, H * 0.72, 0]], [W * 0.055, W * 0.055], 6, { flat: 1.2 }); }); break; }
    case 'bagpipe': { cast.as(p.cloth ?? painted('#8a3f36', '#5a2824', 0.9), () => { cast.stem([[-W * 0.4, H * 0.42, 0], [-W * 0.12, H * 0.4, 0], [W * 0.2, H * 0.44, 0], [W * 0.4, H * 0.52, 0]], [W * 0.1, W * 0.24, W * 0.25, W * 0.08], 14, { flat: 0.6 }, 4); }); cast.as(p.skin, () => { const pipe = (o: V3, m: ReturnType<typeof rotX>, l: number, r: number): void => { cast.put(o, m, 1, () => { cast.turn([[r * 0.6, 0], [r * 1.2, l * 0.05], [r * 0.8, l * 0.1], [r * 0.7, l * 0.5, 1], [r * 1.3, l * 0.54], [r * 0.9, l * 0.6], [r * 0.8, l * 0.88], [r * 1.7, l * 0.94], [r * 1.5, l, 1], [0, l * 0.98]], 12); }); }; pipe([-W * 0.02, H * 0.52, 0], rotZ(12), H * 0.48, W * 0.035); pipe([W * 0.12, H * 0.54, 0], rotZ(-4), H * 0.34, W * 0.03); pipe([W * 0.24, H * 0.52, 0], rotZ(-14), H * 0.3, W * 0.03); pipe([-W * 0.38, H * 0.42, 0], rotZ(166), H * 0.42, W * 0.03); }); break; }
  }
};

/** Bells, gongs, cymbals, xylophones, clappers and rattles. */
const struck: Maker = (cast, w, told) => {
  const kind = w.one(['gong', 'xylophone', 'rattle', 'clapper', 'bell'] as const, 'bell'), [W, H, D] = dims(told, { gong: 0.9, xylophone: 1.8, rattle: 0.36, clapper: 0.4, bell: 0.72 }[kind], { gong: 0.24, xylophone: 0.8, rattle: 0.3, clapper: 0.2, bell: 0.6 }[kind], 0.5), p = paintsOf(w, told, kind === 'xylophone' || kind === 'rattle' ? 'wood' : 'bronze');
  cast.use(p.skin);
  if (kind === 'bell') { const k = D / W, flatBell = w.has('zhong'); cast.put([0, 0, 0], I3, [1, 1, k], () => { cast.turn([[W * 0.5, 0], [W * 0.5, H * 0.03, 1], [W * 0.46, H * 0.1], [W * (flatBell ? 0.42 : 0.36), H * 0.5], [W * (flatBell ? 0.36 : 0.3), H * 0.74], [W * (flatBell ? 0.34 : 0.18), H * 0.8, 1], [0, H * 0.82]], 26); }); if (w.has('nao') || flatBell) { cast.stem([[-W * 0.12, H * 0.78, 0], [-W * 0.14, H * 0.96, 0], [0, H, 0], [W * 0.14, H * 0.96, 0], [W * 0.12, H * 0.78, 0]], [0.012, 0.012, 0.014, 0.012, 0.012].map((r) => r * Math.max(0.4, H * 2)), 7); for (const s of [-1, 1]) for (let i = 0; i < 9; i += 1) cast.ball([s * W * (0.12 + 0.1 * (i % 3)), H * (0.46 + 0.1 * Math.floor(i / 3)), D * (0.45 - 0.03 * Math.floor(i / 3)) * Math.sqrt(1 - ((0.12 + 0.1 * (i % 3)) / 0.42) ** 2)], [W * 0.022, W * 0.022, W * 0.05], 7, 4); } else { cast.stem([[-W * 0.1, H * 0.8, 0], [-W * 0.09, H * 0.95, 0], [0, H, 0], [W * 0.09, H * 0.95, 0], [W * 0.1, H * 0.8, 0]], [W * 0.035, W * 0.035, W * 0.04, W * 0.035, W * 0.035], 7); const b = new Brush(cast, { at: (u, v, l) => { const a = u * 2 * Math.PI, r = W * mix(0.46, 0.34, v) + l; return [r * Math.sin(a), H * mix(0.1, 0.55, v), r * k * Math.cos(a)]; }, round: () => (2 * Math.PI * W * 0.4) / (H * 0.45) }, 0.004), ink = { ...p.skin, hex: lit(p.skin.hex, 1.4) }; b.ring(ink, 0.05, 0.1).ring(ink, 0.92, 0.97).row(ink, 'leaf', 0.72, 0.9, 12); } return; }
  if (kind === 'gong') { cast.as(p.cloth ?? paintOf('red wood'), () => { for (const s of [-1, 1]) { cast.bar([[s * W * 0.46, 0, 0], [s * W * 0.46, H * 0.94, 0]], [0.02, 0.018], 8); board(cast, [s * W * 0.46 - 0.025, 0, -D / 2], [s * W * 0.46 + 0.025, 0.05, D / 2], 0.008, 0.3); } cast.bar([[-W / 2, H * 0.94, 0], [W / 2, H * 0.94, 0]], [0.022, 0.022], 8); }); cast.put([0, H * 0.48, 0], rotX(90), 1, () => { const r = Math.min(W * 0.4, H * 0.4); cast.turn([[r * 0.94, -0.03], [r, -0.01, 1], [r * 0.96, 0.012], [r * 0.34, 0.016], [r * 0.24, 0.05], [0, 0.056]], 32); }); cast.as(GUT, () => { for (const s of [-1, 1]) cast.bar([[s * W * 0.2, H * 0.94, 0], [s * W * 0.2, H * 0.8, 0]], [0.004, 0.004], 5); }); return; }
  if (kind === 'xylophone') { for (const f of [-1, 1]) cast.bar([[-W / 2, H * 0.72, f * D * 0.3], [W / 2, H * 0.72, f * D * 0.24]], [0.016, 0.016], 6); for (const s of [-1, 1]) for (const f of [-1, 1]) cast.bar([[s * W * 0.44, 0, f * D * 0.34], [s * W * 0.44, H * 0.72, f * D * 0.28]], [0.018, 0.016], 6); const n = 16; for (let i = 0; i < n; i += 1) { const u = (i + 0.5) / n, l = mix(D, D * 0.55, u); board(cast, [mix(-W / 2, W / 2, i / n) + 0.004, H * 0.76, -l / 2], [mix(-W / 2, W / 2, (i + 1) / n) - 0.004, H * 0.82, l / 2], 0.006, 0.3); cast.as({ ...painted('#a8803c', '#6a4a24', 0.7) }, () => { cast.ball([mix(-W / 2, W / 2, u), H * 0.5, 0], [W * 0.026, H * mix(0.24, 0.13, u), W * 0.026], 9, 7); }); } return; }
  if (kind === 'clapper') { for (const s of [-1, 1]) cast.stem([[s * W * 0.1, 0, 0], [s * W * 0.16, H * 0.5, 0], [s * W * 0.34, H * 0.86, 0.01], [s * W * 0.42, H, 0.02]], [W * 0.1, W * 0.09, W * 0.08, W * 0.03], 8, { flat: 0.4 }); return; }
  cast.bar([[0, 0, 0], [0, H * 0.55, 0]], [0.014, 0.012], 8); cast.ball([0, H * 0.75, 0], [W * 0.5, H * 0.25, D * 0.5], 18, 12); cast.as(p.cloth ?? GUT, () => { for (let i = 0; i < 10; i += 1) cast.put([0, H * 0.75, 0], rotY(i * 36), 1, () => { cast.stem([[0, -H * 0.2, W * 0.3], [0, 0, W * 0.51], [0, H * 0.2, W * 0.3]], [0.003, 0.004, 0.003], 4); }); });
};

export const MUSIC: Readonly<Record<string, Maker>> = { strung, 'pillar-harp': harp, keyboard, drum, wind, struck };
