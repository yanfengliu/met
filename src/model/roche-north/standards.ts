/** The two five-light bronze standards on the bank approach in Engelhard Court.
 * See docs/research/standards.md for the original installation and camera study. */
import { Matrix4, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { carvingMaterial } from '../collection/sculpture/far.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { MeshBuilder } from '../lib/index.js';
import { seenAt } from '../lib/shown.js';
import { areaMaterials } from './materials.js';
import { COURT_AXIS_Z } from './plan.js';
import { memo } from './shapes.js';
import { band, circle, patina, radial, repeat, scroll, TAU, turned } from './standards-cast.js';
import { lanterns } from './standards-lantern.js';

export const CENTRES = [
  [81.15, COURT_AXIS_Z - 5.5],
  [81.15, COURT_AXIS_Z + 5.5],
] as const;

const bronze = carvingMaterial('rn-hunt-bronze');
const incandescent = new MeshStandardMaterial({
  name: 'rn-hunt-filament', color: 0x5a1e08, emissive: 0xff5c17, emissiveIntensity: 1.4,
});
incandescent.userData['castShadow'] = false;

function pedestal(b: MeshBuilder): void {
  // Octagonal foot, rolled lip and recessed reveal. Carry the eight corners up
  // the flaring bell, letting them die away as it rounds into the frieze.
  const octagon = [
    [443, 0], [443, 22], [437, 31], [437, 196], [432, 210], [410, 219],
    [408, 225], [417, 233], [417, 244], [405, 256], [375, 257],
  ] as const;
  // Midpoints on each flat let the oxide streaks cross the plinth.
  band(b, octagon.map(([r, y]) => circle(16, (a, i) =>
    radial(a, i % 2 === 0 ? r * Math.cos(TAU / 16) : r, y))), true, true);
  const bell = [
    [395, 250, 28], [383, 275, 26], [348, 299, 24], [315, 345, 20],
    [290, 402, 14], [276, 504, 10], [273, 635, 5], [286, 729, 1], [295, 752, 0],
  ] as const;
  band(b, bell.map(([r, y, depth]) =>
    circle(32, a => radial(a, r - depth * (.5 + .5 * Math.cos(8 * a)), y))), true);
  turned(b, 20, [
    [0, 712], [279, 712], [296, 729], [307, 741], [311, 753], [300, 760],
    [306, 773], [304, 835], [314, 843], [320, 908], [333, 922], [348, 924],
    [349, 940], [335, 945], [325, 968], [310, 980], [230, 985],
    [205, 998], [173, 1028], [167, 1042], [186, 1053], [185, 1067],
    [161, 1075], [148, 1100], [130, 1118], [0, 1118],
  ]);

  // Raised shell cartouches. A rolled pair of ears springs from the crown,
  // with a teardrop below it and a separate leaf dropping at each arris.
  repeat(b, 8, one => {
    const boss = new MeshBuilder();
    const floret = [[49, 265], [54, 304], [34, 320], [15, 314]] as const;
    band(boss, floret.map(([r, y]) => circle(12, a => radial(a, r * (1 + .19 * Math.cos(6 * a)), y))), true);
    one.append(boss, new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 666, 0));
    scroll(one, 4, [[0, 542, 271, 4], [0, 568, 276, 17], [0, 601, 279, 12], [0, 629, 284, 23, 14]]);
    for (const s of [-1, 1]) {
      scroll(one, 4, [
        [22 * s, 607, 286, 8], [61 * s, 650, 278, 12], [75 * s, 686, 279, 16],
        [63 * s, 716, 284, 13], [37 * s, 709, 297, 9], [43 * s, 692, 310, 8],
      ]);
    }
    scroll(one, 4, [
      [96, 593, 252, 3], [107, 646, 256, 11], [105, 704, 274, 15], [112, 756, 274, 8],
    ]);
  });
  repeat(b, 24, one => {
    scroll(one, 5, [
      [0, 757, 296, 5, 7], [0, 785, 308, 24, 16], [0, 813, 307, 27, 20], [0, 843, 300, 11],
    ]);
    scroll(one, 3, [
      [27, 842, 311, 6], [25, 873, 317, 17, 11], [0, 914, 315, 19, 13],
    ]);
  });
}

