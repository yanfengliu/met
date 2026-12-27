/** American Wing Café under the west balconies. The map fixes the strip and the columns.
 * The chairs and tables follow interior-images.md #222. The seating plan and coffee bar are estimates. */
import { CylinderGeometry, Matrix4 } from 'three';
import type { InstanceColour, Kit, Vec3 } from '../../build/types.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { areaMaterials } from './materials.js';
import { CAFE_EAST_ROW_Z, CAFE_WEST_ROW_Z, COLUMN_XS, COURT } from './plan.js';
import { at, boxMatrix, memo, merge, prismY, prismZ, UNIT_BOX } from './shapes.js';

const steel: InstanceColour = [.46, .49, .49];
const dark: InstanceColour = [.064, .071, .068];
const cream: InstanceColour = [.99, .96, .84];
const sage: InstanceColour = [.46, .59, .29];
const oak: InstanceColour = [.55, .32, .16];

// Two moulded shells on a splayed frame, facing +Z. Leave the back open above the seat.
const shells = merge('rn-cafe-shells', () => [
  [prismY([[-.19, -.2], [.19, -.2], [.22, -.17], [.22, .17], [.184, .21], [-.184, .21], [-.22, .17], [-.22, -.17]], .414, .45), new Matrix4()],
  [prismZ([[-.184, .56], [.184, .56], [.214, .59], [.228, .782], [.206, .817], [.12, .832], [-.12, .832],
    [-.206, .817], [-.228, .782], [-.214, .59]], -.207, -.175, .16, .42), new Matrix4()],
]);
const frame = merge('rn-cafe-frame', () => [-1, 1].flatMap((side) => {
  const x = side * .175;
  const leg = [[side * .197, 0], [side * .219, 0], [x + side * .011, .425], [x - side * .011, .425]] as const;
  return [
    [prismZ(leg, .174, .196, .07), new Matrix4()] as const,
    [prismZ(leg, -.221, -.199, -.07), new Matrix4()] as const,
    [UNIT_BOX, boxMatrix([x - .013, .39, -.205], [x + .013, .416, .165])] as const,
    [prismZ([[x - .011, .404], [x + .011, .404], [x + .011, .71], [x - .011, .71]], -.222, -.2, .16, .42), new Matrix4()] as const,
  ];
}));

// Tint the existing neutral finish per part. Tables and bar share two opaque batches.
const round = memo('rn-cafe-round', () => new CylinderGeometry(.5, .5, 1, 8));
function fittings(kit: Kit, origin: Matrix4) {
  return {
    box: (colour: InstanceColour, lo: Vec3, hi: Vec3): void => {
      kit.add(UNIT_BOX, areaMaterials.whiteSteel, origin.clone().multiply(boxMatrix(lo, hi)), colour);
    },
    drum: (colour: InstanceColour, x: number, z: number, diameter: number, bottom: number, top: number): void => {
      const r = diameter / 2;
      kit.add(round, areaMaterials.whiteSteel, origin.clone().multiply(boxMatrix([x - r, bottom, z - r], [x + r, top, z + r])), colour);
    },
  };
}

function table(kit: Kit, x: number, z: number, group: number, four: boolean): void {
  const origin = at(x, MAIN_FLOOR_Y, z);
  const { box, drum } = fittings(kit, origin);
  box(steel, [-.216, 0, -.216], [.216, .024, .216]);
  drum(steel, 0, 0, .078, .024, .702);
  box(dark, [-.367, .702, -.367], [.367, .718, .367]);
  box(cream, [-.38, .718, -.38], [.38, .75, .38]);
  // Slight changes of angle and pull leave the centre aisle straight through.
  for (const i of four ? [0, 1, 2, 3] : group % 3 === 0 ? [1, 3] : [0, 2]) {
    const pull = Math.sin(group * 11 + i * 2);
    const chair = origin.clone().multiply(at(0, 0, 0, i * Math.PI / 2)).multiply(at(0, 0, -.61 - .046 * pull, .112 * pull));
    kit.add(frame, areaMaterials.whiteSteel, chair, steel);
    kit.add(shells, areaMaterials.whiteSteel, chair, sage);
  }
}

const cocoa: InstanceColour = [.108, .027, .014];
const sponge: InstanceColour = [.81, .38, .083];
const custard: InstanceColour = [.99, .79, .38];
const raspberry: InstanceColour = [.81, .016, .042];
const blueberry: InstanceColour = [.058, .057, .138];

/** One serving in millimetres from the top of its saucer. The menu names baked goods
 * (interior-images.md #222). The recipes, garnishes and dimensions are estimates. */
