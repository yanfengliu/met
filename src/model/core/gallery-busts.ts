/**
 * The two stone busts on pedestals before the Triumph of Marius (interior-images.md #42): at the left a veiled woman in white marble, her head bent to her
 * right and a hand at her breast holding the veil; at the right a bearded man in beige stone in a wound turban, long hair and a cloak, his left arm broken off
 * under the sleeve. The photograph shows them about 95 pixels a metre, so their outlines, and the run of their larger folds, are read there, and everything
 * finer is made up. They stand for no catalogued object, and their cards say so (gallery-labels.ts).
 *
 * They are cut with the collection's carving kit (collection/sculpture), in its millimetres, each once coarse and once fine from the same shapes: the page
 * draws the coarse one, and the fine one within `reach` of the eye (collection/sculpture/form.ts), so nothing here may import three.js. A head is the kit's
 * `visage`; the rest is a skin whose outline at each height is the photograph's, open round the face, with the folds laid on its front as lines.
 */
import { bell, finish, loft, oval, place, plinth, sweep, TAU, turn } from '../collection/sculpture/carve.js';
import type { Node, Ring } from '../collection/sculpture/carve.js';
import { Out } from '../collection/sculpture/out.js';
import type { Built } from '../collection/sculpture/out.js';
import { visage } from '../collection/sculpture/portrait.js';
import { hash, mix, noise, smooth } from '../collection/sculpture/vec.js';
import { clothOf, facing, laid, pleat, skin } from './gallery-bust-skin.js';
import type { Gap, Level } from './gallery-bust-skin.js';

/**
 * A bust as the page places it: a number of its own, higher than any object's; its size, width, height and depth in metres; its middle before its axis; its
 * turn; the most triangles its fine form takes, and how near the eye that is drawn.
 */
export interface GalleryBust {
  readonly id: number;
  readonly size: { readonly w: number; readonly h: number; readonly d: number };
  readonly off: readonly [x: number, z: number];
  readonly turn: number;
  readonly triangles: number;
  readonly reach: number;
  readonly build: (near: boolean) => Built;
}

// --- The woman --------------------------------------------------------------------------------------------------------------------------------------------

/** Her veil and cloak, and what the veil leaves open: her face, down to the hand that holds it, and from there one hem along the cloak's edge. */
const VEIL: readonly Level[] = [
  [0, -104, 90, 98, -88], [16, -172, 150, 103, -92], [36, -216, 190, 107, -96], [60, -226, 221, 110, -98], [93, -226, 230, 112, -99], [141, -214, 227, 112, -100],
  [189, -199, 224, 108, -102], [238, -183, 215, 102, -102], [286, -159, 197, 94, -102], [326, -129, 165, 84, -102], [351, -103, 135, 78, -104],
  [367, -90, 120, 75, -106], [415, -89, 113, 74, -110], [463, -93, 115, 80, -112], [512, -90, 113, 88, -108], [544, -80, 104, 88, -98], [576, -55, 84, 68, -74],
  [592, -28, 60, 40, -46], [600, 2, 28, 12, -16],
];
const VEIL_GAP: readonly Gap[] = [
  [0, 70, 112, 0], [90, 24, 66, 0], [180, -28, 14, 0], [232, -44, 8, 0], [252, -36, 6, 0.4], [272, -38, 10, 1], [318, -54, 41, 1], [351, -64, 54, 1], [391, -72, 62, 1],
  [431, -76, 66, 1], [472, -77, 64, 1], [504, -75, 51, 1], [522, -69, 35, 1], [530, -63, 26, 1], [537, -54, 16, 1], [542, -44, 5, 1], [545, -35, -4, 0.9], [547, -25, -14, 0.6], [548.5, -20, -19, 0], [600, -4, 14, 0],
];
const VEIL_FOLDS = laid([
  // From the crown down past the opening.
  [10, 7, [77, 568], [98, 504], [101, 415], [96, 334], [80, 270], [51, 222]],
  [9, 6, [98, 520], [112, 431], [117, 351], [120, 278], [106, 214], [72, 165]],
  [11, 9, [122, 357], [143, 294], [151, 222], [136, 157], [102, 109]],
  [12, 10, [151, 326], [178, 254], [186, 173], [170, 101], [138, 36]],
  [11, 8, [186, 286], [209, 214], [215, 133], [202, 60]],
  // From the hand to her left.
  [9, 8, [-2, 217], [30, 225], [64, 252]],
  [8, 8, [4, 186], [38, 197], [70, 222]],
  [9, 9, [1, 160], [41, 164], [77, 189]],
  // The cloak's edge, two ridges side by side from the hand to the foot.
  [12, 14, [-51, 193], [-6, 141], [41, 88], [89, 31]],
  [11, 12, [-23, 197], [22, 149], [69, 94], [114, 43]],
  // Across her forearm.
  [12, 12, [-212, 117], [-172, 75], [-125, 28]],
  [11, 12, [-197, 144], [-147, 98], [-89, 36], [-75, 19]],
  [11, 12, [-175, 162], [-117, 112], [-51, 44], [-33, 19]],
  [11, 11, [-141, 162], [-83, 112], [-15, 48], [7, 19]],
  [10, 10, [-96, 138], [-49, 96], [15, 36], [31, 19]],
  // Over her upper arm.
  [17, 12, [-133, 310], [-172, 246], [-194, 173]],
  [15, 11, [-104, 334], [-135, 270], [-159, 206], [-141, 168]],
  [12, 9, [-83, 343], [-96, 286], [-112, 235]],
]);
/** Her right forearm under the cloak, lifted to the hand. */
const FOREARM = laid([[46, 30, [-196, 138], [-136, 180], [-62, 234]]]);
const HAND = { x: -36, y: 246, z: 104 } as const;

