/** Kinds of which the galleries hold one or two: an Etruscan chariot, a carved staircase, a house altar, a monstrance, dice, an Andean knife, a sword's hilt, a toast rack, a standing slit gong. Metres. Worker-safe. */
import { I3, mix, norm, rotX, rotZ, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat, vine } from './brush.js';
import type { Wall } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, moulding, scroll, turned } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { inner, paintsOf } from './work.js';
import type { Maker } from './work.js';

const shade = (p: Paint, k: number): Paint => ({ ...p, hex: lit(p.hex, k) });
const unit = (v: number): number => Math.max(0, Math.min(1, v));
/** A ring of wire about the axis X, Y or Z of its own frame's Z. */
const hoop = (cast: Cast, o: V3, r: number, t: number, sides = 24): void => { const at = Array.from({ length: sides + 1 }, (_, i): V3 => [o[0], o[1] + r * Math.sin((i / sides) * 2 * Math.PI), o[2] + r * Math.cos((i / sides) * 2 * Math.PI)]); cast.bar(at, at.map(() => t), 7); };

/** The car a bronze shell of three shields, the front one tall; two wheels of nine spokes; the pole rising to an eagle's head. */
const chariot: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.92, 2.09, 1.31), p = paintsOf(w, told, 'green bronze'), high = shade(p.skin, 1.25), low = shade(p.skin, 0.55), R = H * 0.26, floor = R * 1.3, c = -D / 2 + W * 0.42;
  const top = (a: number): number => { const s = Math.abs(a); return s < 0.72 ? H * (1 - 0.1 * (s / 0.72) ** 3) : floor + (H - floor) * (0.42 + 0.22 * Math.sin(unit((s - 0.72) / 1.35) * Math.PI) ** 0.8); };
  const at = (u: number, v: number, l = 0): V3 => { const a = (u - 0.5) * 4.1, r = 1 + 0.05 * v + 0.03 * Math.cos(a * 3); return [(W * 0.31 * r + l) * Math.sin(a), mix(floor - 0.03 * H, top(a), v), c + (W * 0.36 * r + l) * Math.cos(a)]; };
  cast.use(p.skin);
  cast.lattice(10, 45, (i, j) => at(unit(j / 44), unit(i / 9)));
  cast.as(shade(p.skin, 0.8), () => { cast.lattice(10, 45, (i, j) => at(unit(j / 44), unit(i / 9), -0.012), { flip: true }); });
  cast.bar(Array.from({ length: 33 }, (_, i): V3 => at(i / 32, 1)), Array.from({ length: 33 }, () => 0.012), 7);
  const wall: Wall = { at, round: () => (4.1 * W * 0.34) / (H - floor) }, b = new Brush(cast, wall, 0.004);
  b.stroke(high, [[0.02, 0.07], [0.98, 0.07]], 0.03).row(high, 'tongue', 0.0, 0.05, 40).stroke(high, [[0.33, 0.08], [0.32, 0.5], [0.36, 0.95], [0.5, 0.97], [0.64, 0.95], [0.68, 0.5], [0.67, 0.08]], 0.022);
  // Two people hold a helmet and a shield between them; on the sides, two who fight and one who drives.
  for (const [u, pose, h] of [[0.42, 3, 0.74], [0.585, 0, 0.74], [0.1, 0, 0.46], [0.2, 4, 0.46], [0.82, 2, 0.46], [0.91, 1, 0.42]] as const) b.over().person(high, low, u, 0.11, h, pose, shade(p.skin, 1.05));
  b.over().blot(high, 0.5, 0.42, (a) => 0.13 / Math.hypot(Math.sin(a) / 0.8, Math.cos(a)), 26).over().blot(low, 0.5, 0.46, (a) => 0.07 / Math.hypot(Math.sin(a), Math.cos(a) * 1.3), 18).blot(low, 0.5, 0.35, (a) => 0.045 * (1 + 0.3 * Math.cos(3 * a)), 16);
  board(cast, [-W * 0.29, floor - 0.05 * H, c - W * 0.3], [W * 0.29, floor - 0.015 * H, c + W * 0.3], 0.008, 0.2);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.035), z = c - W * 0.02;
    hoop(cast, [x, R, z], R - 0.018, 0.02, 32); hoop(cast, [x, R, z], R - 0.045, 0.012, 24);
    for (let i = 0; i < 9; i += 1) { const a = (i / 9) * 2 * Math.PI; cast.bar([[x, R, z], [x, R + 0.45 * R * Math.sin(a), z + 0.45 * R * Math.cos(a)], [x, R + 0.88 * R * Math.sin(a), z + 0.88 * R * Math.cos(a)]], [0.012, 0.016, 0.011], 6); }
    cast.put([x, R, z], rotZ(-90 * s), 1, () => { cast.turn([[0.05, -0.05], [0.056, 0.0], [0.04, 0.03], [0.045, 0.045], [0, 0.05]], 14); });
    // A maiden or a youth of bronze lies along the side's rail, and a boar's head looks out below.
    cast.stem([[s * W * 0.33, floor + (H - floor) * 0.3, c - W * 0.2], [s * W * 0.37, floor + (H - floor) * 0.34, c + W * 0.02], [s * W * 0.3, floor + (H - floor) * 0.3, c + W * 0.26]], [0.018, 0.034, 0.02], 8, {}, 3);
  }
  cast.bar([[-W / 2 + 0.03, R, c - W * 0.02], [W / 2 - 0.03, R, c - W * 0.02]], [0.02, 0.02], 8);
  cast.stem([[0, floor - 0.06 * H, c], [0, floor - 0.02 * H, c + W * 0.42], [0, H * 0.46, mix(c, D / 2, 0.66)], [0, H * 0.62, D / 2 - 0.1]], [0.026, 0.032, 0.024, 0.026], 9, {}, 5);
  cast.ball([0, H * 0.64, D / 2 - 0.09], [0.034, 0.04, 0.05], 12, 8); cast.stem([[0, H * 0.65, D / 2 - 0.055], [0, H * 0.645, D / 2 - 0.02], [0, H * 0.615, D / 2 - 0.004]], [0.022, 0.016, 0.004], 8);
  cast.bar([[-W * 0.4, H * 0.6, D / 2 - 0.19], [-W * 0.2, H * 0.64, D / 2 - 0.17], [0, H * 0.615, D / 2 - 0.16], [W * 0.2, H * 0.64, D / 2 - 0.17], [W * 0.4, H * 0.6, D / 2 - 0.19]], [0.01, 0.018, 0.02, 0.018, 0.01], 8);
};

