/**
 * Armour shown in pieces, after interior-images.md #220 except for 35961, estimated from its record. A breastplate with its hip defence (24660), a morion over a pair of embossed plates
 * (24661), a jouster's reinforcing pieces (35827), round mirrors on crossed straps (27799), four gilt plates worn over mail (24793), a shirt of mail with
 * plates let into it (22011), a war mask (39433), a guard's helmet with its lappets (35961) and a horseman from Tibet (35942). A man's own measures in metres.
 * Worker-safe.
 */
import { basisFrom, I3, mad, mix, rotX, rotY, rotZ, smooth, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { beast } from './beast.js';
import { Brush, vine } from './brush.js';
import type { Wall } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { along, lames, loft, plates, TORSO } from './harness.js';
import type { Loft } from './harness.js';
import { board, turned } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { inner, paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, SIDES = [-1, 1] as const, DARK = painted('#1f1c1b', '#12100f', 0.85), LEATHER = painted('#5a3826', '#2e1c13', 0.6);
const tinted = (p: Paint, k: number): Paint => ({ ...p, hex: lit(p.hex, k) });
type Spot = (u: number, v: number, off: number) => V3;

/** A nail's head: a low point over five sides, from its foot `o` out to `tip`. */
function stud(cast: Cast, o: V3, tip: V3, r: number): void {
  const m = basisFrom(sub(tip, o), [0, 1, 0]), top = cast.vertex(tip[0], tip[1], tip[2], m[1][0], m[1][1], m[1][2]), rim = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU, x = Math.sin(a), z = Math.cos(a), q = (k: 0 | 1 | 2): number => m[0][k] * x + m[2][k] * z; return cast.vertex(o[0] + r * q(0), o[1] + r * q(1), o[2] + r * q(2), q(0) + 0.6 * m[1][0], q(1) + 0.6 * m[1][1], q(2) + 0.6 * m[1][2]); });
  for (let i = 0; i < 5; i += 1) cast.tri(top, rim[i] ?? top, rim[(i + 1) % 5] ?? top);
}
/** How high a cuirass reaches at the angle `a`: cut out under the arms. */
const armhole = (a: number): number => 1 - 0.45 * Math.exp(-(((1 - Math.abs(Math.sin(a))) / 0.17) ** 2));
/** A place on a man's trunk with a ridge down its front. */
const trunk = (t: number, a: number, out = 0, ridge = 0.02): V3 => { const q = loft(TORSO, t, a, out); return [q[0], q[1], q[2] + (Math.cos(a) > 0 ? ridge * Math.exp(-((Math.sin(a) / 0.2) ** 2)) * smooth(1, 0.7, t) : 0)]; };

/** A breastplate and a backplate as they stand empty: hollow, their edges rolled, a strap over each shoulder. `front` leaves the back out. */
function cuirass(cast: Cast, steel: Paint, trim: Paint, front = false, ridge = 0.02, straps = !front): void {
  const reach = front ? 1.42 : Math.PI, cols = front ? 25 : 40, turn = (j: number): number => (front ? mix(-reach, reach, j / (cols - 1)) : (j / cols) * TAU);
  cast.as(steel, () => { cast.lattice(15, cols, (i, j) => { const a = turn(j); return trunk((i / 14) * armhole(a), a, 0, ridge); }, { wrap: !front }); });
  cast.as(DARK, () => { cast.lattice(6, front ? 13 : 24, (i, j) => { const a = front ? mix(-reach, reach, j / 12) : (j / 24) * TAU; return trunk((i / 5) * armhole(a), a, -0.007, ridge); }, { wrap: !front, flip: true }); });
  const n = front ? 26 : 48, edge = (t: number, r: number, paint: Paint): void => { cast.as(paint, () => { cast.bar(Array.from({ length: n + 1 }, (_, i) => { const a = front ? mix(-reach, reach, i / n) : (i / n) * TAU; return trunk(t * armhole(a), a, 0.001, ridge); }), Array.from({ length: n + 1 }, () => r), 6); }); };
  edge(1, 0.0065, trim);
  edge(0, 0.007, trim);
  if (straps) cast.as(LEATHER, () => { for (const s of SIDES) cast.stem([trunk(0.88, s * 0.72, 0.008), [s * 0.118, 1.447, 0.03], [s * 0.118, 1.447, -0.03], trunk(0.88, s * 2.42, 0.008)], [0.016, 0.019, 0.019, 0.016], 7, { flat: 0.35 }, 3); });
}

/** A plate over each thigh, of `n` lames from `low` to `high`; `etched` lays leaves on the lowest. */
function tassets(cast: Cast, steel: Paint, trim: Paint, seed: number, n: number, low: number, high: number, sides: readonly (-1 | 1)[], etched: boolean): void {
  for (const s of sides) {
    const at: Spot = (u, v, off) => { const k = u * 2 - 1, a = s * 0.66 + k * 0.5 * mix(0.84, 1, v), r = 0.202 + 0.022 * (1 - v) + off; return [r * Math.sin(a), mix(low + 0.045 * k * k * k * k, high, v), 0.012 + r * 0.86 * Math.cos(a)]; };
    cast.as(steel, () => { plates(cast, n, 9, 0.007, at); });
    cast.as(DARK, () => { cast.grid(4, 7, (i, j) => at(j / 6, i / 3, -0.004), { flip: true }); });
    cast.as(trim, () => { for (const u of [0, 1]) cast.bar(Array.from({ length: 7 }, (_, i) => at(u, i / 6, 0.003)), Array.from({ length: 7 }, () => 0.004), 5); });
    if (etched) { const b = new Brush(cast, { at: (u, v, off) => at(mix(0.05, 0.95, u), mix(0.012, 0.88 / n, v), 0.006 + off), round: () => (0.21 * n) / (high - low) }, 0.0014); b.field(trim, 0, 1, 0, 1, 8, 3).over(); vine(b, tinted(steel, 1.12), tinted(steel, 1.12), 0.08, 0.92, 3, seed + s); }
  }
}

