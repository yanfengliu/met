/**
 * The seated king on the nave's axis north of the desk, a colossus of dark granite that stood there in 2020 and in 2025 (P1 from behind, P2 from the front right:
 * docs/research/interior.md, The Great Hall). He sits on a block with a low back and a pillar up his spine, his left hand flat on his thigh, under a striped
 * headcloth with a cobra on its band. It is a plain figure at the size the two photographs give, not a likeness: his feet, which neither shows, and his right hand,
 * which is lost, take the common form. Metres: x to his left, y over the platform he sits on, z forward from the plane of the block's back.
 */
import * as THREE from 'three';

import type { MeshBuilder, V2, V3 } from '../lib/index.js';
import { MAIN, NAVE_MID_Z } from './dims.js';
import { boss, tube } from './hall-carving.js';
import { KING } from './hall-dims.js';
import type { Fittings, Shade, Stuff } from './hall-print.js';
import { GROUND, LABEL, PLEATS, SIGNS } from './hall-signs.js';
import { at } from './shapes.js';

type Loop = readonly V3[];
const { abs, cos, max, min, PI, sin } = Math;
/** A length. The king's skins ask for many thousands, for which `Math.hypot` is slow. */
const long = (x: number, y: number, z = 0): number => Math.sqrt(x * x + y * y + z * z);
const bell = (v: number): number => Math.exp(-v * v);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (a: number, b: number, v: number): number => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const rad = (degrees: number): number => (degrees * PI) / 180;
/** The lesser of two distances, rounded over `k` where they meet. */
const join = (a: number, b: number, k: number): number => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - (h * h * k) / 4; };

/** The other half of a loop: its points across the middle, in the turned order. */
const mirrored = (half: Loop): V3[] => half.map(([x, y, z]): V3 => [-x, y, z]).reverse();

/** Reads a table whose rows begin with the place they are for, on a smooth curve through its rows. */
function track(table: readonly (readonly number[])[], at: number): number[] {
  let k = 0;
  while (k + 2 < table.length && (table[k + 1]?.[0] ?? 0) < at) k++;
  const a = table[k] ?? [];
  const b = table[k + 1] ?? [];
  const p = table[max(0, k - 1)] ?? a;
  const q = table[min(table.length - 1, k + 2)] ?? b;
  const x0 = a[0] ?? 0;
  const x1 = b[0] ?? 1;
  const t = min(1, max(0, (at - x0) / (x1 - x0)));
  const before = (x1 - x0) / max(1e-6, x1 - (p[0] ?? 0));
  const after = (x1 - x0) / max(1e-6, (q[0] ?? 0) - x0);
  const row: number[] = [];
  for (let i = 1; i < a.length; i++) {
    const v = a[i] ?? 0;
    const w = b[i] ?? v;
    const m = (w - (p[i] ?? v)) * before;
    const n = ((q[i] ?? v) - v) * after;
    row.push(v + t * (m + t * (3 * (w - v) - 2 * m - n + t * (m + n - 2 * (w - v)))));
  }
  return row;
}

/** Skins loops of points, each as long as the first, and closes both ends on their middles. A loop given twice makes an edge there, and so does a point given twice in every loop. */
function skin(b: MeshBuilder, loops: readonly Loop[]): void {
  const middle = (loop: Loop): V3 => {
    const sum = loop.reduce<V3>(([x, y, z], p) => [x + p[0], y + p[1], z + p[2]], [0, 0, 0]);
    return [sum[0] / loop.length, sum[1] / loop.length, sum[2] / loop.length];
  };
  const [first = [], last = []] = [loops[0], loops.at(-1)];
  const [foot, head] = [middle(first), middle(last)];
  b.grid([first.map(() => foot), ...loops, last.map(() => head)].map((loop) => loop.map(([x, y, z]) => new THREE.Vector3(x, y, z))), { wrapU: true, flattest: true });
}

/** A distance from the stone, negative inside it; near enough to step along a line by. The masses are asked some three thousand times on the first run, so they make no arrays. */
type Mass = (x: number, y: number, z: number) => number;

/** Where a line from `from` out along `way` leaves the stone, coming in from `out` metres away. */
function edge(mass: Mass, from: V3, way: V3, out: number): V3 {
  const [x, y, z] = from;
  const [i, j, l] = way;
  let r = out;
  for (let k = 0; k < 26; k++) {
    const d = mass(x + i * r, y + j * r, z + l * r);
    r -= 0.92 * d;
    if (abs(d) < 2e-4 || r < 0.02) break;
  }
  r = max(r, 0.02);
  return [x + i * r, y + j * r, z + l * r];
}

/** A limb with round ends between two points of the right half, `ra` and `rb` thick. */
const limb = ([ax, ay, az]: V3, [bx, by, bz]: V3, ra: number, rb: number): Mass => {
  const ux = bx - ax;
  const uy = by - ay;
  const uz = bz - az;
  const l = ux * ux + uy * uy + uz * uz;
  return (x, y, z) => {
    const px = abs(x) - ax;
    const py = y - ay;
    const pz = z - az;
    const t = min(1, max(0, (px * ux + py * uy + pz * uz) / l));
    return long(px - ux * t, py - uy * t, pz - uz * t) - mix(ra, rb, t);
  };
};
const swell = ([cx, cy, cz]: V3, [rx, ry, rz]: V3): Mass => (x, y, z) => {
  const u = (abs(x) - cx) / rx;
  const v = (y - cy) / ry;
  const w = (z - cz) / rz;
  const k = long(u, v, w);
  return k < 1e-6 ? -min(rx, ry, rz) : (k * (k - 1)) / long(u / rx, v / ry, w / rz);
};
const slab = ([cx, cy, cz]: V3, [hx, hy, hz]: V3): Mass => (x, y, z) => {
  const u = abs(x - cx) - hx;
  const v = abs(y - cy) - hy;
  const w = abs(z - cz) - hz;
  return long(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0);
};

