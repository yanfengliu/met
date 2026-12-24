/**
 * What grows in the Lehman court: broad-leaved trees and low plants in terracotta pots at the foot of the stairs, and ivy on the sills of the ring wall
 * (interior-images.md #30). Every leaf is a thin closed wedge, folded down along its midrib.
 */
import { seededRandom } from '../lib/organic.js';
import { skin } from './lehman-finish.js';
import type { Fit } from './lehman-fit.js';
import { turned } from './lehman-joinery.js';
import { Run, type Skin, type V3 } from './lehman-run.js';
import type { P2 } from './poly.js';

const terracotta = skin('paint', '#a9623f');
const soil = skin('paint', '#33261d');
const bark = skin('wood', '#6d5a45', 24);
const shade = skin('leaf', '#4b6132', 2);
const [broad, small] = [skin('leaf', '#3d6a30'), skin('leaf', '#4c6630')];
const green = (tone: number): Skin => ({ ...broad, seed: tone });
/** Seeds from 1 to 1.4 are ivy leaves. */
const ivy = (tone: number): Skin => ({ ...small, seed: 1 + 0.4 * tone });

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sum = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (v: V3): V3 => {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const UP: V3 = [0, 1, 0];
/** A leaf's two ends on its finish. */
const [STALK, TIP]: readonly [P2, P2] = [[0, 0], [0, 1]];

/**
 * One leaf from its stalk, `along` its midrib, its face to `face`, broadest `belly` of the way along. Its shading leans to `out`, the way the whole crown faces
 * there, so a crown reads as one mass.
 */
function leaf(fit: Fit, root: V3, along: V3, face: V3, out: V3, long: number, wide: number, own: Skin, belly = 0.55): void {
  const side = unit(cross(face, along));
  const up = cross(along, side);
  const at = (a: number, s: number, u: number): V3 => [
    root[0] + along[0] * a + side[0] * s + up[0] * u, root[1] + along[1] * a + side[1] * s + up[1] * u, root[2] + along[2] * a + side[2] * s + up[2] * u,
  ];
  // Ivy leaves, broadest near the stalk, are nearly flat.
  const low = -0.055 * long - (belly < 0.5 ? 0.07 : 0.2) * wide;
  const p = at(0, 0, 0);
  const q = at(long, 0, -0.1 * long);
  const l = at(long * belly, -wide / 2, low);
  const r = at(long * belly, wide / 2, low);
  const right: P2 = [0.5, belly];
  const left: P2 = [-0.5, belly];
  const put = (a: V3, b: V3, c: V3, pa: P2, pb: P2, pc: P2, lean: number): void => {
    const n = unit(sum(unit(cross(sum(b, a, -1), sum(c, a, -1))), out, lean));
    const i = fit.vertex(a, n[0], n[1], n[2], own, pa[0], pa[1]);
    fit.vertex(b, n[0], n[1], n[2], own, pb[0], pb[1]);
    fit.vertex(c, n[0], n[1], n[2], own, pc[0], pc[1]);
    fit.triangle(i, i + 1, i + 2);
  };
  put(p, q, r, STALK, TIP, right, 0.8);
  put(p, l, q, STALK, left, TIP, 0.8);
  // Ivy lies on ivy, so its leaves' backs take the light of what is round them.
  const back = belly < 0.5 ? 1.7 : 0.3;
  put(p, r, l, STALK, right, left, back);
  put(q, l, r, TIP, left, right, back);
}

/** A thin round stem in three faces from a to b. */
function twig(fit: Fit, a: V3, b: V3, r0: number, r1: number): void {
  const along = unit(sum(b, a, -1));
  const side = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : UP));
  const other = cross(along, side);
  const way = (k: number): V3 => sum([side[0] * Math.cos(k * 2.0944), side[1] * Math.cos(k * 2.0944), side[2] * Math.cos(k * 2.0944)], other, Math.sin(k * 2.0944));
  const put = (p: V3, n: V3, u: number): number => fit.vertex(p, n[0], n[1], n[2], bark, u, 0);
  const rings = [[a, r0], [b, r1]].map(([c, r]) => [0, 1, 2].map((k) => put(sum(c as V3, way(k), r as number), way(k), k * 0.02)));
  for (let k = 0; k < 3; k++) {
    const [p, q, s, t] = [rings[0]?.[k] ?? 0, rings[0]?.[(k + 1) % 3] ?? 0, rings[1]?.[(k + 1) % 3] ?? 0, rings[1]?.[k] ?? 0];
    fit.triangle(p, q, s);
    fit.triangle(p, s, t);
  }
  fit.triangle(rings[0]?.[0] ?? 0, rings[0]?.[2] ?? 0, rings[0]?.[1] ?? 0);
  fit.triangle(rings[1]?.[0] ?? 0, rings[1]?.[1] ?? 0, rings[1]?.[2] ?? 0);
}

