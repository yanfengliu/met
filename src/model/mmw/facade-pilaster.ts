/**
 * A capital and fluted shaft for the end pavilions (exterior-images.md #E42, #E39). E42 shows the deep undercuts
 * between two rows of leaves, the shadow beneath the abacus and a narrow collar over the rounded ends of the flutes.
 * Proportions within that outline are estimates. Work in face widths above the water table, with +Z coming off the wall.
 */
import { Matrix4, Vector3, type BufferGeometry } from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';
import { discInto, scrollInto, spiral } from '../lib/acanthus.js';
import { cached } from '../lib/cache.js';
import { CORINTHIAN_HEIGHT } from '../lib/capital-corinthian.js';
import { BASE_HEIGHT } from '../lib/column.js';
import { against, seenPlain } from '../lib/shown.js';
import { sweepInto } from '../lib/sweep.js';
import { GIANT_PILASTER_PROJECTION, GIANT_PILASTER_WIDTH } from './dims.js';

const FACE = GIANT_PILASTER_PROJECTION / GIANT_PILASTER_WIDTH;
const FLUTES = 7;
const R = 0.5 / (FLUTES + 0.3 * (FLUTES + 1));
const RIGHT = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);

/** Sweep an Attic base round three sides. The two toruses, scotia and fillets continue round both returns. */
function base(b: MeshBuilder): void {
  const points: readonly V2[] = [
    [0.25, 0], [0.25, 1 / 6], [0.19, 1 / 6], [0.236, 0.19], [0.25, 0.233], [0.227, 0.273],
    [0.16, 0.2917], [0.16, 0.316], [0.116, 0.346], [0.118, 0.386], [0.16, 0.4167],
    [0.16, 0.458], [0.126, BASE_HEIGHT], [0, BASE_HEIGHT],
  ];
  sweepInto(b, { points, closed: false }, [[-0.5, 0, 0], [-0.5, 0, FACE], [0.5, 0, FACE], [0.5, 0, 0]], { profileCreaseDeg: 60 });
  const back = points.map(([d, y]) => [0.5 + d, -y] as const);
  b.planar([...back, ...back.map(([x, y]) => [-x, y] as const).reverse()], [], new Vector3(), RIGHT, new Vector3(0, -1, 0));
  const cap = (r: number, y: number): Vector3[] => [
    new Vector3(-0.5 - r, y, FACE + r), new Vector3(0.5 + r, y, FACE + r),
    new Vector3(0.5 + r, y, 0), new Vector3(-0.5 - r, y, 0),
  ];
  b.polygon(cap(0.25, 0).reverse());
  b.polygon(cap(0, BASE_HEIGHT));
}

/** One straight channel between two half bowls. The rim of each bowl is also an edge of the flat face.
 * Draw only the straight flanks between the bowls and give them the normals of their elliptical section.
 */
function channel(b: MeshBuilder, x: number, low: number, high: number): V2[] {
  const angles = [0, 1, 2, 3, 4].map((i) => i * Math.PI / 4);
  const depth = 0.85 * R;
  const end = (y: number, side: number): { edge: number[]; rim: V2[] } => {
    const rim: V2[] = [];
    const lip: number[] = [];
    const edge: number[] = [];
    for (const a of angles) {
      const s = Math.sin(a), c = Math.cos(a);
      const at = x - R * c, h = y + side * R * s;
      rim.push([at, h]);
      lip.push(b.vertex(at, h, FACE, c, -side * s, 0));
      edge.push(b.vertex(at, y, FACE - s * depth, c, 0, s / 0.85));
    }
    const pole = b.vertex(x, y + side * 0.58 * R, FACE - 0.8 * depth, 0, -side * 0.58, 0.8 / 0.85);
    for (let k = 1; k < angles.length; k++) {
      const a = edge[k - 1], c = edge[k], d = lip[k], e = lip[k - 1];
      if (a === undefined || c === undefined || d === undefined || e === undefined) continue;
      if (side > 0) {
        b.triangle(a, c, pole);
        b.triangle(d, e, pole);
      } else {
        b.triangle(c, a, pole);
        b.triangle(e, d, pole);
      }
    }
    return { rim, edge };
  };
  const foot = end(low, -1), head = end(high, 1);
  for (let k = 1; k < angles.length; k++) {
    const a = foot.edge[k - 1], c = foot.edge[k], d = head.edge[k], e = head.edge[k - 1];
    if (a !== undefined && c !== undefined && d !== undefined && e !== undefined) b.quad(a, c, d, e);
  }
  return [...foot.rim, ...head.rim.reverse()];
}