/** The trunk by height: half its width, the planes of its back and front, and how square it is. The belt is a step in it. */
const TRUNK = [
  [1.26, 0.36, 0.13, 0.7, 2.6], [1.36, 0.352, 0.13, 0.7, 2.6], [1.44, 0.324, 0.135, 0.697, 2.6], [1.497, 0.301, 0.14, 0.692, 2.6], [1.503, 0.286, 0.145, 0.676, 2.6], [1.57, 0.267, 0.145, 0.675, 2.5], [1.64, 0.257, 0.145, 0.662, 2.5],
  [1.73, 0.257, 0.138, 0.652, 2.5], [1.83, 0.278, 0.125, 0.65, 2.5], [1.93, 0.314, 0.108, 0.652, 2.6], [2.02, 0.344, 0.098, 0.654, 2.7], [2.1, 0.36, 0.095, 0.65, 2.7], [2.2, 0.36, 0.1, 0.622, 2.6], [2.3, 0.33, 0.12, 0.568, 2.3],
  [2.4, 0.235, 0.15, 0.5, 2.1], [2.5, 0.15, 0.18, 0.475, 2], [2.6, 0.12, 0.2, 0.47, 2],
] as const;
const breast = swell([0.17, 2.1, 0.54], [0.165, 0.12, 0.1]);
const shoulder = limb([0.417, 2.28, 0.335], [0.424, 2.05, 0.347], 0.123, 0.104);
/** The upper arm by height: its middle, across and forward, and how thick it is. */
const UPPER = [[1.7, 0.434, 0.38, 0.05], [1.722, 0.434, 0.378, 0.068], [1.755, 0.434, 0.374, 0.086], [1.81, 0.434, 0.366, 0.094], [1.92, 0.43, 0.356, 0.095], [2.02, 0.426, 0.349, 0.101], [2.1, 0.422, 0.344, 0.109]] as const;
let [seen, section]: [number, number[]] = [Number.NaN, []];
const trunk: Mass = (x, y, z) => {
  if (y !== seen) {
    seen = y;
    section = track(TRUNK, y);
  }
  const w = section[0] ?? 1;
  const back = section[1] ?? 0;
  const front = section[2] ?? 1;
  const n = section[3] ?? 2;
  const c = (back + front) / 2;
  const h = (front - back) / 2;
  // A furrow down the middle to the navel, and the ribs' edge over the belly.
  const cut = z > c ? 0.009 * bell(x / 0.03) * ease(1.6, 1.68, y) * ease(2.06, 1.95, y) + 0.018 * bell(x / 0.02) * bell((y - 1.57) / 0.016) + 0.008 * bell((y - 1.8 + 0.5 * abs(x)) / 0.03) * ease(0.02, 0.06, abs(x)) : 0;
  return join((((abs(x) / w) ** n + (abs(z - c) / h) ** n) ** (1 / n) - 1) * min(w, h) + cut, breast(x, y, z), 0.05);
};
const yoke: Mass = (x, y, z) => join(trunk(x, y, z), shoulder(x, y, z), mix(0.04, 0.13, ease(2.1, 2.22, y)));

/** Columns round half the body, as angles from the front: over the breast, over the shoulder where lower down they run round the arm, and over the back. */
const [BREAST, OVER, BEHIND] = [[0, 14, 30, 45, 60], [69, 73, 77, 83, 91, 99, 105, 109, 112, 115], [122, 146, 180]] as const;
/** The planes of the thin stone left between trunk and arm. */
const WEB = [0.375, 0.32] as const;

/** Trunk and upper arms in one skin, which goes in and out again between them. */
function body(b: MeshBuilder): void {
  const ray = (mass: Mass, y: number, angle: number, lift = 0): V3 => edge(mass, [0, y, 0.4], [sin(rad(angle)) * cos(rad(lift)), sin(rad(lift)), cos(rad(angle)) * cos(rad(lift))], 0.9);
  const both = (half: readonly V3[]): Loop => [...mirrored(half.slice(1)), ...half.slice(0, -1)];
  /** A row under the armpits; `lie` is its height on breast and back, where the rows that are close together at the elbow spread out. */
  const low = (y: number, arm?: 'end' | 'whole', lie = y): Loop => {
    const [near = [0, y, 0], far = [0, y, 0]] = WEB.map((z) => edge(trunk, [0, y, z], [1, 0, 0], 0.9));
    const [cx = 0, cz = 0, r = 0] = track(UPPER, y);
    const inner = (z: number): V3 => [cx - Math.sqrt(max(0, r * r - (z - cz) ** 2)), y, z];
    const middle: V3 = [cx, y, cz];
    const round = arm === undefined ? Array<V3>(8).fill(near) : arm === 'end' ? Array<V3>(8).fill(middle) : [inner(WEB[0]), ...[52, 100, 148, 196, 244, 306].map((a): V3 => [cx - r * cos(rad(a)), y, cz + r * sin(rad(a))]), inner(WEB[1])];
    return both([...BREAST.map((a) => ray(trunk, lie, a)), near, ...round, far, ...BEHIND.map((a) => ray(trunk, lie, a))]);
  };
  const high = (y: number, lift = 0): Loop => both([...BREAST, ...OVER, ...BEHIND].map((a) => ray(yoke, y, a, lift)));
  skin(b, [...[1.27, 1.42, 1.497, 1.503, 1.58].map((y) => low(y)), low(1.7, undefined, 1.64), low(1.706, 'end', 1.7), low(1.722, 'whole', 1.76), low(1.755, 'whole', 1.82), low(1.82, 'whole', 1.88), low(1.93, 'whole', 1.95), low(2.01, 'whole'), low(2.075, 'whole', 2.07), high(2.13), high(2.2), ...[7, 15, 22, 32, 50].map((lift) => high(2.22, lift))]);
}