/** A flight that rises from left to right, its balustrade pierced foliage between square posts with baskets of fruit. */
const stair: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 3.6, 1.5, 3), p = paintsOf(w, told, 'dark wood'), light = shade(p.skin, 1.35), n = 11, rail = 0.95, rise = (H - rail - 0.35) / n, going = W / n, x0 = -W / 2, z = D / 2, up = rise * n;
  cast.use(p.skin);
  for (let i = 0; i < n; i += 1) { const a = x0 + i * going; cast.as(shade(p.skin, 1.15), () => { board(cast, [a - 0.03, rise * (i + 1) - 0.04, -z], [a + going, rise * (i + 1), z - 0.06], 0.008, 0.4); }); cast.box([a, 0, -z], [a + going, rise * (i + 1) - 0.035, z - 0.08], 'bt'); }
  const y = (x: number): number => ((x - x0) / W) * up;
  // The string, the shoe and the handrail run up beside the steps.
  const run = (lo: number, hi: number, out: number): void => { cast.lattice(2, 9, (i, j) => { const x = mix(x0, -x0, j / 8); return [x, y(x) + mix(lo, hi, i), z + out]; }); cast.lattice(2, 9, (i, j) => { const x = mix(x0, -x0, j / 8); return [x, y(x) + hi, mix(z + out, z - 0.1, i)]; }); cast.lattice(2, 9, (i, j) => { const x = mix(x0, -x0, j / 8); return [x, y(x) + mix(lo, hi, i), z - 0.1]; }, { flip: true }); };
  run(-0.12, 0.22, 0); run(0.22, 0.27, 0.03); run(rail - 0.09, rail, 0.03);
  const posts = [x0 + 0.08, 0, -x0 - 0.08];
  for (const x of posts) {
    board(cast, [x - 0.08, Math.max(0, y(x) - 0.2), z - 0.13], [x + 0.08, y(x) + rail + 0.06, z + 0.05], 0.01, 0.2); board(cast, [x - 0.11, y(x) + rail + 0.05, z - 0.16], [x + 0.11, y(x) + rail + 0.09, z + 0.08], 0.01, 0.2);
    cast.as(light, () => { turned(cast, [x, y(x) + rail + 0.09, z - 0.04], [[0.05, 0], [0.1, 0.07], [0.115, 0.1, 1], [0.06, 0.11]], 14); for (let k = 0; k < 9; k += 1) cast.ball([x + 0.07 * Math.sin(k * 2.4) * (k < 6 ? 1 : 0.4), y(x) + rail + 0.12 + (k < 6 ? 0.02 : 0.07), z - 0.04 + 0.07 * Math.cos(k * 2.4) * (k < 6 ? 1 : 0.4)], [0.04, 0.04, 0.04], 8, 6); });
  }
  for (const [a, b] of [[x0 + 0.16, -0.08], [0.08, -x0 - 0.16]] as const) for (const f of [1, -1]) {
    const wall: Wall = { at: (u, v, l) => { const x = mix(a, b, f > 0 ? u : 1 - u); return [x, y(x) + mix(0.27, rail - 0.09, v), z - 0.035 + f * (0.03 + l)]; }, round: () => (b - a) / (rail - 0.36) }, q = new Brush(cast, wall, 0.006);
    vine(q, p.skin, light, 0.04, 0.96, 3, told.seed, light);
    for (let k = 0; k < 6; k += 1) { const u = (k + 0.5) / 6, s = k % 2 ? 1 : -1; q.over().curve(light, [[u - 0.06, 0.5 - 0.42 * s], [u + 0.02, 0.5], [u - 0.03, 0.5 + 0.3 * s], [u + 0.05, 0.5 + 0.44 * s]], [0.03, 0.065, 0.02], 5); for (let e = 0; e < 5; e += 1) q.leaf(e % 2 ? light : p.skin, u, 0.5 + 0.1 * s * (e - 2), e * 1.3, 0.16, 0.07, 0.5); }
  }
};