function shaft(b: MeshBuilder, top: number): void {
  b.box([-0.5, BASE_HEIGHT, 0], [0.5, top, FACE], ['+z']);
  const face: V2[] = [[-0.5, BASE_HEIGHT], [0.5, BASE_HEIGHT], [0.5, top], [-0.5, top]];
  const channels = Array.from({ length: FLUTES }, (_, i) => channel(b, -0.5 + R * (1.6 + i * 2.6), BASE_HEIGHT + 0.12 + R, top - 0.045 - R));
  b.planar(face, channels, new Vector3(0, 0, FACE), RIGHT, UP);
}

/** The astragal above the shaft and the flared bell beneath the abacus. */
function bell(b: MeshBuilder): void {
  const section = [[0, 0], [0.025, 0.044], [0.065, 0.044], [0.09, 0], [0.6, 0.024], [1, 0.06]] as const;
  const rings = section.map(([y, d]) => [
    new Vector3(-0.5 - d, y, FACE + d), new Vector3(0.5 + d, y, FACE + d),
    new Vector3(0.5 + d, y, 0), new Vector3(-0.5 - d, y, 0),
  ]);
  b.grid(rings, { wrapU: true, flat: true });
  b.polygon([...(rings[0] ?? [])].reverse());
  b.polygon(rings.at(-1) ?? []);
}

/** Acanthus. Six vertices round a section give two folded lobes and a sharp raised midrib. The notched margins
 * alternately expand and pinch in before the free tip turns over. Each section turns with the tip, including its back.
 */
function leaf(b: MeshBuilder, x: number, yaw: number, width: number, rise: number, front: number): void {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const curl = 0.105;
  const sections = [
    [0, 0.39, 0], [0.28, 0.77, 0], [0.37, 0.65, 0], [0.68, 1.02, 0], [0.75, 0.78, 0],
    [1, 0.99, 0], [1, 0.86, 0.8], [1, 0.67, 1.63], [1, 0.25, 2.78],
  ] as const;
  const rings = sections.map(([t, breadth, angle]) => {
    const cy = 0.065 + rise * t + curl * Math.sin(angle);
    const offset = front + 0.088 * t + curl * (1 - Math.cos(angle));
    const r = width / 2 * breadth;
    const rib = 0.073 * Math.min(1, 0.39 + t * 1.4, breadth * 1.35);
    const point = (u: number, v: number): Vector3 => {
      const depth = offset + v * rib * Math.cos(angle);
      return new Vector3(x + u * r * c + depth * s, cy - v * rib * Math.sin(angle), FACE + depth * c - u * r * s);
    };
    return [point(-1, 0.58), point(-0.28, 0.12), point(0, 1), point(0.28, 0.12), point(1, 0.58), point(0, -0.42)] as const;
  });
  for (const row of [
    rings.map(([a, c, d]) => [a, c, d]),
    rings.map(([, , d, e, f]) => [d, e, f]),
    rings.map(([a, , , , f, g]) => [f, g, a]),
  ]) b.grid(row, { flattest: true });
  for (const [ring, start] of [[rings[0], true], [rings.at(-1), false]] as const) {
    if (!ring) continue;
    for (let i = 0; i < 4; i++) {
      const left = ring[i], right = ring[i + 1], back = ring[5];
      if (left && right) b.polygon(start ? [back, right, left] : [back, left, right]);
    }
  }
}

/** How far the inner coil stands off the shaft's face, and its back from its middle. */
const HELIX = 0.081, HELIX_BACK = 0.043;