const thigh = limb([0.176, 1.178, 0.3], [0.16, 1.125, 1.43], 0.184, 0.152);
const lap = limb([0, 1.178, 0.3], [0, 1.1, 1.38], 0.15, 0.125);
const shin = limb([0.16, 1.1, 1.44], [0.152, 0.5, 1.385], 0.136, 0.084);
const calf = swell([0.17, 0.86, 1.36], [0.118, 0.26, 0.125]);
const knee = swell([0.16, 1.18, 1.545], [0.082, 0.085, 0.05]);
const web = slab([0, 0.75, 0.73], [0.272, 0.37, 0.6]);
const legs: Mass = (x, y, z) => join(join(join(thigh(x, y, z), lap(x, y, z), 0.07), join(join(shin(x, y, z), calf(x, y, z), 0.05), knee(x, y, z), 0.04), 0.05), web(x, y, z), 0.02);

/** Lap, knees and shins as one skin round a line inside the seat that turns down at its front. */
function lapAndShins(b: MeshBuilder): void {
  const angles = [0, 26, 44, 54, 61, 67, 73, 79, 85, 90];
  const [y0, z0] = [0.84, 0.98];
  const from = (y: number, z: number, lean: number): Loop => {
    const half = angles.map((a) => edge(legs, [0, y, z], [cos(rad(a)), sin(rad(a)) * cos(rad(lean)), sin(rad(a)) * sin(rad(lean))], 0.95));
    return [...half, ...mirrored(half.slice(0, -1))];
  };
  skin(b, [...[0.2, 0.42, 0.62, 0.82].map((z) => from(y0, z, 0)), ...[0, 18, 32, 44, 53, 61, 69, 78].map((lean) => from(y0, z0, lean)), ...[0.84, 0.72, 0.6, 0.5, 0.38].map((y) => from(y, z0, 90))]);
}

/** A bare foot, its toes parted by shallow grooves, the great one inside and foremost: along it the half width, the height over the plinth and how far the toes slant back. */
const FOOT = [[1.24, 0.062, 0.19, 0], [1.4, 0.07, 0.168, 0], [1.5, 0.078, 0.128, 0], [1.6, 0.089, 0.092, 0.01], [1.69, 0.096, 0.064, 0.028], [1.745, 0.093, 0.06, 0.045], [1.785, 0.08, 0.036, 0.055]] as const;
function foot(b: MeshBuilder, side: 1 | -1): void {
  const across = [-1, -0.98, -0.72, -0.46, -0.28, -0.1, 0.06, 0.22, 0.38, 0.55, 0.78, 0.98, 1];
  skin(b, FOOT.map(([z, w, high, slant], j): V3[] => across.map((u, i): V3 => {
    const end = i === 0 || i === across.length - 1;
    const groove = j > 3 && [3, 5, 7, 9].includes(i) ? 0.62 : 1;
    // Higher on the inside, where the instep is.
    const arch = end ? 0 : (1 - abs(u) ** 2.6) ** 0.5 * (j > 3 ? 1 : 1 - 0.28 * (u + 1) / 2);
    const up = high * max(arch, end ? 0 : 0.3) * groove;
    // The toes' ends lean back a little, so that their face looks up and never under itself.
    return [side * (0.152 + w * u), SEAT.foot - 0.01 + up, z - (slant * (u + 1)) / 2 - (j === FOOT.length - 1 ? 0.15 * up : 0)];
  })).map((loop) => (side > 0 ? [...loop].reverse() : loop)));
}

type Station = readonly [x: number, y: number, z: number, wide: number, deep: number];
/** An oval limb along stations, each with half its width and half its depth; its flat side turns from `up` at the first to `end` at the last. */
function limbSkin(b: MeshBuilder, stations: readonly Station[], up: V3, sides: number, end: V3 = up): void {
  const n = stations.length - 1;
  const at = (k: number): THREE.Vector3 => { const s = stations[min(n, max(0, k))]; return new THREE.Vector3(s?.[0], s?.[1], s?.[2]); };
  skin(b, stations.map(([, , , w, h], k) => {
    const along = at(k + 1).sub(at(k - 1)).normalize();
    const across = along.clone().cross(new THREE.Vector3(...up).lerp(new THREE.Vector3(...end), k / n)).normalize();
    const over = across.clone().cross(along);
    return Array.from({ length: sides }, (_, i): V3 => {
      const a = (-2 * PI * i) / sides;
      const p = at(k).addScaledVector(across, w * cos(a)).addScaledVector(over, h * sin(a));
      return [p.x, p.y, p.z];
    });
  }));
}