function woman(o: Out): void {
  const [front, arm] = [clothOf(o, VEIL_FOLDS), clothOf(o, FOREARM)];
  skin(o, {
    levels: VEIL,
    gap: VEIL_GAP,
    throat: 46,
    rim: 5,
    rows: [0, 18, 40, 72, 106, 140, 174, 208, 242, 274, 306, 336, 364, 400, 440, 480, 512, 536, 550, 572, 590, 600],
    around: 33,
    fine: [226, 176],
    over: (a, x, y) => {
      const side = smooth(1.15, 1.6, Math.abs(a));
      const fall = 14 * smooth(585, 300, y) * smooth(0, 60, y);
      // Under the hand and in the bend of the other arm the cloth sinks in.
      const sunk = 20 * bell((x + 88) / 20) * bell((y - 170) / 18) + 12 * bell((x - 93) / 17) * bell((y - 126) / 24);
      const worn = o.far ? 0 : 0.8 * noise(x / 9, y / 17, a);
      return mix(front(x, y) + arm(x, y) - sunk, fall * (pleat((8 * Math.abs(a)) / Math.PI + 0.02 * a * (y / 60), 3) - 0.35), side) + worn;
    },
  });
  // Bent to her right and down.
  place(o, [-6, 456, 7], turn(-28, 9, 5), 0.87, () => {
    facing(o, () => {
      visage(o, {
        width: 0.98, jaw: 0.04, brow: -0.45, bridge: 0.92, young: 0.25, parted: 0.15, bow: 0.8, smile: 0.12, polished: true, coveredEars: true, trace: true,
        planes: ([x, y, z]) => [x, y, z + (z > 0 ? 4 * bell((Math.abs(x) - 40) / 20) * bell((y + 50) / 20) : 0)],
        sampling: 0.72, distant: 0.78,
        // Waves parted over the forehead; the veil covers the rest.
        hair: (x, y, z) => {
          const u = Math.abs(Math.atan2(x, z + 12));
          const line = 56 - 32 * smooth(0.1, 1.05, u) - 34 * smooth(0.95, 1.5, u);
          const wave = Math.sin(0.15 * y - 4.6 * u) + 0.45 * Math.sin(0.34 * y - 9 * u + 1);
          const strands = o.far ? 0 : 0.8 * Math.sin(0.9 * y - 17 * u + 1.2 * Math.sin(0.15 * y));
          return smooth(line - 5, line + 6, y) * (10 + 3.4 * wave + strands - 7 * bell(x / 3.4)) * smooth(1.4, 0.85, u);
        },
      });
    });
  });
  // The hand: its back to the front, the fingers closed over the veil's edge.
  sweep(o, [[-116, 190, 58, 20], [-76, 216, 94, 20], [HAND.x - 4, HAND.y - 12, HAND.z + 1, 17]], { sides: [7, 20], steps: 4, depth: 0.8 });
  place(o, [HAND.x, HAND.y, HAND.z + 4], turn(8, -14, -52), 0.92, () => {
    oval(o, [0, 2, 0], [31, 36, 15], undefined, [8, 30], ([x, y, z]) => [x, y, z + (z > 0 ? 2.4 * Math.cos((x * TAU) / 15) * smooth(-8, 26, y) : 0)]);
    for (const [k, long] of [25, 31, 29, 21].entries()) {
      const x = -23 + 15 * k;
      const path: readonly Node[] = [[x * 0.9, 22, 2, 8.4], [x, 26 + long * 0.6, 7, 8.3], [x * 1.01, 32 + long * 0.95, 0, 7.8], [x * 1.02, 33 + long, -13, 7], [x, 27 + long * 0.75, -23, 5]];
      sweep(o, path, { sides: [5, 14], steps: 4 });
    }
    sweep(o, [[27, -16, 0, 12], [40, 6, 4, 9.6], [41, 28, 5, 8.4], [36, 45, 0, 7], [31, 54, -6, 4]], { sides: [5, 14], steps: 4 });
  });
}

