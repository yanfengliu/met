/**
 * What figures stand on and before: lotus seats, thrones, rocks, plinths; haloes, flames and wings. Metres on a figure 1.75 m tall; a base takes the footprint
 * it is given, so that the work's own measures are filled. Worker-safe.
 */
import { I3, mix, noise, rotX, rotY, rotZ, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint } from './cast.js';
import { leaf } from './hair.js';

export type Base = 'lotus' | 'plinth' | 'rock' | 'throne' | 'lion throne' | 'drum' | 'slab' | 'cloud' | 'mount' | 'stool' | 'cushion' | 'octagon' | 'steps' | 'pierced' | 'dwarf' | 'none';
export type Aura = 'halo' | 'rays' | 'flames' | 'mandorla' | 'ring of fire' | 'wings' | 'disc' | 'stele' | 'tree' | 'naga';
const TAU = 2 * Math.PI;

/** A ring of `n` petals from height `y0`, `h` high, their feet on a round of `rx` by `rz`: each swells, comes to a point and turns its tip out. */
export function petals(cast: Cast, rx: number, rz: number, y0: number, h: number, n: number, out: number, turn: number, up: boolean): void {
  for (let i = 0; i < n; i += 1) {
    const wide = (TAU / n) * 0.52;
    cast.lattice(5, 5, (r, c) => {
      const t = r / 4, u = c / 2 - 1, w = wide * (0.72 + 0.62 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 1.7)), a = ((i + turn) / n) * TAU + u * w;
      const k = 1 + (out * (Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) - 0.34 * u * u + 0.3 * t ** 6)) / Math.max(rx, rz);
      return [rx * k * Math.sin(a), y0 + (up ? t : -t) * h, rz * k * Math.cos(a)];
    }, { flip: !up, shade: (r, c) => (0.5 + 0.5 * Math.min(1, r / 2)) * (1 - 0.22 * Math.abs(c / 2 - 1)) });
  }
}

/** A lotus seat `h` high, round or drawn out to `w` by `d` at its foot. */
export function lotus(cast: Cast, w: number, h: number, d: number, n = 13): void {
  const rx = w / 2, rz = d / 2, out = 0.13 * Math.min(rx, rz) + 0.03 * h;
  cast.put([0, 0, 0], I3, [1, 1, rz / rx], () => { cast.turn([[rx, 0], [rx, 0.1 * h, 1], [0.93 * rx, 0.13 * h], [0.86 * rx, 0.18 * h, 1], [0.76 * rx, 0.24 * h], [0.72 * rx, 0.5 * h], [0.78 * rx, 0.8 * h], [0.84 * rx, 0.94 * h], [0.84 * rx, h, 1], [0.8 * rx, h], [0, h]], 28); });
  petals(cast, rx * 0.72, rz * 0.72, 0.5 * h, 0.34 * h, n, out, 0, false);
  petals(cast, rx * 0.7, rz * 0.7, 0.5 * h, 0.46 * h, n, out * 0.8, 0.5, true);
  petals(cast, rx * 0.73, rz * 0.73, 0.47 * h, 0.42 * h, n, out, 0, true);
}

/** A block with a moulded foot and cap; `plain` leaves it a slab. */
export function plinth(cast: Cast, w: number, h: number, d: number, plain = false): void {
  const box = (k: number, y0: number, y1: number): void => { cast.box([(-w / 2) * k, y0, (-d / 2) * k], [(w / 2) * k, y1, (d / 2) * k]); };
  if (plain) { box(1, 0, h); return; }
  box(1, 0, 0.18 * h); box(0.94, 0.18 * h, 0.26 * h); box(0.88, 0.26 * h, 0.78 * h); box(0.94, 0.78 * h, 0.86 * h); box(0.98, 0.86 * h, h);
}

/** A stepped stand with a small lotus on it, as the bronzes of Tamil Nadu are cast with; two lugs held the arch over them. */
export function steps(cast: Cast, w: number, h: number, d: number, lugs: boolean): void {
  const box = (k: number, y0: number, y1: number): void => { cast.box([(-w / 2) * k, y0 * h, (-d / 2) * k], [(w / 2) * k, y1 * h, (d / 2) * k]); };
  box(1, 0, 0.1); box(0.92, 0.1, 0.16); box(0.82, 0.16, 0.34); box(0.92, 0.34, 0.41); box(0.76, 0.41, 0.54); box(0.84, 0.54, 0.6);
  cast.put([0, 0.6 * h, 0], I3, 1, () => { const r = Math.min(0.72 * w, d); lotus(cast, r, 0.4 * h, Math.min(r, d * 0.84), 11); });
  if (lugs) for (const s of [-1, 1]) cast.bar([[s * 0.42 * w, 0.5 * h, 0], [s * 0.43 * w, 0.95 * h, 0]], [0.03 * w, 0.018 * w], 4);
}