/** A forearm's first stations, from inside the elbow, on the side `s`. */
const elbow = (s: 1 | -1): Station[] => ([[0.434, 1.87, 0.345, 0.07, 0.075], [0.435, 1.8, 0.415, 0.09, 0.098], [0.434, 1.75, 0.505, 0.09, 0.094], [0.43, 1.7, 0.62, 0.085, 0.087]] as const).map(([x, y, z, w, h]) => [s * x, y, z, w, h]);

function arms(b: MeshBuilder): void {
  const front: V3 = [0, 1, 1];
  // The left forearm lies out along the thigh to a flat hand.
  limbSkin(b, [...elbow(1), [0.418, 1.64, 0.78, 0.077, 0.08], [0.386, 1.546, 0.955, 0.061, 0.06], [0.344, 1.437, 1.085, 0.053, 0.042], [0.308, 1.382, 1.146, 0.064, 0.034], [0.277, 1.345, 1.205, 0.073, 0.028], [0.253, 1.326, 1.245, 0.075, 0.021], [0.241, 1.321, 1.276, 0.066, 0.011]], front, 11, [0.5, 1, 0]);
  const [reach, across] = [new THREE.Vector3(-0.5, -0.14, 0.82).normalize(), new THREE.Vector3(0.845, -0.16, 0.51)];
  for (const [k, long] of [[-1.5, 0.108], [-0.5, 0.126], [0.5, 0.12], [1.5, 0.098]] as const) {
    const root = new THREE.Vector3(0.253, 1.324, 1.242).addScaledVector(across, k * 0.0365);
    limbSkin(b, ([[-0.2, 0, 0.0175], [0.3, 0.003, 0.0182], [0.72, -0.002, 0.0165], [1, -0.012, 0.0095]] as const).map(([t, rise, r]): Station => { const p = root.clone().addScaledVector(reach, long * t); return [p.x, p.y + rise, p.z, r, r]; }), [0, 1, 0], 6);
  }
  limbSkin(b, [[0.287, 1.385, 1.12, 0.024, 0.024], [0.226, 1.342, 1.172, 0.022, 0.022], [0.189, 1.314, 1.222, 0.019, 0.018], [0.177, 1.304, 1.244, 0.01, 0.01]], [0, 1, 0], 6);
  // The right one comes down to a fist on end, the thumb over its four fingers, closed on a folded cloth that hangs over the thigh.
  limbSkin(b, [...elbow(-1), [-0.41, 1.63, 0.78, 0.077, 0.08], [-0.364, 1.553, 0.93, 0.061, 0.063], [-0.314, 1.484, 1.02, 0.05, 0.057], [-0.28, 1.447, 1.075, 0.048, 0.064]], front, 11);
  const fingers = [[1.337, 0.72], [1.347, 0.96], [1.365, 1.03], [1.384, 0.95], [1.403, 1.04], [1.422, 0.96], [1.441, 1.03], [1.46, 0.95], [1.479, 1.01], [1.497, 0.94], [1.507, 0.66]] as const;
  const sides = 10;
  skin(b, fingers.map(([y, k]) => Array.from({ length: sides }, (_, i): V3 => {
    const a = (2 * PI * (i + 0.5)) / sides;
    const [s, c] = [sin(a), cos(a)];
    // They close from the front round to the side toward his body; the back of the hand is smooth.
    const [u, v] = [mix(k, 0.97, ease(0.1, -0.5, s)) * 0.06 * Math.sign(s) * abs(s) ** 0.75, mix(k, 0.97, ease(0.1, -0.5, c)) * 0.08 * Math.sign(c) * abs(c) ** 0.75];
    return [-0.256 + 0.97 * u - 0.24 * v, y, 1.115 + 0.97 * v + 0.24 * u];
  })));
  limbSkin(b, [[-0.252, 1.505, 1.055, 0.016, 0.014], [-0.25, 1.515, 1.1, 0.024, 0.019], [-0.262, 1.51, 1.155, 0.022, 0.018], [-0.268, 1.495, 1.19, 0.012, 0.012]], [0, 1, 0], 6);
  limbSkin(b, [[-0.256, 1.36, 1.1, 0.05, 0.045], [-0.254, 1.3, 1.11, 0.054, 0.045], [-0.247, 1.283, 1.18, 0.054, 0.02], [-0.23, 1.276, 1.28, 0.054, 0.013], [-0.216, 1.268, 1.355, 0.054, 0.012]], [-0.25, 1, 0.1], 8);
}

/** Half the headcloth's outline by height: the front on the middle line, the corner at the temple, the wing's edge (each across, forward), and the back. */
const CLOTH = [
  [2.968, 0.49, 0.082, 0.43, 0.105, 0.4, 0.3], [2.945, 0.562, 0.155, 0.462, 0.182, 0.43, 0.235], [2.905, 0.624, 0.202, 0.476, 0.224, 0.44, 0.19], [2.86, 0.665, 0.2, 0.484, 0.244, 0.43, 0.155],
  [2.82, 0.69, 0.188, 0.484, 0.262, 0.424, 0.135], [2.784, 0.7, 0.172, 0.48, 0.279, 0.418, 0.122],
] as const;
const WING = [[2.783, 0.165, 0.462, 0.279, 0.418, 0.122], [2.65, 0.153, 0.446, 0.334, 0.398, 0.1], [2.525, 0.125, 0.425, 0.386, 0.372, 0.098]] as const;
const UNDER = [[2.52, 0.125, 0.42, 0.384, 0.368, 0.099], [2.47, 0.14, 0.4, 0.34, 0.358, 0.108], [2.4, 0.13, 0.38, 0.22, 0.345, 0.135]] as const;