/** A breastplate with its collar, skirt and hip defence on a wooden post; `etched` lays a band of leaves across the breast. */
const halfplate: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), trim = p.gilt ?? tinted(p.skin, 0.58), etched = w.has('etched');
  cuirass(cast, p.skin, tinted(p.skin, 0.86), false, 0.012, false);
  cast.as(p.skin, () => {
    cast.turn([...lames(4, 1.4, 1.512, 0.134, 0.084, 0.007), [0.079, 1.516, 1]], 30);
    cast.put([0, 0, 0.01], I3, [1, 1, 0.84], () => { cast.turn(lames(5, 0.835, 1.0, 0.204, 0.152, 0.007), 36); });
  });
  cast.as(DARK, () => { cast.turn([[0.079, 1.516], [0.07, 1.43], [0, 1.42]], 24); cast.put([0, 0, 0.01], I3, [1, 1, 0.84], () => { cast.turn([[0, 0.95], [0.15, 0.94], [0.2, 0.837]].map(([r, y]) => [r ?? 0, y ?? 0] as const), 24, {}); }); });
  if (etched) {
    const b = new Brush(cast, { at: (u, v, off) => { const a = (u - 0.5) * 1.72; return trunk(mix(0.63, 0.86, v) - 0.03 * Math.cos(a * 1.6), a, off, 0.012); }, round: () => 2.9 }, 0.0015), pale = tinted(p.skin, 1.12);
    b.field(trim, 0, 1, 0, 1, 18, 4).over(); vine(b, pale, pale, 0.14, 0.86, 5, told.seed, pale); for (const v of [0.05, 0.95]) b.stroke(pale, Array.from({ length: 13 }, (_, i): V2 => [i / 12, v]), 0.05);
  }
  tassets(cast, p.skin, trim, told.seed, 6, 0.462, 0.862, SIDES, etched);
  // Straps with buckles between the skirt and the thigh plates; the post, and its arm to the wall.
  cast.as(LEATHER, () => { for (const s of SIDES) for (const x of [0.07, 0.15]) cast.bar([[s * x, 0.9, 0.175 - 0.5 * (x - 0.07)], [s * x, 0.85, 0.196 - 0.52 * (x - 0.07)]], [0.009, 0.009], 5, { flat: 0.4 }); });
  cast.as(p.base ?? painted('#a98456', '#6f5230', 0.7), () => { board(cast, [-0.036, 0.5, -0.045], [0.036, 1.05, 0.02], 0.004, 0.14); board(cast, [-0.03, 0.96, -0.19], [0.03, 1.03, -0.03], 0.004, 0.14); board(cast, [-0.075, 0.9, -0.205], [0.075, 1.1, -0.185], 0.004, 0.14); });
};

/** A tall pointed morion over an embossed breastplate and backplate, on a man's shape in black cloth. */
const halfsuit: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), trim = p.gilt ?? tinted(p.skin, 0.62), hi = tinted(p.skin, 1.22), lo = tinted(p.skin, 0.66), stuff = p.cloth ?? painted('#22232a', '#121318', 0.95);
  cuirass(cast, p.skin, trim, false, 0.026);
  // Embossed all over: scrolls in standing panels, a figure in the midst.
  for (const back of [0, Math.PI]) for (const [mid, wide] of [[0, 0.44], [-0.72, 0.4], [0.72, 0.4]] as const) {
    const b = new Brush(cast, { at: (u, v, off) => trunk(mix(0.93, 0.05, u) * (mid === 0 ? 1 : armhole(mid)), back + mid + (v - 0.5) * wide, off, 0.026), round: () => (mid === 0 ? 5.2 : 3.6) }, 0.0017);
    b.field(lo, 0, 1, 0.06, 0.94, 12, 3).over(); vine(b, hi, hi, 0.1, 0.9, mid === 0 ? 5 : 3, told.seed + Math.round(mid * 9) + (back > 0 ? 40 : 0), hi);
    for (const v of [0.02, 0.98]) b.stroke(hi, Array.from({ length: 9 }, (_, i): V2 => [i / 8, v]), 0.05);
  }
  cast.as(stuff, () => { cast.turn([[0.1, 1.36], [0.082, 1.42], [0.058, 1.475], [0.056, 1.58], [0, 1.6]], 20); for (const s of SIDES) cast.ball([s * 0.148, 1.335, -0.006], [0.074, 0.082, 0.08], 14, 9); cast.turn([[0, 0.965], [0.13, 0.975], [0.14, 0.995]], 24); });
  // The helmet: an almond with a stalk at its tip, a narrow brim that dips before and behind, a plate over each ear.
  cast.put([0, 1.575, 0.005], rotX(-5), 1, () => {
    const bowl = (t: number, a: number, off = 0): V3 => { const x = Math.max(0, Math.min(1, t)), r = (1 - x ** 2.1) ** 0.66; return [(0.1 * r + off) * Math.sin(a), 0.262 * x, (0.126 * r + off) * Math.cos(a) - 0.022 * x ** 3]; };
    cast.as(p.skin, () => { cast.lattice(15, 34, (i, j) => bowl(i / 14, (j / 34) * TAU), { wrap: true }); cast.stem([bowl(0.985, 0), [0, 0.274, -0.028], [0, 0.284, -0.042]], [0.009, 0.008, 0.003], 7, {}, 2); });
    for (let k = 0; k < 4; k += 1) { const mid = (k * TAU) / 4, b = new Brush(cast, { at: (u, v, off) => bowl(mix(0.86, 0.1, u), mid + (v - 0.5) * 1.42, off), round: () => 1.5 }, 0.0016); b.curve(lo, [[0.98, 0.04], [0.5, 0.06], [0.02, 0.5]], 0.05, 5).curve(lo, [[0.98, 0.96], [0.5, 0.94], [0.02, 0.5]], 0.05, 5); vine(b, hi, hi, 0.2, 0.8, 2, told.seed + k, hi); }
    const brim = (t: number, a: number): V3 => { const r = mix(1, 1.36, t); return [0.1 * r * Math.sin(a), 0.026 * t * Math.cos(2 * a) - 0.012 * t, 0.126 * r * Math.cos(a)]; };
    cast.as(p.skin, () => { cast.lattice(3, 44, (i, j) => brim(1 - i / 2, (j / 44) * TAU), { wrap: true }); cast.lattice(3, 44, (i, j) => { const q = brim(1 - i / 2, (j / 44) * TAU); return [q[0], q[1] - 0.003, q[2]]; }, { wrap: true, flip: true }); });
    cast.as(trim, () => {
      cast.bar(Array.from({ length: 45 }, (_, i) => brim(1, (i / 44) * TAU)), Array.from({ length: 45 }, () => 0.0038), 5);
      for (let i = 0; i < 18; i += 1) { const q = bowl(0.045, (i / 18) * TAU, 0.002); cast.ball(q, [0.0065, 0.0065, 0.0065], 7, 4); }
    });
    cast.as(p.skin, () => { for (const s of SIDES) { const ear: Spot = (u, v, off) => { const a = s * 1.5 + (0.5 - u) * -0.95 * mix(0.5, 1, v); return [(0.098 + 0.008 * Math.sin(Math.PI * v) + off) * Math.sin(a), mix(-0.125, -0.002, v), (0.114 + off) * Math.cos(a) * 1.0]; }; cast.grid(5, 7, (i, j) => ear(j / 6, i / 4, 0.002)); cast.grid(3, 4, (i, j) => ear(j / 3, i / 2, -0.002), { flip: true }); } });
  });
  cast.as(p.base ?? painted('#3a3836', '#201f1e', 0.5), () => { cast.bar([[0, 0.8, 0], [0, 1, 0]], [0.013, 0.013], 10); turned(cast, [0, 0.785, 0], [[0.13, 0], [0.13, 0.012, 1], [0.02, 0.02], [0.016, 0.05], [0, 0.052]], 26); });
};