function pot(fit: Fit, x: number, y: number, z: number, r: number, h: number): void {
  turned(fit, new Run([x - 1, z], [x + 1, z]), 1, 0, [[r * 0.72, y], [r * 0.98, y + h * 0.84], [r * 1.07, y + h * 0.86], [r * 1.07, y + h], [r * 0.9, y + h - 0.035]], 10, (i) => (i > 2 ? soil : terracotta), -Math.PI, Math.PI);
}

/** Leaves in whorls at the ends of twigs, as an umbrella tree bears them: `n` whorls over a rounded crown, each of six leaves that spread and droop. */
export function tree(fit: Fit, x: number, y: number, z: number, seed: number): void {
  const next = seededRandom(seed);
  pot(fit, x, y, z, 0.36, 0.5);
  const turn = next() * 6.28;
  const heart = y + 1.62 + 0.2 * next();
  const forks = [0, 1, 2].map((k): V3 => {
    const a = turn + k * 2.0944 + 0.5 * (next() - 0.5);
    const top: V3 = [x + Math.sin(a) * (0.12 + 0.08 * next()), heart - 0.32 + 0.3 * next(), z + Math.cos(a) * (0.12 + 0.08 * next())];
    twig(fit, [x + Math.sin(a) * 0.07, y + 0.44, z + Math.cos(a) * 0.07], top, 0.021, 0.013);
    return top;
  });
  const n = 14;
  for (let i = 0; i < n; i++) {
    // Even steps down a sphere, from the crown's top to a little under its middle.
    const v = 0.97 - (1.4 * i) / (n - 1);
    const a = turn + i * 2.39996;
    const flat = Math.sqrt(Math.max(0, 1 - v * v));
    const out: V3 = [Math.sin(a) * flat, v, Math.cos(a) * flat];
    const reach = 0.86 + 0.24 * next();
    const end: V3 = [x + out[0] * 0.6 * reach, heart + out[1] * 0.56 * reach, z + out[2] * 0.6 * reach];
    const fork = forks.reduce((p, q) => (Math.hypot(q[0] - end[0], q[2] - end[2]) < Math.hypot(p[0] - end[0], p[2] - end[2]) ? q : p));
    twig(fit, fork, end, 0.009, 0.005);
    const axis = unit([out[0] * 0.75, out[1] * 0.5 + 0.62, out[2] * 0.75]);
    const side = unit(cross(axis, Math.abs(axis[1]) > 0.95 ? [1, 0, 0] : UP));
    const other = cross(axis, side);
    const tone = 0.2 + 0.45 * next() + 0.25 * Math.max(0, v);
    const spin = next() * 6.28;
    for (let k = 0; k < 6; k++) {
      const b = spin + (k * Math.PI) / 3 + 0.25 * (next() - 0.5);
      const radial = sum([side[0] * Math.cos(b), side[1] * Math.cos(b), side[2] * Math.cos(b)], other, Math.sin(b));
      const along = unit(sum(radial, axis, 0.12 - 0.42 * next()));
      leaf(fit, sum(end, radial, 0.012), along, axis, out, 0.25 + 0.09 * next(), 0.115 + 0.03 * next(), green(tone + 0.2 * (next() - 0.5)));
    }
  }
}

/** A low plant of arching leaves. */
export function lowPlant(fit: Fit, x: number, y: number, z: number, seed: number): void {
  const next = seededRandom(seed);
  pot(fit, x, y, z, 0.21, 0.29);
  const n = 22;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const a = i * 2.39996 + 0.4 * next();
    const flat: V3 = [Math.sin(a), 0, Math.cos(a)];
    const along = unit([flat[0], 0.2 + 1.9 * (1 - t) ** 1.4, flat[2]]);
    leaf(fit, sum([x, y + 0.24 + 0.14 * next() * t, z], flat, 0.05), along, [-flat[0] * 0.5, 1, -flat[2] * 0.5], unit([flat[0], 0.8, flat[2]]), 0.36 + 0.2 * next(), 0.11 + 0.05 * next(), green(0.35 + 0.6 * next()));
  }
}

/**
 * Ivy on a sill between the wall's two faces d0 and d1 (#30): an uneven, softly shaded bed whose skirts hang over both faces in long and short tongues, its
 * leaves drawn by the finish; some leaves stand out of its crest and its skirts and break the outline, and a few strands hang down the faces, each leaf from
 * the tip of the one above.
 */