/** The front of the cloth on the middle line, by height. */
const BROW = [...CLOTH].reverse().map(([y, front]) => [y, front]);

/** The headcloth's rows from below, by height. */
const ROWS = [...UNDER, ...WING, ...CLOTH].map(([y]) => y).sort((a, b) => a - b);
/** Points round one row of the headcloth, and round one of a lappet. */
const [HEM, END] = [26, 8];
/** A place in the sheet's pleats, `n` grooves from their middle. */
const groove = (n: number): V2 => [PLEATS.w / 2 + n * PLEATS.every, PLEATS.h / 2];
/** Level pleats, a finger wide. */
const level = (y: number): V2 => groove((y - 2.6) / 0.0192);
/** The pleats at the point `k` of the headcloth: fanned over the brow and down the back, level on the wings' fronts. */
function pleat(k: number): V2 {
  const i = (k % HEM) - 12;
  const c = abs(i);
  if (c < 5) return groove(Math.sign(i) * 11 * (ACROSS[c] ?? 1));
  if (c > 7) return groove(i === 13 ? 0 : Math.sign(i) * 17 * (ROUND_BACK[c - 8] ?? 1));
  return level(ROWS[min(ROWS.length, max(1, Math.floor(k / HEM))) - 1] ?? 0);
}
/** Where a row's points stand across the brow and behind, as shares of its half width. */
const [ACROSS, ROUND_BACK] = [[0, 0.32, 0.6, 0.83, 1], [1, 0.96, 0.82, 0.6, 0.32]] as const;

function headcloth(b: MeshBuilder): void {
  // Each half runs from the front to the back; the corner at the temple and the wing's edge are given twice.
  const loop = (y: number, brow: readonly V2[], temple: V2, tip: V2, back: number): Loop => {
    const wing: V2 = [mix(temple[0], tip[0], 0.5), mix(temple[1], tip[1], 0.5) + 0.004];
    const behind = ROUND_BACK.slice(1).map((u): V2 => [tip[0] * u, back + (tip[1] - 0.02 - back) * (1 - (1 - u ** 2.6) ** (1 / 2.1))]);
    const half: V2[] = [...brow, temple, temple, wing, tip, tip, ...behind];
    const right = half.map(([x, z]): V3 => [x, y, z]);
    return [...mirrored(right.slice(1)), ...right, [0, y, back]];
  };
  const over = CLOTH.map(([y, front, tx, tz, ex, ez, back]) => loop(y, [1, 0.965, 0.86, 0.62].map((k, i): V2 => [tx * (ACROSS[i] ?? 0), mix(tz, front, k)]), [tx, tz], [ex, ez], back));
  const below = [...WING, ...UNDER].map(([y, tx, tz, ex, ez, back]) => loop(y, ACROSS.slice(0, 4).map((u): V2 => [tx * u, tz]), [tx, tz], [ex, ez], back));
  skin(b, [...over, ...below].reverse());
}

/** The headcloth's two ends that lie on the breast, from below: height, inner and outer edge, and how far forward each is. */
const ENDS = [[2.15, 0.086, 0.222, 0.676, 0.652], [2.165, 0.086, 0.224, 0.684, 0.66], [2.24, 0.092, 0.24, 0.662, 0.632], [2.32, 0.1, 0.262, 0.612, 0.582], [2.4, 0.108, 0.292, 0.55, 0.515], [2.47, 0.115, 0.335, 0.488, 0.438], [2.532, 0.122, 0.376, 0.434, 0.376]] as const;
function lappets(b: MeshBuilder): void {
  for (const s of [-1, 1]) {
    skin(b, ENDS.map(([y, x0, x1, z0, z1]) => {
      const front = [0, 0.33, 0.67, 1].map((t): V3 => [mix(x0, x1, t), y, mix(z0, z1, t ** 1.5) + 0.008 * sin(PI * t)]);
      const all: V3[] = [front[0] ?? [x0, y, z0], ...front, front[3] ?? [x1, y, z1], [x1 - 0.01, y, z1 - 0.09], [x0 + 0.01, y, z0 - 0.09]];
      return (s > 0 ? all : all.map(([x, h, z]): V3 => [-x, h, z]).reverse());
    }));
  }
}

/** The headcloth's tail, down the back to the pillar's top. */
function tail(b: MeshBuilder): void {
  skin(b, [[2.24, 0.022, 0.05], [2.32, 0.027, 0.062], [2.4, 0.034, 0.094], [2.47, 0.045, 0.13]].map(([y = 0, w = 0, z = 0]) => [[0, 0.04], [0.8, 0.03], [1, 0], [0.75, -0.022], [0, -0.03], [-0.75, -0.022], [-1, 0], [-0.8, 0.03]].map(([u = 0, d = 0]): V3 => [w * u, y, z + d])));
}