// --- The man ----------------------------------------------------------------------------------------------------------------------------------------------

/** His tunic, the mantle at his right side and his hair, from the round foot he stands on to under the turban; and the opening at his face and his neck. */
const TUNIC: readonly Level[] = [
  [0, -70, 72, 62, -58], [33, -74, 76, 64, -60], [40, -140, 80, 76, -70], [70, -148, 85, 82, -78], [96, -158, 92, 86, -82], [110, -166, 124, 94, -86],
  [157, -168, 127, 98, -88], [244, -158, 128, 100, -92], [331, -158, 138, 94, -98], [385, -158, 160, 84, -104], [410, -157, 172, 76, -108], [436, -154, 168, 72, -110],
  [488, -133, 142, 70, -112], [532, -114, 116, 70, -108], [560, -103, 102, 68, -100], [582, -90, 90, 60, -90],
];
const TUNIC_GAP: readonly Gap[] = [
  [0, -36, 36, 0], [370, -34, 36, 0], [388, -14, 16, 0], [396, -16, 20, 1], [414, -33, 38, 1], [434, -50, 56, 1], [467, -58, 62, 1], [506, -61, 65, 1], [545, -60, 64, 1],
  [582, -56, 60, 1],
];
const TUNIC_FOLDS = laid([
  // Laps that hang from one shoulder to the other, one in the next.
  [15, 13, [-103, 426], [-113, 358], [-108, 279], [-78, 216], [-33, 216], [26, 270], [80, 340], [110, 397]],
  [13, 12, [-77, 427], [-87, 358], [-80, 296], [-54, 255], [-17, 267], [31, 324], [70, 387]],
  [12, 11, [-52, 426], [-58, 371], [-51, 324], [-28, 305], [2, 331], [37, 380]],
  [16, 14, [-127, 323], [-126, 244], [-105, 171], [-68, 143], [-23, 171], [31, 228], [82, 286], [120, 338]],
  [15, 12, [-117, 146], [-82, 108], [-38, 131], [9, 173], [59, 218], [99, 253], [127, 274]],
  [14, 11, [-51, 98], [-7, 120], [42, 152], [85, 185], [126, 220]],
  [14, 11, [23, 98], [61, 122], [99, 146], [131, 171]],
  [24, 10, [103, 384], [113, 331], [110, 279]],
  // The mantle, straight down his right side.
  [10, 9, [-148, 398], [-153, 314], [-159, 227], [-162, 113]],
  [9, 8, [-131, 410], [-138, 314], [-142, 227], [-141, 113]],
  // The skirt under the girdle.
  [16, 8, [-134, 100], [-128, 66], [-136, 36]],
  [11, 6, [-104, 98], [-108, 38]],
  [18, 9, [-78, 104], [-70, 70], [-82, 34]],
  [12, 6, [-40, 96], [-46, 36]],
  [17, 8, [-12, 102], [-22, 64], [-10, 36]],
  [13, 7, [22, 98], [16, 36]],
  [17, 9, [58, 100], [44, 66], [50, 36]],
]);
/** Locks of his hair all the way round. */
const LOCKS = 21;