/** A stand of two slabs with a pierced waist between them. `glazes` run over it one beside the other: the stand of a glazed figure, a rock full of holes. */
export function pierced(cast: Cast, w: number, h: number, d: number, glazes: readonly Paint[] = []): void {
  const box = (k: number, y0: number, y1: number): void => { cast.box([(-w / 2) * k, y0 * h, (-d / 2) * k], [(w / 2) * k, y1 * h, (d / 2) * k]); }, of = (i: number, build: () => void): void => { const p = glazes[((i % glazes.length) + glazes.length) % glazes.length]; if (p) cast.as(p, build); else build(); };
  if (glazes.length === 0) { box(1, 0, 0.2); box(0.95, 0.2, 0.27); box(0.95, 0.72, 0.79); box(1, 0.79, 1); }
  else for (const [n, y0, y1] of [[1, 0, 0.26], [0, 0.72, 1]] as const) of(n, () => {
    // Slabs with a broken edge, drawn from the middle out.
    cast.lattice(4, 40, (i, j) => { const a = (j / 40) * TAU, sn = Math.sin(a), cs = Math.cos(a), e = 1 / Math.max(Math.abs(sn), Math.abs(cs)) ** 0.86, r = (i < 1 ? mix(0.02, 0.94, i) : i > 2 ? mix(0.94, 0.02, i - 2) : 0.94 + 0.05 * Math.sin((i - 1) * Math.PI)) * (1 + 0.045 * noise(sn * 5 + n, cs * 5, 1.7)); return [(w / 2) * e * sn * r, mix(y0, y1, Math.max(0, Math.min(1, i - 1))) * h, (d / 2) * e * cs * r]; }, { wrap: true });
  });
  cast.lattice(2, 4, (i, j) => [(j === 1 || j === 2 ? 0.36 : -0.36) * w, (0.27 + 0.45 * Math.min(1, i)) * h, (j < 2 ? 0.36 : -0.36) * d], { wrap: true, shade: () => 0.2 });
  const edge = glazes.length > 0 ? 0.38 : 0.43;
  let c = 0;
  const post = (x: number, z: number): void => { const wild = glazes.length > 0 ? 0.06 * Math.sin(c * 2.6) : 0; of(c, () => { cast.bar([[x, 0.2 * h, z], [x + wild * h, 0.38 * h, z], [x + 1.4 * wild * h, 0.5 * h, z], [x + wild * h, 0.62 * h, z], [x, 0.78 * h, z]], [0.17 * h, 0.1 * h, 0.07 * h, 0.1 * h, 0.17 * h].map((r) => r * (glazes.length > 0 ? 1.16 : 1)), 6); }); c += 1; }, n = Math.max(3, Math.round(w / (0.5 * h))), m = Math.max(2, Math.round(d / (0.5 * h)));
  for (let i = 0; i <= n; i += 1) for (const s of [-1, 1]) post(mix(-edge, edge, i / n) * w, s * (edge - 0.01) * d);
  for (let i = 1; i < m; i += 1) for (const s of [-1, 1]) post(s * edge * w, mix(0.01 - edge, edge - 0.01, i / m) * d);
}

/** The dwarf under a dancing god's foot, face down along the lotus, 1 high to his back. */
export function dwarf(cast: Cast): void {
  cast.stem([[-1.5, 0.5, 0], [-0.7, 0.52, 0], [0.3, 0.56, 0], [1.2, 0.5, 0]], [0.36, 0.5, 0.44, 0.36], 10, { flat: 0.9 }, 3);
  cast.ball([-2.05, 0.66, 0.12], [0.44, 0.46, 0.44], 10, 7); cast.ball([-2.35, 0.95, 0], [0.26, 0.24, 0.3], 7, 5);
  for (const s of [-1, 1]) { cast.stem([[-1.35, 0.6, s * 0.42], [-1.7, 0.2, s * 0.75], [-2.4, 0.14, s * 0.6]], [0.17, 0.14, 0.1], 7); cast.stem([[1.15, 0.5, s * 0.22], [1.9, 0.62, s * 0.55], [2.35, 0.16, s * 0.4], [2.7, 0.1, s * 0.42]], [0.27, 0.22, 0.14, 0.1], 7); }
}