export function ivyBed(fit: Fit, run: Run, s0: number, s1: number, y: number, d0: number, d1: number, seed: number): void {
  const next = seededRandom(seed);
  const n = 34;
  const [m, half] = [(d0 + d1) / 2, (d1 - d0) / 2];
  const phase = next() * 6.28;
  /** How high the bed stands here, over the sill's middle. */
  const swell = (s: number): number => 0.125 + 0.04 * Math.sin(s * 2.3 + phase) + 0.028 * Math.sin(s * 5.1 + 2 * phase);
  const rings = Array.from({ length: n + 1 }, (_, i): V3[] => {
    const end = i === 0 || i === n;
    const s = s0 + ((s1 - s0) * i) / n;
    const h = end ? 0.05 : swell(s) * (0.78 + 0.44 * next());
    const [front, back] = [0, 1].map(() => (end ? 0.03 : 0.025 + 0.12 * next() ** 1.5));
    const out = (): number => (end ? 0.02 : 0.04 + 0.03 * next());
    // The shoulders stay outside the wall's faces, so no stone shows at the sill's edge.
    return [
      run.at(s, y - (front ?? 0), d1 + out()), run.at(s, y + h * (0.5 + 0.3 * next()), d1 + 0.014), run.at(s, y + h, m + 0.16 * (next() - 0.5)),
      run.at(s, y + h * (0.5 + 0.3 * next()), d0 - 0.014), run.at(s, y - (back ?? 0), d0 - out()),
    ];
  });
  const at = (i: number, k: number): V3 => rings[Math.min(n, Math.max(0, i))]?.[Math.min(4, Math.max(0, k))] ?? [0, 0, 0];
  // Rounded shading, each point's slope told from its neighbours', over a mass that has few corners.
  const girth = [0, 0.19, 0.4, 0.61, 0.8] as const;
  const skirt = rings.map((ring, i) => ring.map((p, k) => {
    const m = unit(cross(sum(at(i + 1, k), at(i - 1, k), -1), sum(at(i, k + 1), at(i, k - 1), -1)));
    return fit.vertex(p, m[0], m[1], m[2], shade, ((s1 - s0) * i) / n, girth[k] ?? 0);
  }));
  const id = (i: number, k: number): number => skirt[i]?.[k] ?? 0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      fit.triangle(id(i, k), id(i + 1, k), id(i + 1, k + 1));
      fit.triangle(id(i, k), id(i + 1, k + 1), id(i, k + 1));
    }
    const [u0, u1] = [((s1 - s0) * i) / n, ((s1 - s0) * (i + 1)) / n];
    fit.quad(at(i, 4), at(i + 1, 4), at(i + 1, 0), at(i, 0), shade, [u0, 0], [u1, 0], [u1, 0.5], [u0, 0.5]);
  }
  for (const [i, way] of [[0, -1], [n, 1]] as const) {
    const ids = [0, 1, 2, 3, 4].map((k) => fit.vertex(at(i, k), run.ux * way, 0, run.uz * way, shade, k * 0.1, 0));
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]] as const) {
      if (way > 0) fit.triangle(ids[a] ?? 0, ids[c] ?? 0, ids[b] ?? 0);
      else fit.triangle(ids[a] ?? 0, ids[b] ?? 0, ids[c] ?? 0);
    }
  }
  const [foot, toward] = [run.at(0, 0, 0), run.at(0, 0, 1)];
  const front: V3 = [toward[0] - foot[0], 0, toward[2] - foot[2]];
  const line: V3 = [run.ux, 0, run.uz];
  const spread = (up: number, out: number, aside: number): V3 => unit(sum(sum([0, up, 0], front, out), line, aside));
  const count = 24;
  for (let i = 0; i < count; i++) {
    const s = s0 + 0.08 + (s1 - s0 - 0.16) * ((i + next()) / count);
    const way = i % 4 < 2 ? 1 : -1;
    const long = 0.095 + 0.04 * next();
    const aside = (next() - 0.5) * 1.5;
    const tone = 0.25 + 0.7 * next();
    if (i % 2 === 0) leaf(fit, run.at(s, y + swell(s) * 0.92, m + way * 0.05 * next()), spread(0.42, way * 0.85, aside), spread(0.9, -way * 0.35, 0), UP, long, long, ivy(tone), 0.34);
    else leaf(fit, run.at(s, y - 0.015, m + way * (half + 0.045)), spread(-1, way * 0.2, aside), spread(0.3, way, 0), spread(0.5, way, 0), long, long, ivy(tone), 0.34);
  }
  for (let i = 0; i < 5; i++) {
    const way = i % 2 === 0 ? 1 : -1;
    let s = s0 + ((s1 - s0) * (i + 0.25 + 0.5 * next())) / 5;
    let top = y - 0.03;
    for (let k = 0; k < 2 + (i % 3); k++) {
      const long = 0.09 + 0.035 * next();
      const lean = (next() - 0.5) * 0.7;
      leaf(fit, run.at(s, top, m + way * (half + 0.016 + 0.018 * next())), spread(-1, way * 0.06, lean), spread(0.25, way, 0), spread(0.4, way, 0), long, long * 0.98, ivy(0.2 + 0.6 * next()), 0.34);
      top -= long * 0.72;
      s += lean * long * 0.6;
    }
  }
}
