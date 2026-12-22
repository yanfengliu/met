/** Nydia, 99.7.2. Contacts and hand measurements of the five
 * photographs in docs/research/nydia.md. */
import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { partVolumes } from '../../lib/facing.js';
import { nydia } from './nydia.js';
import type { Built } from './out.js';

const plates = [
  ['DP340535', [605.53, 1365.973, 0.808304, 6034.395, 10.797, 3.429, 25.104, 0.488]],
  ['270468', [650.239, 1364.659, 0.855837, 3775.99, 10.121, -1.555, 10.62, -0.878]],
  ['Postdlf 01', [442.888, 1231.006, 0.740197, 2415.763, 15.704, 0.854, -33.82, -0.072]],
  ['Postdlf 03', [492.769, 1152.62, 0.858201, 1776.803, 18.304, 2.657, 185.9, -0.481]],
  ['Martins', [574.219, 1323.082, 0.759265, 2624.202, 19.155, 3.735, 2.092, 2.773]],
] as const;

// A missing entry means the feature is hidden in this view.
const marks = [
  ['head', 'crown', [379, 239], [476, 125], [607, 101], [573, 97], [534, 182]],
  ['head', 'part', [331, 286], [440, 163], [652, 134], null, [511, 217]],
  ['head', 'eyeR', [330, 360], [440, 245], [640, 213], null, [504, 306]],
  ['head', 'eyeL', [384, 343], [499, 224], [683, 196], null, [564, 287]],
  ['head', 'nose', [367, 382], [483, 267], [694, 234], null, [560, 329]],
  ['head', 'lip', [378, 404], [492, 291], [680, 265], null, [556, 354]],
  ['head', 'chin', [385, 433], [496, 326], [674, 294], null, [555, 390]],
  ['head', 'earL', [449, 343], [551, 235], null, null, [607, 295]],
  ['head', 'earR', [298, 361], [390, 251], [573, 218], [645, 205], [444, 313]],
  ['figure', 'wristL', [359, 458], [445, 360], [584, 303], null, [482, 420]],
  ['figure', 'indexL', [301, 357], [384, 252], [568, 203], null, [438, 303]],
  ['figure', 'middleL', [282, 357], [367, 254], [555, 200], [655, 202], [422, 305]],
  ['figure', 'ringL', [277, 373], [363, 270], [554, 215], null, [419, 323]],
  ['figure', 'littleL', [273, 404], [362, 302], [559, 245], null, [416, 356]],
  ['figure', 'elbowL', [446, 574], [580, 469], [747, 438], null, [637, 544]],
  ['figure', 'elbowTip', [428, 605], [570, 503], [761, 467], null, [631, 579]],
  ['figure', 'shoulderL', [552, 454], [666, 352], [687, 355], [392, 250], [705, 437]],
  ['curls', 'curl', [475, 517], [621, 423], [736, 390], null, [664, 483]],
  ['figure', 'shoulderR', [365, 476], [438, 408], [456, 358], [621, 254], [452, 457]],
  ['pin', 'pin', null, [397, 464], [376, 415], [669, 246], [407, 514]],
  ['figure', 'elbowR', [384, 597], [426, 524], [353, 474], [676, 343], [423, 576]],
  ['figure', 'elbowTipR', null, null, [327, 464], [697, 372], null],
  ['figure', 'wristR', [337, 706], [373, 664], [355, 601], [723, 457], [376, 688]],
  ['figure', 'grip', [299, 726], [338, 682], [357, 634], [732, 490], [345, 717]],
  ['staff', 'rodTip', [258, 642], [304, 588], [371, 527], [743, 415], [323, 624]],
  ['staff', 'rodSkirt', [341, 813], [378, 777], [356, 717], [711, 550], [375, 807]],
  ['waist', 'flute', [536, 665], [603, 602], [537, 571], null, [612, 659]],
  ['waist', 'fluteR', [432, 640], [470, 584], [396, 534], null, [462, 618]],
  ['shift', 'kneeR', [501, 941], [560, 944], [476, 841], [558, 689], [540, 959]],
  ['shift', 'kneeL', [700, 966], [750, 910], [565, 803], [428, 684], [701, 925]],
  ['gather', 'kneeFlap', [448, 968], [539, 934], [563, 855], null, [532, 976]],
  ['gather', 'tuck', [420, 964], [511, 919], [552, 864], null, [511, 959]],
  ['shift', 'hem', [652, 1140], [748, 1112], [626, 1009], [260, 852], [698, 1134]],
  ['shift', 'hemR', [525, 1159], [574, 1147], [476, 1059], null, [551, 1145]],
  ['gather', 'ruffR', [388, 1060], [429, 1060], [307, 982], [702, 777], [402, 1050]],
  ['right', 'ankleR', [555, 1256], [615, 1243], [476, 1141], [521, 1023], [558, 1237]],
  ['right', 'toeR', [480, 1329], [573, 1331], [536, 1216], null, [531, 1328]],
  ['left', 'ankleL', [745, 1191], [746, 1181], [412, 1061], [390, 1046], [645, 1139]],
  ['left', 'toeL', [818, 1294], [842, 1278], [449, 1129], [268, 1152], [724, 1231]],
  ['fragment', 'rose', [410, 1205], [452, 1200], [394, 1121], null, [418, 1194]],
  ['fragment', 'voluteLow', [358, 1287], [397, 1292], [315, 1214], null, [358, 1270]],
  ['fragment', 'abacus', [430, 1307], [485, 1316], [419, 1209], null, [438, 1293]],
] as const;