const BEVOR: Loft = [[1.18, 0.206, 0.205, 0], [1.28, 0.204, 0.214, 0], [1.37, 0.158, 0.2, 0], [1.45, 0.116, 0.17, 0], [1.54, 0.112, 0.158, 0], [1.62, 0.106, 0.14, 0]];
/** What a jouster bolted over his armour: a bevor to above the chin, a round vamplate before the lance hand, plates and a great glove on the left arm, one long tasset. */
const tourney: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), gold = p.gilt ?? paintOf('gilt'), red = p.cloth ?? painted('#8a2a26', '#4a1512', 0.7), banded = (at: Spot, long: number, turns: number, seed: number): void => { const b = new Brush(cast, { at, round: () => long }, 0.0016); b.ring(gold, 0.02, 0.12, 14).ring(gold, 0.88, 0.98, 14); vine(b, gold, gold, 0.18, 0.82, turns, seed); };
  cast.use(p.skin);
  cuirass(cast, p.skin, tinted(p.skin, 0.8), true, 0.026);
  for (const mid of [-0.62, 0.06]) banded((u, v, off) => trunk(mix(0.62, 0.04, u), mid + (v - 0.5) * 0.22, off, 0.026), 4.6, 4, told.seed + Math.round(mid * 10));
  cast.put([0, 0, 0.012], I3, [1, 1, 0.84], () => { cast.turn(lames(3, 0.88, 1, 0.19, 0.152, 0.007), 22, { from: -1.4, to: 1.4 }); });
  // The bevor and the plate over the left breast, one sheet with a keel.
  const chin: Spot = (u, v, off) => { const a = (u - 0.5) * 2.9, q = loft(BEVOR, v, a, off); return [q[0], q[1] - 0.05 * Math.cos(a) * (1 - v), q[2] + 0.03 * Math.exp(-((a / 0.24) ** 2)) * Math.sin(Math.PI * Math.min(1, 0.2 + v * 0.7))]; };
  cast.lattice(14, 25, (i, j) => chin(j / 24, i / 13, 0));
  cast.as(DARK, () => { cast.lattice(6, 13, (i, j) => chin(j / 12, i / 5, -0.008), { flip: true }); });
  for (const v of [0, 1]) cast.as(gold, () => { cast.bar(Array.from({ length: 21 }, (_, i) => chin(i / 20, v, 0.001)), Array.from({ length: 21 }, () => 0.0055), 6); });
  banded((u, v, off) => chin(0.5 + (v - 0.5) * 0.13, mix(0.95, 0.05, u), off), 4.4, 4, told.seed + 3);
  for (const s of SIDES) banded((u, v, off) => chin(0.5 + s * 0.3 + (v - 0.5) * 0.1, mix(0.5, 0.05, u), off), 3, 2, told.seed + 5 + s);
  cast.as(gold, () => { for (const [u, v] of [[0.36, 0.34], [0.64, 0.34], [0.36, 0.62], [0.64, 0.62]] as const) cast.ball(chin(u, v, 0.004), [0.011, 0.011, 0.008], 8, 5); });
  // The vamplate turns its hollow cone to the visitor's left.
  cast.put([-0.235, 1.075, 0.2], [[0.94, 0, 0.342], [-0.33, 0.258, 0.908], [-0.088, -0.966, 0.242]], 1, () => {
    const cone = (t: number, a: number, off = 0): V3 => { const r = mix(0.048, 0.178, t); return [r * Math.sin(a), 0.1 * (1 - t) ** 1.25 + off, r * Math.cos(a)]; };
    cast.turn([[0, -0.006], [0.176, -0.006]].map(([r, y]) => [r ?? 0, y ?? 0] as const).reverse(), 36); cast.lattice(7, 40, (i, j) => cone(1 - i / 6, (j / 40) * TAU), { wrap: true });
    cast.as(gold, () => { cast.bar(Array.from({ length: 41 }, (_, i) => cone(1, (i / 40) * TAU, 0)), Array.from({ length: 41 }, () => 0.0065), 6); });
    for (let k = 0; k < 6; k += 1) { const a0 = (k / 6) * TAU, b = new Brush(cast, { at: (u, v, off) => cone(mix(0.06, 0.92, u), a0 + (v - 0.5) * mix(0.62, 0.36, u), off + 0.001), round: () => 1.9 }, 0.0015); vine(b, gold, gold, 0.1, 0.9, 2, told.seed + k); }
    cast.as(red, () => { cast.turn([[0.05, 0.098], [0.046, 0.112, 1], [0, 0.114]], 22); });
    cast.as(DARK, () => { cast.turn([[0.026, 0.1145], [0, 0.1155]], 14); });
  });
  // The left arm bent across: the upper arm's lames, a broad elbow, a glove cast like a fist.
  const top: V3 = [0.208, 1.335, 0.02], elbow: V3 = [0.29, 1.09, 0.09], fist: V3 = [0.205, 0.985, 0.275];
  along(cast, elbow, top, [0, 0, 1], (l) => { cast.turn([[0.05, 0.02], ...lames(5, l * 0.18, l * 0.95, 0.07, 0.09, 0.006), [0.07, l * 1.05], [0, l * 1.12]], 18); });
  cast.ball(elbow, [0.082, 0.1, 0.092], 18, 11); cast.ball([elbow[0] + 0.05, elbow[1] + 0.01, elbow[2] + 0.02], [0.03, 0.12, 0.112], 18, 10);
  cast.as(gold, () => { cast.bar(Array.from({ length: 21 }, (_, i): V3 => { const a = (i / 20) * TAU; return [elbow[0] + 0.052, elbow[1] + 0.01 + 0.118 * Math.cos(a), elbow[2] + 0.02 + 0.11 * Math.sin(a)]; }), Array.from({ length: 21 }, () => 0.005), 5); cast.ball([elbow[0] + 0.078, elbow[1] + 0.01, elbow[2] + 0.02], [0.008, 0.024, 0.024], 10, 6); });
  along(cast, fist, elbow, [0.4, 0.6, 0.7], (l) => {
    cast.put([0, 0, 0], I3, [1, 1, 0.8], () => { cast.turn([[0, -0.066], [0.05, -0.056], [0.066, -0.02], [0.064, 0.03], [0.054, 0.062, 1], ...lames(4, 0.062, l * 0.92, 0.06, 0.092, 0.005)], 20); });
    for (let i = 0; i < 4; i += 1) { const x = -0.042 + 0.028 * i; cast.stem([[x, 0.035, 0.044], [x, -0.026, 0.057], [x * 0.95, -0.062, 0.03]], [0.0125, 0.0145, 0.011], 7, {}, 3); }
    cast.as(gold, () => { for (const t of [0.4, 0.92]) { const r = mix(0.066, 0.096, t); cast.put([0, 0, 0], I3, [1, 1, 0.8], () => { cast.turn([[r, l * t - 0.004], [r + 0.004, l * t], [r, l * t + 0.004]], 20); }); } });
  });
  tassets(cast, p.skin, gold, told.seed, 5, 0.585, 0.905, [1], true);
  cast.as(p.base ?? painted('#4a4846', '#2c2a29', 0.7), () => { board(cast, [-0.05, 0.78, -0.07], [0.05, 1.5, -0.045], 0.004, 0.2); });
};

