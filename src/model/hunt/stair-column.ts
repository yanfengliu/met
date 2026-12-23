/**
 * The Grand Staircase's order (P3, 颐园居 2024, at native size): sixteen columns, each a base and a fluted shaft turned in one surface (../lib/turned-column.ts)
 * under a capital of the architects' own design, and four fluted square piers in the room's corners under the same capital on a square bell. From its foot the
 * capital has two rings, a row of small hooded tongues, eight upright acanthus leaves, a scroll under each corner on a curled leaf, two small scrolls on each
 * side below a palmette that covers the middle of a thick, hollowed abacus.
 * Sizes in ./stair-dims.ts, for a shaft 0.6 m across. Units metres; the plinth stands on y = 0, its sides facing ±X and ±Z.
 */
import * as THREE from 'three';

import { discInto, scrollInto, spiral } from '../lib/acanthus.js';
import { MeshBuilder, type V2 } from '../lib/index.js';
import { BASE_HEIGHT, PLINTH_WIDTH } from '../lib/column.js';
import { shaftRadius, type ShaftSpec } from '../lib/shaft.js';
import { disc, FLUTES, turn, turnedColumnInto, type Cut, type Turn } from '../lib/turned-column.js';
import { rectPlan, risen } from './hall-build.js';
import { tube } from './hall-carving.js';
import { COLUMN } from './stair-dims.js';

/** The capital's height, and where it stands on the column. */
const CAPITAL = 0.86;
const FOOT = COLUMN.height - CAPITAL;
const TAPER = 5 / 6;
/** Half as fine round the base as the Great Hall's columns: these stand beyond a balustrade or over the steps. */
const CUT: Cut = { round: 24, torus: 3, scotia: 2, sweep: 2, astragal: 2, across: 2, ends: [2, 1] };
/** Half the plinth's side: smaller than the library's, and the base draws in with it. */
const PLINTH = 0.42;

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const dir = (a: number): THREE.Vector3 => V(Math.sin(a), 0, Math.cos(a));

/** The bell's radius over the capital's foot: a neck that opens into a lip under the abacus. */
const BELL_TOP = 0.735;
const bell = (y: number): number => 0.25 + 0.11 * Math.min(1, Math.max(0, y) / BELL_TOP) ** 2.2;

/** A leaf's middle line: height over the capital's foot, distance off the bell, half width. */
type LeafLine = readonly (readonly [height: number, off: number, half: number])[];
const TALL: LeafLine = [[0.1, 0.02, 0.1], [0.3, 0.05, 0.115], [0.42, 0.08, 0.085], [0.46, 0.12, 0.038], [0.43, 0.15, 0.01]];
const UNDER_SCROLL: LeafLine = [[0.36, 0.03, 0.07], [0.49, 0.085, 0.085], [0.542, 0.15, 0.045], [0.52, 0.205, 0.012]];

/** A leaf at azimuth `a`: a rib down its middle, its edges lying back toward the bell, its tip turned over. */
function leaf(b: MeshBuilder, a: number, line: LeafLine): void {
  const out = dir(a);
  const across = V(Math.cos(a), 0, -Math.sin(a));
  const rows = line.map(([h, off, half], i) => {
    const [h0, o0] = line[i - 1] ?? [h - 0.1, off];
    const [h1, o1] = line[i + 1] ?? [2 * h - h0, 2 * off - o0];
    const length = Math.hypot(h1 - h0, o1 - o0) || 1;
    // The leaf's thickness is square to its middle line, so where it turns over its outer face is the lower one.
    const [no, ny] = [(h1 - h0) / length, (o0 - o1) / length];
    // Every second row is drawn in a little, which reads as the leaf's lobes.
    const lobe = i % 2 === 0 ? 1 : 0.9;
    return (s: number, by: number): THREE.Vector3 => {
      const y = h + by * ny;
      const t = (s * half * lobe) / bell(y);
      return out.clone().multiplyScalar(Math.cos(t)).addScaledVector(across, Math.sin(t)).multiplyScalar(bell(y) + off + by * no).setY(y);
    };
  });
  b.grid(rows.map((p) => [p(-1, -0.022), p(0, 0.02), p(1, -0.022)]), { flattest: true });
  b.grid(rows.map((p) => [p(1, -0.022), p(-1, -0.022)]), { flattest: true });
  const [foot, tip] = [rows[0], rows.at(-1)];
  if (foot !== undefined) b.polygon([foot(1, -0.022), foot(0, 0.02), foot(-1, -0.022)]);
  if (tip !== undefined) b.polygon([tip(-1, -0.022), tip(0, 0.02), tip(1, -0.022)]);
}