/** A small altar for a house: steps, two columns, a picture or relief in the middle, a broken pediment with a cross. */
const housealtar: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.5, 0.22, 1), p = paintsOf(w, told, 'black wood'), silver = p.gilt ?? paintOf('silver'), x = W / 2, z = D / 2, y0 = H * 0.2, y1 = H * 0.7;
  cast.use(p.skin);
  board(cast, [-x, 0, -z], [x, H * 0.04, z], W * 0.01, 0.2); board(cast, [-x * 0.92, H * 0.04, -z * 0.9], [x * 0.92, H * 0.17, z * 0.86], W * 0.012, 0.2); board(cast, [-x * 0.98, H * 0.17, -z * 0.95], [x * 0.98, y0, z * 0.95], W * 0.01, 0.2);
  board(cast, [-x * 0.8, y0, -z * 0.8], [x * 0.8, y1, z * 0.1], W * 0.01, 0.2); board(cast, [-x, y1, -z], [x, y1 + H * 0.05, z * 0.95], W * 0.012, 0.2); board(cast, [-x * 0.9, y1 + H * 0.05, -z * 0.9], [x * 0.9, y1 + H * 0.1, z * 0.75], W * 0.01, 0.2);
  for (const s of [-1, 1]) { cast.as(silver, () => { turned(cast, [s * x * 0.76, y0, z * 0.48], [[W * 0.05, 0], [W * 0.05, H * 0.015, 1], [W * 0.036, H * 0.03], [W * 0.032, H * 0.42], [W * 0.05, H * 0.47], [W * 0.055, H * 0.5]], 12); }); scroll(cast, [s * x * 0.86, y1 + H * 0.1, z * 0.2], [s * x * 0.2, y1 + H * 0.19, z * 0.2], W * 0.03, 0.2 * s); cast.as(silver, () => { turned(cast, [s * x * 0.8, y1 + H * 0.1, z * 0.3], [[W * 0.03, 0], [W * 0.045, H * 0.03], [W * 0.015, H * 0.05], [0, H * 0.08]], 10); }); }
  const b = new Brush(cast, flat(W * 1.1 * 0.5, y1 - y0 - H * 0.05, y0 + H * 0.025, z * 0.12), 0.0014 * Math.min(1, H * 2)), sky = painted('#3f5f8a', '#2f3f5a', 0.4), robe = [painted('#a8403a'), painted('#3a5a94'), painted('#d8b45a'), painted('#5f7a4a')];
  b.field(sky, 0, 1, 0, 1, 6, 4).over().stroke(painted('#6a7a4a'), [[0, 0.09], [1, 0.09]], 0.2).over().blot(painted('#f0dca0'), 0.5, 0.86, (a) => 0.12 * (0.75 + 0.25 * Math.cos(8 * a)), 32);
  for (const [i, u] of [0.16, 0.36, 0.64, 0.85].entries()) b.over().courtier(painted('#e2bc98'), painted('#4a3020'), u, 0.06, 0.6 - 0.1 * (i % 3), 6 + 4 * i + (i > 1 ? 1 : 0), robe[i] ?? sky, robe[(i + 1) % 4] ?? sky);
  b.over().blot(painted('#f0e0c8'), 0.5, 0.2, () => 0.06, 10);
  cast.as(silver, () => { const f = W * 0.02; for (const [lo, hi] of [[[-0.6, 0], [0.6, 0.02]], [[-0.6, 0.48], [0.6, 0.5]], [[-0.6, 0], [-0.56, 0.5]], [[0.56, 0], [0.6, 0.5]]] as const) board(cast, [lo[0] * x, y0 + lo[1] * H, z * 0.1], [hi[0] * x, y0 + hi[1] * H, z * 0.12 + f], f * 0.3, 0.2); const c = y1 + H * 0.14; turned(cast, [0, c - H * 0.04, z * 0.3], [[W * 0.05, 0], [W * 0.02, H * 0.03], [W * 0.03, H * 0.05], [0, H * 0.06]], 10); cast.box([-W * 0.014, c, z * 0.24], [W * 0.014, H, z * 0.36]); cast.box([-W * 0.06, H * 0.93, z * 0.24], [W * 0.06, H * 0.95, z * 0.36]); vine(new Brush(cast, flat(W * 0.8, H * 0.1, H * 0.055, z * 0.86), 0.0015 * Math.min(1, H * 2)), silver, silver, 0.1, 0.9, 3, told.seed); });
};