/** A roll of twisted cloth lying round the head: its height, the ring's two half-widths, its own thickness. */
function roll(o: Out, y: number, [w, d]: readonly [number, number], thick: number, twists: number): void {
  const path: Node[] = Array.from({ length: 19 }, (_, k): Node => {
    const a = (k / 18) * TAU + 2.9;
    return [w * Math.sin(a), y + 3 * Math.cos(2 * a + 0.6) + 2 * Math.cos(3 * a), -14 + d * Math.cos(a), thick * (1 + 0.08 * Math.sin(5 * a))];
  });
  const wound = (a: number, t: number): number => pleat(a / TAU + (a < 0 ? 1 : 0) - twists * t + 40, 13);
  sweep(o, path, {
    sides: [8, 24],
    steps: 5,
    shade: (a, t) => 0.72 + 0.28 * wound(2 * a, 2 * t),
    warp: ([x, v, z], a, t) => {
      const k = 0.36 * (wound(2 * a, 2 * t) - 0.55);
      const u = Math.atan2(x, z + 14);
      const [cx, cz] = [w * Math.sin(u), -14 + d * Math.cos(u)];
      return [cx + (x - cx) * (1 + k), y + (v - y) * (1 + k), cz + (z - cz) * (1 + k)];
    },
  });
}

/** The cloak over his left shoulder and the sleeve before it: middles and half-widths at rising heights; and the broken arm that hangs from the sleeve. */
const CLOAK: readonly Ring[] = [[196, 100, -50, 70, 16], [190, 157, -52, 76, 21], [172, 244, -50, 78, 26], [146, 331, -46, 64, 32], [116, 420, -40, 46, 36]];
const SLEEVE: readonly Ring[] = [[238, 92, -18, 30, 30], [229, 157, -20, 38, 38], [205, 244, -20, 47, 44], [172, 331, -20, 43, 46], [138, 400, -22, 38, 46], [112, 440, -24, 26, 36]];
const STUMP: readonly Ring[] = [[243, 14, -10, 8, 8], [241, 20, -12, 22, 19], [240, 32, -12, 28, 25], [239, 62, -12, 30, 27], [237, 112, -16, 24, 23]];

function man(o: Out): void {
  const front = clothOf(o, TUNIC_FOLDS);
  skin(o, {
    levels: TUNIC,
    gap: TUNIC_GAP,
    throat: 44,
    rim: 7,
    rows: [0, 32, 41, 70, 98, 112, 146, 180, 214, 248, 282, 316, 350, 380, 400, 424, 450, 480, 514, 550, 582],
    around: 33,
    fine: [202, 166],
    over: (a, x, y) => {
      const lock = (LOCKS * (a < 0 ? a + TAU : a)) / TAU + 0.16 * Math.sin(y / 24);
      const of = Math.floor(lock);
      // Each lock is wound like a corkscrew and ends in a point on the shoulder, at a height of its own.
      const end = 372 + 44 * hash(of, 9);
      const wound = pleat((y - end) / 19 + 0.9 * (lock - of), 23);
      const hair = smooth(end - 4, end + 34, y) * (o.far ? 8 : 15 * pleat(lock, 5) * (0.55 + 0.45 * wound));
      const side = smooth(1.2, 1.6, Math.abs(a));
      const skirt = smooth(33, 42, y);
      const girdle = 5 * bell((y - 104 - 5 * Math.sin(x / 19)) / 5) * (1 - side);
      const worn = (o.far ? 0 : 1.2) * noise(x / 8, y / 8, a) + 2 * noise(x / 27, y / 29, 3.1);
      return skirt * Math.max(hair, mix(front(x, y), 13 * (pleat((9 * Math.abs(a)) / Math.PI, 5) - 0.4), side) * smooth(436, 404, y)) + girdle + worn;
    },
  });
  const hung = (deep: number, n: number, lean: number) => ([x, y, z]: readonly [number, number, number], a: number, t: number): [number, number, number] => {
    const k = deep * (pleat(n * (a / TAU) + lean * t + 20, 11) - 0.5) + (o.far ? 0 : 1.2 * noise(x / 9, y / 9, z / 9));
    return [x + k * Math.sin(a), y, z + k * Math.cos(a)];
  };
  loft(o, CLOAK, [12, 52], hung(9, 9, 0.4), undefined, 9);
  loft(o, SLEEVE, [11, 60], hung(9, 7, 3.2), undefined, 10);
  // Broken off: the end is rough.
  loft(o, STUMP, [8, 30], ([x, y, z]) => [x + 1.5 * noise(x / 8, y / 8, z / 8), y + smooth(42, 18, y) * (7 * noise(x / 13, z / 13) + 3 * noise(x / 5, z / 5)), z], undefined, 7);
  place(o, [2, 529, 10], turn(3, 6, 0), 0.87, () => {
    facing(o, () => {
      visage(o, {
        width: 1, jaw: 0.1, brow: 1.2, bridge: 1.05, worn: 0.75, parted: 0.8, beard: 3, coveredEars: true, trace: true, sampling: 0.72, distant: 0.78,
        // The beard, in short curls from the cheeks to under the chin, the moustache over the lips, and a row of curls on the forehead.
        hair: (x, y, z) => {
          const u = Math.abs(Math.atan2(x, z + 12));
          const line = -48 + 40 * smooth(0.45, 1.05, u);
          const beard = smooth(line + 5, line - 7, y) * smooth(1.85, 1.45, u) * (1 - 0.85 * bell(x / 15) * bell((y + 57) / 7));
          const curls = Math.sin(0.23 * y + 1.1 * Math.sin(0.19 * x)) * Math.sin(0.21 * x + 0.05 * y);
          const strands = o.far ? 0 : 1.3 * Math.sin(0.75 * y + 0.55 * Math.abs(x) + 2 * curls);
          const lip = 5 * bell((y + 45 + 0.012 * x * x) / 5) * bell(x / 24) * smooth(1, 7, Math.abs(x));
          const fringe = smooth(26, 34, y) * (9 + (o.far ? 0 : 6 * Math.abs(Math.sin(8 * u + 0.09 * y)) + strands));
          return beard * (13 + 6 * curls + strands + 14 * bell((y + 92) / 20)) + lip + fringe;
        },
      });
    });
  });
  // The turban: a wide roll, a narrower one on it, and the knot at the top.
  oval(o, [0, 598, -12], [82, 50, 88], undefined, [12, 40]);
  roll(o, 588, [83, 90], 20, 6);
  roll(o, 627, [54, 58], 20, 4);
  oval(o, [0, 678, -12], [54, 38, 54], undefined, [10, 48], ([x, y, z], a, t) => {
    const k = 1 + 0.3 * (pleat((5 * a) / TAU + 1.3 * t + 5, 17) - 0.55);
    return [x * k, y, z * k];
  });
}