function pastry(kit: Kit, plate: Matrix4, i: number, upper: boolean): void {
  const twist = Math.sin(8 * i + (upper ? 2 : 0));
  const turn = plate.clone().multiply(at(0, 0, 0, .21 * twist, .001));
  const { box, drum } = fittings(kit, turn);
  const layer = (colour: InstanceColour, x: number, z: number, bottom: number, top: number): void => {
    box(colour, [-x, bottom, -z], [x, top, z]);
  };
  const drizzle = (colour: InstanceColour, y: number, z: number, reach: number): void => {
    const icing = turn.clone().multiply(at(0, y, z, -.5 + .09 * twist));
    fittings(kit, icing).box(colour, [-reach, 0, -2], [reach, 3, 2]);
  };
  // Round fruit tipped into the filling, with the long axis and size varied by hand.
  const berry = (colour: InstanceColour, x: number, y: number, z: number, r: number): void => {
    const tilt = new Matrix4().makeRotationZ(1.35 + .19 * twist);
    const fruit = turn.clone().multiply(at(x, y + .69 * r, z, -.21 * twist + .08 * Math.sin(z))).multiply(tilt);
    kit.add(round, areaMaterials.whiteSteel, fruit.multiply(boxMatrix([-r, -.48 * r, -r], [r, .48 * r, r])), colour);
  };
  if (upper && (i < 3 || i > 5)) {
    // Two trays of tartlets. The raised shell shows below the custard.
    const red = i < 3;
    drum(sponge, 0, 0, 118, 0, 16);
    drum([.62, .22, .039], 0, 0, 136, 16, 27);
    drum(custard, 0, 0, 117, 27, 34);
    berry(red ? raspberry : blueberry, -13, 34, -14, red ? 16 : 12);
    berry(red ? raspberry : blueberry, 11, 34, 9 + 4 * twist, red ? 14 : 13);
    berry(red ? blueberry : raspberry, -19, 34, 19, red ? 11 : 17);
    const leaf = turn.clone().multiply(at(8, 41, -20, -.64 + .41 * twist)).multiply(new Matrix4().makeRotationX(.56));
    fittings(kit, leaf).box([.134, .391, .039], [-6, -1, -15], [6, 1, 15]);
  } else if (upper) {
    // Chocolate sponge, two thin cream seams, ganache and a wafer standing on edge.
    layer(cocoa, 42, 57, 0, 16);
    layer(cream, 41, 56, 16, 21);
    layer(cocoa, 42, 57, 21, 37);
    layer(cream, 41, 56, 37, 43);
    layer(cocoa, 42, 57, 43, 56);
    layer([.051, .013, .008], 43, 58, 56, 63);
    berry(raspberry, 6, 63, 7 + 4 * twist, 14);
    drizzle(cream, 63, 36, 28);
    const wafer = turn.clone().multiply(at(-7, 63, -19, .41 + .22 * twist)).multiply(new Matrix4().makeRotationX(-.42 + .22 * twist));
    fittings(kit, wafer).box(cocoa, [-2, -9, -12], [2, 26, 12]);
  } else if (i < 5) {
    // Éclairs with a stripe of cream, dark glaze and three short lines of icing.
    const oval = (colour: InstanceColour, x: number, z: number, bottom: number, top: number): void => {
      kit.add(round, areaMaterials.whiteSteel, turn.clone().multiply(boxMatrix([-x, bottom, -z], [x, top, z])), colour);
    };
    oval(sponge, 33, 72, 0, 17);
    oval(cream, 31, 69, 17, 26);
    oval(sponge, 35, 74, 26, 42);
    oval(cocoa, 32, 72, 42, 49);
    for (const z of [-23, 0, 23]) drizzle(cream, 49, z, 26);
  } else {
    // Crisp pastry with raspberry jam, custard and cream.
    layer(sponge, 42, 58, 0, 9);
    layer(custard, 41, 56, 9, 21);
    layer(sponge, 42, 58, 21, 29);
    layer(raspberry, 41, 57, 29, 35);
    layer(cream, 41, 56, 35, 47);
    layer(sponge, 42, 58, 47, 56);
    layer(cream, 41, 56, 56, 60);
    berry(raspberry, 2, 60, -7 + 5 * twist, 14);
    for (const z of [25, 36]) drizzle(cocoa, 60, z, 31);
  }
}

/** The stack's bottom cup, kraft sleeve, nested rims and open mouth. All sizes in millimetres. */
function paperCups(kit: Kit, base: Matrix4, count: number): void {
  const { drum } = fittings(kit, base);
  const first = 111, pitch = 14, last = first + (count - 2) * pitch, top = last + 24;
  drum(cream, 0, 0, 67, 0, 22);
  drum(oak, 0, 0, 79, 22, 84);
  drum(cream, 0, 0, 85, 84, last - 4);
  for (let y = first; y <= last; y += pitch) drum(cream, 0, 0, 95, y - 4, y);
  // Darker paper inside the rim, shaded by its lip.
  drum([.59, .54, .45], 0, 0, 83, last, last + 1);
  for (let i = 0; i < 8; i++) {
    const wall = base.clone().multiply(at(0, top, 0, (i + .5) * Math.PI / 4));
    fittings(kit, wall).box(cream, [39, -24, -18], [43.3, 0, 18]);
  }
}