/** A foot, a stem with its knops, and the glass for the Host in a sun of rays. */
const monstrance: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.42, 0.24, 0.6), p = paintsOf(w, told, 'gilt'), gem = p.cloth ?? painted('#a8323a', '#5a1a20', 0.14), r = Math.min(W / 2, H * 0.27), y = H - r - H * 0.04;
  cast.use(p.skin);
  cast.put([0, 0, 0], I3, [1, 1, Math.min(1, D / (W * 0.62))], () => { cast.turn([[W * 0.31, 0], [W * 0.31, H * 0.02, 1], [W * 0.26, H * 0.04], [W * 0.12, H * 0.09], [W * 0.05, H * 0.13], [W * 0.045, H * 0.16], [W * 0.09, H * 0.19], [W * 0.045, H * 0.22], [W * 0.035, H * 0.28], [W * 0.075, H * 0.32], [W * 0.03, H * 0.36], [W * 0.03, Math.max(H * 0.42, y - r * 0.5)]], 24); });
  cast.put([0, y, 0], rotX(90), 1, () => { cast.turn([[r * 0.5, -W * 0.03], [r * 0.56, 0, 1], [r * 0.5, W * 0.03], [r * 0.4, W * 0.02]], 30); });
  cast.as(painted('#e8e4d4', '#c8c0a8', 0.2), () => { cast.put([0, y, 0], rotX(90), 1, () => { cast.turn([[r * 0.42, W * 0.014], [0, W * 0.02]], 24); cast.turn([[0, -W * 0.02], [r * 0.5, -W * 0.018]], 24); }); });
  for (let i = 0; i < 24; i += 1) cast.put([0, y, 0], rotZ(i * 15), 1, () => { if (i % 2) cast.stem([[0, r * 0.52, 0], [r * 0.03, r * 0.7, 0], [-r * 0.02, r * 0.86, 0]], [r * 0.045, r * 0.035, r * 0.008], 5, { flat: 0.5 }); else cast.bar([[0, r * 0.52, 0], [0, r, 0]], [r * 0.055, r * 0.006], 5, { flat: 0.5 }); });
  cast.box([-W * 0.014, y + r * 0.94, -W * 0.012], [W * 0.014, H, W * 0.012]); cast.box([-W * 0.05, H - W * 0.075, -W * 0.012], [W * 0.05, H - W * 0.048, W * 0.012]);
  cast.as(gem, () => { for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 2 * Math.PI; cast.ball([r * 0.47 * Math.sin(a), y + r * 0.47 * Math.cos(a), W * 0.03], [r * 0.04, r * 0.04, W * 0.012], 8, 5); } });
};

