/** George Grey Barnard, 96.11. Contacts and hand measurements of the four
 * photographs in docs/research/barnard.md. */
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { partVolumes } from '../../lib/facing.js';
import { barnard } from './barnard.js';
import type { Built } from './out.js';

const plates = [
  ['DT216452', [474.877, 960.332, .298845, 5819.96, 13.485, 3.958, -.004, -.361]],
  ['11260', [400.213, 926.702, .23083, 11804.395, 4.523, -1.782, 4.288, -.873]],
  ['11261', [454.5, 1149.738, .324144, 9759.37, 3.739, .379, -26.986, 1.808]],
  ['Postdlf', [263.939, 590.18, .207601, 4695.05, 15.388, 2.992, -28.704, .381]],
] as const;

// The same points in every view, before fitting the sculpture to the installation.
const marks = [
  ['highHead', 'crown', [424, 178], [356, 337], [444, 313], [243, 44]],
  ['highHead', 'chin', [398, 286], [335, 416], [415, 418], [229, 114]],
  ['highHead', 'nose', [383, 253], [325, 392], [413, 384], [224, 93]],
  ['highHead', 'ear', [448, 242], [377, 384], [476, 382], [262, 86]],
  ['standing', 'elpoint', [349, 477], [299, 552], [351, 609], [186, 245]],
  ['standing', 'knuckles', [447, 553], [373, 613], [480, 702], [277, 305]],
  ['standing', 'indexR', [505, 530], [415, 594], [534, 684], [312, 291]],
  ['standing', 'middleR', [499, 547], [410, 607], [538, 701], [312, 302]],
  ['standing', 'ringR', [486, 559], [401, 616], [527, 711], [304, 310]],
  ['standing', 'littleR', [466, 564], [386, 619], [509, 716], [293, 314]],
  ['standing', 'elbowL', [589, 425], [495, 523], [544, 590], [317, 227]],
  ['standing', 'thumbL', [668, 568], [548, 624], [634, 743], [367, 321]],
  ['standing', 'indexL', [658, 608], [544, 656], [620, 782], [357, 346]],
  ['standing', 'middleL', [627, 593], [516, 644], [589, 766], [345, 335]],
  ['standing', 'ringL', [617, 573], [510, 628], [582, 745], [334, 326]],
  ['standing', 'littleL', [612, 560], [508, 618], [572, 729], [328, 313]],
  ['standing', 'kneeR', [397, 688], [342, 704], [369, 849], [201, 402]],
  ['standing', 'ankleL', [588, 717], [477, 730], [634, 882], [372, 420]],
  ['toe', 'toeL', [543, 783], [436, 775], [620, 936], [371, 464]],
  ['bat', 'bat', [639, 744], [508, 743], [696, 897], [417, 435]],
  ['lowHead', 'lowCrown', [708, 609], [584, 657], [653, 788], [381, 346]],
  ['lowHead', 'lowEar', [725, 662], [594, 696], [691, 841], [397, 385]],
  ['lowHead', 'lowNose', [656, 672], [543, 703], [613, 842], [352, 378]],
  ['recumbent', 'lowPointL', [626, 808], [501, 788], [694, 965], [416, 478]],
  ['recumbent', 'lowIndex', [467, 727], [385, 738], [513, 882], [299, 425]],
  ['recumbent', 'lowLittle', [452, 741], [374, 745], [492, 896], [286, 433]],
  ['recumbent', 'lowElbowR', [805, 870], [657, 851], [753, 1043], [438, 503]],
  ['recumbent', 'lowHeelL', [145, 938], [150, 885], [220, 1090], [99, 603]],
  ['recumbent', 'lowBigL', [65, 876], [93, 844], [156, 1020], [47, 563]],
  ['recumbent', 'lowToeL', [63, 909], [94, 869], [161, 1052], [46, 593]],
  ['recumbent', 'lowToeR', [204, 877], [194, 855], [160, 1055], [75, 548]],
  ['stone', 'baseFL', [210, 990], [195, 932], [253, 1161], [149, 632]],
  ['stone', 'baseFM', [562, 1006], [454, 931], [545, 1161], [389, 613]],
  ['stone', 'baseFR', [842, 966], [687, 928], [790, 1151], [458, 571]],
] as const;

function project(b: Built, frame: typeof plates[number][1]): Float32Array {
  const [cx, cy, k, distance, elevation, pitch, yaw, roll] = frame;
  const sin = (x: number): number => Math.sin(x * Math.PI / 180);
  const cos = (x: number): number => Math.cos(x * Math.PI / 180);
  const p = b.mesh.position;
  const uv = new Float32Array(p.length / 3 * 2);
  for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
    const x = (p[i] ?? 0) * 1000, y = (p[i + 1] ?? 0) * 1000, z = (p[i + 2] ?? 0) * 1000;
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

for (const near of [false, true]) describe(near ? 'Barnard close view' : 'Barnard distant view', () => {
  let b: Built;
  beforeAll(() => { b = barnard(near); });

  it('preserves catalogue dimensions and the outward faces of every closed solid', () => {
    const g = geometry(b);
    expect(b.total).toBeLessThanOrEqual(near ? 205_000 : 21_000);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-1.2955, 0, -.6095], max: [1.2955, 2.565, .6095] }, .015)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
  });

  it('joins the two figures, both heads and the bat to the supported group', () => {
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
      ['standing', ['recumbent', 'stone', 'highHead', 'bat', 'toe']],
      ['recumbent', ['stone', 'lowHead', 'bat', 'toe']],
    ] as const) {
      const tree = pieces.get(body)?.tree;
      for (const name of others) {
        const g = pieces.get(name)?.mesh;
        expect(g && tree?.intersectsGeometry(g, matrix), body + ' touches ' + name).toBe(true);
      }
    }
    // The lower foot projects past the left end of the rough base.
    const slab = b.parts['stone'], lower = b.parts['recumbent'];
    if (!slab || !lower) throw new Error('Missing base or recumbent man');
    expect(slab.min[0] - lower.min[0]).toBeGreaterThan(.4);
    expect(lower.min[1]).toBeGreaterThan(.09);
  });

  for (const [n, [plate, frame]] of plates.entries()) it('matches the gesture in ' + plate, () => {
    const uv = project(b, frame);
    for (const [name, label, ...coords] of marks) {
      const point = coords[n];
      if (!point) throw new Error('Missing point in ' + plate);
      let squared = Infinity;
      for (const [first, last] of b.partRanges[name] ?? []) {
        for (let k = first * 2; k < last * 2; k += 2) {
          const u = (uv[k] ?? 0) - point[0], v = (uv[k + 1] ?? 0) - point[1];
          squared = Math.min(squared, u * u + v * v);
        }
      }
      expect(Math.sqrt(squared), label).toBeLessThan(name === 'stone' ? 12 : near ? 5 : 8);
    }
  });
});