/** Four round mirrors in a row on a leaning board, joined by leather straps that cross between them: worn on the breast, the back and under the arms. */
const mirrors: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), hide = p.cloth ?? painted('#5b3a22', '#2c1b10', 0.65), brass = p.gilt ?? paintOf('brass'), board_ = p.base ?? painted('#b9b2a2', '#8f887a', 0.95), r = 0.085, x = (i: number): number => (i - 1.5) * 0.212;
  cast.put([0, 0, -0.045], rotX(-14), 1, () => {
    cast.as(board_, () => { board(cast, [-0.44, 0, -0.012], [0.44, 0.3, 0], 0.004, 0.16); });
    const strap = (line: readonly V3[]): void => { cast.as(hide, () => { cast.bar(line, line.map(() => 0.0095), 6, { flat: 0.32 }); }); };
    const y = 0.125;
    for (let i = 0; i < 3; i += 1) for (const s of SIDES) strap([[x(i) + 0.05, y + s * 0.056, 0.006], [(x(i) + x(i + 1)) / 2, y, 0.009 + 0.003 * s], [x(i + 1) - 0.05, y - s * 0.056, 0.006]]);
    for (const s of SIDES) strap([[x(2) + s * 0.03, y + 0.07, 0.006], [x(2) + s * 0.05, y + 0.12, 0.007], [x(2) + s * 0.12, y + 0.172, 0.008], [x(2) + s * 0.2, y + 0.15, 0.007]]);
    for (const [i, s] of [[0, -1], [3, 1]] as const) strap([[x(i) + s * 0.06, y - 0.03, 0.006], [x(i) + s * 0.112, y - 0.052, 0.007], [x(i) + s * 0.116, y - 0.11, 0.006]]);
    for (let i = 0; i < 4; i += 1) cast.put([x(i), y, 0.006], rotX(90), 1, () => {
      cast.as(p.skin, () => { cast.turn([[r, 0], [r + 0.002, 0.004], [r - 0.004, 0.008, 1], [r - 0.011, 0.0055, 1], [0.05, 0.011], [0.034, 0.0135, 1], [0.031, 0.0118, 1], [0.016, 0.0152], [0.011, 0.02], [0, 0.0215]], 40); });
      cast.as(brass, () => { for (let k = 0; k < 8; k += 1) { const a = ((k + 0.5) / 8) * TAU; cast.ball([(r - 0.0075) * Math.sin(a), 0.0068, (r - 0.0075) * Math.cos(a)], [0.0038, 0.003, 0.0038], 6, 4); } });
    });
    cast.as(brass, () => { for (const s of SIDES) cast.put([x(2) + s * 0.085, y + 0.151, 0.0115], rotZ(s * -40), 1, () => { cast.box([-0.011, -0.013, -0.002], [0.011, 0.013, 0.002], 'b'); }); });
  });
  cast.as(p.dark ?? DARK, () => { board(cast, [-0.44, 0, -0.045], [0.44, 0.012, 0.03], 0.003, 0.2); });
};

/** Four plates hinged into a ring and worn over mail, their borders full of writing in gold: a low one under each arm, a lobed one at the back. */
const charaina: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), gold = p.gilt ?? paintOf('gilt'), lining = p.cloth ?? painted('#7a2a2c', '#451417', 0.95), A = 0.157, B = 0.122;
  const sq = (a: number): number => (Math.sin(a) ** 4 + Math.cos(a) ** 4) ** -0.25, high = (a: number): number => {
    const c = Math.cos(a), f = smooth(0.42, 0.72, c), b = smooth(0.42, 0.72, -c), lobe = Math.abs(Math.sin(a));
    return 0.204 * (1 - f - b) + 0.03 * (1 - f - b) * (1 - lobe) * 3 + f * (0.33 + 0.014 * Math.cos(5.2 * Math.sin(a))) + b * (0.376 + 0.018 * Math.cos(6.4 * Math.sin(a)));
  }, at = (a: number, y: number, off = 0): V3 => [(A * sq(a) + off) * Math.sin(a), y, (B * sq(a) + off) * Math.cos(a)];
  cast.use(p.skin);
  cast.lattice(13, 76, (i, j) => { const a = (j / 76) * TAU; return at(a, (i / 12) * high(a)); }, { wrap: true });
  cast.as(lining, () => { cast.lattice(5, 40, (i, j) => { const a = (j / 40) * TAU; return at(a, (i / 4) * high(a), -0.006); }, { wrap: true, flip: true }); });
  cast.as(gold, () => { for (const top of [true, false]) cast.bar(Array.from({ length: 73 }, (_, j) => { const a = (j / 72) * TAU; return at(a, top ? high(a) : 0.001, -0.003); }), Array.from({ length: 73 }, () => 0.0042), 6); });
  const ink = tinted(p.skin, 0.75);
  for (const [mid, half] of [[0, 0.68], [Math.PI, 0.68], [Math.PI / 2, 0.8], [-Math.PI / 2, 0.8]] as const) {
    const side = Math.abs(Math.sin(mid)) > 0.5, wide = side ? 0.17 : 0.24, tall = high(mid), wall: Wall = { at: (u, v, off) => { const a = mid + (u - 0.5) * 2 * half; return at(a, v * high(a), off); }, round: () => wide / tall }, b = new Brush(cast, wall, 0.0014), k = 0.026 / tall, e = 0.026 / wide;
    // The writing runs in a gold border, dark on gold.
    for (const v of [k, 1 - k]) b.stroke(gold, Array.from({ length: 13 }, (_, i): V2 => [mix(0.02, 0.98, i / 12), v]), 1.5 * k);
    for (const u of [e, 1 - e]) b.stroke(gold, [[u, 0.03], [u, 0.5], [u, 0.97]], 1.5 * k);
    b.over();
    const script = (u: number, v: number, flat_: boolean, q: number): void => { const h = 0.9 * k, s = Math.sin(q * 7.1 + told.seed), at2 = (x: number, y: number): V2 => (flat_ ? [u + (x * h) / (wide / tall), v + y * h] : [u + (y * h) / (wide / tall), v + x * h]); b.stroke(ink, [at2(-0.8, -0.25), at2(0, -0.4 + 0.2 * s), at2(0.8, -0.2)], 0.22 * h).stroke(ink, [at2(-0.45 + 0.3 * s, -0.3), at2(-0.4 + 0.3 * s, 0.6)], 0.2 * h).stroke(ink, [at2(0.4, -0.3), at2(0.5 - 0.2 * s, 0.45)], 0.2 * h); };
    const nx = Math.round(wide / 0.019), ny = Math.round(tall / 0.024); for (let i = 1; i < nx - 1; i += 1) for (const v of [k, 1 - k]) script((i + 0.5) / nx, v, true, i + v * 9); for (let i = 1; i < ny - 1; i += 1) for (const u of [e, 1 - e]) script(u, (i + 0.5) / ny, false, i * 3 + u * 5);
    // A spray of flowers in the field.
    b.over();
    const stem = (line: readonly V2[]): void => { b.curve(gold, line, [0.016, 0.014, 0.008], 4); }, n = side ? 5 : 9;
    for (let i = 0; i < n; i += 1) { const t = (i / (n - 1)) * 2 - 1, u = 0.5 + 0.25 * t, v = 0.76 - 0.3 * Math.abs(t) ** 1.3 - 0.09 * (i % 2); stem([[0.5, 0.17], [0.5 + 0.09 * t, 0.38], [u, v]]); b.over().blot(gold, u, v, (a) => (side ? 0.05 : 0.042) * (0.74 + 0.26 * Math.cos(5 * a + i)), 20).over().blot(ink, u, v, () => 0.011, 7).bare().over().over(); b.leaf(gold, mix(0.5, u, 0.55), mix(0.2, v, 0.55), t * 1.6 + 0.9, 0.09, 0.035, 0.4).leaf(gold, mix(0.5, u, 0.5), mix(0.2, v, 0.48), t * 1.6 - 0.9, 0.08, 0.032, -0.4); }
  }
  // Pins at the hinges, a small bud on each.
  cast.as(gold, () => { for (const a of [0.74, -0.74, Math.PI - 0.74, Math.PI + 0.74]) { const q = at(a, 0, 0.003), h = high(a) * 0.86; cast.bar([[q[0], 0.012, q[2]], [q[0], h, q[2]]], [0.0042, 0.0042], 6); turned(cast, [q[0], h, q[2]], [[0.0045, 0], [0.008, 0.006], [0.0075, 0.013], [0.003, 0.018], [0, 0.024]], 8); } });
};

