/**
 * The two sculpture courts, docs/research/interior-images.md #P6 and #33. Separate the figures' limbs in silhouette against the
 * colonnade, and gather the figures of Ugolino close together on one seat. The compositions follow The Met records in catalogue.ts.
 * Poses, faces and folds are estimates. Work in thousandths of a standing figure, facing +Z, then fit the whole carving, including
 * its thin integral base, to the same unit box as kinds.ts. The placement supplies the actual dimensions and the museum pedestal.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/builder.js';
import type { V3 } from '../lib/builder.js';
import { tubeInto } from '../lib/organic.js';
import type { PlaceholderEntry } from './types.js';

type Section = readonly [y: number, x: number, z: number, widthRadius: number, depthRadius: number];

/** Smooth elliptical sections. Run pleats diagonally between rows, with an uneven rhythm around the cloth. */
function carve(b: MeshBuilder, profile: readonly Section[], sides = 10, pleats = 0): void {
  const rows = profile.map(([y, x, z, rx, rz], j) => Array.from({ length: sides }, (_, i) => {
    const angle = (2 * Math.PI * i) / sides;
    const wave = pleats * angle + j * 0.58 + 1.7 * Math.sin(2 * angle);
    const r = pleats === 0 ? 1 : 1 + 0.095 * Math.cos(wave) + 0.042 * Math.sin(wave * 2 - angle);
    return new Vector3(x + rx * r * Math.sin(angle), y, z + rz * r * Math.cos(angle));
  }));
  b.grid(rows, { wrapU: true });
  // Each cap is star-shaped about its section centre, even at the fluted hem.
  for (const j of [0, rows.length - 1]) {
    const row = rows[j];
    const section = profile[j];
    if (!row || !section) continue;
    const centre = new Vector3(section[1], section[0], section[2]);
    row.forEach((point, i) => {
      const next = row[(i + 1) % sides];
      if (next) b.polygon(j === 0 ? [centre, next, point] : [centre, point, next]);
    });
  }
}

/** Rounded ends overlap at the joints. Each muscle swells and tapers along its own straight axis. */
function limb(b: MeshBuilder, start: V3, end: V3, radii: readonly number[], sides = 7): void {
  const last = new Vector3(...end);
  tubeInto(b, radii.map((_, i) => new Vector3(...start).lerp(last, i / (radii.length - 1))), radii, sides);
}

function arm(b: MeshBuilder, shoulder: V3, elbow: V3, wrist: V3, fingers: V3): void {
  limb(b, shoulder, elbow, [23, 39, 32, 31, 22]);
  limb(b, elbow, wrist, [22, 28, 22, 15]);
  const [x, y, z] = elbow;
  carve(b, [[y - 22, x, z, 9, 9], [y, x, z, 24, 24], [y + 22, x, z, 8, 8]], 6);
  limb(b, wrist, fingers, [14, 20, 17, 8], 6);
}

function leg(b: MeshBuilder, hip: V3, knee: V3, ankle: V3, footTurn: number): void {
  limb(b, hip, knee, [42, 57, 51, 38, 30], 8);
  limb(b, knee, ankle, [31, 38, 34, 22, 18, 20]);
  const [x, y, z] = knee;
  carve(b, [[y - 28, x, z, 14, 14], [y + 2, x, z, 33, 34], [y + 30, x, z, 11, 11]], 6);
  const mark = b.vertexCount;
  carve(b, [[-30, 0, 33, 31, 73], [-19, 0, 34, 32, 75], [-8, 0, 15, 28, 51], [11, 0, 0, 20, 24]], 8);
  b.transform(mark, new Matrix4().makeRotationY(footTurn).setPosition(...ankle));
}

/** Tapered jaw, lips, cheekbones, a recess under the brow and a projecting bridge of the nose. */
function head(b: MeshBuilder, turn: number, bow: number, bun: boolean): void {
  const mark = b.vertexCount;
  carve(b, [
    [-51, 0, 28, 12, 19], [-39, 0, 12, 32, 38],
    [-34, 0, 9, 34, 45], [-29, 0, 8, 37, 43], [-17, 0, 3, 42, 48],
    [-8, 0, 1, 45, 51], [2, 0, 0, 43, 46], [10, 0, 0, 45, 54],
    [47, 0, -4, 40, 47], [60, 0, -5, 23, 32],
  ], 12);
  carve(b, [[-22, 0, 50, 8, 5], [-17, 0, 55, 10, 13], [12, 0, 49, 6, 5]], 6);
  for (const s of [-1, 1]) limb(b, [s * 43, -17, -3], [s * 45, 10, -6], [4, 10, 5], 6);
  carve(b, [[-23, 0, -32, 32, 23], [20, 0, -6, 51, 61],
    [43, 0, -6, 53, 57], [63, 0, -9, 39, 43], [76, 0, -9, 9, 11]], 12, 4);
  if (bun) carve(b, [[11, 0, -69, 16, 16], [32, 0, -70, 35, 31], [52, 0, -66, 30, 24], [63, 0, -59, 15, 12]], 10, 4);
  b.transform(mark, new Matrix4().makeRotationY(turn).multiply(new Matrix4().makeRotationX(bow)).setPosition(9, 908, 9));
}

