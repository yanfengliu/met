/** The Met, 97.19. Tests of the cast, contacts, and pose in three photographs.
 * The reference coordinates and their limits are described in docs/research/bacchante.md. */
import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Line3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { partVolumes } from '../../lib/facing.js';
import { bacchante } from './bacchante.js';
import type { Built } from './out.js';

const shots = [
  ['DT251834', [499.739, 1075.771, .470698, 6043.864, 16.768, 3.555, 0, -.414], [
    ['fruit', 490, 55], ['fruit', 448, 129], ['dancer', 396, 177], ['locks', 601, 206],
    ['bacchanteFace', 551, 258], ['faunFace', 650, 332], ['faun', 695, 397], ['faunFeet', 603, 518],
    ['dancer', 365, 676], ['freeToes', 381, 854], ['dancer', 564, 905], ['contact', 504, 972],
    ['disc', 350, 1076], ['faun', 581, 342], ['dancer', 608, 365],
    ['faunFeet', 593, 487], ['faun', 605, 430], ['faun', 601, 469], ['faun', 631, 493],
    ['faun', 651, 466], ['faun', 642, 437], ['dancer', 613, 365],
  ]],
  ['4603-POS.IT', [471.85, 1064.059, .454506, 10082.5, 8.029, -1.314, 29.727, 1.397], [
    ['dancer', 314, 655], ['faunFace', 559, 339], ['freeToes', 395, 836], ['contact', 484, 962],
    ['dancer', 415, 765], ['dancer', 558, 905], ['fruit', 353, 124], ['locks', 580, 243], ['faunFeet', 569, 524],
    ['faunFeet', 541, 492], ['faun', 543, 439], ['faun', 554, 476], ['faun', 579, 494],
    ['faun', 594, 476], ['faun', 575, 434], ['dancer', 541, 371],
  ]],
  ['ap97.19.R', [372.86, 1122.547, .484982, 5990.24, 15.642, -.168, -18.993, .3007], [
    ['dancer', 309, 190], ['freeToes', 236, 896], ['bacchanteFace', 465, 282], ['fruit', 446, 90],
    ['locks', 516, 251], ['faun', 592, 420], ['faunFeet', 480, 550], ['faunFace', 558, 354],
    ['contact', 374, 1011], ['dancer', 291, 710],
    ['faunFeet', 485, 510], ['faun', 501, 455], ['faun', 489, 494], ['faun', 519, 519],
    ['faun', 534, 502], ['faun', 538, 462], ['dancer', 520, 388],
  ]],
] as const;

/** Look along each plate's optical axis. The centre of the disc is the
 * registration point. No individual adjustment of a limb is allowed. */
function miss(b: Built, frame: typeof shots[number][1], name: string, column: number, row: number): number {
  const [cx, cy, k, distance, elevation, pitch, yaw, roll] = frame;
  const base = b.parts['disc'];
  if (!base) throw new Error('No bronze foot');
  const x0 = (base.min[0] + base.max[0]) / 2, z0 = (base.min[2] + base.max[2]) / 2;
  const sin = (x: number): number => Math.sin(x * Math.PI / 180);
  const cos = (x: number): number => Math.cos(x * Math.PI / 180);
  const p = b.mesh.position;
  let error = Infinity;
  for (const [first, last] of b.partRanges[name] ?? []) {
    for (let i = first * 3; i < last * 3; i += 3) {
      const x = ((p[i] ?? 0) - x0) * 1000, y = (p[i + 1] ?? 0) * 1000, z = ((p[i + 2] ?? 0) - z0) * 1000;
      const depth = x * sin(yaw) + z * cos(yaw);
      const scale = k / (1 - (depth * cos(pitch) + y * sin(pitch)) / distance);
      const u = (x * cos(yaw) - z * sin(yaw)) * scale;
      const v = (-y * cos(elevation) + depth * sin(elevation)) * scale / cos(elevation - pitch);
      error = Math.min(error, Math.hypot(cx + u * cos(roll) - v * sin(roll) - column,
        cy + u * sin(roll) + v * cos(roll) - row));
    }
  }
  return error;
}