/** Rough ground: a mound with broken faces. */
export function rock(cast: Cast, w: number, h: number, d: number, seed: number): void {
  const k = (seed % 53) / 5, rows = 7, cols = 22;
  cast.lattice(rows, cols, (i, j) => {
    const t = i / (rows - 1), a = (j / cols) * TAU, body = t < 0.7 ? 1 - 0.16 * (t / 0.7) ** 2 : (0.84 * (1 - t)) / 0.3, r = body * (0.94 + 0.12 * noise(3 * Math.sin(a) + k, 3 * Math.cos(a), t * 4)) , step = Math.round(t * 5) / 5;
    return [(w / 2) * r * Math.sin(a), h * (t < 0.7 ? mix(t, step, 0.35) / 0.7 : 1) * (1 - 0.06 * Math.abs(noise(a * 2, k, t * 3))), (d / 2) * r * Math.cos(a)];
  }, { wrap: true });
}

/** A clouds' or waves' mound of rolling lobes. */
export function cloud(cast: Cast, w: number, h: number, d: number, seed: number): void {
  for (let i = 0; i < 13; i += 1) { const a = i * 2.4 + seed, r = i === 0 ? 0 : 0.62 * Math.sqrt(i / 12); cast.ball([r * w * 0.5 * Math.sin(a), h * (0.42 + 0.12 * Math.sin(i * 5 + seed)), r * d * 0.5 * Math.cos(a)], [w * 0.2, h * 0.5, d * 0.2], 10, 6); }
}

/** A throne: seat, back and arms; `lions` stand at its front corners. */
export function throne(cast: Cast, w: number, seat: number, d: number, back: number, lions: boolean): void {
  const x = w / 2, z = d / 2;
  cast.box([-x, 0, -z], [x, 0.12 * seat, z]);
  cast.box([-0.92 * x, 0.12 * seat, -0.94 * z], [0.92 * x, 0.88 * seat, 0.62 * z]);
  cast.box([-x, 0.88 * seat, -z], [x, seat, 0.72 * z]);
  if (back > seat) {
    cast.box([-0.94 * x, seat, -z], [0.94 * x, back * 0.9, -0.8 * z]);
    for (const s of [-1, 1]) { cast.box([s * 0.94 * x - 0.05 * w, seat, -z * 1.02], [s * 0.94 * x + 0.05 * w, back * 0.96, -0.76 * z]); cast.ball([s * 0.94 * x, back * 0.98, -0.89 * z], [0.06 * w, 0.06 * w, 0.06 * w], 8, 6); }
    cast.bar([[-0.94 * x, back * 0.9, -0.9 * z], [0, back * 1.02, -0.9 * z], [0.94 * x, back * 0.9, -0.9 * z]], [0.03 * w, 0.045 * w, 0.03 * w], 7);
  }
  if (lions) for (const s of [-1, 1]) lion(cast, [s * 0.72 * x, 0.12 * seat, 0.8 * z], 0.76 * seat, s * 12);
}

/** A small seated lion, `h` high. */
export function lion(cast: Cast, o: V3, h: number, turn: number): void {
  cast.put(o, rotY(turn), h, () => {
    cast.bar([[0, 0.16, -0.24], [0, 0.34, -0.12], [0, 0.6, 0.04], [0, 0.72, 0.08]], [0.17, 0.2, 0.19, 0.13], 9);
    cast.ball([0, 0.76, 0.1], [0.235, 0.24, 0.17], 11, 7);
    cast.ball([0, 0.77, 0.22], [0.13, 0.14, 0.12], 9, 6);
    cast.ball([0, 0.7, 0.33], [0.075, 0.06, 0.06], 8, 5);
    for (const s of [-1, 1]) { cast.bar([[s * 0.12, 0.5, 0.08], [s * 0.13, 0.24, 0.16], [s * 0.13, 0.03, 0.18], [s * 0.13, 0.02, 0.27]], [0.08, 0.06, 0.055, 0.05], 7); cast.ball([s * 0.15, 0.17, -0.12], [0.09, 0.16, 0.19], 8, 6); cast.ball([s * 0.1, 0.95, 0.12], [0.05, 0.06, 0.03], 6, 4); }
  });
}