/** The face by height: half its width and its front, before the features. */
const FACE = [
  [2.3, 0.13, 0.55], [2.4, 0.11, 0.542], [2.478, 0.106, 0.56], [2.482, 0.08, 0.672], [2.496, 0.1, 0.698], [2.52, 0.117, 0.704], [2.54, 0.127, 0.701], [2.565, 0.135, 0.7], [2.6, 0.143, 0.7],
  [2.64, 0.149, 0.7], [2.68, 0.151, 0.696], [2.72, 0.151, 0.692], [2.756, 0.15, 0.688], [2.79, 0.149, 0.676], [2.83, 0.145, 0.65],
] as const;
/** The eye: its middle across and up, half its length and how far its lids open; and the lids' curves, over and under that middle. */
const EYE = { x: 0.068, y: 2.692, half: 0.042, open: 0.0125 } as const;
const almond = (u: number): number => max(0, 1 - abs((u - EYE.x) / EYE.half) ** 2.2);
/** How far a feature lifts the face at (x across, y up). */
function features(x: number, y: number): number {
  const u = abs(x);
  const run = min(1, max(0, (2.75 - y) / 0.138));
  const nose = y > 2.596 ? mix(0.011, 0.05, run ** 1.25) * Math.exp(-((u / mix(0.0145, 0.0235, run)) ** 3)) * ease(2.596, 2.606, y) * ease(2.768, 2.735, y) + 0.017 * bell((u - 0.0275) / 0.0095) * bell((y - 2.609) / 0.0125) : 0;
  const e = (u - EYE.x) / EYE.half;
  const [upper, lower] = [EYE.y + 0.0035 + EYE.open * almond(u), EYE.y - 0.0035 - 0.007 * almond(u)];
  const near = ease(1.3, 0.92, abs(e));
  const socket = -0.019 * bell(e / 1.3) * bell((y - 2.702) / 0.025) - 0.012 * bell((u - 0.027) / 0.013) * bell((y - 2.702) / 0.02);
  const eye = 0.0135 * bell(e / 0.95) * bell((y - EYE.y) / 0.0175) + near * (0.0065 * bell((y - upper) / 0.0025) + 0.0045 * bell((y - lower) / 0.0025) - 0.005 * bell((y - upper - 0.0085) / 0.0045));
  const brow = 0.0085 * bell((y - (2.755 - 0.07 * max(0, u - 0.08))) / 0.009) * ease(0.012, 0.03, u) * ease(0.137, 0.118, u);
  const lip = 2.5655 - 0.0002 * bell(u / 0.02);
  const muzzle = 0.012 * bell(u / 0.055) * bell((y - 2.564) / 0.034);
  const mouth = ease(0.055, 0.03, u) * (0.0092 * bell((y - lip - 0.0098) / 0.0075) + 0.0098 * bell((y - lip + 0.0098) / 0.0078)) - 0.0075 * bell((y - lip) / 0.0034) * ease(0.058, 0.05, u) - 0.005 * bell((u - 0.055) / 0.008) * bell((y - lip) / 0.012);
  const cheek = 0.006 * bell((u - 0.085) / 0.036) * bell((y - 2.644) / 0.03) - 0.0035 * bell((u - 0.045 - 0.6 * (2.61 - y)) / 0.01) * bell((y - 2.59) / 0.022);
  const chin = 0.007 * bell(u / 0.036) * bell((y - 2.503) / 0.018) - 0.005 * bell(u / 0.045) * bell((y - 2.536) / 0.0085);
  return nose + socket + eye + brow + muzzle + mouth + cheek + chin;
}

function face(b: MeshBuilder): void {
  // Columns by where they meet the front, and rows that follow the lids' and the brows' lines and rise along the jaw toward the ears.
  const half = [0, 0.0115, 0.023, 0.036, 0.05, 0.063, 0.077, 0.091, 0.106, 0.123, 0.139, 0.1495];
  const rows: readonly ((u: number) => number)[] = [
    ...[2.3, 2.4, 2.478, 2.4825, 2.498, 2.515, 2.531, 2.546].map((y) => () => y),
    (u) => 2.5562 + 0.05 * max(0, u - 0.03), (u) => 2.5655 + 0.02 * max(0, u - 0.05), (u) => 2.575 - 0.05 * max(0, u - 0.03),
    ...[2.589, 2.602, 2.612, 2.63, 2.657].map((y) => () => y),
    (u) => EYE.y - 0.0035 - 0.007 * almond(u), (u) => EYE.y - 0.0015 - 0.0045 * almond(u), (u) => EYE.y + 0.001 + 0.0085 * almond(u), (u) => EYE.y + 0.0035 + EYE.open * almond(u), (u) => EYE.y + 0.012 + EYE.open * almond(u),
    (u) => 2.735 - 0.055 * max(0, u - 0.08), (u) => 2.755 - 0.07 * max(0, u - 0.08), () => 2.773, () => 2.8,
  ];
  const wide = 0.15;
  skin(b, rows.map((row) => {
    const right = half.map((u): V3 => {
      const y = row(u);
      const [w = 0, front = 0] = track(FACE, y);
      const k = min(1, u / wide);
      const n = 2.3;
      const [x, z] = [w * k, 0.46 + (front - 0.46) * (1 - k ** n) ** (1 / n)];
      const lift = y > 2.4825 ? features(x, y) : 0;
      return [x + lift * k ** 3 * 0.4, y + 0.052 * ease(0.07, 0.155, u) * ease(2.63, 2.5, y), z + lift * (1 - k ** 4)];
    });
    const last = right.at(-1) ?? [0, 0, 0];
    right.push([last[0] * 0.6, last[1], 0.4]);
    return [...mirrored(right.slice(1)), ...right];
  }));
}