/** A pair of curled stalks on each side. The outer ribbon opens out towards the corner, the inner coil faces the street. */
function scrolls(b: MeshBuilder, side: number): void {
  const corner = (x: number, y: number): Vector3 => new Vector3(side * x, y, FACE + 0.064 + (x - 0.22) * 0.405);
  const normal = new Vector3(-0.405 * side, 0, 1).normalize();
  const lead: V2[] = [[0.17, 0.208], [0.304, 0.751], [0.371, 0.912], [0.427, 0.959]];
  const eyeX = 0.535, eyeY = 0.864;
  const coil = spiral(eyeX, eyeY, 0.122, 0.024, Math.PI / 2, 1.28, 13, true);
  scrollInto(b, [...lead, ...coil], corner, normal, 0.098, 0.038);
  discInto(b, corner(eyeX, eyeY), normal, 0.042, 0.114, 7);

  const inner = spiral(0.093, 0.862, 0.081, 0.022, 0, 1.12, 10, false);
  const path: V2[] = [[0.261, 0.566], [0.188, 0.758], ...inner];
  sweepInto(b, { points: [[-0.017, -HELIX_BACK], [0.017, -HELIX_BACK], [0, 0.037]], closed: true },
    path.map(([x, y]) => [x * side, y, FACE + HELIX]), { up: [0, 0, 1], pathCreaseDeg: 66 });
}

/** Five-lobed abacus flower with a projecting centre, open at the back, which lies on the abacus. */
function flower(b: MeshBuilder): void {
  const petals = Array.from({ length: 10 }, (_, k) => {
    const a = k * Math.PI / 5 + Math.PI / 2;
    return { x: Math.cos(a), y: Math.sin(a), r: k % 2 === 0 ? 0.081 : 0.062 };
  });
  const z = FACE + 0.125;
  const centre = 1 + (CORINTHIAN_HEIGHT - 1) / 2;
  const rim = (depth: number, radius?: number): Vector3[] =>
    petals.map(({ x, y, r }) => new Vector3((radius ?? r) * x, centre + (radius ?? r) * y, z + depth));
  const back = rim(0);
  const crown = rim(0.091, 0.026);
  b.grid([back, rim(0.074), crown], { wrapU: true });
  const boss = b.vertex(0, centre, z + 0.109, 0, 0, 1);
  const ids = crown.map((p) => b.vertexAt(p, new Vector3(p.x, p.y - centre, 0.03)));
  for (let i = 0; i < ids.length; i++) b.triangle(ids[i] ?? boss, ids[(i + 1) % ids.length] ?? boss, boss);
}

function abacus(b: MeshBuilder): void {
  const outline: V2[] = [
    [-0.7, 0], [-0.7, FACE + 0.195], [-0.665, FACE + 0.23], [-0.33, FACE + 0.178], [0, FACE + 0.16],
    [0.33, FACE + 0.178], [0.665, FACE + 0.23], [0.7, FACE + 0.195], [0.7, 0],
  ];
  const points: V2[] = [[0, 0], [0, 0.06], [-0.026, 0.062], [-0.026, 0.084], [-0.002, 0.132], [0, CORINTHIAN_HEIGHT - 1]];
  sweepInto(b, { points, closed: false }, outline.map(([x, z]) => [x, 1, z]), { closed: true, pathCreaseDeg: 25 });
  b.planar(outline, [], new Vector3(0, 1, 0), RIGHT, new Vector3(0, 0, 1));
  b.planar(outline.map(([x, z]) => [x, -z]), [], new Vector3(0, CORINTHIAN_HEIGHT, 0), RIGHT, new Vector3(0, 0, -1));
  flower(b);
}

export function giantPilaster(height: number): BufferGeometry {
  return cached('mmw-giant-pilaster', { height }, () => {
    const b = new MeshBuilder();
    const w = GIANT_PILASTER_WIDTH;
    const seat = height / w - CORINTHIAN_HEIGHT;
    base(b);
    shaft(b, seat);
    const start = b.vertexCount;
    bell(b);
    leaf(b, 0, 0, 0.405, 0.474, 0.004);
    for (const side of [-1, 1]) {
      leaf(b, 0.459 * side, 0.66 * side, 0.329, 0.493, 0.018);
      leaf(b, 0.219 * side, 0.091 * side, 0.384, 0.237, 0.026);
      scrolls(b, side);
    }
    abacus(b);
    b.transform(start, new Matrix4().makeTranslation(0, seat, 0));
    b.transform(0, new Matrix4().makeScale(w, w, w));
    // The inner coils' flat backs face the bell a few centimetres behind them.
    const bare = against(b.build(), ['-z', (FACE + HELIX - HELIX_BACK) * w]);
    // People stand by its base, on the drive or the lawn below it, and see the capital from ten metres off at the nearest.
    return seenPlain(bare, { eyes: 1.2, out: 0.4 }, { eyes: 0.8, out: 0.4 }, { eyes: -1, out: 1 });
  });
}