/** A cube with pips, or the solid of twenty triangles with a letter on each. */
const die: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1, 1, 0.02), p = paintsOf(w, told, 'ivory'), ink = painted(p.skin.hex > '#888888' ? '#2a2420' : '#d8d2bc', '#1a1614', 0.6);
  cast.use(p.skin);
  if (!w.has('twenty')) {
    board(cast, [-W / 2, 0, -D / 2], [W / 2, H, D / 2], 0.1 * W, 1);
    const pips: readonly (readonly V2[])[] = [[[0.5, 0.5]], [[0.27, 0.27], [0.73, 0.73]], [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], [[0.27, 0.27], [0.73, 0.73], [0.27, 0.73], [0.73, 0.27]], [[0.25, 0.25], [0.75, 0.75], [0.25, 0.75], [0.75, 0.25], [0.5, 0.5]], [[0.28, 0.22], [0.28, 0.5], [0.28, 0.78], [0.72, 0.22], [0.72, 0.5], [0.72, 0.78]]];
    const walls: readonly Wall['at'][] = [(u, v, l) => [(u - 0.5) * W, v * H, D / 2 + l], (u, v, l) => [W / 2 + l, v * H, (0.5 - u) * D], (u, v, l) => [(u - 0.5) * W, H + l, (0.5 - v) * D], (u, v, l) => [-W / 2 - l, v * H, (u - 0.5) * D], (u, v, l) => [(0.5 - u) * W, v * H, -D / 2 - l]];
    for (const [i, at] of walls.entries()) { const b = new Brush(cast, { at, round: () => 1 }, 0.012 * W); for (const [u, v] of pips[(i * 2 + told.seed) % 6] ?? []) { b.bare().blot(shade(p.skin, 0.7), u, v, () => 0.11, 14).over().blot(ink, u, v, () => 0.075, 14); } }
    return;
  }
  const g = (1 + Math.sqrt(5)) / 2, points: V3[] = [];
  for (const a of [-1, 1]) for (const c of [-g, g]) points.push([a, c, 0], [0, a, c], [c, 0, a]);
  const long = Math.hypot(1, g);
  cast.put([0, H / 2, 0], rotX(20), [W / 2, H / 2, D / 2], () => {
    let k = 0;
    for (let i = 0; i < 12; i += 1) for (let j = i + 1; j < 12; j += 1) for (let m = j + 1; m < 12; m += 1) {
      const a = points[i], b = points[j], c = points[m]; if (!a || !b || !c) continue;
      const near = (q: V3, r: V3): boolean => Math.hypot(...sub(q, r)) < 2.1; if (!near(a, b) || !near(b, c) || !near(a, c)) continue;
      const s = (v: V3): V3 => [v[0] / long, v[1] / long, v[2] / long], o = s([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]), n = norm(o), side = norm(sub(s(b), s(a))), up: V3 = [n[1] * side[2] - n[2] * side[1], n[2] * side[0] - n[0] * side[2], n[0] * side[1] - n[1] * side[0]];
      const turn = (sub(b, a)[1] * sub(c, a)[2] - sub(b, a)[2] * sub(c, a)[1]) * n[0] + (sub(b, a)[2] * sub(c, a)[0] - sub(b, a)[0] * sub(c, a)[2]) * n[1] + (sub(b, a)[0] * sub(c, a)[1] - sub(b, a)[1] * sub(c, a)[0]) * n[2];
      const [q, r, t] = (turn > 0 ? [a, b, c] : [a, c, b]).map(s) as [V3, V3, V3], v = (x: V3): number => cast.vertex(x[0], x[1], x[2], n[0], n[1], n[2]);
      cast.tri(v(q), v(r), v(t));
      const f = new Brush(cast, { at: (u, e, l) => { const x = (u - 0.5) * 0.62, y = (e - 0.5) * 0.62; return [o[0] + side[0] * x + up[0] * y + n[0] * l, o[1] + side[1] * x + up[1] * y + n[1] * l, o[2] + side[2] * x + up[2] * y + n[2] * l]; }, round: () => 1 }, 0.012);
      const letters: readonly (readonly V2[])[][] = [[[[0.3, 0.2], [0.5, 0.85], [0.7, 0.2]], [[0.38, 0.42], [0.62, 0.42]]], [[[0.3, 0.2], [0.3, 0.85], [0.68, 0.85]]], [[[0.3, 0.85], [0.7, 0.85], [0.35, 0.52], [0.7, 0.2], [0.3, 0.2]]], [[[0.3, 0.2], [0.3, 0.85]], [[0.7, 0.2], [0.7, 0.85]], [[0.3, 0.52], [0.7, 0.52]]], [[[0.3, 0.2], [0.7, 0.85]], [[0.3, 0.85], [0.7, 0.2]]]];
      for (const line of letters[k % 5] ?? []) f.stroke(ink, line, 0.09);
      k += 1;
    }
  });
};

