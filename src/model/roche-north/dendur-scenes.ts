/**
 * The scenes on the Temple of Dendur and its gate, drawn once into one picture of heights (./dendur-atlas.ts says where each face lies in it, ./dendur-figures.ts how the
 * carving is cut). Every figure, name and rule of the south wall's front half and of the two antae stands where P4 and DT563 show it, flattened by their solved
 * cameras; the rear half, the gate's piers and the columns follow the same photographs more freely. See docs/research/dendur.md, The scenes.
 */
import { SHEETS, SIDE, type SheetName } from './dendur-atlas.js';
import { Carver, cartouche, cups, figure, lotus, reeds, rules, serpent, text, vessel, winged, type Pose } from './dendur-figures.js';

/** Metres in one unit of a figure on each register: 1.22 m to the brow below, 1.0 m above and on the antae 0.66 m, on the gate 0.6 m. */
const LOWER = 0.0122;
const UPPER = 0.0102;
const ANTA = 0.0066;
const PIER = 0.0058;

type Stand = readonly [a: number, turn: 1 | -1, pose: Pose];
const king = (crown: Pose['crown'], hands: Pose['hands'] = 'offer'): Pose => ({ who: 'king', crown, hands });
const god = (crown: Pose['crown'], who: Pose['who'] = 'god'): Pose => ({ who, crown, hands: 'sceptre' });
const throned = (crown: Pose['crown'], who: Pose['who'] = 'god'): Pose => ({ who, crown, hands: 'sceptre', seated: true });

function stand(b: Carver, y: number, unit: number, figures: readonly Stand[]): void {
  for (const [a, turn, pose] of figures) b.at(a, y, unit, turn, () => { figure(b, pose); });
}

/** The long wall below its fourth joint, `v` from −4.3 to 0: reeds and offering bearers, lotus, a scene of two gods and the king, and the side door's frame. */
function lower(b: Carver): void {
  // The front half: from the corner to the door.
  b.uprights([-0.19, -0.215], 0.05, 2.31, 0.008, 0.6);
  for (const [from, to] of [[-2.92, -2.64], [-2.33, -1.97], [-1.68, -1.33], [-0.98, -0.66], [-0.36, -0.22]] as const) reeds(b, from, to, 0.045, 0.46);
  stand(b, 0.04, 0.0041, [[-2.48, -1, king('cap', 'adore')], [-1.8, -1, king('cap', 'adore')], [-1.12, -1, king('cap', 'adore')], [-0.5, -1, king('cap', 'adore')]]);
  for (const [from, to] of [[-2.94, -2.68], [-2.34, -2.05], [-1.66, -1.36], [-1.02, -0.72], [-0.38, -0.22]] as const) lotus(b, from, to, 0.49, 0.145);
  for (const [k, a] of [-2.6, -2.51, -1.96, -1.87, -1.78, -1.28, -1.19, -1.1, -0.64, -0.55, -0.46].entries()) text(b, a, 0.63, 0.49, k, 0.06, false);
  rules(b, -2.92, -0.215, [0.65, 0.68, 0.71, 0.745]);
  stand(b, 0.752, LOWER, [[-2.5, 1, { who: 'goddess', crown: 'horns', hands: 'sceptre' }], [-1.78, 1, god('plumes')], [-0.6, -1, king('double')]]);
  vessel(b, -1.3, 0.752, 0.5, false);
  vessel(b, -1.13, 0.752, 0.6, true);
  vessel(b, -0.965, 0.752, 0.5, false);
  for (const [a, top, foot, seed] of [[-2.33, 2.29, 1.95, 1], [-2.24, 2.29, 1.95, 4], [-2.1, 2.29, 1.98, 7], [-1.52, 2.29, 1.97, 2], [-1.33, 2.29, 1.97, 9], [-1.27, 1.76, 1.36, 5], [-1.13, 1.8, 1.5, 3], [-0.38, 1.78, 1.32, 6], [-2.32, 1.22, 0.9, 8], [-1.48, 1.22, 0.82, 10]] as const) text(b, a, top, foot, seed);
  cartouche(b, -1.015, 1.965, 3, 0.1, 0.32);
  cartouche(b, -0.875, 1.965, 6, 0.1, 0.32);
  doorFrame(b, -3.13, -2.87, 1);
  // The door's lintel: two winged disks between rules.
  rules(b, -4.08, -2.96, [1.885, 2.085, 2.115, 2.3]);
  winged(b, -3.53, 1.985, 0.52, 0.19, 0.062);
  winged(b, -3.53, 2.205, 0.52, 0.17, 0.05);
  // West of the door.
  doorFrame(b, -3.93, -4.17, -1);
}

