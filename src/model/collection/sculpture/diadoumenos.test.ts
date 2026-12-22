/** Diadoumenos, 25.78.56. Contacts and hand measurements of the four
 * photographs in docs/research/diadoumenos.md. */
import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { partVolumes } from '../../lib/facing.js';
import { diadoumenos } from './diadoumenos.js';
import type { Built } from './out.js';

const plates = [
  ['DT11982', [565.695, 1341.666, .653947, 4164.663, 19.078, 4.679, .001, -1.431]],
  ['Nguyen', [391.922, 1434.194, .73722, 12013.815, 3.997, -.225, -20.583, .27]],
  ['Gobetz', [524.855, 1665.136, .814438, 1264.433, 32.992, -10.652, 46.073, .469]],
  ['Car Los', [713.607, 2642.37, 1.340845, 1088.705, 31.713, -19.704, -50.688, -4.094]],
] as const;

// The two obliques show only the upper portion. A missing entry means
// the landmark falls outside that view or was hidden by the figure.
const marks = [
  ['hair', 'crown', [522, 113], [399, 61], [482, 266], [599, 446]],
  ['head', 'nose', [480, 268], [375, 228], [431, 414], [613, 605]],
  ['head', 'lip', [498, 278], [382, 239], [451, 423], [610, 630]],
  ['head', 'chin', [510, 301], [392, 266], [478, 448], [611, 677]],
  ['head', 'eyeR', [456, 238], [349, 196], null, [565, 569]],
  ['head', 'eyeL', [494, 228], [391, 184], [440, 375], [634, 564]],
  ['head', 'earL', [553, 225], [444, 186], [500, 360], [671, 571]],
  ['fillet', 'bandL', [512, 195], [413, 157], [436, 345], [653, 525]],
  ['hair', 'forelock', [466, 179], [361, 139], [427, 317], [601, 489]],
  ['body', 'neck', [545, 279], [411, 250], [541, 430], [584, 676]],
  ['body', 'clavR', [430, 316], [294, 278], [452, 522], [493, 682]],
  ['body', 'clavL', [610, 304], [488, 274], [610, 435], [674, 746]],
  ['body', 'shoulderR', [380, 374], [216, 352], [415, 579], [409, 762]],
  ['body', 'shoulderL', [691, 336], [541, 318], [690, 457], [729, 803]],
  ['struts', 'blockR', [348, 331], [202, 296], [406, 521], [397, 658]],
  ['body', 'elbowR', [272, 508], [127, 485], [340, 678], [341, 908]],
  ['body', 'chipR', [246, 495], [135, 458], null, [383, 813]],
  ['body', 'wristR', [220, 404], [108, 365], [276, 593], [339, 653]],
  ['body', 'bicepL', [750, 372], [611, 355], [711, 462], [772, 862]],
  ['body', 'elbowL', [839, 393], [696, 395], [812, 462], [807, 877]],
  ['struts', 'elpointL', [838, 458], [691, 456], [808, 546], [802, 981]],
  ['body', 'wristL', [774, 255], [662, 224], [682, 314], [805, 702]],
  ['body', 'knuckle', [710, 216], [594, 185], [617, 290], [765, 665]],
  ['fist', 'chipL', [732, 254], [616, 226], [614, 310], [803, 691]],
  ['fist', 'fingerL', [718, 272], [609, 247], [602, 358], [792, 722]],
  ['fist', 'littleL', [680, 257], [562, 220], [590, 339], [735, 693]],
  ['body', 'navel', [526, 604], [416, 587], [442, 733]],
  ['body', 'kneeR', [464, 1016], [303, 1044]],
  ['body', 'kneeL', [602, 1036], [458, 1071]],
  ['body', 'ankleR', [496, 1288], [317, 1367]],
  ['body', 'ankleL', [585, 1195], [365, 1292]],
  ['body', 'heelL', [566, 1195], [340, 1322]],
  ['body', 'toeL', [681, 1291], [482, 1397]],
  ['body', 'smallL', [686, 1262], [470, 1368]],
  ['body', 'toeR', [508, 1379], [387, 1427]],
  ['body', 'smallR', [450, 1365], [301, 1431]],
  ['palm', 'palmTop', [339, 895], [180, 924]],
  ['palm', 'palmTip', [282, 890], [92, 916]],
  ['palm', 'palmR', [318, 1026], [132, 1072]],
  ['palm', 'palmMid', [368, 1070], [191, 1123]],
  ['palm', 'palmBase', [404, 1340], [212, 1437]],
  ['base', 'baseEdge', [722, 1334], [555, 1424]],
  ['base', 'baseRight', [703, 1280], [513, 1406]],
] as const;