function coffeeBar(kit: Kit): void {
  const origin = at(COURT.southX, MAIN_FLOOR_Y, CAFE_WEST_ROW_Z + .32);
  const { box, drum } = fittings(kit, origin);
  // Twin counters along the blank south wall with a recessed toe kick and space to work between them.
  for (const [a, b] of [[0, .61], [1.78, 2.58]] as const) {
    box(dark, [a + .1, 0, .12], [b - .1, .114, 5.08]);
    box(oak, [a + .04, .114, .045], [b - .04, .917, 5.155]);
    box(cream, [a, .917, 0], [b, .967, 5.2]);
    for (let i = 1; i < 6; i++) {
      const z = i * 5.2 / 6;
      box(steel, [b - .04, .114, z - .007], [b - .032, .917, z + .007]);
    }
  }
  // Glazed pastry case with two tiers, open at the back.
  for (const x of [1.9, 2.46]) for (const z of [.22, 2.54]) {
    box(steel, [x - .015, .967, z - .015], [x + .015, 1.63, z + .015]);
  }
  kit.add(UNIT_BOX, areaMaterials.clearGlass, origin.clone().multiply(boxMatrix([2.455, .967, .235], [2.465, 1.63, 2.525])));
  for (const z of [.22, 2.54]) {
    kit.add(UNIT_BOX, areaMaterials.clearGlass, origin.clone().multiply(boxMatrix([1.915, .967, z - .005], [2.445, 1.63, z + .005])));
  }
  box(steel, [1.87, 1.63, .19], [2.49, 1.67, 2.57]);
  for (const [y, upper] of [[.967, false], [1.28, true]] as const) {
    box(dark, [1.9, y, .22], [2.45, y + .025, 2.54]);
    for (let i = 0; i < 9; i++) {
      const z = .4 + i * .245;
      drum(cream, 2.29, z, .18, y + .025, y + .034);
      pastry(kit, origin.clone().multiply(at(2.29, y + .034, z)), i, upper);
    }
  }
  // Coffee urns, their taps and drip trays, and stacks of cups.
  for (const z of [3.21, 3.62]) {
    box(dark, [1.94, .967, z - .17], [2.46, 1.005, z + .17]);
    drum(dark, 2.14, z, .234, 1.005, 1.18);
    drum(steel, 2.14, z, .31, 1.18, 1.565);
    drum(dark, 2.14, z, .328, 1.565, 1.606);
    box(dark, [2.27, 1.21, z - .022], [2.37, 1.255, z + .022]);
    drum(dark, 2.348, z, .032, 1.165, 1.21);
  }
  for (const [z, count] of [[3.98, 6], [4.12, 9], [4.26, 4]] as const) {
    paperCups(kit, origin.clone().multiply(at(2.29, .967, z, 0, .001)), count);
  }
  // Back bar espresso machine with twin hoppers and a shelf for crockery.
  box(dark, [.08, .967, 1.67], [.58, 1.018, 2.63]);
  box(steel, [.08, 1.018, 1.69], [.285, 1.39, 2.61]);
  box(steel, [.065, 1.26, 1.67], [.55, 1.425, 2.63]);
  for (const z of [1.92, 2.38]) {
    drum(dark, .29, z, .235, 1.425, 1.65);
    drum(dark, .405, z, .125, 1.21, 1.26);
  }
  for (const z of [3.09, 4.85]) box(steel, [.02, .967, z], [.235, 1.52, z + .026]);
  box(oak, [0, 1.52, 3.04], [.29, 1.555, 4.93]);
  for (let i = 0; i < 8; i++) {
    const mug = origin.clone().multiply(at(.158, 1.555, 3.22 + i * .216, -.69 + .08 * Math.cos(i * 3), .001));
    const china = fittings(kit, mug);
    china.drum(cream, 0, 0, 87, 0, 96);
    for (const y of [20, 69]) china.box(cream, [-7, y, 39], [7, y + 9, 69]);
    china.box(cream, [-7, 29, 59], [7, 69, 69]);
  }
}

export function americanCafe(kit: Kit): void {
  coffeeBar(kit);
  // Two tables per bay in each row, with one larger party per bay.
  COLUMN_XS.forEach((x, i) => {
    const next = COLUMN_XS[i + 1];
    if (next === undefined) return;
    for (let j = 0; j < 4; j++) {
      const centre = x + (j % 2 === 0 ? .25 : .75) * (next - x);
      const z = j < 2 ? CAFE_WEST_ROW_Z + 1.7 : CAFE_EAST_ROW_Z - 2;
      table(kit, centre, z, 4 * i + j, i % 4 === j);
    }
  });
}