/** The side door's jamb: a serpent, two rules and a post of lotus cups. */
function doorFrame(b: Carver, snake: number, post: number, turn: 1 | -1): void {
  serpent(b, snake, 0.1, 1.36, 0.07, turn);
  serpent(b, snake, 1.42, 1.84, 0.085, turn);
  const [p, q] = [post - turn * 0.095, post + turn * 0.075];
  b.uprights([p, p + 0.03 * turn], 0.05, 2.3, 0.009, 0.6);
  b.uprights([q], 0.78, 2.3, 0.009, 0.6);
  cups(b, post, 0.98, 2.3, 0.105);
  reeds(b, post - 0.045, post + 0.045, 0.77, 0.96, 0.022);
}

/** The long wall's upper register, `v` from −4.86 to 0: kings before enthroned gods, over a small frieze of names. */
function upper(b: Carver): void {
  rules(b, -4.86, -0.2, [2.385, 2.42, 2.45, 2.485, 4.235], 0.0085);
  b.uprights([-0.29, -0.315], 2.5, 4.23, 0.008, 0.6);
  for (let k = 0; k < 10; k++) text(b, -0.4 - k * 0.47, 2.372, 2.315, k, 0.055, false);
  for (let k = 0; k < 9; k++) b.cut(`M${String(-0.62 - k * 0.47)} 2.343a.024 .024 0 1 0 .048 0a.024 .024 0 1 0 -.048 0M${String(-0.52 - k * 0.47)} 2.32V2.37H${String(-0.45 - k * 0.47)}V2.32`, 0.007, 0.7);
  for (const [k, right] of [-1.04, -3.43].entries()) {
    // Two gods sit one behind the other on a low platform; the king stands before them, as at the wall's front.
    const wide = k % 2 === 0 ? 1.64 : 0.8;
    b.body(`M${String(right - wide)} 2.505V2.715H${String(right)}V2.505Z`, 0.8);
    stand(b, 2.72, UPPER * 0.99, k % 2 === 0 ? [[right - 0.58, 1, throned(k === 0 ? 'double' : 'plumes', k === 0 ? 'god' : 'falcon')], [right - 1.42, 1, throned('horns', 'goddess')]] : [[right - 0.52, 1, throned('white')]]);
    stand(b, 2.505, UPPER * 0.97, [[right + 0.42, -1, king(k % 2 === 0 ? 'white' : 'plumes')]]);
    cartouche(b, right + 0.0, 3.9, k * 3, 0.09, 0.28);
    cartouche(b, right + 0.13, 3.9, k * 3 + 1, 0.09, 0.28);
    for (const [a, top, foot] of [[-0.13, 3.27, 3.0], [-0.13, 4.2, 3.9], [-0.27, 4.2, 3.86], [0.66, 3.3, 3.0], [-0.95, 4.2, 3.9], [0.27, 4.2, 3.95]] as const) if (a > -0.9 || k % 2 === 0) text(b, right + a, top, foot, k * 5 + Math.round(a * 10) + 20);
  }
  text(b, -1.15, 3.27, 3.05, 4);
}