function geometry(b: Built, name?: string): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(b.mesh.position, 3));
  g.setAttribute('normal', new BufferAttribute(b.mesh.normal, 3));
  const ranges = name === undefined ? undefined : b.partRanges[name];
  if (name !== undefined && !ranges) throw new Error('Missing ' + name);
  const ids = ranges ? b.mesh.index.filter(k => ranges.some(([first, last]) => k >= first && k < last)) : b.mesh.index;
  g.setIndex(new BufferAttribute(ids, 1));
  return g;
}

function minimumArea({ position, index }: Built['mesh']): number {
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let min = Infinity;
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(position, (index[i] ?? 0) * 3);
    b.fromArray(position, (index[i + 1] ?? 0) * 3);
    c.fromArray(position, (index[i + 2] ?? 0) * 3);
    min = Math.min(min, b.sub(a).cross(c.sub(a)).lengthSq());
  }
  return Math.sqrt(min) / 2;
}

/** Each letter stroke has twelve triangles. Each toe has the same number of
 * triangles as its neighbours at that level. Check each attachment in turn. */
function attached(b: Built, support: MeshBVH, name: string): boolean {
  const g = geometry(b, name), index = g.getIndex();
  if (!index) return false;
  const size = name === 'faunFeet' ? index.count / 10 : 36;
  if (size < 36 || size % 3 !== 0 || index.count < size || index.count % size !== 0) return false;
  const matrix = new Matrix4(), corner = new Vector3();
  const bounds = new Box3();
  g.boundingBox = bounds;
  for (let i = 0; i < index.count; i += size) {
    bounds.makeEmpty();
    for (let k = i; k < i + size; k++) bounds.expandByPoint(corner.fromArray(b.mesh.position, index.getX(k) * 3));
    g.setIndex(new BufferAttribute(index.array.subarray(i, i + size), 1));
    if (!support.intersectsGeometry(g, matrix)) return false;
  }
  return true;
}

/** Measurements in millimetres from the axis of the bronze base. */
function point(b: Built, x: number, y: number, z: number): Vector3 {
  const disc = b.parts['disc'];
  if (!disc) throw new Error('Missing disc');
  return new Vector3((disc.min[0] + disc.max[0]) / 2 + x / 1000, y / 1000, (disc.min[2] + disc.max[2]) / 2 + z / 1000);
}

/** The palm can touch while every finger floats. Look instead for a line of
 * intersection within a fingertip's radius of each intended contact. */
function checkContacts(b: Built, dancer: MeshBVH, other: MeshBVH, marks: readonly (readonly [number, number, number])[]): void {
  const targets = marks.map(([x, y, z]) => ({ centre: point(b, x, y, z), gap: Infinity }));
  const segment = new Line3(), nearest = new Vector3();
  dancer.bvhcast(other, new Matrix4(), {
    intersectsTriangles: (a, b) => {
      if (a.intersectsTriangle(b, segment)) {
        for (const target of targets) {
          segment.closestPointToPoint(target.centre, true, nearest);
          target.gap = Math.min(target.gap, nearest.distanceTo(target.centre));
        }
      }
      return false;
    },
  });
  for (const { centre, gap } of targets) expect(gap, centre.toArray().join(', ')).toBeLessThan(.009);
}