/** The Andean knife: a half-moon blade under a flat handle, a figure or a talon at its top. */
const tumi: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.45, 0.16, 0.3), p = paintsOf(w, told, 'gilt'), gem = p.cloth ?? painted('#3f8f8a', '#2a5a58', 0.3), t = Math.max(0.0015, D * 0.12), y = H * 0.3, r = W / 2;
  cast.use(p.skin);
  // The blade hangs from its straight edge.
  cast.put([0, y, 0], rotX(90), [1, 1, Math.min(1, y / r)], () => { cast.turn([[0, -t], [r * 0.97, -t * 0.6], [r, 0], [r * 0.97, t * 0.6], [0, t]], 20, { from: -Math.PI / 2, to: Math.PI / 2 }); });
  board(cast, [-r * 0.97, y - t, -t], [r * 0.97, y + H * 0.02, t], t * 0.4, 0.2);
  cast.lattice(6, 9, (i, j) => { const v = i / 5, a = (j / 8 - 0.5) * 2, half = mix(W * 0.11, W * 0.2, v ** 1.4); return [a * half, mix(y, H * 0.72, v), t * 1.6 * (1 - Math.min(1, Math.abs(a)) ** 3)]; }); cast.lattice(6, 9, (i, j) => { const v = i / 5, a = (j / 8 - 0.5) * 2, half = mix(W * 0.11, W * 0.2, v ** 1.4); return [a * half, mix(y, H * 0.72, v), -t * 1.6 * (1 - Math.min(1, Math.abs(a)) ** 3)]; }, { flip: true });
  if (w.has('talon')) { for (const s of [-1, 0, 1]) cast.stem([[s * W * 0.08, H * 0.7, 0], [s * W * 0.16, H * 0.86, D * 0.1], [s * W * 0.15, H * 0.97, D * 0.3], [s * W * 0.1, H * 0.93, D * 0.45]], [W * 0.06, W * 0.055, W * 0.04, W * 0.01], 8, {}, 3); return; }
  cast.put([0, H * 0.7, 0], I3, [(H * 0.3) / 1.9, (H * 0.3) / 1.9, (D * 0.62) / 0.6], () => { inner(cast, 'stand r:hold l:hold trunks poly @plain ~crest ^mukuta skin:gilt gilt:gilt _none', told); });
  cast.as(gem, () => { for (let i = 0; i < 5; i += 1) cast.ball([mix(-W * 0.12, W * 0.12, i / 4), H * 0.62, t * 1.6], [W * 0.018, W * 0.018, t], 8, 5); });
};

