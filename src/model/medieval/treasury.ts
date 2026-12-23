/**
 * Gallery 306, the Medieval Treasury, and the end of gallery 307 (docs/research/interior-images.md #185): terracotta-rose paint on the building's plain
 * partitions, 4 mm thick so that what hangs on them keeps its place; a white ceiling with a lower soffit along the walls; and along one wall a joinery front
 * in the same colour with two rows of old stained-glass lights lit from behind. The glass's figures are drawn as patches of colour in their leads. Which wall
 * the joinery stands on, and gallery 307's plain end wall with closed doors where the map has the way on to the American Wing, are choices.
 */
import type { P3, Pen } from './pen.js';
import { CASE_CREAM, casing, COVE, DARK_WOOD, field, ROSE, square, strip, wallAt, WHITE } from './fabric.js';
import { tomb } from './entombment.js';
import type { FACES } from './fabric.js';
import { FLOOR, stuff } from './tones.js';

const HIGH = 6.35;
const SKIM = 0.004;
/** The joinery front: from and to along the wall, how far it stands out, its lights' width, pitch and rows over the floor. */
const JOINERY = { from: 15.6, to: 22.4, z: -104.25, out: 0.1, wide: 0.46, pitch: 0.68, rows: [[1.12, 3.12], [3.3, 4.12]] } as const;
/** The room's outline as the partitions stand, in order round it: a stretch's fixed coordinate, the way it faces, from and to. */
const WALLS: readonly (readonly [at: number, faces: keyof typeof FACES, from: number, to: number])[] = [
  [-97.7, 'west', 14.6, 22.75], [-104.25, 'east', 14.6, 22.75], [-96.5, 'west', 22.95, 29.9], [-96.5, 'west', 30.3, 37.25], [-105.4, 'east', 22.95, 29.9], [-105.4, 'east', 30.3, 37.25],
  [22.95, 'north', -105.4, -104.45], [22.95, 'north', -97.5, -96.5], [29.9, 'south', -105.4, -104.25], [29.9, 'south', -97.65, -96.5], [30.3, 'north', -105.4, -104.25], [30.3, 'north', -97.65, -96.5],
  [-104.25, 'east', 29.9, 30.3], [-97.65, 'west', 29.9, 30.3], [22.75, 'north', -104.45, -104.25], [22.75, 'north', -97.7, -97.5], [-104.45, 'east', 22.75, 22.95], [-97.5, 'west', 22.75, 22.95],
];

/** In the frame of a wall that faces so, x along it runs with or against the world's. */
const along = (faces: keyof typeof FACES, from: number, to: number): readonly [number, number] => (faces === 'east' || faces === 'south' ? [from, to] : [-to, -from]);

function coat(pen: Pen, at: number, faces: keyof typeof FACES, from: number, to: number): void {
  const [a, b] = along(faces, from, to);
  const fixedX = faces === 'north' || faces === 'south';
  pen.at(wallAt(fixedX ? at : 0, fixedX ? 0 : at, faces)).use(ROSE);
  // Its own thickness past each end, so that two coats meet round a corner.
  field(pen, a - SKIM, 0, b + SKIM, HIGH, SKIM);
  strip(pen, a - SKIM, 0, b + SKIM, 0.14, SKIM, SKIM + 0.012, 'xXyz');
}