function project(b: Built, frame: typeof plates[number][1]): Float32Array {
  const [cx, cy, k, distance, elevation, pitch, yaw, roll] = frame;
  const sin = (x: number): number => Math.sin(x * Math.PI / 180);
  const cos = (x: number): number => Math.cos(x * Math.PI / 180);
  const p = b.mesh.position;
  const uv = new Float32Array(p.length / 3 * 2);
  for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
    const x = (p[i] ?? 0) * 1000, y = (p[i + 1] ?? 0) * 1000, z = (p[i + 2] ?? 0) * 1000 + 125;
    const depth = x * sin(yaw) + z * cos(yaw);
    const scale = k / (1 - (depth * cos(pitch) + y * sin(pitch)) / distance);
    const u = (x * cos(yaw) - z * sin(yaw)) * scale;
    const v = (-y * cos(elevation) + depth * sin(elevation)) * scale / cos(elevation - pitch);
    uv[j] = cx + u * cos(roll) - v * sin(roll);
    uv[j + 1] = cy + u * sin(roll) + v * cos(roll);
  }
  return uv;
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

for (const near of [false, true]) describe(near ? 'Nydia close view' : 'Nydia distant view', () => {
  let b: Built;
  beforeAll(() => { b = nydia(near); });

  it('preserves catalogue dimensions and the outward faces of every closed solid', () => {
    const g = geometry(b);
    expect(b.total).toBeLessThanOrEqual(near ? 195_000 : 15_954);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-.323, 0, -.481], max: [.318, 1.372, .459] }, .004)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
  });

  it('keeps the cane and both feet grounded and the folds in contact with the carving', () => {
    const matrix = new Matrix4();
    const pieces = new Map<string, { mesh: BufferGeometry; tree: MeshBVH }>();
    for (const name of Object.keys(b.partRanges)) {
      const g = geometry(b, name);
      const tree = new MeshBVH(g, { indirect: true });
      g.boundsTree = tree;
      g.boundingBox = tree.getBoundingBox(new Box3());
      pieces.set(name, { mesh: g, tree });
    }
    for (const [body, others] of [
      ['figure', ['head', 'curls', 'staff', 'waist', 'strap', 'pin']],
      ['base', ['left', 'right', 'fragment', 'staff']],
      ['gather', ['staff', 'shift']], ['shift', ['left', 'right', 'waist']],
    ] as const) {
      const tree = pieces.get(body)?.tree;
      for (const name of others) {
        const g = pieces.get(name)?.mesh;
        expect(g && tree?.intersectsGeometry(g, matrix), body + ' touches ' + name).toBe(true);
      }
    }
    // A single intersection with the gathered cloth would allow the cane
    // to pierce the front of a lower pleat. From the lip of the opening
    // to the broken capital its full circumference lies inside the fabric.
    const start = new Vector3(-.111, .073, -.222), end = new Vector3(-.31, .897, .199);
    const axis = end.clone().sub(start).normalize();
    const u = new Vector3(1, 0, 0).cross(axis).normalize(), v = u.clone().cross(axis);
    const ray = new Ray(new Vector3(), new Vector3(.0027, .917, .373).normalize());
    for (let y = 680; y >= 380; y -= 60) {
      const centre = start.clone().lerp(end, (y - 73) / 824);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        ray.origin.copy(centre).addScaledVector(u, .0131 * Math.sin(a)).addScaledVector(v, .0131 * Math.cos(a));
        const covered = ['gather', 'shift'].some(name =>
          (pieces.get(name)?.tree.raycast(ray, DoubleSide).length ?? 0) % 2 === 1);
        expect(covered, `Exposed staff at ${String(y)} mm, sample ${String(i)}`).toBe(true);
      }
    }
    expect(b.triangles['marble']).toBe(b.total);
  });

  it('cups the ear with the thumb and index on opposite sides', () => {
    const skull = new MeshBVH(geometry(b, 'head'), { indirect: true });
    const p = new Vector3();
    let thumb = Infinity, index = Infinity;
    for (const [first, last] of b.partRanges['figure'] ?? []) {
      for (let i = first; i < last; i++) {
        p.fromArray(b.mesh.position, i * 3);
        if (p.x > -.137 || p.y < 1.188 || p.z < .286) continue;
        if (p.z < .326 && thumb > .002) thumb = Math.min(thumb, skull.closestPointToPoint(p)?.distance ?? Infinity);
        if (p.z > .35 && index > .002) index = Math.min(index, skull.closestPointToPoint(p)?.distance ?? Infinity);
      }
    }
    expect(thumb).toBeLessThan(.002);
    expect(index).toBeLessThan(.002);
  });

  it('preserves the circular bearing and rests the raised foot only on its toes', () => {
    const p = b.mesh.position;
    let heel = Infinity, toe = Infinity, min = Infinity, max = -Infinity;
    for (const [first, last] of b.partRanges['left'] ?? []) {
      for (let i = 3 * first; i < last * 3; i += 3) {
        const x = p[i] ?? 0, y = p[i + 1] ?? 0;
        if (x < .064) heel = Math.min(heel, y);
        if (x > .143) toe = Math.min(toe, y);
      }
    }
    for (const [first, last] of b.partRanges['base'] ?? []) {
      for (let i = 3 * first; i < last * 3; i += 3) {
        const r = Math.hypot(p[i] ?? 0, .125 + (p[i + 2] ?? 0));
        if (r < .01) continue; // Two face centres.
        min = Math.min(min, r);
        max = Math.max(max, r);
      }
    }
    expect(heel).toBeGreaterThan(.125);
    expect(toe).toBeGreaterThan(.067);
    expect(toe).toBeLessThan(.076);
    expect(min).toBeGreaterThan(.292);
    expect(max).toBeLessThan(.302);
  });

  for (const [n, [plate, frame]] of plates.entries()) it('matches the gesture in ' + plate, () => {
    const uv = project(b, frame);
    for (const [name, label, ...coords] of marks) {
      const point = coords[n];
      if (!point) continue;
      let squared = Infinity;
      for (const [first, last] of b.partRanges[name] ?? []) {
        for (let k = first * 2; k < last * 2; k += 2) {
          const u = (uv[k] ?? 0) - point[0], v = (uv[k + 1] ?? 0) - point[1];
          squared = Math.min(squared, u * u + v * v);
        }
      }
      const limb = name === 'head' || name === 'figure' || name === 'staff';
      const limit = limb ? (near ? 7 : 12) : (near ? 20 : 24);
      expect(Math.sqrt(squared), label).toBeLessThan(limit);
    }
  });
});