/** A shirt of mail hung up to be seen: short flaring sleeves, its skirt slit, a block of written plates over the belly and two clasps at the breast. */
const jawshan: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'iron'), plate = p.white ?? paintOf('steel'), gold = p.gilt ?? paintOf('gilt'), link = (i: number, j: number): number => ((i + j) % 2 === 0 ? 1 : 0.4);
  const SHIRT: Loft = [[0, 0.215, 0.082, 0.07], [0.16, 0.2, 0.088, 0.074], [0.34, 0.186, 0.096, 0.076], [0.5, 0.196, 0.1, 0.08], [0.63, 0.2, 0.082, 0.074], [0.71, 0.15, 0.062, 0.064], [0.765, 0.082, 0.052, 0.058]], cut = (t: number, a: number): number => { const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return d < 0.4 ? Math.max(0, 1 - t / 0.3) * 0.035 * (1 - d / 0.4) : 0; };
  cast.use(p.skin);
  // The skirt parts in front: the two edges hang a hand's breadth from each other.
  cast.lattice(52, 57, (i, j) => { const t = i / 51, gap = 0.34 * Math.max(0, 1 - t / 0.26) ** 1.1 + 0.004, a = mix(gap, TAU - gap, j / 56), q = loft(SHIRT, t, a); return [q[0], q[1] + 0.012 * Math.cos(a * 9) * (1 - t) ** 6, q[2] + cut(t, a)]; }, { shade: link, bumps: true });
  cast.as(DARK, () => { cast.lattice(8, 25, (i, j) => { const t = i / 7, a = (j / 24) * TAU; return loft(SHIRT, t, a, -0.008); }, { flip: true }); cast.turn([[0.08, 0.758], [0, 0.735]], 18, { bend: (q) => [q[0], q[1], q[2] * 0.66] }); });
  for (const s of SIDES) along(cast, [s * 0.325, 0.44, 0.015], [s * 0.118, 0.652, 0.002], [0, 0, 1], (l) => {
    const at = (u: number, v: number, off = 0): V3 => { const r = mix(0.092, 0.056, v ** 1.1) + off; return [r * Math.sin(u * TAU), v * l, r * 0.82 * Math.cos(u * TAU)]; };
    cast.lattice(20, 24, (i, j) => at(j / 24, i / 19), { wrap: true, shade: link, bumps: true }); cast.as(DARK, () => { cast.lattice(3, 14, (i, j) => at(j / 14, i / 2, -0.006), { wrap: true, flip: true }); });
  });
  // Two columns of five plates, gold letters on each, then a row of narrow ones round the sides.
  const face = (x: number, y: number, off: number): V3 => { const q = loft(SHIRT, y, Math.asin(Math.max(-0.95, Math.min(0.95, x / 0.19))), 0); return [x, q[1], q[2] + off]; };
  for (let i = 0; i < 5; i += 1) for (const s of SIDES) {
    const y0 = 0.345 + 0.07 * i, y1 = y0 + 0.062, x0 = s > 0 ? 0.005 : -0.088, x1 = x0 + 0.083, b = new Brush(cast, { at: (u, v, off) => face(mix(x0, x1, u), mix(y0, y1, v), 0.005 + off), round: () => 1.55 }, 0.0013);
    cast.as(plate, () => { cast.grid(3, 5, (a, j) => face(mix(x0, x1, j / 4), mix(y0, y1, a / 2), 0.005)); }); b.stroke(gold, [[0.05, 0.08], [0.95, 0.08], [0.95, 0.92], [0.05, 0.92], [0.05, 0.08]], 0.07);
    for (let k = 0; k < 6; k += 1) { const u = 0.18 + 0.128 * k, q = Math.sin(k * 5.3 + i * 2.1 + s); b.stroke(gold, [[u - 0.05, 0.36], [u + 0.01, 0.3 + 0.06 * q], [u + 0.06, 0.38]], 0.075).stroke(gold, [[u + 0.03 * q, 0.34], [u + 0.02, 0.7 + 0.08 * q]], 0.065); }
  }
  for (const y of [0.76, 0.85]) cast.as(gold, () => { for (const s of SIDES) { const a = face(s * 0.012, y, 0.004), b = face(s * 0.058, y, 0.004); cast.bar([a, b], [0.011, 0.007], 7, { flat: 0.4 }); cast.ball(b, [0.012, 0.012, 0.006], 8, 5); } });
  cast.as(LEATHER, () => { cast.bar(Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * TAU; return loft(SHIRT, 1, a, 0.002); }), Array.from({ length: 21 }, () => 0.008), 6); });
  cast.as(painted('#8f8a80', '#5f5a50', 0.6), () => { cast.bar([[-0.36, 0.52, -0.06], [0.36, 0.52, -0.06]], [0.009, 0.009], 8); cast.bar([[0, 0.74, -0.03], [0, 0.785, -0.05], [0, 0.78, -0.1]], [0.007, 0.007, 0.007], 7); });
};