/** One anta from its outer corner in: reeds, lotus, king and goddess, king and enthroned god, a band of names, and again king and god under the architrave. */
function anta(b: Carver): void {
  b.uprights([0.2, 1.14], 0.5, 3.84, 0.0075, 0.6);
  b.body('M.1 .03H1.16V.47H.1Z', 0.5);
  reeds(b, 0.16, 1.11, 0.11, 0.455, 0.026);
  rules(b, 0.11, 1.15, [0.045, 0.092]);
  lotus(b, 0.17, 1.13, 0.495, 0.135, 0.095);
  rules(b, 0.17, 1.14, [0.645, 0.668, 0.692, 0.716]);
  stand(b, 0.72, ANTA, [[0.38, 1, king('plumes')], [1.02, -1, { who: 'goddess', crown: 'horns', hands: 'sceptre' }]]);
  rules(b, 0.21, 1.13, [1.72, 1.74, 1.775, 1.795], 0.007);
  text(b, 0.3, 1.3, 0.98, 3, 0.05, false);
  for (const [a, seed] of [[0.78, 2], [0.88, 5]] as const) text(b, a, 1.69, 1.49, seed, 0.055);
  cartouche(b, 0.51, 1.5, 4, 0.075, 0.15, true);
  cartouche(b, 0.63, 1.5, 7, 0.075, 0.15, true);
  text(b, 0.88, 0.96, 0.77, 9, 0.05);
  text(b, 0.68, 0.94, 0.8, 1, 0.05, false);
  // King before a god on his throne, in the fifth course.
  b.body('M.68 1.845H1.13V1.89H.68Z', 0.7);
  stand(b, 1.86, 0.0064, [[0.36, 1, king('white')]]);
  stand(b, 1.89, 0.0062, [[0.94, -1, throned('double')]]);
  text(b, 0.6, 2.22, 1.95, 6, 0.06);
  // Names and a column of leaves over the raw hollows.
  for (const [a, seed] of [[0.78, 8], [0.88, 11]] as const) text(b, a, 2.77, 2.62, seed, 0.055);
  cartouche(b, 0.51, 2.64, 2, 0.07, 0.1, true);
  cartouche(b, 0.62, 2.64, 5, 0.07, 0.1, true);
  b.cut('M.97 2.45V2.73M.995 2.45V2.74M1.02 2.45V2.74M1.045 2.45V2.73M.96 2.44C.95 2.38 1.07 2.38 1.055 2.44Z', 0.0075, 0.8);
  // King and god again, over two courses.
  b.body('M.66 2.835H1.11V2.975H.66Z', 0.8);
  rules(b, 0.24, 1.12, [2.815, 2.835], 0.007);
  stand(b, 2.855, ANTA, [[0.37, 1, king('white')]]);
  stand(b, 2.975, 0.0068, [[0.92, -1, throned('double', 'falcon')]]);
  cartouche(b, 0.52, 3.6, 1, 0.078, 0.17, true);
  cartouche(b, 0.63, 3.6, 4, 0.078, 0.17, true);
  text(b, 0.755, 3.82, 3.6, 3, 0.055);
  text(b, 0.86, 3.82, 3.6, 10, 0.055);
  text(b, 0.6, 3.27, 3.04, 12, 0.055);
}

/** A pier of the gate from its jamb out: lotus stems, a plain band, then three registers of gods and the king under their names. */
function pier(b: Carver): void {
  const [a0, a1] = [0.81, 1.78];
  b.uprights([a0, a1], 0.04, 4.32, 0.0085, 0.55);
  reeds(b, a0 + 0.04, a1 - 0.04, 0.06, 0.8, 0.044);
  lotus(b, a0 + 0.02, a1 - 0.02, 0.8, 0.16, 0.108);
  rules(b, a0, a1, [1.25, 1.285, 1.33, 1.375, 1.42]);
  for (const [k, y] of [1.475, 2.43, 3.4].entries()) {
    rules(b, a0, a1, [y - 0.012], 0.008);
    stand(b, y, PIER, [[1.62, -1, king(k === 1 ? 'double' : 'white', k === 2 ? 'adore' : 'offer')], [1.24, 1, god(k === 0 ? 'plumes' : 'double', k === 1 ? 'falcon' : 'god')], [0.96, 1, { who: 'goddess', crown: k === 1 ? 'disk' : 'horns', hands: 'sceptre' }]]);
    cartouche(b, 1.43, y + 0.62, k + 2, 0.075, 0.24);
    text(b, 1.52, y + 0.88, y + 0.66, k * 4 + 1, 0.05);
    text(b, 1.1, y + 0.9, y + 0.7, k * 4 + 3, 0.05);
    text(b, 1.33, y + 0.9, y + 0.72, k * 4 + 2, 0.05);
    text(b, 0.86, y + 0.9, y + 0.72, k * 4 + 5, 0.05);
  }
}