/** The hip is over the planted foot. The opposite shoulder rises as the other knee comes forward. */
function torso(b: MeshBuilder, turn: number, bow: number, bun: boolean): void {
  carve(b, [
    [464, -22, -6, 77, 57], [507, -26, -9, 100, 72],
    [598, -14, -3, 80, 56], [687, 1, -9, 99, 72],
    [728, 9, -7, 109, 77], [760, 13, -8, 119, 67],
    [796, 14, -10, 74, 48], [817, 10, -7, 39, 36], [868, 7, -5, 34, 34], [899, 6, 0, 38, 35],
  ]);
  head(b, turn, bow, bun);
}

function robe(b: MeshBuilder, long: boolean): void {
  const hem: Section[] = long
    ? [[39, 4, -17, 135, 100], [69, 6, -18, 132, 104], [144, 1, -17, 114, 92], [228, -9, -6, 102, 88], [308, -13, 8, 97, 88]]
    : [[372, -5, 5, 118, 92], [388, -7, 4, 121, 93]];
  carve(b, [...hem, [437, -15, 3, 115, 87], [507, -22, -6, 110, 82], [548, -23, -7, 102, 77], [588, -16, -4, 84, 60]], 20, 6);
  // The folded edge of the mantle runs across the chest and gathers high on one shoulder.
  for (let i = 0; i < 2; i++) {
    const y = i * 17;
    tubeInto(b, [
      new Vector3(-91, 580 + y, 3), new Vector3(-47, 598 + y, 52), new Vector3(9, 625 + y, 58),
      new Vector3(62, 690 + y, 56), new Vector3(87, 762 + y, 34), new Vector3(86, 782 + y / 2, -17),
      new Vector3(73, 735 + y, -58), new Vector3(27, 667 + y, -72), new Vector3(-72, 598 + y, -31),
    ], [11, 15, 14, 16, 19, 17, 18, 16, 11], 5);
  }
}

type Pose = 'standing' | 'draped' | 'perseus' | 'dionysos' | 'nymph' | 'bather' | 'ugolino';

function standing(b: MeshBuilder, pose: Pose): void {
  const draped = pose === 'draped' || pose === 'nymph';
  leg(b, [-69, 503, -3], [-72, 273, 18], [-78, 59, 1], -0.25);
  leg(b, [25, 498, -5], [61, 283, 45], [98, 59, -62], 0.55);
  torso(b, draped ? -0.67 : 0.54, draped ? 0.36 : 0.11, draped);
  robe(b, draped);
  if (pose === 'perseus') {
    arm(b, [-87, 761, 6], [-211, 648, 36], [-258, 520, 81], [-260, 459, 95]);
    arm(b, [117, 772, -5], [267, 789, 15], [406, 826, 47], [458, 811, 70]);
    // Suspended mask framed by locks, with the cloak dropping from the upper arm.
    const mark = b.vertexCount;
    head(b, -0.6, 0.37, false);
    b.transform(mark, new Matrix4().makeTranslation(413, -174, 55));
    carve(b, [[118, 106, -98, 45, 40], [280, 143, -92, 60, 49], [510, 132, -66, 57, 51],
      [676, 187, -42, 58, 50], [776, 190, -8, 46, 45], [805, 187, 3, 27, 33]], 24, 6);
  } else if (pose === 'dionysos') {
    arm(b, [-87, 753, 8], [-142, 600, 35], [-109, 490, 90], [-72, 446, 92]);
    arm(b, [108, 768, -8], [205, 679, 54], [177, 635, 147], [158, 604, 172]);
  } else if (draped) {
    arm(b, [-87, 755, 2], [-132, 613, 64], [-6, 676, 93], [52, 715, 84]);
    arm(b, [112, 771, -9], [150, 631, 51], [90, 512, 66], [54, 454, 82]);
  } else {
    arm(b, [-89, 753, 7], [-170, 618, -8], [-101, 538, 66], [-58, 509, 82]);
    arm(b, [115, 773, -9], [140, 616, 11], [126, 484, 65], [108, 417, 58]);
    carve(b, [[27, 111, -82, 63, 59], [114, 121, -90, 43, 39], [270, 129, -66, 38, 35],
      [361, 120, -39, 44, 43], [445, 99, -28, 44, 44]], 12, 4);
  }
}

/** A smaller, fully robed companion. The paired groups turn in towards the main figure. */
function companion(b: MeshBuilder, x: number, z: number, scale: number, turn: number): void {
  const mark = b.vertexCount;
  torso(b, -0.17, -0.27, false);
  carve(b, [[0, -5, -11, 140, 105], [95, -5, -7, 128, 99], [358, -24, 7, 114, 95],
    [535, -25, 1, 106, 86], [637, -11, -1, 92, 69], [751, 12, -4, 114, 77]], 22, 6);
  arm(b, [-88, 751, 0], [-117, 631, 66], [-72, 715, 148], [-41, 760, 166]);
  arm(b, [109, 765, -9], [130, 630, 51], [92, 542, 122], [53, 509, 143]);
  b.transform(mark, new Matrix4().makeRotationY(turn).scale(new Vector3(scale, scale, scale)).setPosition(x, 29, z));
}