/** A mask to go to war in: iron, almond eyes and a smile cut through it, its brows, moustache, beard and border laid on in gold. */
const warmask: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'iron'), gold = p.gilt ?? paintOf('gilt'), H = 0.194, F = 0.03, bump = (x: number, m: number, s: number): number => Math.exp(-(((x - m) / s) ** 2));
  const half = (v: number): number => 0.0775 * Math.sin(Math.PI * (0.12 + 0.79 * Math.max(0, Math.min(1, v)))) ** 0.55 * mix(0.84, 1, smooth(0, 0.45, v));
  const at = (u: number, v: number, off = 0): V3 => {
    const k = Math.max(-1, Math.min(1, u * 2 - 1)), e = Math.abs(k), nose = 0.023 * Math.exp(-((k / 0.15) ** 2)) * smooth(0.4, 0.45, v) * (1 - smooth(0.6, 0.72, v)) * mix(1, 0.5, Math.max(0, (v - 0.44) / 0.24)) + 0.007 * bump(e, 0.13, 0.07) * bump(v, 0.445, 0.03);
    return [k * half(v), F + v * H - 0.03 * k * k * smooth(0.66, 1, v) + 0.03 * k * k * (1 - smooth(0, 0.34, v)), 0.054 * Math.sqrt(Math.max(0, 1 - 0.86 * k * k)) - 0.022 * (2 * v - 0.95) ** 2 + nose + 0.007 * bump(v, 0.685, 0.035) * bump(e, 0.38, 0.3) + 0.008 * bump(e, 0.52, 0.22) * bump(v, 0.43, 0.1) - 0.008 * bump(e, 0.4, 0.22) * bump(v, 0.6, 0.05) + 0.009 * bump(v, 0.29, 0.035) * bump(k, 0, 0.36) + 0.009 * bump(v, 0.1, 0.08) * bump(k, 0, 0.34) + off];
  };
  cast.use(p.skin);
  cast.lattice(31, 27, (i, j) => at(j / 26, i / 30)); cast.as(DARK, () => { cast.lattice(9, 11, (i, j) => { const q = at(j / 10, i / 8, -0.004); return [q[0] * 0.98, q[1], q[2]]; }, { flip: true }); });
  const b = new Brush(cast, { at, round: () => 0.78 }, 0.0011), hole = painted('#0c0a09', '#0c0a09', 0.95);
  for (const s of SIDES) {
    const u = 0.5 + s * 0.2; b.blot(tinted(p.skin, 0.7), u, 0.6, (a) => 1 / Math.hypot(Math.sin(a) / 0.098, Math.cos(a) / 0.042), 22).over().blot(hole, u, 0.6, (a) => 1 / Math.hypot(Math.sin(a) / 0.084, Math.cos(a) / (0.028 + 0.004 * Math.cos(a))), 22).bare();
    b.blot(hole, 0.5 + s * 0.052, 0.438, () => 0.011, 8);
    b.curve(gold, [[0.5 + s * 0.055, 0.662], [0.5 + s * 0.2, 0.735], [0.5 + s * 0.38, 0.665]], [0.024, 0.042, 0.012], 7); for (let i = 0; i < 9; i += 1) { const t = i / 8, x = 0.5 + s * mix(0.07, 0.36, t), y = 0.672 + 0.062 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)); b.leaf(gold, x, y, s * mix(0.15, 1.1, t), 0.04, 0.014); }
    for (let i = 0; i < 7; i += 1) { const t = i / 6; b.curve(gold, [[0.5 + s * mix(0.02, 0.08, t), 0.385 - 0.012 * t], [0.5 + s * mix(0.1, 0.2, t), 0.352 + 0.02 * t], [0.5 + s * mix(0.2, 0.36, t), 0.335 + 0.085 * t]], [0.014, 0.014, 0.004], 4); }
    cast.as(gold, () => { cast.bar(Array.from({ length: 23 }, (_, i) => at(0.5 + s * 0.492, i / 22, 0.0015)), Array.from({ length: 23 }, () => 0.0026), 5); });
  }
  b.over().curve(tinted(p.skin, 1.25), [[0.31, 0.322], [0.5, 0.262], [0.69, 0.322]], [0.012, 0.062, 0.012], 8).over().curve(hole, [[0.33, 0.318], [0.5, 0.272], [0.67, 0.318]], [0.006, 0.03, 0.006], 8).bare();
  for (let i = 0; i < 9; i += 1) { const t = (i - 4) / 4; b.curve(gold, [[0.5 + 0.09 * t, 0.17], [0.5 + 0.1 * t, 0.1], [0.5 + 0.06 * t, 0.035 + 0.02 * Math.abs(t)]], [0.012, 0.016, 0.004], 3); }
  cast.as(gold, () => { for (const v of [0.004, 0.996]) cast.bar(Array.from({ length: 13 }, (_, i) => at(mix(0.02, 0.98, i / 12), v, 0.0015)), Array.from({ length: 13 }, () => 0.0026), 5); });
  cast.as(DARK, () => { cast.bar([[0, 0.006, 0.004], [0, 0.13, 0.012]], [0.004, 0.004], 6); board(cast, [-0.045, 0, -0.024], [0.045, 0.01, 0.036], 0.002, 0.1); });
};

/** A guard officer's helmet: a steel bowl drawn up to a gilt plume holder, gold letters and hanging jewels round it, a brow plate, and lappets of black velvet set with gilt studs. */
const lappets: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), gold = p.gilt ?? paintOf('gilt'), velvet = p.cloth ?? painted('#241a1e', '#120c0f', 0.98), silk = p.cloak ?? painted('#4f8f88', '#2f5c58', 0.9);
  const bowl: readonly V2[] = [[0.093, 0.262], [0.0985, 0.3], [0.097, 0.335], [0.086, 0.372], [0.066, 0.404], [0.046, 0.428], [0.036, 0.44]], r = (v: number): V2 => { const x = Math.max(0, Math.min(1, v)) * (bowl.length - 1), n = Math.min(bowl.length - 2, Math.floor(x)), a = bowl[n] ?? [0, 0], b = bowl[n + 1] ?? a; return [mix(a[0], b[0], x - n), mix(a[1], b[1], x - n)]; };
  cast.use(p.skin); cast.turn(bowl, 40);
  const wall: Wall = { at: (u, v, off) => { const [q, y] = r(v), a = u * TAU; return [(q + off) * Math.sin(a), y, (q + off) * Math.cos(a)]; }, round: (v) => (TAU * r(v)[0]) / 0.2 }, b = new Brush(cast, wall, 0.0016), ink = tinted(gold, 0.55);
  b.ring(gold, 0, 0.055).ring(gold, 0.36, 0.385).ring(gold, 0.95, 1);
  for (let i = 0; i < 20; i += 1) {
    const u = i / 20, k = 0.0011, q = (n: number): number => Math.sin(i * 4.7 + n * 2.3), at = (x: number, y: number): V2 => [u + x * k, y];
    b.stroke(gold, [at(-13, 0.325), at(13, 0.325)], 0.02).stroke(gold, [at(9, 0.32), at(9 + q(1), 0.24), at(8, 0.13)], [0.024, 0.02, 0.012]).curve(gold, [at(-9, 0.32), at(-11 - 2 * q(2), 0.25), at(-3, 0.21 + 0.02 * q(3)), at(1 + 3 * q(4), 0.26)], [0.022, 0.02, 0.012], 3);
    if (i % 3 === 0) b.curve(gold, [at(-8, 0.2), at(-2, 0.12), at(5, 0.17)], [0.016, 0.02, 0.01], 3); else if (i % 3 === 1) b.blot(gold, ...at(-4, 0.15), () => 0.02, 6); else b.stroke(gold, [at(-9, 0.17), at(1, 0.13)], 0.018);
  }
  for (let i = 0; i < 8; i += 1) { const u = (i + 0.5) / 8; b.curve(gold, [[u, 0.95], [u - 0.004, 0.8], [u, 0.62]], [0.02, 0.018, 0.014], 3); for (const [v, k] of [[0.84, 0.05], [0.72, 0.042], [0.58, 0.058], [0.47, 0.034]] as const) b.over().blot(gold, u, v, (a) => k * (0.72 + 0.28 * Math.abs(Math.cos(2 * a))), 14).bare(); b.curve(gold, [[u - 0.0625, 0.95], [u - 0.03, 0.74], [u, 0.9]], [0.016, 0.02, 0.01], 4).curve(gold, [[u + 0.0625, 0.95], [u + 0.03, 0.74], [u, 0.9]], [0.016, 0.02, 0.01], 4); }
  cast.as(gold, () => {
    cast.turn([[0.038, 0.436], [0.044, 0.442], [0.042, 0.452, 1], [0.034, 0.455], [0.037, 0.466], [0.033, 0.478, 1], [0.018, 0.482], [0.013, 0.488], [0.026, 0.496, 1], [0.024, 0.499, 1], [0.0075, 0.5], [0.0065, 0.545], [0.01, 0.549], [0, 0.556]], 26, { bend: (q, a, y) => { const k = y > 0.44 && y < 0.48 ? 1 + 0.06 * Math.cos(12 * a) : 1; return [q[0] * k, q[1], q[2] * k]; } });
    for (let i = 0; i < 14; i += 1) { const a = (i / 14) * TAU; cast.stem([[0.035 * Math.sin(a), 0.452, 0.035 * Math.cos(a)], [0.048 * Math.sin(a), 0.447, 0.048 * Math.cos(a)], [0.052 * Math.sin(a), 0.436, 0.052 * Math.cos(a)]], [0.005, 0.0055, 0.0015], 5, {}, 2); }
    for (const f of [0, 0.003]) cast.grid(3, 17, (i, j) => { const a = ((j / 16) * 2 - 1) * 1.12, out = 0.036 * (1 - i / 2) * Math.cos(a * 0.92); return [(0.097 + out) * Math.sin(a), 0.262 - 0.006 * (1 - i / 2) - f, (0.097 + out) * Math.cos(a)]; }, { flip: f > 0 });
    cast.grid(3, 13, (i, j) => { const a = ((j / 12) * 2 - 1) * 0.7; return [0.1 * Math.sin(a), 0.262 + 0.013 * i * Math.cos(a), 0.1 * Math.cos(a)]; });
  });
  // The lappets: one over each ear, one behind, and a collar below them that meets under the chin.
  const flap = (a0: number, a1: number, y0: number, y1: number, r0: number, r1: number, cols: number, rows: number): void => {
    const at = (u: number, v: number, off: number): V3 => { const a = mix(a0, a1, u), q = mix(r0, r1, v) + off; return [q * Math.sin(a), mix(y0, y1, v), q * 1.1 * Math.cos(a) + 0.004]; }, n = Math.max(5, Math.round(Math.abs(a1 - a0) * 7));
    cast.as(velvet, () => { cast.grid(4, n, (i, j) => at(j / (n - 1), i / 3, 0)); }); cast.as(silk, () => { cast.grid(4, n, (i, j) => at(j / (n - 1), i / 3, -0.006), { flip: true }); });
    cast.as(gold, () => {
      for (const v of [0, 1]) cast.bar(Array.from({ length: n }, (_, j) => at(j / (n - 1), v, -0.003)), Array.from({ length: n }, () => 0.0052), 6); for (const u of [0, 1]) cast.bar([0, 0.5, 1].map((v) => at(u, v, -0.003)), [0.0052, 0.0052, 0.0052], 6);
      for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) stud(cast, at((j + 0.5) / cols, (i + 0.5) / rows, 0.0005), at((j + 0.5) / cols, (i + 0.5) / rows, 0.0045), 0.0042);
    });
  };
  for (const s of SIDES) { const [a, b2] = s > 0 ? [0.62, 1.86] : [-1.86, -0.62]; flap(a, b2, 0.108, 0.257, 0.103, 0.099, 6, 6); }
  flap(1.96, TAU - 1.96, 0.09, 0.257, 0.11, 0.099, 10, 7);
  flap(0.12, TAU - 0.12, 0.022, 0.112, 0.119, 0.107, 24, 4);
  cast.as(ink, () => { for (let i = 0; i < 4; i += 1) cast.ball([0, 0.035 + 0.022 * i, 0.13 - 0.004 * i], [0.004, 0.004, 0.003], 6, 4); });
  cast.as(p.base ?? painted('#6f7072', '#4d4e50', 0.6), () => { cast.bar([[0, 0, 0], [0, 0.3, 0]], [0.021, 0.021], 14); turned(cast, [0, 0, 0], [[0.072, 0], [0.072, 0.007, 1], [0, 0.01]], 26); });
};