/** One of the small tongues round the capital's foot, its hood leaning out over it; its edges lie in the bell. */
function tongue(b: MeshBuilder, a: number): void {
  const out = dir(a);
  const across = V(Math.cos(a), 0, -Math.sin(a));
  const p = (s: number, y: number, o: number): THREE.Vector3 => out.clone().multiplyScalar(o).addScaledVector(across, s).setY(y);
  const row = (half: number, y: number, o: number): THREE.Vector3[] => [p(-half, y, 0.248), p(0, y + 0.004, o), p(half, y, 0.248)];
  const rows = [row(0.054, 0.05, 0.281), row(0.054, 0.15, 0.292), row(0.04, 0.188, 0.32), row(0, 0.212, 0.262)];
  b.grid(rows);
  // Its back, in the bell, and its foot.
  b.grid(rows.map(([l, , r]) => [r ?? out, l ?? out]));
  const [l, c, r] = rows[0] ?? [];
  if (l !== undefined && c !== undefined && r !== undefined) b.polygon([c, l, r]);
}

/** A five-petalled palmette in front of the abacus on the side at azimuth `a`. */
function palmette(b: MeshBuilder, a: number): void {
  const mark = b.vertexCount;
  const [x0, y0, z0] = [0, 0.655, 0.335];
  for (const [t, long] of [[-1.05, 0.105], [-0.52, 0.15], [0, 0.185], [0.52, 0.15], [1.05, 0.105]] as const) {
    const along = V(Math.sin(t), Math.cos(t), 0);
    const side = V(Math.cos(t), -Math.sin(t), 0);
    const q = (l: number, s: number, z: number): THREE.Vector3 => V(x0, y0, z0 + z).addScaledVector(along, l * long).addScaledVector(side, s);
    b.grid([[q(0, -0.012, -0.05), q(0, 0, 0.03), q(0, 0.012, -0.05)], [q(0.62, -0.036, 0), q(0.62, 0, 0.075), q(0.62, 0.036, 0)], [q(1, 0, 0.055), q(1, 0, 0.055), q(1, 0, 0.055)]]);
    b.grid([[q(0, 0.012, -0.05), q(0, -0.012, -0.05)], [q(0.62, 0.036, 0), q(0.62, -0.036, 0)], [q(1, 0, 0.055), q(1, 0, 0.055)]]);
    b.polygon([q(0, 0.012, -0.05), q(0, 0, 0.03), q(0, -0.012, -0.05)]);
  }
  b.transform(mark, new THREE.Matrix4().makeRotationY(a));
}

/** The abacus's plan: four sides hollowed toward the bell between corners cut square to the diagonal, counter-clockwise from above as (x, z). */
function abacusPlan(half: number): V2[] {
  const steps = 3;
  const side = Array.from({ length: steps + 1 }, (_, k): V2 => {
    const t = (2 * k) / steps - 1;
    return [(half - 0.03) * t, half - 0.062 * (1 - t * t)];
  });
  return [[1, 0], [0, -1], [-1, 0], [0, 1]].flatMap(([c = 1, s = 0]) => side.map(([x, z]): V2 => [x * c - z * s, x * s + z * c]));
}