// ----------------------------------------------------------------------------------------------------------------------------------------------------------

/**
 * What the two stones reflect: a white marble gone a little yellow, 0.65 of #42's white ceiling, in more light than it has; and a limestone two thirds as light;
 * and the dark block under each.
 */
const STONES = {
  block: { colour: '#2f3032', roughness: 0.55, metalness: 0 },
  marble: { colour: '#bcae93', roughness: 0.42, metalness: 0 },
  limestone: { colour: '#a08e75', roughness: 0.78, metalness: 0 },
} as const;

/** Cuts a bust and sets it on its block, `w` by `h` by `d` (#42; the depths are estimates). */
const cut = (stone: 'marble' | 'limestone', [w, h, d]: readonly [number, number, number], carve: (o: Out) => void) => (near: boolean): Built => {
  const o = new Out(stone, !near);
  place(o, [0, h, 0], turn(), 1, () => { carve(o); });
  o.as('block', () => { plinth(o, w / 2, d / 2, h, 1.5, 0.08, 24); });
  // Old stone is not of one tone: clouds a hand wide, and smaller stains.
  for (let v = 0; v < o.vertexCount; v += 1) {
    const [x, y, z] = [o.pos[3 * v] ?? 0, o.pos[3 * v + 1] ?? 0, o.pos[3 * v + 2] ?? 0];
    o.shade[v] = (o.shade[v] ?? 1) * (0.95 + 0.13 * noise(x / 46, y / 46, z / 46) + 0.09 * noise(x / 15, y / 15, z / 15));
  }
  return finish(o, STONES);
};

/** The woman, at the left as one faces them (−X), and the man. */
export const GALLERY_BUSTS: readonly [GalleryBust, GalleryBust] = [
  { id: 1_000_001, size: { w: 0.457, h: 0.645, d: 0.242 }, off: [0.003, 0.006], turn: 0, triangles: 120_000, reach: 11, build: cut('marble', [340, 45, 180], woman) },
  { id: 1_000_002, size: { w: 0.442, h: 0.751, d: 0.238 }, off: [0.049, -0.005], turn: 0, triangles: 129_000, reach: 11, build: cut('limestone', [140, 35, 116], man) },
];