/** A seat's cushion or a stool under one who sits. */
export function stool(cast: Cast, w: number, h: number, d: number): void {
  cast.put([0, 0, 0], I3, [1, 1, d / w], () => { cast.turn([[w * 0.42, 0], [w * 0.45, 0.1 * h, 1], [w * 0.34, 0.16 * h], [w * 0.28, 0.5 * h], [w * 0.36, 0.84 * h], [w * 0.5, 0.88 * h, 1], [w * 0.5, h, 1], [0, h]], 20); });
}

/** A plate that stands behind a figure: its outline from the foot up as half widths, a rim of flames or rays, relief in rings. */
function plate(cast: Cast, half: (t: number) => number, h: number, y0: number, z: number, o: { readonly flames?: number; readonly rings?: number; readonly ring?: V3; readonly thick?: number } = {}): void {
  const rows = 26, cols = 21, thick = o.thick ?? 0.03;
  const at = (i: number, j: number): readonly [number, number, number] => {
    const t = i / (rows - 1), u = (2 * j) / (cols - 1) - 1, w = half(t), lick = o.flames === undefined ? 0 : o.flames * smooth(0.72, 1, Math.abs(u)) * (0.5 + 0.5 * Math.sin(t * 58)) * smooth(0, 0.1, t);
    return [u * (w + lick * h), y0 + t * h + (o.flames === undefined ? 0 : 0.35 * lick * h), Math.abs(u)];
  };
  cast.lattice(rows, cols, (i, j) => {
    const [x, y, u] = at(i, j), c = o.ring ?? [0, y0 + h * 0.62, 0], r = Math.hypot(x - c[0], y - c[1]) / (h * 0.5), rings = o.rings === undefined ? 0 : 0.012 * Math.cos(TAU * r * o.rings) ** 3;
    return [x, y, z + thick * (0.5 + 0.35 * smooth(0.78, 0.86, u) - 0.35 * smooth(0.97, 1, u)) + rings * smooth(0.95, 0.75, u) + (o.flames === undefined ? 0 : 0.01 * Math.sin(y * 60 + 9 * u) * smooth(0.75, 0.9, u))];
  });
  cast.lattice(rows, 5, (i, j) => { const [x, y] = at(i, j * 5); return [x, y, z - thick * 0.4]; }, { flip: true });
  // The rim between the two faces.
  for (const s of [0, cols - 1]) cast.lattice(rows, 2, (i, j) => { const [x, y] = at(i, s); return [x, y, z + thick * (0.5 - 0.9 * Math.min(1, j))]; }, { flip: s === 0 });
}

