/** A single closed soffit and its extrados. Each rim continues across the
 * vault, tangent normals on the webs, hard on the splays. In the middle
 * three rows the octagons give way to curved expanses of daylit glass.
 * All measurements here are relative to the paving. */
import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { MeshBuilder } from '../lib/index.js';
import { BAYS, CENTRE, DECK, LIGHT_LENGTH, OUTER, PITCH, RADIUS, ROWS, SOUTH, SPRING, STOPS } from './jaharis-plan.js';

type Pair = readonly [number, number];
const half = ROWS / 2;
const angle = (v: number) => (v - half) * Math.PI / ROWS;
const point = (u: number, v: number, depth = 0) => new Vector3(SOUTH + PITCH * u, SPRING + (RADIUS + depth) * Math.cos(angle(v)), CENTRE + (RADIUS + depth) * Math.sin(angle(v)));
// Leave stone behind the lowest coffers. The 92 mm recess is deeper
// than the sagitta of the bottom course.
const web = (u: number, v: number) => v < 0 || v > ROWS
  ? new Vector3(SOUTH + u * PITCH, SPRING, CENTRE + (v < 0 ? -OUTER : OUTER)) : point(u, v);
const lid = (u: number, v: number) => web(u, v).setY(DECK);

/** Corners and the flanks of the octagonal openings, read from below. */
const corners: readonly Pair[] = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]];
const cut = Math.SQRT2 - 1;
const octagon: readonly Pair[] = [[-cut, -1], [cut, -1], [1, -cut], [1, cut], [cut, 1], [-cut, 1], [-1, cut], [-1, -cut]];

function coffer(b: MeshBuilder, u: number, v: number): void {
  const normalAt = (r: number) => new Vector3(0, -Math.cos(angle(r)), -Math.sin(angle(r)));
  const face = (x: number, y: number) => b.vertexAt(point(x, y), normalAt(y), x, y);
  const rim = corners.map(([s, t]) => face(u + s, v + t));
  const [a, c, d, e] = rim;
  if (a === undefined || c === undefined || d === undefined || e === undefined) throw new Error('Missing vault corner');
  if (Math.abs(v - half) <= 1 && STOPS.some(k => u > k && u < k + LIGHT_LENGTH)) {
    b.quad(a, c, d, e);
    return;
  }
  const edge = octagon.map(([s, t]) => face(u + .439 * s, v + .439 * t));
  const scale = (r: number, h: number) => octagon.map(([s, t]) => point(u + r * s, v + r * t, h));
  const bottom = scale(.366, .092), lip = scale(.439, 0);
  const centre = b.vertexAt(point(u, v, .092), normalAt(v), u, v);
  const bowl = bottom.map((p, i) => {
    const [s, t] = octagon[i] ?? [0, 0];
    return b.vertexAt(p, normalAt(v + .366 * t), u + .366 * s, v + .366 * t);
  });
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, k = Math.floor(i / 2);
    const left = rim[k], right = rim[(k + 1) % 4], m = edge[i], n = edge[j];
    const l = lip[i], r = lip[j], low = bottom[i], high = bottom[j], m0 = bowl[i], n0 = bowl[j];
    if (left === undefined || right === undefined || m === undefined || n === undefined ||
      !l || !r || !low || !high || m0 === undefined || n0 === undefined) throw new Error('Open coffer');
    if (i % 2 === 0) b.quad(left, right, n, m);
    else b.triangle(right, n, m);
    b.polygon([l, r, high, low]);
    b.triangle(m0, n0, centre);
  }
}

export function jaharisVault(): BufferGeometry {
  const b = new MeshBuilder();
  const centre = lid(BAYS / 2, ROWS / 2);
  for (let i = 0; i < BAYS; i++) {
    for (let j = 0; j < ROWS; j++) coffer(b, i + .5, j + .5);
    const w = -1, e = ROWS + 1;
    b.polygon([point(i + 1, 0), point(i, 0), web(i, w), web(i + 1, w)]);
    b.polygon([point(i, ROWS), point(i + 1, ROWS), web(i + 1, e), web(i, e)]);
    b.polygon([web(i + 1, w), web(i, w), lid(i, w), lid(i + 1, w)]);
    b.polygon([web(i, e), web(i + 1, e), lid(i + 1, e), lid(i, e)]);
    b.polygon([lid(i + 1, w), lid(i, w), centre]);
    b.polygon([lid(i, e), lid(i + 1, e), centre]);
  }
  for (let j = -1; j <= ROWS; j++) {
    b.polygon([web(0, j), web(0, j + 1), lid(0, j + 1), lid(0, j)]);
    b.polygon([web(BAYS, j + 1), web(BAYS, j), lid(BAYS, j), lid(BAYS, j + 1)]);
    b.polygon([lid(0, j), lid(0, j + 1), centre]);
    b.polygon([lid(BAYS, j + 1), lid(BAYS, j), centre]);
  }
  const g = b.build();
  g.name = 'jaharis-octagonal-vault';
  return g;
}