/** A sword's hilt alone: pommel, grip, guard, and the stump of the blade below, upright on its pin. */
const hilt: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.8, 0.5, 0.17), p = paintsOf(w, told, 'gilt'), dark = p.dark ?? shade(p.skin, 0.5), r = H * 0.075;
  cast.use(p.skin);
  cast.ball([0, H * 0.92, 0], [r * 1.5, H * 0.08, r * 1.2], 14, 9); cast.stem([[0, H * 0.84, 0], [0, H * 0.62, 0], [0, H * 0.44, 0]], [r * 0.7, r * 0.95, r * 0.75], 12, { flat: 0.8 }, 4);
  for (let i = 0; i < 7; i += 1) cast.as(i % 2 ? dark : p.skin, () => { cast.put([0, H * (0.48 + 0.055 * i), 0], rotZ(12), 1, () => { cast.turn([[r * 0.7, -H * 0.012], [r * 1.06, 0], [r * 0.7, H * 0.012]], 14); }); });
  cast.stem([[-W / 2 + r * 0.5, H * 0.34, 0], [-W * 0.22, H * 0.41, 0], [0, H * 0.4, 0], [W * 0.22, H * 0.41, 0], [W / 2 - r * 0.5, H * 0.34, 0]], [r * 0.6, r * 0.42, r * 0.7, r * 0.42, r * 0.6], 9, {}, 4);
  for (const s of [-1, 1]) cast.ball([s * (W / 2 - r * 0.6), H * 0.33, 0], [r * 0.62, r * 0.62, r * 0.62], 10, 7);
  cast.put([0, H * 0.37, 0], rotX(0), [1, 1, Math.min(1, D / W)], () => { cast.turn([[r * 1.2, 0.02 * H], [W * 0.34, -H * 0.05], [W * 0.36, -H * 0.02, 1], [r, H * 0.05]], 20); });
  cast.stem([[-W * 0.42, H * 0.36, 0], [-W * 0.46, H * 0.62, 0], [-W * 0.2, H * 0.9, 0], [0, H * 0.95, 0]], [r * 0.3, r * 0.34, r * 0.3, r * 0.3], 7, {}, 3);
  cast.as(paintOf('steel'), () => { cast.bar([[0, H * 0.36, 0], [0, H * 0.04, 0], [0, 0, 0]], [r * 0.9, r * 0.8, r * 0.7], 4, { flat: 0.24 }); });
};

/** Seven wire partitions on a rail, with a ring to lift them by. */
const rack: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.35, 0.8, 0.13), p = paintsOf(w, told, 'silver'), r = 0.016 * W;
  cast.use(p.skin);
  for (const f of [-1, 1]) cast.bar([[-W / 2 + r, H * 0.16, f * D * 0.3], [W / 2 - r, H * 0.16, f * D * 0.3]], [r, r], 7);
  for (let i = 0; i < 7; i += 1) { const x = mix(-W / 2 + 2 * r, W / 2 - 2 * r, i / 6), tall = H * 0.78; cast.stem([[x, H * 0.16, -D * 0.42], [x, tall * 0.7, -D * 0.42], [x, tall, 0], [x, tall * 0.7, D * 0.42], [x, H * 0.16, D * 0.42]], [r, r, r, r, r], 7, {}, 3); }
  for (const s of [-1, 1]) for (const f of [-1, 1]) cast.stem([[s * W * 0.4, H * 0.17, f * D * 0.3], [s * W * 0.43, H * 0.08, f * D * 0.36], [s * W * 0.45, r * 0.8, f * D * 0.44]], [r, r, r * 1.3], 7);
  cast.put([0, H * 0.88, 0], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], 1, () => { hoop(cast, [0, 0, 0], H * 0.105, r, 18); });
};