/** A column unrolled from its front: angle across, height up. Its reeds under the head, five rings, small figures and bowls. */
function column(b: Carver): void {
  b.uprights(Array.from({ length: 40 }, (_, k) => -Math.PI + (k * Math.PI) / 20), 2.76, 2.97, 0.03, 0.8);
  rules(b, -Math.PI, Math.PI, [2.52, 2.57, 2.62, 2.67, 2.72, 2.755, 2.14, 1.79], 0.012);
  // The angle's metre is a third of a height's: figures are widened to match.
  const c = 3.3;
  for (let k = 0; k < 4; k++) {
    const a = -Math.PI + (k + 0.5) * (Math.PI / 2);
    b.cut(`M${String(a - 0.6)} 2.1C${String(a - 0.5)} 1.98 ${String(a + 0.5)} 1.98 ${String(a + 0.6)} 2.1ZM${String(a - 0.42)} 2.0C${String(a - 0.3)} 1.86 ${String(a + 0.3)} 1.86 ${String(a + 0.42)} 2.0`, 0.014, 0.8);
    b.cut(`M${String(a - 0.05 * c)} 2.16V2.46M${String(a + 0.16 * c)} 2.16C${String(a + 0.1 * c)} 2.24 ${String(a + 0.2 * c)} 2.3 ${String(a + 0.13 * c)} 2.38C${String(a + 0.1 * c)} 2.44 ${String(a + 0.17 * c)} 2.47 ${String(a + 0.19 * c)} 2.44M${String(a - 0.2 * c)} 2.16H${String(a - 0.07 * c)}V2.24H${String(a - 0.16 * c)}C${String(a - 0.2 * c)} 2.3 ${String(a - 0.13 * c)} 2.36 ${String(a - 0.15 * c)} 2.42`, 0.014, 0.8);
  }
  b.uprights(Array.from({ length: 8 }, (_, k) => -Math.PI + (k + 0.5) * (Math.PI / 4)), 0.5, 1.76, 0.03, 0.35);
}

/** Two pairs of the architrave's frieze, 0.22 m each: the sign of life beside the pillar of Osiris, standing up from a sunk ground nearly as high as the course (P4, #14). */
function signs(b: Carver): void {
  const [ground, sign] = [0.55, 0.1];
  b.sink('M0 3.885H.44V4.235H0Z', ground);
  for (const x of [0.055, 0.275]) {
    b.at(x, 3.893, 0.0118, 1, () => {
      // Life: a loop over a crossbar over a stem that widens to its foot.
      b.sink('M-1.7 0C-1.3 5 -1.2 10 -1.1 15H1.1C1.2 10 1.3 5 1.7 0ZM-4.3 14.2L-4.3 17.6L4.3 17.6L4.3 14.2L0 15Z', sign);
      b.sink('M0 17C-3.6 20.4 -3.8 28 0 28C3.8 28 3.6 20.4 0 17Z', sign);
      b.sink('M0 19.6C-1.7 21.6 -1.9 26 0 26C1.9 26 1.7 21.6 0 19.6Z', ground);
    });
    b.at(x + 0.11, 3.893, 0.0118, 1, () => {
      // The pillar: a shaft under four collars.
      b.sink('M-2.2 0C-1.6 5 -1.5 10 -1.6 28H1.6C1.5 10 1.6 5 2.2 0Z', sign);
      for (const y of [16.2, 18.8, 21.4, 24]) b.sink(`M-4.1 ${String(y)}H4.1V${String(y + 1.9)}H-4.1Z`, sign);
    });
  }
  rules(b, 0, 0.44, [4.25], 0.006);
}

/**
 * The jambs that stood against the porch's shafts, in from their broken outer edge (interior-images.md #41): a serpent winding up a plant's stem, a sunk row of lotus
 * cups between leaves, a second serpent between rules, a roll bound with ribbon, and the edge of the doorway's scenes. The roll stands out in the round.
 */
function jamb(b: Carver): void {
  b.uprights([0.05, 0.068, 0.265, 0.28, 0.312, 0.322], 0, 1.1, 0.006, 0.6);
  serpent(b, 0.084, 0.02, 1.06, 0.04, 1);
  for (let k = 0; k < 10; k++) {
    b.at(0.183, 0.005 + k * 0.11, 0.011, 1, () => {
      b.body('M-1.2 0C-1.8 3 -3.4 4.6 -3.7 8.4H3.7C3.4 4.6 1.8 3 1.2 0Z', 0.8);
      b.cut('M-3.7 7H3.7M-4.4 1C-5.8 3.6 -5.8 6.4 -4.8 9.4M4.4 1C5.8 3.6 5.8 6.4 4.8 9.4M-.8 7L-.5 1M.8 7L.5 1', 0.005, 0.55);
    });
  }
  serpent(b, 0.296, 0.08, 0.98, 0.04, -1);
  for (let k = 0; k < 6; k++) b.levels([0.1 + k * 0.19, 0.122 + k * 0.19, 0.144 + k * 0.19], 0.33, 0.392, 0.006, 0.6);
  stand(b, 0.1, 0.0032, [[0.462, -1, god('double', 'falcon')]]);
  stand(b, 0.62, 0.0032, [[0.462, -1, king('white')]]);
}

