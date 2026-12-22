/** Fifth Avenue seen from the entrance. Dimensions from surroundings.md [V1–4],
 * façade cues from exterior-images.md #33 and #34. A distant environment beyond the
 * site's east edge. No geometry in this layer can be picked, walked on or cut.
 *
 * The first row simplifies the city's frontages, floors and roof heights. The narrower
 * houses extending down E 82nd and window patterns are illustrative.
 * Combine the lit faces, cornices, returns and windows in one draw with baked colour. */
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, MathUtils, Mesh, MeshBasicMaterial } from 'three';
import { seededRandom } from '../model/lib/organic.js';
import { CROSS_STREETS_X, CROSS_STREET_HALF_WIDTH, EAST_LINE_Z, STREET_PROFILE, roadY, walkEastY } from '../model/site/ground.js';
import { plantedTrees, streetTrees } from './avenue-trees.js';

type Point = readonly [number, number, number];
type Row = readonly [address: number, x0: number, x1: number, back: number, roofY: number, floors: number, tint: number];
const row: readonly Row[] = [
  [980, -225.8, -209.9, 95.5, 77.1, 25, 0xb9afa2],
  [985, -209.9, -185.7, 72.3, 68.7, 25, 0xaea29a],
  [988, -185.7, -170.1, 77.2, 48.5, 13, 0xb29a83],
  [990, -152, -144.1, 80.1, 49.4, 14, 0xada08b],
  [991, -144.1, -136, 80.3, 21.1, 5, 0xb39f88],
  [993, -136, -112.7, 80.5, 72.8, 17, 0x998472],
  [995, -112.7, -89.1, 86.6, 52.4, 17, 0x938477],
  [998, -71.8, -39.9, 88.7, 49.7, 12, 0xbeb3a1],
  [1001, -39.9, -17.5, 71.3, 71.9, 23, 0xac856f],
  [1009, -17.5, -8.5, 80.8, 27.4, 7, 0xc0ad92],
  [1010, 9.8, 40.5, 95.3, 51, 14, 0xbdaa91],
  [1014, 40.5, 48.3, 88, 24.7, 6, 0xc2b097],
  [1016, 48.3, 71.3, 102.4, 52.3, 15, 0xc5baa5],
  [1020, 89.3, 108.2, 77, 51.3, 14, 0xc2b19c],
  [1025, 108.2, 121.3, 97, 38.6, 13, 0x988374],
  [1026, 121.3, 132.2, 80.4, 29.1, 6, 0xb8a593],
  [1027, 132.2, 144.1, 78.9, 29.1, 6, 0xcebaa1],
  [1028, 144.1, 152.4, 78.9, 26.1, 6, 0xaa9884],
  [1030, 170.3, 189, 84.7, 51.5, 13, 0xb2a18b],
  [1033, 189, 195.6, 84.9, 22.4, 5, 0xbfaa94],
  [1035, 195.6, 233.3, 96.8, 52.5, 15, 0xb4a591],
];