/** The capital, its foot on y = 0, with the ornament that stands at the azimuths `shown` accepts. */
function capitalInto(b: MeshBuilder, shown: (azimuth: number) => boolean = () => true): void {
  const ring = (y0: number, y1: number, r: number, bulge: number): Turn[] => [[r, y0, 0.5, -1], [r + bulge, (y0 + y1) / 2, 1, 0], [r, y1, 0.3, 1]];
  turn(b, [ring(0, 0.052, 0.25, 0.03)], 16);
  disc(b, 0.25, 0, 16, false);
  disc(b, 0.25, 0.052, 16, true);
  disc(b, 0.25, 0.05, 12, false);
  turn(b, [[[0.25, 0.05, 1, 0], [bell(0.45), 0.45, 1, -0.2], [bell(0.62), 0.62, 1, -0.6], [bell(BELL_TOP), BELL_TOP, 1, -0.8]], [[bell(BELL_TOP), BELL_TOP, 0, 1], [0, BELL_TOP, 0, 1]]], 12);
  const round = (n: number, draw: (azimuth: number) => void, from = 0): void => { for (let k = 0; k < n; k++) if (shown(from + (k * 2 * Math.PI) / n)) draw(from + (k * 2 * Math.PI) / n); };
  round(15, (a) => { tongue(b, a); });
  round(8, (a) => { leaf(b, a, TALL); });
  round(4, (corner) => {
    leaf(b, corner, UNDER_SCROLL);
    // A scroll rises out of the leaves and turns down under the abacus's corner, a button at its eye on either cheek.
    const out = dir(corner);
    const side = UP.clone().cross(out);
    const [cx, cy] = [0.45, 0.648];
    scrollInto(b, [[0.285, 0.4], [0.335, 0.6], ...spiral(cx, cy, 0.085, 0.026, Math.PI * 0.62, 1.05, 5, true)], (s, y) => out.clone().multiplyScalar(s).setY(y), side, 0.088, 0.027);
    discInto(b, out.clone().multiplyScalar(cx).setY(cy), side, 0.032, 0.12, 5);
  }, Math.PI / 4);
  round(4, (azimuth) => {
    // The small scrolls on each side, turning in under the palmette.
    const front = dir(azimuth);
    const right = UP.clone().cross(front);
    for (const s of [1, -1]) {
      const coil = spiral(0.066, 0.66, 0.047, 0.016, Math.PI * 0.12, 0.85, 4, false);
      tube(b, [[0.155, 0.44], [0.135, 0.56], ...coil].map(([x = 0, y = 0], i) => front.clone().multiplyScalar(0.345 + Math.min(0.03, i * 0.012)).addScaledVector(right, s * x).setY(y)), (t) => 0.0165 * (1 - 0.35 * t), 3);
    }
    palmette(b, azimuth);
  });
  // The abacus: a hollow under a fillet and a flat face.
  const levels = ([[0.372, BELL_TOP - 0.004], [0.354, 0.764], [0.366, 0.79], [0.392, 0.801], [0.392, CAPITAL]] as const).map(([half, y]) => abacusPlan(half).map(([x, z]) => V(x, y, z)));
  levels.slice(1).forEach((upper, j) => {
    const lower = levels[j] ?? [];
    lower.forEach((p, k) => {
      const n = (k + 1) % lower.length;
      b.polygon([p, lower[n] ?? p, upper[n] ?? p, upper[k] ?? p]);
    });
  });
  const [X, Z] = [V(1, 0, 0), V(0, 0, 1)];
  b.planar(abacusPlan(0.372), [], V(0, BELL_TOP - 0.004, 0), X, Z);
  b.planar(abacusPlan(0.392).map(([x, z]) => [z, x] as const), [], V(0, CAPITAL, 0), Z, X);
}

/** Moves every vertex by `to`, and its normal by what that does to the surface there. */
function warp(g: THREE.BufferGeometry, to: (p: THREE.Vector3) => THREE.Vector3): THREE.BufferGeometry {
  const [position, normal] = [g.getAttribute('position'), g.getAttribute('normal')];
  const [p, n, e] = [new THREE.Vector3(), new THREE.Vector3(), 1e-4];
  const m = new THREE.Matrix3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    n.fromBufferAttribute(normal, i);
    const q = to(p.clone());
    const [dx, dy, dz] = [V(e, 0, 0), V(0, e, 0), V(0, 0, e)].map((d) => to(p.clone().add(d)).sub(q).divideScalar(e)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    m.set(dx.x, dy.x, dz.x, dx.y, dy.y, dz.y, dx.z, dy.z, dz.z).invert().transpose();
    n.applyMatrix3(m).normalize();
    position.setXYZ(i, q.x, q.y, q.z);
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

/** The whole column in one piece (`stair.column`), its front toward +Z; what its capital would show the pier close behind it is left out. */
export function stairColumn(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const D = COLUMN.d;
  const base = BASE_HEIGHT * D;
  const spec: ShaftSpec = { diameter: D, height: FOOT - base, taper: TAPER, fluted: true, flutes: FLUTES, detail: 'low' };
  turnedColumnInto(b, spec, CUT);
  disc(b, shaftRadius(spec, spec.height), FOOT, FLUTES, true);
  const mark = b.vertexCount;
  capitalInto(b, (a) => Math.cos(a) > -0.9);
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, FOOT, 0));
  const slim = PLINTH / ((PLINTH_WIDTH / 2) * D);
  return warp(b.build(), (p) => {
    const k = slim + (1 - slim) * Math.min(1, Math.max(0, (p.y - D / 6) / (base - D / 6)));
    return p.set(p.x * k, p.y, p.z * k);
  });
}