/** The gate's lintel: the king at each end before gods on their thrones; its middle is lost. */
function lintel(b: Carver): void {
  rules(b, -1.8, 1.8, [4.345, 5.045], 0.007);
  stand(b, 4.36, 0.0055, [[-1.6, 1, king('white')], [1.6, -1, king('double')]]);
  for (const [a, turn] of [[-1.14, -1], [0.7, 1], [1.12, 1], [-0.72, -1]] as const) {
    b.body(`M${String(a - 0.17)} 4.36H${String(a + 0.21)}V4.46H${String(a - 0.17)}Z`, 0.7);
    stand(b, 4.46, 0.0056, [[a, turn, throned(a > 1 ? 'plumes' : 'double')]]);
  }
  for (const [k, a] of [-1.42, -1.34, -0.93, 1.36, 0.92, 0.5].entries()) text(b, a, 5.03, 4.86, k, 0.05);
}

/** The gate's cavetto: the wings of the sun, whose disk stands out in the round. The palm ribs that show below and beside them are the shader's (./relief.ts). */
function wings(b: Carver): void {
  b.sink('M-1.86 5.36H1.86V5.372H-1.86Z', 0.5);
  winged(b, 0, 5.79, 1.7, 0.53, 0);
}

/** Draws every sheet, telling `done` as each is finished. */
export function drawSheets(c: CanvasRenderingContext2D, done?: (name: SheetName) => void): void {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const draw: Readonly<Record<SheetName, (b: Carver) => void>> = {
    lower, upper, anta, pier, column, signs, lintel, wings, jamb,
    abacus: (b) => { b.cut('M-.26 3.62H.26V3.83H-.26ZM-.04 3.64V3.75M.04 3.64V3.75M-.05 3.75H.05M0 3.75C-.05 3.78 -.04 3.83 0 3.83C.04 3.83 .05 3.78 0 3.75M-.23 3.7C-.18 3.77 -.12 3.77 -.08 3.7ZM.23 3.7C.18 3.77 .12 3.77 .08 3.7ZM-.17 3.65V3.7M.17 3.65V3.7', 0.009, 0.8); },
    disk: (b) => {
      rules(b, 2.2, 4.23, [3.902, 3.924, 4.243], 0.007);
      winged(b, 3.224, 4.107, 0.985, 0.266, 0.1);
    },
  };
  for (const name of Object.keys(SHEETS) as SheetName[]) {
    const b = new Carver(c, SHEETS[name]);
    b.open(() => { draw[name](b); });
    done?.(name);
  }
}

/**
 * The drawing as texels, a byte each, row after row from its top. It is drawn in software, as the loggia's glass is (./loggia-glass.ts): the browser's graphics process,
 * handed its thousands of paths, would do nothing else for the page meanwhile.
 */
export function reliefTexels(): Uint8Array {
  const canvas = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }) : new OffscreenCanvas(SIDE, SIDE);
  const c = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;
  if (!c) throw new Error('No drawing context for Dendur');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, SIDE, SIDE);
  drawSheets(c);
  const { data } = c.getImageData(0, 0, SIDE, SIDE);
  // Each texel becomes the mean of itself and its eight neighbours, the nearer ones counting more: the carving's edges are worn round (DT563), and a slanting one shows no
  // steps from near by.
  const across = new Uint8Array(SIDE * SIDE);
  for (let i = 0; i < across.length; i++) across[i] = ((data[4 * i - 4] ?? 255) + 2 * (data[4 * i] ?? 255) + (data[4 * i + 4] ?? 255) + 2) >> 2;
  const texels = new Uint8Array(SIDE * SIDE);
  for (let i = 0; i < texels.length; i++) texels[i] = ((across[i - SIDE] ?? 255) + 2 * (across[i] ?? 255) + (across[i + SIDE] ?? 255) + 2) >> 2;
  return texels;
}