/** A slit gong stood upright, as in the islands of Vanuatu: a hollowed log, a face with eyes like discs above it. */
const kon: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.16, 0.14, 4), p = paintsOf(w, told, 'grey stone'), dark = p.dark ?? painted('#1f1a16', '#120e0c', 0.9), pale = p.white ?? shade(p.skin, 1.4), k = D / W, r = W / 2, neck = H * 0.76;
  cast.use(p.skin);
  cast.stem([[0, 0, 0], [0, H * 0.12, 0], [0, H * 0.4, 0], [0, neck - H * 0.03, 0], [0, neck, 0]], [r * 0.86, r * 0.94, r * 0.98, r * 0.9, r * 0.66], 20, { flat: k }, 3);
  cast.as(dark, () => { cast.lattice(9, 3, (i, j) => { const v = i / 8, e = (j - 1) * r * 0.13 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.8)); return [e, mix(H * 0.13, H * 0.69, v), r * k * 0.99 + 0.004]; }); });
  for (const s of [-1, 1]) cast.stem([[s * r * 0.2, H * 0.12, r * k * 0.95], [s * r * 0.24, H * 0.4, r * k * 0.98], [s * r * 0.2, H * 0.7, r * k * 0.9]], [r * 0.05, r * 0.08, r * 0.05], 7, {}, 4);
  // Its face: a high brow, two great discs, a long nose pierced through, tusks of a boar beside it.
  cast.stem([[0, neck - H * 0.01, 0], [0, H * 0.83, r * 0.1 * k], [0, H * 0.92, r * 0.05 * k], [0, H * 0.985, -r * 0.1 * k]], [r * 0.7, r * 0.94, r * 0.98, r * 0.6], 18, { flat: k * 0.9 }, 4);
  for (const s of [-1, 1]) cast.put([s * r * 0.44, H * 0.885, r * k * 0.74], rotX(90), 1, () => { for (const [q, paint, l] of [[0.4, pale, 0.1], [0.3, dark, 0.15], [0.2, pale, 0.2], [0.09, dark, 0.25]] as const) cast.as(paint, () => { cast.turn([[r * q, 0], [r * q * 0.96, r * l, 1], [0, r * l]], 22); }); });
  cast.stem([[0, H * 0.915, r * k * 0.86], [0, H * 0.865, r * k * 1.1], [0, H * 0.825, r * k * 1.05]], [r * 0.09, r * 0.16, r * 0.2], 9, {}, 3);
  cast.as(dark, () => { cast.stem([[-r * 0.36, H * 0.802, r * k * 0.86], [0, H * 0.79, r * k * 0.98], [r * 0.36, H * 0.802, r * k * 0.86]], [r * 0.05, r * 0.08, r * 0.05], 7, {}, 3); });
  for (const s of [-1, 1]) scroll(cast, [s * r * 0.8, H * 0.78, r * 0.2], [s * r * 0.86, H * 0.7, r * 0.3], r * 0.1, 0.3 * s);
  moulding(cast, [[0, 0], [r * 0.1, 0], [r * 0.1, H * 0.008], [0, H * 0.012]], [[r * 0.8, H * 0.955, 0], [0, H * 0.955, r * k * 0.7], [-r * 0.8, H * 0.955, 0]]);
};

export const RARE: Readonly<Record<string, Maker>> = { chariot, stair, housealtar, monstrance, die, tumi, hilt, rack, kon };