function project(b: Built, frame: typeof plates[number][1]): Float32Array {
  const [cx, cy, k, distance, elevation, pitch, yaw, roll] = frame;
  const sin = (x: number): number => Math.sin(x * Math.PI / 180);
  const cos = (x: number): number => Math.cos(x * Math.PI / 180);
  const p = b.mesh.position;
  const uv = new Float32Array(p.length / 3 * 2);
  for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
    const x = (p[i] ?? 0) * 1000, y = (p[i + 1] ?? 0) * 1000, z = (p[i + 2] ?? 0) * 1000 - 42;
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

for (const near of [false, true]) describe(near ? 'Diadoumenos close view' : 'Diadoumenos distant view', () => {
  let b: Built;
  beforeAll(() => { b = diadoumenos(near); });

  it('preserves catalogue dimensions and the outward faces of every closed solid', () => {
    const g = geometry(b);
    expect(b.total).toBeLessThanOrEqual(near ? 195_000 : 15_800);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-.502, 0, -.297], max: [.502, 1.854, .278] }, .007)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
  });

  it('keeps the restorations and the carved support joined to the marble', () => {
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
      ['body', ['head', 'fist', 'palm', 'struts', 'base']],
      ['palm', ['dates', 'struts', 'base']], ['head', ['fillet', 'hair']], ['fist', ['struts']],
    ] as const) {
      const tree = pieces.get(body)?.tree;
      for (const name of others) {
        const g = pieces.get(name)?.mesh;
        expect(g && tree?.intersectsGeometry(g, matrix), body + ' touches ' + name).toBe(true);
      }
    }
    // DT11982 shows the oval fracture in front of the folded hand. Check
    // the left edge as well as the centre, where the hand can hide the chip.
    for (const x of [.257, .261, .265]) {
      const ray = new Ray(new Vector3(x, 1.645, .34), new Vector3(0, 0, -1));
      const at = (name: string): number => pieces.get(name)?.tree.raycastFirst(ray)?.point.z ?? NaN;
      expect(at('fist') - at('body')).toBeGreaterThan(.006);
    }
    // The turned foot touches the bed at the ball as well as the tips.
    // Further back, the narrow web meets both heel and slab.
    for (const [x, z, heel] of [[.15, -.133, false], [.041, -.184, true]] as const) {
      const ray = new Ray(new Vector3(x, -.04, z), new Vector3(0, 1, 0));
      const hits = (name: string): number[] =>
        (pieces.get(name)?.tree.raycast(ray, DoubleSide) ?? []).map(h => h.point.y).sort((a, b) => a - b);
      const sole = hits('body')[0] ?? NaN, bed = hits('base').at(-1) ?? NaN;
      if (heel) {
        const web = hits('struts');
        expect(web[0]).toBeLessThan(bed);
        expect(web.at(-1)).toBeGreaterThan(sole);
        expect(sole - bed).toBeGreaterThan(.044);
      } else expect(sole).toBeLessThan(bed);
    }
    const marble = b.triangles['marble'] ?? 0, plaster = b.triangles['plaster'] ?? 0;
    expect(plaster).toBeGreaterThan(b.total * .128);
    expect(marble + plaster).toBe(b.total);
  });

  it('plants one foot, lifts the opposite heel and rests the turned-out toes on the slab', () => {
    let heel = Infinity, raisedToes = Infinity, toes = Infinity;
    const p = b.mesh.position;
    for (const [first, last] of b.partRanges['body'] ?? []) {
      for (let i = 3 * first; i < last * 3; i += 3) {
        const x = p[i] ?? 0, y = p[i + 1] ?? 0, z = p[i + 2] ?? 0;
        if (z < -.2) heel = Math.min(heel, y);
        if (x > .17 && z < -.07) raisedToes = Math.min(raisedToes, y);
        if (x < -.09 && z > .221) toes = Math.min(toes, y);
      }
    }
    expect(heel).toBeGreaterThan(.085);
    expect(heel).toBeLessThan(.129);
    expect(raisedToes).toBeLessThan(.035);
    expect(toes).toBeLessThan(.009);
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
      const limit = label === 'crown' || label === 'fingerL' ? 12 : near ? 7 : 13;
      expect(Math.sqrt(squared), label).toBeLessThan(limit);
    }
  });
});