/** Houdon's single surviving bather on a seat with cascading cloth, and Carpeaux's bowed figure amid the smaller figures. */
function seated(b: MeshBuilder, group: boolean): void {
  carve(b, [[24, -19, -58, 151, 118], [82, -12, -60, 163, 124], [172, -11, -47, 140, 116],
    [242, -25, -44, 149, 129], [269, -23, -41, 158, 119], [295, -22, -32, 132, 110]], 36, 8);
  const body = b.vertexCount;
  torso(b, group ? -0.24 : -0.67, group ? 0.41 : 0.32, !group);
  if (group) {
    arm(b, [-91, 752, 1], [-114, 618, 102], [-49, 752, 174], [4, 801, 138]);
    arm(b, [113, 771, -7], [129, 621, 106], [65, 759, 169], [13, 800, 146]);
  } else {
    arm(b, [-90, 755, 8], [-145, 615, 18], [-155, 484, 16], [-144, 442, 61]);
    arm(b, [114, 774, -9], [154, 627, 50], [115, 520, 141], [69, 485, 181]);
  }
  b.transform(body, new Matrix4().makeTranslation(-8, 291, -49).multiply(new Matrix4().makeRotationX(group ? 0.32 : 0.15)).multiply(new Matrix4().makeTranslation(0, -500, 0)));
  leg(b, [-78, 292, -46], [-92, 278, 148], [-51, 59, 98], -0.3);
  leg(b, [15, 295, -43], [80, 296, 143], [71, 59, 176], 0.4);
  carve(b, [[247, -17, 51, 132, 126], [285, -13, 44, 149, 138], [338, -27, 24, 133, 130],
    [369, -25, 1, 96, 105], [400, -19, -19, 86, 79]], 36, 9);
  if (group) {
    companion(b, -186, -46, 0.54, 0.87);
    companion(b, 158, -40, 0.47, -1.06);
    companion(b, -161, 111, 0.32, 1.67);
    companion(b, 156, 112, 0.27, -1.77);
  }
}

function sculpture(pose: Pose): BufferGeometry {
  const b = new MeshBuilder();
  if (pose === 'bather' || pose === 'ugolino') {
    seated(b, pose === 'ugolino');
    b.transform(0, new Matrix4().makeTranslation(0, 0, -39));
    if (pose === 'bather') b.transform(0, new Matrix4().makeRotationY(1.03));
  } else {
    standing(b, pose);
    if (pose === 'nymph') companion(b, -32, 166, 0.41, 2.45);
    if (pose === 'dionysos') companion(b, 183, 64, 0.65, -0.56);
  }
  if (pose === 'dionysos') b.transform(0, new Matrix4().makeTranslation(-50, 0, -19));
  const [rx, rz] = pose === 'bather' ? [330, 239] : pose === 'ugolino' ? [300, 271] :
    pose === 'perseus' ? [244, 194] : pose === 'nymph' ? [177, 251] : pose === 'dionysos' ? [235, 169] : [182, 147];
  carve(b, [[0, 0, 0, rx, rz], [24, 0, 0, rx, rz], [33, 0, 0, rx - 8, rz - 8]], 16);
  const g = b.build();
  const box = g.boundingBox;
  if (!box) throw new Error('Missing sculpture bounds');
  const mid = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  // Recentre and scale in one transform so the intermediate Float32 rounding cannot shrink the measured bounds.
  return g.applyMatrix4(new Matrix4().makeScale(1 / size.x, 1 / size.y, 1 / size.z).multiply(new Matrix4().makeTranslation(-mid.x, 0, -mid.z)));
}

const poses = new Map<Pose, BufferGeometry>();

function poseOf({ id, space }: PlaceholderEntry): Pose | undefined {
  if (space === 'greek-roman-court') {
    if (id === 255973) return 'dionysos';
    if ([254697, 248132, 248891].includes(id)) return 'draped';
    if ([247000, 247001, 254925, 252469, 256127, 254608, 255210].includes(id)) return 'standing';
  }
  if (space === 'petrie-court') {
    if (id === 192714) return 'bather';
    if (id === 204812) return 'ugolino';
    if (id === 204758) return 'perseus';
    if (id === 204804) return 'nymph';
    if (id === 211505 || id === 208619) return 'standing';
  }
  return undefined;
}

/** Only the hand-picked statues in these two spaces. The numbered galleries still use the common forms. */
export function courtFigure(entry: PlaceholderEntry): BufferGeometry | undefined {
  const pose = poseOf(entry);
  if (!pose) return undefined;
  const existing = poses.get(pose);
  if (existing) return existing;
  const result = sculpture(pose);
  poses.set(pose, result);
  return result;
}