/** An ear on the side `s`: a rim that is highest behind and over a hollow, and a lobe, turned a little out from the cloth behind it. */
function ear(b: MeshBuilder, s: 1 | -1): void {
  const n = 10;
  const ring = (k: number, out: number, rim: number, drop = 0): Loop => Array.from({ length: n }, (_, i): V3 => {
    const a = (2 * PI * i) / n;
    const [c, v] = [cos(a), sin(a)];
    const [x, y] = [0.0335 * (v > 0 ? 1 : mix(1, 0.66, v * v)) * c * k - 0.005 * v, 0.066 * v * k - drop];
    return [s * (0.178 + x), 2.7 + y, 0.482 + out + rim * (0.45 + 0.55 * (0.8 * c + 0.6 * v)) - 0.35 * x];
  });
  const loops = [ring(1, -0.04, 0), ring(1, 0, 0.014), ring(0.84, 0.004, 0.019), ring(0.6, 0, 0.01), ring(0.42, -0.014, 0, 0.004)];
  skin(b, s > 0 ? loops : loops.map((loop) => [...loop].reverse()));
}

/** The cobra on the band: its raised hood, and its body in a loop up over the crown. */
function cobra(b: MeshBuilder): void {
  const mark = b.vertexCount;
  boss(b, 0, 0, 0.023, 0.05, 0.026, 0, 8);
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, 2.836, 0.678));
  // One easy bend and a half: tighter, or thicker, and it would fold through itself.
  tube(b, Array.from({ length: 11 }, (_, k) => {
    const t = k / 10;
    const y = 2.862 + 0.104 * t;
    return new THREE.Vector3(0.046 * sin(1.5 * PI * t) * (1 - 0.35 * t), y, (track(BROW, y)[0] ?? 0) + 0.002);
  }), (t) => 0.0105 * (1 - 0.35 * t), 4);
}

/** The block he sits on: half its width, the heights of its foot, of its low back and of the pillar up his spine, and how far forward it and the plinth under his feet come. */
const SEAT = { half: 0.52, foot: 0.395, back: 1.44, pillar: 0.186, top: 2.25, front: 1.03, plinth: 1.9 } as const;
/** Its side view: the seat rises into the back in one curve, and the back's upper part stands a finger proud of the lower (P1). */
const SIDE: readonly V2[] = [[0.03, SEAT.foot - 0.01], [SEAT.front, SEAT.foot - 0.01], [SEAT.front, 1.116], [0.36, 1.136], [0.235, 1.156], [0.155, 1.2], [0.112, 1.27], [0.1, 1.36], [0.1, SEAT.back - 0.012], [0.088, SEAT.back], [0, SEAT.back], [0, 1.16], [0.03, 1.125]];

function seat(b: MeshBuilder): void {
  const [Z, Y, w] = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), SEAT.half];
  b.planar(SIDE.map(([z, y]): V2 => [-z, y]), [], new THREE.Vector3(w, 0, 0), Z.clone().negate(), Y);
  b.planar(SIDE, [], new THREE.Vector3(-w, 0, 0), Z, Y);
  SIDE.forEach(([z, y], i) => {
    const [z1, y1] = SIDE[(i + 1) % SIDE.length] ?? [z, y];
    b.polygon([new THREE.Vector3(w, y, z), new THREE.Vector3(w, y1, z1), new THREE.Vector3(-w, y1, z1), new THREE.Vector3(-w, y, z)]);
  });
  b.box([-SEAT.pillar, 1.3, 0], [SEAT.pillar, SEAT.top, 0.3]);
}

/** The platform he sits on and its rail: half its width, its two ends, its height, the rail's top over it, and the posts (P1). */
const PLATFORM = { half: KING.half, back: KING.back - KING.north, front: KING.back - KING.south, high: 0.345, rail: 0.395 } as const;