for (const near of [false, true]) describe(near ? 'Bacchante close view' : 'Bacchante standing form', () => {
  let b: Built;
  beforeAll(() => { b = bacchante(near); });

  it('preserves catalogue dimensions and the outward faces of every closed solid', () => {
    const g = geometry(b);
    expect(b.total).toBeLessThanOrEqual(near ? 171_000 : 18_000);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-.378, 0, -.4], max: [.378, 2.134, .4] }, .00001)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
  });

  it('supports the faun and the vine and rests on one foot', () => {
    const matrix = new Matrix4();
    for (const [body, parts] of [
      ['dancer', ['bacchanteFace', 'faun', 'freeToes', 'contact', 'disc', 'vine']],
      ['faun', ['faunFace', 'faunFeet', 'locks']], ['vine', ['fruit']], ['disc', ['contact']],
    ] as const) {
      const tree = new MeshBVH(geometry(b, body), { indirect: true });
      for (const name of parts) {
        const g = geometry(b, name);
        const other = new MeshBVH(g, { indirect: true });
        g.boundingBox = other.getBoundingBox(new Box3());
        g.boundsTree = other;
        expect(tree.intersectsGeometry(g, matrix), body + ' and ' + name).toBe(true);
      }
      if (body === 'disc' && near) {
        expect(attached(b, tree, 'signature')).toBe(true);
        expect(attached(b, tree, 'foundry')).toBe(true);
      }
      if (body === 'faun') expect(attached(b, tree, 'faunFeet')).toBe(true);
    }
    expect(b.parts['freeToes']?.min[1]).toBeGreaterThan(.44);
  });

  it('curls the fingers round the stem and holds the infant at the ribs', () => {
    const dancer = new MeshBVH(geometry(b, 'dancer'), { indirect: true });
    checkContacts(b, dancer, new MeshBVH(geometry(b, 'vine')), [
      [-50, 2110, 316], [-40, 2105, 325], [-39, 2089, 333], [-38, 2074, 343], [-43, 2054, 347],
    ]);
    checkContacts(b, dancer, new MeshBVH(geometry(b, 'faun')), [
      [244, 1515, 181], [232, 1483, 166], [236, 1459, 167], [247, 1445, 176],
    ]);
  });

  it('rests the small elbow on the shoulder and the splayed hand on the belly', () => {
    const dancer = new MeshBVH(geometry(b, 'dancer'));
    const tree = new MeshBVH(geometry(b, 'faun'));
    const ray = new Ray(point(b, 190, 1490, 240), new Vector3(0, 0, -1));
    const shoulder = dancer.raycastFirst(ray);
    const [front, back] = tree.raycast(ray, DoubleSide).sort((a, b) => a.distance - b.distance);
    if (!front || !back || !shoulder) throw new Error('Missing shoulder or elbow');
    expect(shoulder.distance - front.distance).toBeGreaterThan(.022);
    expect(back.distance - shoulder.distance).toBeGreaterThan(0);
    expect(back.distance - shoulder.distance).toBeLessThan(.015);
    // Seen from the front, enter the finger and then the belly before
    // leaving the finger. A gap would expose its back face first.
    for (const y of [1359, 1370, 1381]) {
      ray.origin.copy(point(b, 310, y, 240));
      const hits = tree.raycast(ray, DoubleSide).sort((a, b) => a.distance - b.distance);
      expect(hits[0]?.face?.normal.z).toBeGreaterThan(0);
      expect(hits[1]?.face?.normal.z).toBeGreaterThan(0);
      expect(hits[2]?.face?.normal.z).toBeLessThan(0);
    }
  });

  it('tapers the lower calf and keeps the tucked foot joined through the instep', () => {
    const tree = new MeshBVH(geometry(b, 'faun'));
    const crossings = (ray: Ray) => tree.raycast(ray, DoubleSide).sort((a, b) => a.distance - b.distance);
    // The lower shin runs backwards. Follow its axis under the forearm.
    const width = (y: number, z: number): number => {
      const [a, c] = crossings(new Ray(point(b, 0, y, z), new Vector3(1, 0, 0)));
      if (!a || !c) throw new Error('Missing shin');
      return c.distance - a.distance;
    };
    const knee = width(1241, 81), calf = width(1233, 32), ankle = width(1222, -3);
    expect(knee).toBeGreaterThan(calf + .003);
    expect(calf).toBeGreaterThan(ankle + .007);
    expect(ankle).toBeGreaterThan(.03);
    for (const y of [1260, 1270, 1275, 1280, 1285]) {
      const [a, c] = crossings(new Ray(point(b, 216, y, 230), new Vector3(0, 0, -1)));
      if (!a || !c) throw new Error('Missing instep');
      expect(c.distance - a.distance).toBeGreaterThan(.018);
    }
  });

  for (const [plate, camera, marks] of shots) it('matches the pose in ' + plate, () => {
    for (const [name, u, v] of marks) {
      expect(miss(b, camera, name, u, v), name + ' at row ' + String(v)).toBeLessThan(7);
    }
  });
});