/** Half the corner piers' width, and the flutes on each of their two free faces. */
const PIER = { half: 0.3, flutes: 5 } as const;

/** A flat fluted face on z = `PIER.half` between two heights, five channels with round ends. */
function flutedFace(b: MeshBuilder, y0: number, y1: number): void {
  const w = PIER.half;
  const pitch = (2 * w - 0.05) / PIER.flutes;
  const half = pitch * 0.38;
  const rows = [[y0, 0], [y0 + half * 0.3, 0.72], [y0 + half, 1], [y1 - half, 1], [y1 - half * 0.3, 0.72], [y1, 0]] as const;
  const centre = (i: number): number => (i - (PIER.flutes - 1) / 2) * pitch;
  for (let i = 0; i < PIER.flutes; i++) {
    b.grid(rows.map(([y, e]) => [0, 1, 2, 3].map((k) => V(centre(i) - half * e * Math.cos((k * Math.PI) / 3), y, w - half * 0.9 * e * Math.sin((k * Math.PI) / 3)))));
  }
  rows.slice(1).forEach(([y, e], j) => {
    const [u, f] = rows[j] ?? [y, e];
    for (let i = 0; i <= PIER.flutes; i++) {
      const left = (s: number): number => (i === 0 ? -w : centre(i - 1) + half * s);
      const right = (s: number): number => (i === PIER.flutes ? w : centre(i) - half * s);
      b.polygon([V(left(f), u, w), V(right(f), u, w), V(right(e), y, w), V(left(e), y, w)]);
    }
  });
}

/** A corner pier (`stair.column`): its free faces look toward +Z and +X, and the walls hide the other two. */
export function stairPier(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const w = PIER.half;
  const plan = rectPlan(-w - 0.02, -w - 0.13, w, w);
  risen(b, plan, [[PLINTH - w, 0], [PLINTH - w, 0.1], [0.095, 0.1], [0.12, 0.122], [0.12, 0.155], [0.095, 0.175], [0.075, 0.175], [0.075, 0.188], [0.05, 0.215], [0.07, 0.243], [0.07, 0.25], [0.085, 0.262], [0.085, 0.288], [0.07, 0.3], [0.03, 0.3], [0.03, 0.312], [0.008, 0.34], [0, 0.36]]);
  const [y0, y1] = [0.36, FOOT - 0.1];
  for (const turnBy of [0, Math.PI / 2]) {
    const mark = b.vertexCount;
    flutedFace(b, y0, y1);
    b.transform(mark, new THREE.Matrix4().makeRotationY(turnBy));
  }
  const [l, k] = [-w - 0.02, -w - 0.13];
  b.polygon([V(l, y0, k), V(l, y0, w), V(l, y1, w), V(l, y1, k)]);
  b.polygon([V(w, y0, k), V(l, y0, k), V(l, y1, k), V(w, y1, k)]);
  b.polygon([V(w, y0, -w), V(w, y0, k), V(w, y1, k), V(w, y1, -w)]);
  b.polygon([V(l, y0, w), V(-w, y0, w), V(-w, y1, w), V(l, y1, w)]);
  b.polygon([V(l, y0, w), V(l, y0, k), V(w, y0, k), V(w, y0, w)]);
  b.polygon([V(l, y1, k), V(l, y1, w), V(w, y1, w), V(w, y1, k)]);
  risen(b, plan, [[0, y1], [0.022, y1 + 0.02], [0.022, FOOT - 0.01], [0, FOOT]]);

  // The round capital on a square bell: squared at its foot, and as it is by the scrolls.
  const crown = new MeshBuilder();
  // The walls hide two of its sides and the corner between them.
  capitalInto(crown, (a) => Math.sin(a) > -0.75 && Math.cos(a) > -0.75);
  const square = warp(crown.build(), (p) => {
    const r = Math.hypot(p.x, p.z);
    if (r < 1e-9) return p;
    const side = (0.98 * w) / 0.25 / (Math.max(Math.abs(p.x), Math.abs(p.z)) / r);
    // Rounded a little, as the corner leaves are, and fading out as the bell reaches the scrolls.
    const share = 1 - THREE.MathUtils.smoothstep(p.y, 0.12, 0.6);
    const k = 1 + (Math.min(side, 1.52) - 1) * share;
    return p.set(p.x * k, p.y, p.z * k);
  });
  b.append(square, new THREE.Matrix4().makeTranslation(0, FOOT, 0));
  return b.build();
}