function platform(f: Fittings): void {
  const { half: w, back, front, high, rail } = PLATFORM;
  f.plain('#2a2621', { rough: 0.8 }, (b) => { b.box([-w + 0.02, -high, back + 0.02], [w - 0.02, -high + 0.02, front - 0.02]); });
  f.plain('#c9bb9b', { rough: 0.62 }, (b) => { b.box([-w, -high + 0.015, back], [w, 0, front]); });
  f.plain('#4a4640', { rough: 0.6 }, (b) => { b.box([-SEAT.half, 0, 0], [SEAT.half, SEAT.foot, SEAT.plinth]); });
  f.plain('#d3c7a8', { rough: 0.45, metal: true }, (b) => {
    const [x, z0, z1, t] = [w - 0.012, back + 0.012, front - 0.012, 0.009];
    for (const s of [-1, 1]) {
      b.box([s * x - t, rail - 0.016, z0 - t], [s * x + t, rail, z1 + t]);
      for (let k = 0; k < 5; k++) { const z = mix(z0, z1, k / 4); b.box([s * x - t, -0.01, z - t], [s * x + t, rail - 0.015, z + t]); }
    }
    for (const z of [z0, z1]) {
      b.box([-x + t, rail - 0.016, z - t], [x - t, rail, z + t]);
      b.box([-0.38 - t, -0.01, z - t], [-0.38 + t, rail - 0.015, z + t]);
    }
  });
  const card: Stuff = { rough: 0.85 };
  f.plain('#ece6d6', card, (b) => { for (const [x, z] of [[0, -0.5], [1.02, 2.28], [-1.02, 2.28]] as const) b.box([x - (z < 0 ? 0.17 : 0.045), 0, z - (z < 0 ? 0.03 : 0.075)], [x + (z < 0 ? 0.17 : 0.045), 0.008, z + (z < 0 ? 0.03 : 0.075)]); });
  // Two slanted labels stand on the rail, one to each side, for people beside it to read.
  const lean = rad(54);
  for (const s of [-1, 1]) {
    const [right, up, out] = [new THREE.Vector3(0, 0, -s), new THREE.Vector3(-s * cos(lean), sin(lean), 0), new THREE.Vector3(s * sin(lean), cos(lean), 0)];
    f.board(LABEL, new THREE.Matrix4().makeBasis(right, up, out).setPosition(s * (w - 0.01 - 0.125 * cos(lean)), rail + 0.125 * sin(lean), -0.27), 0.44, 0.25, 0.012, '#d9d2c2', card);
  }
}

/** Dark granodiorite with a satin polish. */
const [STONE, SATIN]: [string, Stuff] = ['#51483a', { rough: 0.36 }];

/**
 * The hollows that little light gets into, finer than the light's grid can tell (P2 shows them black): the middle of each, across to either side, up and
 * forward, how far it spreads those ways, and the share of the light it takes.
 */
const HOLLOWS = [
  // Between arm and trunk, under the chin and behind the lappets, between the cheeks and the cloth.
  [0.335, 1.86, 0.36, 0.055, 0.24, 0.19, 0.62], [0, 2.44, 0.49, 0.13, 0.075, 0.1, 0.55], [0.17, 2.6, 0.42, 0.045, 0.15, 0.06, 0.5],
  // The lap's fold under the belly, the lap under the left forearm, between the shins and beside them, and round the feet.
  [0, 1.4, 0.75, 0.32, 0.07, 0.11, 0.5], [0.3, 1.4, 0.95, 0.12, 0.07, 0.16, 0.35], [0, 0.78, 1.37, 0.06, 0.34, 0.1, 0.6], [0.31, 0.8, 1.06, 0.075, 0.5, 0.12, 0.45], [0.15, 0.4, 1.5, 0.2, 0.05, 0.4, 0.4],
  // Behind: under the cloth, along the pillar and over the seat.
  [0, 2.43, 0.2, 0.32, 0.07, 0.13, 0.5], [0.21, 1.98, 0.12, 0.05, 0.3, 0.07, 0.4], [0.3, 1.4, 0.3, 0.13, 0.12, 0.3, 0.4],
] as const;
const shade: Shade = (x, y, z) => {
  let left = 1;
  for (const h of HOLLOWS) {
    const v = (y - h[1]) / h[4];
    if (v * v > 7) continue;
    const u = (abs(x) - h[0]) / h[3];
    const w = (z - h[2]) / h[5];
    const far = u * u + v * v + w * w;
    if (far < 7) left *= 1 - h[6] * Math.exp(-far);
  }
  return left;
};

export function pharaoh(f: Fittings): void {
  const mark = f.vertexCount;
  platform(f);
  f.plain(STONE, SATIN, (b) => {
    seat(b);
    body(b);
    arms(b);
    lapAndShins(b);
    foot(b, 1);
    foot(b, -1);
    tail(b);
    face(b);
    ear(b, 1);
    ear(b, -1);
    cobra(b);
  }, shade);
  // The sheet's ground is grey, so that a cut's lit lip can show on it: the tint makes up for it.
  const tint = new THREE.Color(STONE).multiplyScalar(1 / new THREE.Color().setRGB(GROUND, GROUND, GROUND, THREE.SRGBColorSpace).r);
  f.worn(PLEATS, tint, pleat, headcloth, shade);
  f.worn(PLEATS, tint, (k) => level(ENDS[min(ENDS.length, max(1, Math.floor(k / END) % (ENDS.length + 2))) - 1]?.[0] ?? 0), lappets, shade);
  const back = (x: number, y: number, z: number): THREE.Matrix4 => at(x, y, z, PI);
  f.board(SIGNS.pillar, back(0, 1.7, -0.004), 0.352, 1.05, 0.008, STONE, SATIN, tint);
  f.board(SIGNS.seat, back(0, 0.77, 0.026), 1, 0.65, 0.008, STONE, SATIN, tint);
  f.board(SIGNS.left, back(0.354, 1.298, -0.004), 0.32, 0.27, 0.008, STONE, SATIN, tint);
  f.board(SIGNS.right, back(-0.354, 1.298, -0.004), 0.32, 0.27, 0.008, STONE, SATIN, tint);
  for (const s of [-1, 1]) f.board(SIGNS.front, at(s * 0.437, 0.77, SEAT.front + 0.004), 0.14, 0.61, 0.008, STONE, SATIN, tint);
  f.move(mark, at(KING.back, MAIN + PLATFORM.high, NAVE_MID_Z, -PI / 2));
}