const edge = EAST_LINE_Z;
export function avenueGeometry(): BufferGeometry {
  const positions: number[] = [], colours: number[] = [], indices: number[] = [];
  const random = seededRandom(1010);
  function face(a: Point, b: Point, c: Point, d: Point, colour: Color, bottom = 1): void {
    const first = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    for (const scale of [bottom, bottom, 1, 1]) colours.push(scale * colour.r, scale * colour.g, scale * colour.b);
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  // A return along a side street uses the same floor heights as its avenue front.
  function elevation(x: number, z: number, side: number, span: number, base: number, roof: number, floors: number, tint: Color, copper: boolean, modern: boolean): void {
    const wall = tint.clone().multiplyScalar(side === 0 ? 1 : side > 0 ? .66 : .49);
    const point = (u: number, v: number, relief: number): Point =>
      side === 0 ? [x + u, v, z - relief] : [x + side * relief, v, z + u];
    function panel(l: number, r: number, low: number, high: number, out: number, shade: Color, bottom = 1): void {
      face(point(l, low, out), point(r, low, out), point(r, high, out), point(l, high, out), shade, bottom);
    }
    panel(0, span, base - 2, roof, 0, wall, .57);
    const bayCount = Math.max(3, Math.round(span / (modern ? 2.36 : 3.32)));
    const pitch = span / bayCount;
    const storey = (roof - base) / floors;
    const sill = wall.clone().multiplyScalar(1.13);
    const dark = wall.clone().multiplyScalar(.22);
    for (let i = 0; i < floors; i++) {
      const y = base + i * storey;
      if (i < 3 && !modern) {
        for (let j = 0; j < 6; j++) panel(0, span, y + j * storey / 6, y + j * storey / 6 + .056, .025, dark);
      }
      if (copper && i === floors - 1) panel(0, span, y, roof, .032, new Color(0x637c76), .67);
      if (i === 3 || i === floors - 2 || i === floors - 1) {
        panel(0, span, y - .26, y + .03, .044, dark);
        panel(0, span, y, y + .17, .13, sill);
      }
      for (let j = 0; j < bayCount; j++) {
        const centre = pitch * (j + .5);
        const door = i === 0 && j === Math.floor(bayCount / 2) && side === 0;
        const half = pitch * (door || modern ? .371 : .213);
        const l = centre - half, r = centre + half;
        const low = y + (door ? 0 : .23 * storey), high = y + .817 * storey;
        const glass = new Color(0x414346).lerp(new Color(0x95a5ab), random() ** 2 * (.47 + .41 * i / floors));
        panel(l - .063, r + .063, low - .06, high + .095, .062, dark);
        panel(l + .056, r - .046, low + .051, high - .13, .076, glass, .4);
        if (random() < .29 && !door) {
          const h = (.21 + random() * .58) * (high - low);
          panel(l + .062, r - .065, high - h, high - .16, .085, wall.clone().multiplyScalar(.26 + .45 * random()));
        }
        panel(l, r, low + .45 * (high - low), low + .45 * (high - low) + .068, .095, wall);
        const trim = modern ? dark : wall.clone().multiplyScalar(.7);
        panel(centre - .04, centre + .04, low, high, .105, trim);
        if (!door) {
          if (!modern && i < 3) {
            panel(l - .2, r + .2, high, high + .22, .14, sill, .58);
            for (const jamb of [l - .1, r + .1]) panel(jamb - .072, jamb + .072, low, high, .09, sill, .63);
          }
          panel(l - .13, r + .13, low - .18, low, .065, wall.clone().multiplyScalar(.42));
          panel(l - .13, r + .13, low - .11, low + .04, .123, sill, .55);
        } else {
          panel(l - .38, r + .38, high - .24, high + .11, .24, new Color(0x37493f));
          face(point(l - .38, high, .1), point(r + .38, high, .1), point(r + .38, high, 1.25), point(l - .38, high, 1.25), dark);
          panel(l - .38, r + .38, high - .17, high, 1.25, new Color(0x41544b));
        }
      }
    }
    panel(0, span, roof - .51, roof - .28, .1, dark);
    panel(0, span, roof - .29, roof, .23, sill);
  }

  for (const [id, a, b, back, top, n, paint] of row) {
    const colour = new Color(paint);
    const z = id === 980 ? 58.4 : id === 985 ? 55.5 : edge + 1.75 + random() * .5;
    const y = walkEastY((a + b) / 2, edge);
    const copper = id === 1014 || id === 1027 || id === 1009;
    const modern = id === 1001 || id <= 985;
    elevation(a, z, 0, b - a, y, top, n, colour, copper, modern);
    face([a, top, z], [b, top, z], [b, top, back], [a, top, back], new Color(0x877e75));
    for (const sign of [-1, 1]) {
      const x = sign < 0 ? a : b;
      if (Math.abs(x) <= 10 || x === -71.8 || x === 71.3) elevation(x, z, sign, back - z, y, top, n, colour, copper, modern);
      else face([x, y - 2, z], [x, y - 2, back], [x, top, back], [x, top, z], colour.clone().multiplyScalar(.48), .54);
    }
    face([a, y - 2, back], [b, y - 2, back], [b, top, back], [a, top, back], colour.clone().multiplyScalar(.51), .6);
  }
  // The tree-lined slot between 1009 and 1010 recedes along the entrance axis.
  for (const side of [-1, 1]) {
    let z = side < 0 ? 80.8 : 95.3;
    while (z < 223) {
      const length = 8 + random() * 10, floors = 4 + Math.floor(4 * random());
      const x = side * (9.5 + random());
      const roof = floors * 3.38;
      const tint = new Color(0x885f4d).lerp(new Color(0xc3a688), random());
      elevation(x, z, -side, length, 0, roof, floors, tint, false, false);
      const end = side * 24;
      face([x, -1, z], [end, -1, z], [end, roof, z], [x, roof, z], tint, .49);
      face([x, roof, z], [end, roof, z], [end, roof, z + length], [x, roof, z + length], new Color(0x847c74));
      z += length;
    }
  }
  // Match the measured cross slope and breakpoints at the east edge, including
  // both curb returns. Giving the whole lot a single plane covers the roadway.
  const apron = new Color(0xb3aba1), street = new Color(0x616466);
  const h = CROSS_STREET_HALF_WIDTH;
  const cuts = [-232, 234, ...STREET_PROFILE.map(([x]) => x), ...CROSS_STREETS_X.flatMap((x) => [x - h, x + h])].sort((a, b) => a - b);
  for (const [i, a] of cuts.entries()) {
    const b = cuts[i + 1];
    if (b === undefined) break;
    const road = CROSS_STREETS_X.some(x => Math.abs((a + b) / 2 - x) < h);
    const grade = road ? roadY : walkEastY;
    const u = grade(a, edge), v = grade(b, edge);
    face([a, u, edge], [b, v, edge], [b, v, 245], [a, u, 245], road ? street : apron, 1.16);
  }
  for (const c of CROSS_STREETS_X) for (const x of [c - h, c + h]) {
    const low = roadY(x, edge), high = walkEastY(x, edge);
    face([x, low, edge], [x, low, 245], [x, high, 245], [x, high, edge], apron, .21);
  }
  const iron = new Color(0x49463d);
  for (const [x, z] of plantedTrees()) {
    const a = x - .61, b = x + .61, l = z - .61, r = z + .61;
    const u = walkEastY(a, edge) + .013, v = walkEastY(b, edge) + .013;
    face([a, u, l], [b, v, l], [b, v, r], [a, u, r], iron, .63);
  }
  // A distant, increasingly hazy continuation keeps the slot between 1009 and
  // 1010 open to the east. Beyond the first block only the silhouette is legible.
  const mist = new Color(0xbac4d0);
  for (let z = 245; z < 1245; z += 50) {
    const end = z + 50;
    const amount = .23 + .71 * ((z - 245) / 1000);
    face([-10, 0, z], [10, 0, z], [10, 0, end], [-10, 0, end], street.clone().lerp(mist, amount));
    for (const x of [-10, 10]) {
      const high = 13 + random() * 24;
      const tint = new Color(0x807771).lerp(mist, amount);
      face([x, 0, z], [x, 0, end], [x, high, end], [x, high, z], tint, .58);
      face([x, 0, z], [x * 2, 0, z], [x * 2, high, z], [x, high, z], tint, .65);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** The street is a view out of the museum, steps and plaza. Retreat before reaching
 * the lot line or rising to a site overview, so orbit cameras never enter a hollow
 * building or look through it at the Met. */
export function avenueCoverage(y: number, z: number, cut: boolean): number {
  return cut ? 0 : (1 - MathUtils.smoothstep(z, edge - 4, edge)) * (1 - MathUtils.smoothstep(y, 32, 72));
}

export class Avenue extends Group {
  private readonly coverage = { value: 1 };

  constructor() {
    super();
    this.name = 'fifth-avenue-environment';
    const solids = new Mesh(avenueGeometry(), new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }));
    // The same screen samples fall through trees, walls and ground. Avoid sorting
    // partly transparent surfaces or drawing the backs of buildings through their fronts.
    for (const mesh of [solids, streetTrees()]) {
      mesh.material.onBeforeCompile = (shader) => {
        shader.uniforms['avenueCoverage'] = this.coverage;
        shader.fragmentShader = 'uniform float avenueCoverage;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', `
          #include <alphatest_fragment>
          if (avenueCoverage < 1. && fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= avenueCoverage) discard;
        `);
      };
      this.add(mesh);
    }
  }

  update(eye: { y: number, z: number }, cut: boolean): void {
    this.coverage.value = avenueCoverage(eye.y, eye.z, cut);
    this.visible = this.coverage.value > 0;
  }
}