/**
 * A horseman from Tibet, his side to the visitor: a lobed helmet of lacquered leather over a dark face cloth, mail, a mirror on the breast, a spear upright, a
 * matchlock with its fork slung behind him, a quiver at his hip; a patterned rug lies under him. The horse stands on a shelf.
 */
const horseman: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'cloth'), iron = p.dark ?? paintOf('iron'), wood = painted('#6a4428', '#3a2414', 0.6), red = painted('#a23a2c', '#5a1d16', 0.9), blue = painted('#2f4f7a', '#1b2f4c', 0.92), sand = painted('#d3a84c', '#8a6a2c', 0.92), hide = painted('#9a4f22', '#4a2412', 0.42), night = painted('#1b1817', '#0d0b0b', 0.95), brass = paintOf('brass');
  cast.put([0, 0, 0], rotY(90), 1, () => {
    cast.use(p.skin);
    const horse = beast(cast, { kind: 'horse', poise: 'stand', look: -16, saddle: true, seed: told.seed }, 0.9 * cast.fine, { mane: p.hair ?? night, dark: night, cloth: red }), [bx, by, bz] = horse.back, o = (x: number, y: number, z: number): V3 => [bx + x, by + y, bz + z];
    // The rug lies over the back and hangs down each flank: yellow in blue in red, flowers in rows, a fringe.
    const over = (v: number): readonly [number, number] => { const a = Math.min(1, Math.abs(v)), y = a < 0.3 ? 0.035 - 0.4 * a * a : 0.035 - 0.036 - 0.6 * (a - 0.3); return [0.215 * Math.min(1, a / 0.3) ** 0.62 * (1 - 0.06 * smooth(0.6, 1, a)), y]; };
    cast.as(red, () => { cast.lattice(19, 9, (i, j) => { const v = (i / 18) * 2 - 1, [x, y] = over(v); return o(Math.sign(v) * x, y, mix(-0.4, 0.28, j / 8)); }, { flip: true, lined: 2 }); });
    for (const s of SIDES) {
      const at: Spot = (u, v, off) => { const [x, y] = over(mix(1, 0.24, v)); return o(s * (x + off + 0.002), y, (s > 0 ? 1 : -1) * mix(0.28, -0.4, u) - (s > 0 ? 0 : 0.12)); }, b = new Brush(cast, { at, round: () => 1.45 }, 0.0025);
      b.field(blue, 0.05, 0.95, 0.07, 1, 6, 6).over().field(sand, 0.11, 0.89, 0.15, 1, 6, 6).over();
      for (let i = 0; i < 3; i += 1) for (let j = 0; j < 4; j += 1) { const u = 0.2 + 0.2 * j, v = 0.28 + 0.25 * i; b.blot((i + j) % 2 ? red : blue, u, v, (a) => 0.092 * (0.8 + 0.2 * Math.cos(6 * a)), 24).over().blot((i + j) % 2 ? sand : red, u, v, () => 0.036, 8); }
      cast.as(red, () => { for (let i = 0; i < 14; i += 1) { const q = at((i + 0.5) / 14, 0, -0.002); cast.bar([q, [q[0], q[1] - 0.055, q[2]]], [0.011, 0.006], 5); } });
    }
    cast.put(o(0, -0.4, 0), I3, 0.62, () => { inner(cast, 'ride r:hold l:knee chainmail @china ~none skin:#8a6a52 cloth:iron cloak:#6b6a66', told); });
    // The helmet of eight lobed plates, its knob and plume tube, flaps of laced scales round the neck, the dark cloth before the face.
    cast.as(night, () => { cast.ball(o(0, 0.45, 0.012), [0.053, 0.066, 0.06], 14, 9); });
    cast.as(hide, () => { cast.lattice(8, 40, (i, j) => { const t = i / 7, a = (j / 40) * TAU, r = 0.071 * Math.cos(t * Math.PI * 0.5) ** 0.66 * (1 + 0.045 * Math.abs(Math.cos(4 * a))); return o(r * Math.sin(a), 0.468 + 0.088 * Math.sin(t * Math.PI * 0.5), r * 1.08 * Math.cos(a)); }, { wrap: true, shade: (_, j) => (j % 5 === 0 ? 0.55 : 1) });
      cast.lattice(6, 33, (i, j) => { const t = i / 5, a = mix(0.72, TAU - 0.72, j / 32), r = mix(0.108, 0.07, t); return o(r * Math.sin(a), mix(0.352, 0.472, t), r * 1.05 * Math.cos(a)); }, { lined: 2, shade: (i, j) => ((i + j) % 2 ? 1 : 0.6) }); });
    cast.as(brass, () => { cast.put(o(0, 0.552, 0), I3, 1, () => { cast.turn([[0.02, 0], [0.014, 0.008], [0.017, 0.016], [0.006, 0.022], [0.005, 0.05], [0, 0.052]], 10); }); cast.bar(Array.from({ length: 27 }, (_, i) => { const a = (i / 26) * TAU; return o(0.0745 * Math.sin(a), 0.47, 0.08 * Math.cos(a)); }), Array.from({ length: 27 }, () => 0.0045), 5); });
    // Mirrors on the breast and the back, straps over the shoulders and round the waist.
    cast.as(paintOf('steel'), () => { for (const f of SIDES) cast.put(o(0, 0.232, f > 0 ? 0.082 : -0.118), rotX(f * 84), 1, () => { cast.turn([[0.062, 0], [0.064, 0.004, 1], [0.046, 0.008], [0.02, 0.013], [0, 0.015]], 26); }); });
    cast.as(LEATHER, () => { for (const s of SIDES) cast.stem([o(s * 0.04, 0.27, 0.08), o(s * 0.075, 0.335, 0.03), o(s * 0.07, 0.33, -0.07), o(-s * 0.03, 0.25, -0.115)], [0.008, 0.009, 0.009, 0.008], 6, { flat: 0.4 }, 3); cast.bar(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return o(0.115 * Math.sin(a), 0.09, -0.02 + 0.095 * Math.cos(a)); }), Array.from({ length: 17 }, () => 0.013), 6); });
    // The spear in his right hand, a tuft of dyed hair under its blade.
    const sx = -0.225, sz = 0.13; cast.as(red, () => { cast.bar([o(sx, -0.42, sz + 0.06), o(sx, 0.78, sz - 0.01)], [0.0095, 0.0085], 8); });
    cast.as(paintOf('steel'), () => { cast.bar([o(sx, 0.77, sz - 0.01), o(sx, 0.83, sz - 0.014), o(sx, 0.9, sz - 0.018), o(sx, 0.985, sz - 0.022)], [0.008, 0.019, 0.017, 0.001], 6, { front: [1, 0, 0], flat: 0.3 }); });
    cast.as(sand, () => { cast.stem([o(sx, 0.77, sz - 0.01), o(sx, 0.72, sz + 0.004), o(sx, 0.64, sz + 0.006)], [0.01, 0.026, 0.004], 9, {}, 3); });
    // The matchlock across his back: barrel, stock, and the two horns of its rest beyond the muzzle.
    cast.as(iron, () => { cast.bar([o(0.1, 0.1, -0.13), o(-0.13, 0.66, -0.15)], [0.012, 0.01], 8); }); cast.as(wood, () => { cast.stem([o(0.17, -0.06, -0.125), o(0.12, 0.06, -0.128), o(0.02, 0.29, -0.14)], [0.026, 0.019, 0.013], 8, { flat: 0.6 }, 3); for (const f of SIDES) cast.stem([o(-0.09, 0.56, -0.147 + 0.012 * f), o(-0.15, 0.7, -0.152 + 0.026 * f), o(-0.2, 0.83, -0.156 + 0.02 * f)], [0.006, 0.006, 0.002], 6, {}, 3); });
    // The quiver at his right hip, red-feathered arrows fanned in it; the bow in its case at his left.
    cast.put(o(-0.175, 0.085, -0.14), [[0, 0, 1], [-0.17, 0.95, -0.26], [-0.95, -0.17, 0]], 1, () => {
      cast.as(hide, () => { board(cast, [-0.052, -0.17, -0.02], [0.052, 0.085, 0.02], 0.008, 0.1); }); cast.as(brass, () => { for (const y of [-0.15, 0.06]) board(cast, [-0.055, y, -0.0225], [0.055, y + 0.014, 0.0225], 0.002, 0.2); });
      for (let i = 0; i < 9; i += 1) { const x = (i - 4) * 0.011, l = 0.2 + 0.018 * Math.cos(i * 1.7), z = i % 2 ? 0.006 : -0.006; cast.as(sand, () => { cast.bar([[x, 0.07, z], [x * 1.9, 0.07 + l, z]], [0.0028, 0.0028], 5); }); cast.as(red, () => { cast.bar([[x * 1.45, 0.07 + l * 0.52, z], [x * 1.65, 0.07 + l * 0.74, z], [x * 1.86, 0.07 + l * 0.95, z]], [0.002, 0.0095, 0.006], 5, { front: [1, 0, 0], flat: 0.35 }); }); }
    });
    cast.put(o(0.18, 0.06, -0.1), rotY(90), 1, () => { cast.as(hide, () => { cast.stem([[0, 0.12, 0], [0.01, 0, 0], [0.06, -0.16, 0], [0.09, -0.24, 0]], [0.06, 0.055, 0.045, 0.012], 8, { flat: 0.25 }, 3); }); cast.as(wood, () => { cast.stem([[0.02, 0.1, 0], [-0.03, 0.22, 0], [-0.01, 0.31, 0], [0.03, 0.34, 0]], [0.01, 0.01, 0.008, 0.004], 6, { flat: 0.6 }, 3); }); });
    // Reins, a red collar with bells, and the shelf.
    cast.as(red, () => { cast.stem([mad(horse.crown, horse.head[1], 0.298), o(-0.13, 0.13, 0.6), o(-0.1, 0.12, 0.26)], [0.005, 0.005, 0.005], 5, {}, 4); for (let i = 0; i < 9; i += 1) { const a = mix(-1.9, 1.9, i / 8), q = o(0.165 * Math.sin(a), -0.13 - 0.05 * Math.cos(a), 0.47 + 0.16 * Math.cos(a)); cast.stem([[q[0], q[1] + 0.02, q[2]], [q[0], q[1] - 0.01, q[2]], [q[0], q[1] - 0.05, q[2]]], [0.008, 0.017, 0.005], 6, {}, 2); } });
    cast.as(brass, () => { cast.stem(Array.from({ length: 13 }, (_, i): V3 => { const a = mix(-2, 2, i / 12); return o(0.165 * Math.sin(a), -0.11 - 0.05 * Math.cos(a), 0.47 + 0.155 * Math.cos(a)); }), Array.from({ length: 13 }, () => 0.008), 6, {}, 1); });
    cast.as(p.base ?? painted('#3a2c22', '#1f1712', 0.5), () => { board(cast, [-0.25, -0.035, -0.72], [0.25, 0, 0.62], 0.006, 0.3); });
  });
};

export const PLATES: Readonly<Record<string, Maker>> = { halfplate, halfsuit, tourney, mirrors, charaina, jawshan, warmask, lappets, horseman };