function shaft(b: MeshBuilder): void {
  turned(b, 16, [
    [0, 1092], [147, 1092], [144, 1140], [107, 1160], [93, 1240], [89, 1340],
    [125, 1372], [182, 1387], [186, 1401], [176, 1414], [137, 1427],
    [114, 1443], [102, 1462], [107, 1515], [0, 1515],
  ]);
  // Open scrolls between the upper and lower rolls of the capital.
  repeat(b, 4, pair => {
    const one = new MeshBuilder();
    scroll(one, 5, [
      [-48, 1121, 125, 12, 23], [-33, 1165, 147, 29, 37], [13, 1196, 178, 23, 32],
      [36, 1214, 186, 21, 30], [49, 1232, 192, 19, 26], [54, 1251, 191, 18, 24],
      [53, 1270, 189, 17, 22], [45, 1290, 185, 17, 24], [31, 1305, 181, 17, 26],
      [10, 1314, 179, 18, 26], [-12, 1316, 179, 18, 25], [-29, 1310, 179, 17, 25],
      [-41, 1298, 180, 17, 25], [-47, 1281, 182, 16, 23], [-44, 1264, 186, 15, 22],
      [-33, 1253, 192, 14, 20], [-20, 1249, 198, 14, 19], [-4, 1261, 206, 12, 18],
      [-7, 1278, 210, 8, 12],
    ]);
    scroll(one, 4, [
      [30, 1089, 140, 5], [39, 1127, 169, 20, 20], [26, 1157, 182, 15], [8, 1172, 174, 5],
    ]);
    const scrolls = one.build();
    for (const sign of [-1, 1]) {
      const twin = new Matrix4().makeRotationY(sign * TAU / 16)
        .multiply(new Matrix4().makeScale(sign, 1, 1));
      pair.append(scrolls, twin);
    }
    scroll(pair, 5, [
      [0, 1099, 130, 5], [0, 1144, 165, 21, 20], [0, 1196, 195, 32, 15],
      [0, 1243, 213, 20, 16], [0, 1278, 212, 4],
    ]);
  });
  const stem = [
    [115, 1480, 0], [126, 1553, 6], [105, 1675, 11], [96, 1748, 13],
    [89, 1887, 14], [79, 2375, 11], [83, 2489, 3], [89, 2510, 0],
  ] as const;
  band(b, stem.map(([r, y, recess]) =>
    circle(48, a => radial(a, r - recess * (.5 + .5 * Math.cos(12 * a)), y))), true);
  repeat(b, 12, one => {
    scroll(one, 5, [
      [0, 1472, 105, 5], [0, 1492, 130, 21, 17], [0, 1520, 142, 35, 24],
      [0, 1563, 129, 32, 20], [0, 1625, 111, 23, 13], [0, 1728, 95, 3, 7],
    ]);
  });
}

function arms(b: MeshBuilder): void {
  turned(b, 16, [
    [0, 2475], [91, 2475], [102, 2486], [106, 2511], [131, 2520], [137, 2547],
    [131, 2567], [93, 2574], [79, 2604], [76, 2668], [157, 2687], [180, 2739],
    [186, 2817], [166, 2877], [108, 2898], [97, 2920], [83, 3003],
    [53, 3050], [43, 3121], [32, 3312], [37, 3375], [38, 3411], [0, 3411],
  ]);
  // Each arm runs out diagonally, flattens into a broad band, then turns up
  // into the neck below the reflector. Scrolls beneath the arm end in a bud.
  repeat(b, 4, one => {
    scroll(one, 6, [
      [107, 2784, 0, 78, 91], [228, 2802, 0, 66, 70], [352, 2824, 0, 50, 59],
      [520, 2820, 0, 43, 52], [605, 2824, 0, 43, 51], [653, 2848, 0, 43, 47],
      [675, 2887, 0, 43, 46], [680, 2934, 0, 44, 45], [680, 2995, 0, 38, 38],
    ]);
    scroll(one, 5, [
      [98, 2690, 0, 16, 28], [198, 2693, 0, 23, 44], [282, 2712, 0, 27, 40],
      [338, 2750, 0, 23, 34], [384, 2763, 0, 19, 31], [425, 2758, 0, 17, 30],
      [439, 2732, 0, 14, 22], [422, 2710, 0, 17, 19], [400, 2719, 0, 11, 18],
    ]);
    const collar = new MeshBuilder();
    turned(collar, 8, [[0, 2928], [51, 2928], [55, 2945], [53, 2976], [0, 2976]]);
    one.append(collar, new Matrix4().makeTranslation(680, 0, 0));
    for (const side of [-1, 1]) {
      scroll(one, 4, [
        [106, 2994, 49 * side, 13], [129, 2918, 56 * side, 23], [203, 2864, 78 * side, 19],
        [276, 2857, 71 * side, 20], [332, 2882, 60 * side, 18], [357, 2920, 45 * side, 7],
      ]);
    }
  }, TAU / 8);
  // Round shields on the four principal faces of the knuckle.
  repeat(b, 4, one => {
    const face = new MeshBuilder();
    turned(face, 12, [
      [0, 151], [106, 151], [106, 178], [91, 190], [80, 186],
      [71, 192], [46, 218], [0, 230],
    ]);
    one.append(face, new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 2787, 0));
  });
}

function build(): readonly BufferGeometry[] {
  const metal = new MeshBuilder(), glass = new MeshBuilder(), light = new MeshBuilder();
  pedestal(metal);
  shaft(metal);
  arms(metal);
  lanterns(metal, glass, light);
  const bronzePart = metal.build().scale(.001, .001, .001);
  patina(bronzePart);
  // A visitor walks up to the foot and under the arms, and looks across at the lanterns from the court's balconies.
  return [seenAt(bronzePart, { eyes: 1.6, out: 0.25 }, { eyes: 6.5, out: 4 }), glass.build().scale(.001, .001, .001), light.build().scale(.001, .001, .001)];
}

export function courtStandards(kit: Kit): void {
  const parts = memo('rn-hunt-standards', build);
  for (const [x, z] of CENTRES) {
    const at = new Matrix4().makeTranslation(x, MAIN_FLOOR_Y, z);
    for (const [index, geometry] of parts.entries()) {
      kit.add(geometry, index === 0 ? bronze : index === 1 ? areaMaterials.clearGlass : incandescent, at);
    }
  }
}
