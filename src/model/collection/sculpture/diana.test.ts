/** Diana, 28.101. Contacts and hand measurements of the five
 * photographs in docs/research/diana.md. */
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { partVolumes } from '../../lib/facing.js';
import { diana } from './diana.js';
import type { Built } from './out.js';

const plates = [
  ['DP170795', [355.844, 1084.794, 0.383779, 7862.657, 13.978, 5.528, 0.066, 0.092]],
  ['Henderson', [406.928, 1106.037, 0.475331, 6154.53, -6.197, -10.887, -31.312, 3.881]],
  ['Metropoliten1', [365.03, 1251.826, 0.495545, 4936.277, -10.952, -16.953, 47.335, 1.319]],
  ['May 2024', [424.463, 963.336, 0.373917, 5480.822, -5.109, -16.982, 151.682, 0.603]],
  ['February 2016', [439.985, 1322.865, 0.653077, 4415.927, -12.055, -26.254, -46.572, 0.256]],
] as const;

// Visible or inferred reference points. Omit a view with no reliable reading.
const marks = [
  ['bow', 'tip', [532, 78], [656, 20], [507, 55], [293, 72], [619, 59]],
  ['eyes', 'eye', [535, 92], [660, 34], [510, 70], [290, 83], [622, 74]],
  ['bow', 'horn', [598, 758], [712, 727], [517, 737], [199, 629], [759, 855]],
  ['eyes', 'ring', [598, 744], [714, 714], [518, 720], [201, 616], [758, 836]],
  ['bow', 'shoulder', [684, 377], [780, 361], [633, 272], [156, 278], [761, 440]],
  ['bow', 'stave', [686, 391], [781, 373], [634, 283], [154, 296], [769, 452]],
  ['bow', 'base', [690, 442], [783, 432], [636, 339], [148, 334], [778, 517]],
  ['arrow', 'arrow', [761, 387], [847, 390], [701, 243], [88, 275], [830, 489]],
  ['arrow', 'notch', [720, 389], [817, 382], [668, 261], [121, 286], [802, 470]],
  ['arrow', 'nock', [329, 406], [474, 288], [308, 453], [431, 363], [478, 286]],
  ['archer', 'palmL', [685, 412], [781, 394], [632, 311], [154, 307], [770, 479]],
  ['archer', 'indexL', [690, 400], [787, 383], [634, 289], [148, 297], [781, 468]],
  ['archer', 'littleL', [696, 420], [790, 403], [648, 314], [144, 315], [777, 493]],
  ['archer', 'wristL', [659, 419], [757, 401], [612, 342], [178, 322], [743, 488]],
  ['archer', 'elbowL', [537, 445], [656, 402], [511, 421], [275, 358], [664, 468]],
  ['archer', 'shoulderL', [442, 446], [562, 382], [425, 474], [361, 372], [566, 432]],
  ['archer', 'palmR', [312, 405], [453, 277], [300, 458], [439, 365], [466, 275]],
  ['archer', 'wristR', [285, 410], [418, 275], [281, 472], [465, 378], [430, 265]],
  ['archer', 'elbowR', [211, 469], [335, 320], [236, 568], [520, 431], [337, 307]],
  ['archer', 'elbowTip', [189, 469], [313, 319], [222, 581], [538, 432], [309, 298]],
  ['archer', 'shoulderR', [319, 455], [441, 348], [321, 516], [442, 403], [432, 358]],
  ['knot', 'bun', [355, 333], [482, 225], null, [425, 300], [471, 235]],
  ['waves', 'crest', [429, 325], [555, 235], [410, 348], [367, 283], [552, 261]],
  ['face', 'eyeR', [419, 357], [546, 271], [398, 376], null, null],
  ['face', 'eyeL', null, null, [421, 378], [375, 312], null],
  ['face', 'earR', [381, 364], [506, 269], [357, 397], null, [510, 281]],
  ['face', 'earL', null, null, null, [407, 318], null],
  ['face', 'nose', [430, 375], [554, 289], [410, 389], [361, 324], [548, 317]],
  ['face', 'lip', [421, 384], [547, 297], [402, 405], [366, 332], [544, 325]],
  ['face', 'chin', [417, 400], [541, 311], [396, 432], [370, 346], [538, 342]],
  ['archer', 'navel', [389, 604], [535, 517], [343, 634], null, [557, 575]],
  ['archer', 'kneeL', [381, 810], [460, 783], [378, 927], [402, 690], [489, 867]],
  ['archer', 'kneeR', [269, 792], [354, 729], [295, 925], [489, 687], [353, 812]],
  ['archer', 'ankleL', [346, 976], [396, 978], [371, 1104], [440, 851], [412, 1143]],
  ['archer', 'heelL', [324, 980], [365, 983], null, [467, 865], [365, 1156]],
  ['archer', 'toeL', [355, 1045], [432, 1050], [351, 1192], [410, 919], [470, 1246]],
  ['archer', 'smallL', [371, 1041], null, [385, 1192], [424, 916], null],
  ['archer', 'ankleR', [188, 908], [183, 885], [295, 1105], [604, 812], [145, 1013]],
  ['archer', 'heelR', null, [164, 878], [310, 1116], [620, 807], [114, 1010]],
  ['archer', 'toeR', [171, 984], [160, 977], [286, 1191], [616, 885], [124, 1136]],
  ['archer', 'smallR', [150, 964], [140, 951], [266, 1173], [634, 868], [92, 1097]],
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

for (const near of [false, true]) describe(near ? 'Diana close view' : 'Diana distant view', () => {
  let b: Built;
  beforeAll(() => { b = diana(near); });

  it('preserves the height, full span and the outward faces of every closed solid', () => {
    const g = geometry(b);
    expect(b.total).toBeLessThanOrEqual(near ? 171_000 : 13_600);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-.5535, 0, -.252], max: [1.014, 2.584, .2115] }, .002)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
  });

  it('keeps the grip, vanes, eyes, hair and supporting globe in contact', () => {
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
      ['archer', ['face', 'hemisphere', 'arrow', 'bow']],
      ['face', ['waves', 'knot']], ['bow', ['eyes', 'arrow']], ['arrow', ['vanes']],
    ] as const) {
      const tree = pieces.get(body)?.tree;
      for (const name of others) {
        const g = pieces.get(name)?.mesh;
        expect(g && tree?.intersectsGeometry(g, matrix), body + ' touches ' + name).toBe(true);
      }
    }
    expect(b.triangles['gilt']).toBe(b.total);
  });

  it('leaves a clear hole inside the rolled lip at each end of the bow', () => {
    const tree = new MeshBVH(geometry(b), { indirect: true });
    for (const [x, y, z] of [[.4443, 2.548, .063], [.6094, .923, .189]] as const) {
      const ray = new Ray(new Vector3(x, y, z - .04), new Vector3(0, 0, 1));
      expect(tree.raycastFirst(ray, undefined, 0, .08)).toBeNull();
      ray.origin.x += .008;
      expect(tree.raycastFirst(ray, undefined, 0, .08)).toBeTruthy();
    }
  });

  it('balances on the toes of the left foot over a cut hemisphere', () => {
    const p = b.mesh.position;
    let right = Infinity, left = Infinity, contact = 0, rim = 0;
    for (const [first, last] of b.partRanges['archer'] ?? []) {
      for (let i = 3 * first; i < last * 3; i += 3) {
        const x = p[i] ?? 0, y = p[i + 1] ?? 0, z = p[i + 2] ?? 0;
        if (x < -.3) right = Math.min(right, y);
        else left = Math.min(left, y);
        if (x * x + y * y + z * z < .122 ** 2) contact++;
      }
    }
    for (const [first, last] of b.partRanges['hemisphere'] ?? []) {
      for (let i = 3 * first; i < last * 3; i += 3) {
        if (p[i + 1] !== 0) continue;
        const r = Math.hypot(p[i] ?? 0, p[i + 2] ?? 0);
        if (r < .01) continue;
        expect(r).toBeCloseTo(.1213, 5);
        rim++;
      }
    }
    expect(rim).toBeGreaterThan(30);
    expect(contact).toBeGreaterThan(4);
    expect(left).toBeGreaterThan(.106);
    expect(left).toBeLessThan(.121);
    expect(right).toBeGreaterThan(.219);
    expect(right).toBeLessThan(.257);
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
      const small = name === 'eyes' || name === 'bow' || name === 'face' || name === 'waves';
      expect(Math.sqrt(squared), label).toBeLessThan(small ? 5 : near ? 8 : 10);
    }
  });
});