/** One light: a figure under a canopy, or for the short upper row a head and shoulders, in patches of pot-metal colour. */
function light(pen: Pen, x: number, y0: number, y1: number, k: number): void {
  const glass = (colour: string) => stuff(colour, 0.25, 'pane');
  const [RUBY, BLUE, GOLD, PALE, GREEN, FLESH] = ['#8c0b0c', '#102e86', '#cf8f1c', '#c2b68e', '#14542f', '#c08f60'];
  const robes = [[RUBY, BLUE], [PALE, RUBY], [BLUE, RUBY], [GOLD, BLUE], [RUBY, GREEN], [PALE, BLUE], [BLUE, GREEN], [GOLD, RUBY], [RUBY, BLUE]] as const;
  const [robe, ground] = robes[(k * 4 + (y1 - y0 < 1 ? 3 : 0)) % robes.length] ?? robes[0];
  const [w, h] = [JOINERY.wide / 2, y1 - y0];
  const z = 0.012;
  const patch = (points: readonly (readonly [number, number])[], colour: string | undefined, lift = 0): void => { pen.use(glass(colour ?? '#f1ead2')); pen.face(points.map(([u, v]): P3 => [x + u * w, y0 + v * h, z + lift])); };
  patch([[-1, 0], [1, 0], [1, 1], [-1, 1]], ground);
  if (h > 1) {
    patch([[-0.86, 0.02], [0.86, 0.02], [0.86, 0.1], [-0.86, 0.1]], PALE, 0.002);
    patch([[-0.62, 0.1], [0.62, 0.1], [0.5, 0.5], [0.36, 0.67], [-0.36, 0.67], [-0.5, 0.5]], robe, 0.002);
    patch([[-0.2, 0.12], [0.34, 0.12], [0.22, 0.6], [-0.05, 0.6]], robe === PALE ? GOLD : PALE, 0.004);
    patch([[-0.62, 0.1], [-0.2, 0.12], [-0.05, 0.46], [-0.5, 0.5]], robe === RUBY ? BLUE : RUBY, 0.005);
    patch([[-0.36, 0.72], [0, 0.655], [0.36, 0.72], [0.36, 0.8], [0, 0.845], [-0.36, 0.8]], GOLD, 0.004);
    patch([[-0.17, 0.7], [0.17, 0.7], [0.19, 0.78], [0, 0.81], [-0.19, 0.78]], FLESH, 0.006);
    patch([[-0.92, 0.86], [0.92, 0.86], [0.55, 0.93], [0, 0.99], [-0.55, 0.93]], PALE, 0.002);
  } else {
    patch([[-0.7, 0.05], [0.7, 0.05], [0.5, 0.42], [-0.5, 0.42]], robe, 0.002);
    patch([[-0.42, 0.45], [0.42, 0.45], [0.5, 0.68], [0, 0.88], [-0.5, 0.68]], GOLD, 0.004);
    patch([[-0.2, 0.42], [0.2, 0.42], [0.22, 0.64], [0, 0.72], [-0.22, 0.64]], FLESH, 0.006);
  }
}

/** The joinery front with its lights let in. */
function joinery(pen: Pen): void {
  const { from, to, out, wide, pitch, rows } = JOINERY;
  pen.at(wallAt(0, JOINERY.z, 'east')).use(ROSE);
  const count = Math.floor((to - from) / pitch) - 1;
  const first = (from + to) / 2 - ((count - 1) * pitch) / 2;
  const places = Array.from({ length: count }, (_, k) => first + k * pitch);
  const holes = places.flatMap((x) => rows.map(([a, b]) => [[x - wide / 2, a], [x - wide / 2, b], [x + wide / 2, b], [x + wide / 2, a]] as const));
  field(pen, from, 0, to, HIGH - 0.6, out, [], holes);
  pen.box(from, 0, 0, from, HIGH - 0.6, out, 'XyYzZ');
  strip(pen, from - 0.02, HIGH - 0.6, to + 0.02, HIGH - 0.5, 0, out + 0.05, 'z');
  for (const x of [from, to] as const) pen.face(x === from ? [[x, 0, 0], [x, 0, out], [x, HIGH - 0.6, out], [x, HIGH - 0.6, 0]] : [[x, 0, out], [x, 0, 0], [x, HIGH - 0.6, 0], [x, HIGH - 0.6, out]]);
  // Upright joints between the boards, and a rail under the lights.
  const joint = stuff('#7a5341', 0.9, 'plaster');
  pen.use(joint);
  for (let k = 0; k <= count; k += 1) { const x = first + (k - 0.5) * pitch; pen.face([[x - 0.005, 0.14, out + 0.002], [x + 0.005, 0.14, out + 0.002], [x + 0.005, HIGH - 0.6, out + 0.002], [x - 0.005, HIGH - 0.6, out + 0.002]]); }
  pen.use(ROSE);
  strip(pen, from, 0.98, to, 1.03, out, out + 0.05);
  const iron = stuff('#1c1c1c', 0.5, 'plaster');
  places.forEach((x, k) => {
    rows.forEach(([a, b]) => {
      light(pen, x, a, b, k);
      const [x0, x1] = [x - wide / 2, x + wide / 2];
      pen.use(ROSE);
      pen.face([[x0, a, out], [x0, a, 0.01], [x0, b, 0.01], [x0, b, out]]);
      pen.face([[x1, a, 0.01], [x1, a, out], [x1, b, out], [x1, b, 0.01]]);
      pen.face([[x0, a, out], [x1, a, out], [x1, a, 0.01], [x0, a, 0.01]]);
      pen.face([[x0, b, 0.01], [x1, b, 0.01], [x1, b, out], [x0, b, out]]);
      pen.use(iron);
      for (let bar = a + 0.5; bar < b - 0.2; bar += 0.5) pen.box(x0, bar - 0.008, 0.03, x1, bar + 0.008, 0.045, 'xXz');
    });
  });
}