/** What shines or stands behind a figure whose head's middle is `head` and whose top is `top`, on a base that ends at `foot`. */
export function aura(cast: Cast, kind: Aura, head: V3, top: number, foot: number, wide: number, back: number, seed: number, gilt?: Paint): void {
  const h = top - foot, make = (): void => {
    switch (kind) {
      case 'halo': case 'rays': case 'disc': {
        const r = kind === 'disc' ? 0.17 : 0.24;
        cast.put([head[0], head[1] + 0.02, back], rotX(90), 1, () => { cast.turn([[0, -0.012], [r, -0.012], [r + 0.008, 0], [r, 0.012, 1], [r - 0.02, 0.016], [r - 0.03, 0.009, 1], [r * 0.62, 0.006], [r * 0.6, 0.012], [r * 0.5, 0.012], [r * 0.48, 0.005, 1], [0, 0.005]], 40); });
        if (kind === 'rays') for (let i = 0; i < 24; i += 1) cast.put([head[0], head[1] + 0.02, back], rotZ(i * 15), 1, () => { cast.bar([[0, r - 0.01, 0], [0, r + (i % 2 ? 0.07 : 0.12), 0]], [0.012, 0.002], 4, { flat: 0.5 }); });
        break;
      }
      case 'flames': cast.put([0, 0, 0], I3, 1, () => { plate(cast, (t) => 0.27 * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.6) ** 2)) * (1 - 0.35 * smooth(0.55, 1, t)), 0.72, head[1] - 0.3, back, { flames: 0.05, rings: 3.4, ring: [head[0], head[1], 0] }); }); break;
      case 'mandorla': plate(cast, (t) => wide * 0.5 * (t < 0.45 ? 0.72 + 0.28 * Math.sin((t / 0.45) * Math.PI * 0.5) : Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.55) ** 2.1)) * (1 - 0.1 * t) + 0.02), h * 1.16, foot, back, { flames: 0.022, rings: 4, ring: [head[0], head[1], 0] }); break;
      case 'stele': plate(cast, (t) => wide * 0.5 * (t > 0.86 ? 1 - 0.5 * ((t - 0.86) / 0.14) ** 2 : 1), h * 1.08, foot, back, { thick: 0.07, rings: 5, ring: [head[0], head[1], 0] }); break;
      case 'ring of fire': {
        // As wide as the work, so that it comes out round whatever the figure in it; five tongues to each flame.
        const rx = wide * 0.44, ry = h * 0.56, c: V3 = [0, foot + h * 0.53, back + 0.05], on = (a: number, k = 0): V3 => [c[0] + (rx + k) * Math.sin(a), c[1] + (ry + k) * Math.cos(a), c[2]], n = 49;
        cast.bar(Array.from({ length: n }, (_, i) => on(-2.75 + (5.5 * i) / (n - 1))), Array.from({ length: n }, () => 0.026), 6, { flat: 0.6 });
        for (let i = 0; i < 27; i += 1) { const a = -2.7 + (5.4 * i) / 26; for (const q of [-2, -1, 0, 1, 2]) cast.bar([on(a + q * 0.012, 0.02), on(a + q * 0.031, 0.075), on(a + q * 0.034, 0.145 - 0.02 * Math.abs(q))], [0.014, 0.013, 0.003], 3, { flat: 0.7, open: true }); }
        break;
      }
      case 'wings': for (const s of [-1, 1]) {
        // The folded wing bulges out of the shoulder. Round coverts overlap the long flight feathers.
        const root = head[1] - 0.245, shoulder = back + 0.075, fan = Math.max(0.48, Math.min(0.86, root - foot - 0.075));
        const at = (u: number, t: number): V3 => {
          const arc = Math.sin(u * Math.PI * 0.91), x = 0.045 + 0.415 * u + 0.031 * arc + (0.072 - 0.118 * u) * t;
          return [s * x, root + 0.29 * Math.sin(u * 2.25) - (0.19 + 0.11 * u) * t, shoulder - 0.17 * u - 0.025 * t + 0.044 * Math.sin(t * Math.PI)];
        };
        cast.lattice(7, 13, (i, j) => at(j / 12, i / 6), { down: true, flip: s < 0, lined: 2, shade: (i, j) => 0.87 + 0.13 * Math.cos((i % 2 + j) * Math.PI) });
        for (let k = 0; k < 8; k += 1) {
          const u = (k + 0.5) / 8, a = at(u, 0.36 + 0.18 * Math.sin(u * Math.PI)), b = at(u, 0.93);
          const tip: V3 = [s * (0.13 + 0.265 * u), root - fan * (0.46 + 0.54 * u), shoulder - 0.09 - u * 0.095];
          const bend: V3 = [mix(b[0], tip[0], 0.51) + s * 0.032 * u, mix(b[1], tip[1], 0.51), mix(b[2], tip[2], 0.51) + 0.025];
          cast.bar([a, b, bend, tip], [0.032, 0.043, 0.033, 0.004], 6, { flat: 0.55 });
        }
      }
        break;
      case 'naga': {
        // Seven hoods spread behind the head on one swelling neck.
        cast.stem([[0, foot + 0.1 * h, back - 0.02], [0, head[1] - 0.2, back - 0.02], [0, head[1] + 0.05, back - 0.01]], [0.13, 0.24, 0.3], 14, { flat: 0.24 });
        for (let i = -3; i <= 3; i += 1) cast.put([0, head[1] - 0.12, back], rotZ(-i * 23), 1, () => { const l = 0.42 - 0.025 * Math.abs(i); cast.bar([[0, 0.05, 0], [0, l * 0.7, 0.02], [0, l * 0.95, 0.07], [0, l, 0.14]], [0.05, 0.072, 0.05, 0.022], 8, { flat: 0.5 }); });
        break;
      }
      case 'tree': {
        const x = 0.42 * (seed % 2 ? 1 : -1);
        cast.bar([[x, foot, back], [x * 1.05, foot + 0.3 * h, back + 0.02], [x * 0.95, foot + 0.55 * h, back - 0.02], [x * 0.8, foot + 0.8 * h, back]], [0.05, 0.04, 0.032, 0.02], 7);
        for (let i = 0; i < 26; i += 1) { const a = i * 2.4, r = 0.3 * Math.sqrt(i / 26); leaf(cast, [x * 0.7 + r * Math.sin(a), foot + 0.86 * h + r * 0.6 * Math.cos(a), back + 0.03 * Math.sin(i)], (i * 47) % 70 - 35, 20 + ((i * 31) % 60), 0.07, 0.15, 0.012); }
        break;
      }
    }
  };
  if (gilt) cast.as(gilt, make);
  else make();
}