/** The ends of gallery 306: the 1880 wall's brick between the doors from the hall, and the wall over the door on into gallery 307. */
function ends(pen: Pen): void {
  pen.at(wallAt(14.5, 0, 'north')).use(ROSE);
  const [z0, z1] = [97.3, 104.65];
  field(pen, z0, 0, z1, HIGH, 0.1, [square(97.74, 98.95, 0, 3.4), square(102, 104.21, 0, 3.4)]);
  pen.use(DARK_WOOD);
  casing(pen, 97.74, 98.95, 3.4, 0.12, 0.1, 0.04, 0);
  casing(pen, 102, 104.21, 3.4, 0.12, 0.1, 0.04, 0);
  pen.use(ROSE);
  strip(pen, 99.07, 0, 101.88, 0.14, 0.1, 0.115);
  // The end wall toward gallery 307, with a head over the door, on both faces.
  for (const [x, faces] of [[37.25, 'south'], [37.65, 'north']] as const) {
    const [a, b] = along(faces, -105.4, -96.5);
    const [d0, d1] = along(faces, -101.85, -100.1);
    pen.at(wallAt(x, 0, faces)).use(faces === 'south' ? ROSE : CASE_CREAM);
    field(pen, a, 0, b, HIGH, SKIM, [square(d0, d1, 0, 2.9)]);
    pen.use(DARK_WOOD);
    casing(pen, d0, d1, 2.9, 0.13, SKIM, 0.04, -0.2);
  }
}

/** Gallery 307's far wall: plaster before the brick and its windows, and closed doors where the way on is. */
function farWall(pen: Pen): void {
  pen.at(wallAt(48.36, 0, 'south')).use(CASE_CREAM);
  field(pen, -105.35, 0, -96.6, HIGH, 0);
  const [a, b] = [-102.17, -99.84];
  pen.use(DARK_WOOD);
  casing(pen, a, b, 2.75, 0.16, 0, 0.06);
  strip(pen, a, 0, b, 2.75, 0, 0.02);
  const mid = (a + b) / 2;
  for (const [x0, x1] of [[a + 0.1, mid - 0.08], [mid + 0.08, b - 0.1]] as const) for (const [y0, y1] of [[0.2, 1.0], [1.14, 2.6]] as const) strip(pen, x0, y0, x1, y1, 0.02, 0.035);
  pen.use(stuff('#b08d4a', 0.3, 'plaster')).box(mid - 0.05, 1.05, 0.02, mid - 0.03, 1.25, 0.08, 'z');
}

function ceilings(pen: Pen): void {
  pen.at(null).use(WHITE);
  const y = FLOOR + HIGH;
  pen.face([[14.6, y, -105.4], [37.25, y, -105.4], [37.25, y, -96.5], [14.6, y, -96.5]]);
  pen.face([[37.65, y, -105.4], [48.36, y, -105.4], [48.36, y, -96.6], [37.65, y, -96.6]]);
  // The soffit along gallery 306's long walls, half a metre lower.
  for (const [z0, z1] of [[-105.4, -103.4], [-98.6, -96.5]] as const) pen.box(14.6, y - 0.5, z0, 37.25, y, z1, 'xXY');
  pen.run([[37.65, -103.8], [48.36, -103.8]], y, COVE);
  pen.run([[48.36, -98.15], [37.65, -98.15]], y, COVE);
}

/** The fabric of galleries 306 and 307. */
export function treasury(pen: Pen): void {
  tomb(pen);
  for (const wall of WALLS) coat(pen, ...wall);
  joinery(pen);
  ends(pen);
  farWall(pen);
  ceilings(pen);
  pen.at(null);
}
