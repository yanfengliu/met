/**
 * Two carved figures of the Old Kingdom that stand in for a whole family of statues: a man striding against a back slab, after the quartzite Striding
 * Figure (Met 543903), and one seated on a block with his hands on his thighs and his shins broken away, after Idu II (Met 552339); both in gallery 100
 * (docs/research/interior-images.md #136, #137). Other statues along the way to the Temple of Dendur, and Hatshepsut's great ones in gallery 115, take
 * these forms at their own height: right in pose and stone, not likenesses.
 */
import type { BufferGeometry } from 'three';

import type { PlaceholderEntry } from '../collection/types.js';
import { MeshBuilder } from '../lib/index.js';
import { block, boxed, lying, round, skin, upright, type Lying, type Ring } from './loft.js';
import { PART } from './statuary.js';

/** The sizes the two are carved at, in metres: the record's height, the other two read against it. */
const STRIDING = { w: 0.35, h: 0.895, d: 0.33 } as const;
const SEATED = { w: 0.28, h: 0.605, d: 0.3 } as const;

/** The face from the throat to the crown, as rings over the chin's height, for a head 0.15 m high. */
const FACE: readonly Ring[] = [
  [-0.07, 0, -0.012, 0.042, 0.036, 0.034], [-0.004, 0, -0.005, 0.035, 0.038, 0.039], [0.002, 0, 0, 0.026, 0.05, 0.04], [0.014, 0, 0, 0.037, 0.057, 0.045], [0.026, 0, 0, 0.044, 0.0575, 0.05],
  [0.033, 0, 0, 0.046, 0.0545, 0.05], [0.04, 0, 0, 0.048, 0.0575, 0.05], [0.066, 0, 0, 0.0505, 0.049, 0.05], [0.078, 0, 0, 0.0515, 0.0555, 0.05], [0.1, 0, 0, 0.05, 0.053, 0.05], [0.125, 0, 0, 0.034, 0.036, 0.034],
];
const NOSE: readonly Ring[] = [[0.036, 0, 0.05, 0.009, 0.012, 0.01], [0.041, 0, 0.052, 0.0125, 0.0165, 0.012], [0.05, 0, 0.05, 0.0085, 0.013, 0.012], [0.076, 0, 0.045, 0.005, 0.01, 0.01]];
/** The two wigs: a cap of short locks over the ears, and the long one that lies on the shoulders. Lower rings leave the face open. */
const SHORT: readonly Ring[] = [[-0.002, 0, -0.012, 0.058, 0.03, 0.055], [0.012, 0, -0.012, 0.069, 0.034, 0.062], [0.05, 0, -0.012, 0.073, 0.036, 0.066], [0.0885, 0, -0.012, 0.073, 0.034, 0.067], [0.089, 0, -0.01, 0.0725, 0.066, 0.068], [0.124, 0, -0.01, 0.064, 0.06, 0.063], [0.15, 0, -0.012, 0.03, 0.028, 0.032]];
const LONG: readonly Ring[] = [[-0.062, 0, -0.008, 0.074, 0.036, 0.05], [-0.04, 0, -0.008, 0.078, 0.038, 0.056], [0, 0, -0.01, 0.079, 0.036, 0.062], [0.05, 0, -0.012, 0.078, 0.036, 0.066], [0.0885, 0, -0.012, 0.0755, 0.034, 0.067], [0.089, 0, -0.01, 0.075, 0.066, 0.068], [0.124, 0, -0.01, 0.066, 0.06, 0.063], [0.15, 0, -0.012, 0.03, 0.028, 0.032]];

/** A head whose chin is at height `y`, over (0, z). */
function head(b: MeshBuilder, y: number, z: number, wig: readonly Ring[]): void {
  const lift = (rings: readonly Ring[]): Ring[] => rings.map(([h, x, at, ...rest]) => [y + h, x, z + at, ...rest]);
  upright(b, lift(FACE), 12, 2.2, PART.stone, (x, h) => {
    // The eyes lie in shallow hollows, the mouth in a line.
    const eye = Math.exp(-(((Math.abs(x) - 0.021) / 0.013) ** 2) - ((h - y - 0.066) / 0.007) ** 2);
    return -0.004 * eye;
  });
  upright(b, lift(NOSE), 6, 2.4, PART.stone);
  const { c, s } = round(16, 2.3);
  const rings = lift(wig);
  skin(b, 16, rings.length, (i, j, to, k) => {
    const [h = 0, x = 0, at = 0, w = 0, front = 0, back = front] = rings[j] ?? [];
    const open = h < y + 0.0888;
    const [ci, si] = [c[i] ?? 0, s[i] ?? 0];
    // Beside the face the locks come forward to the cheeks; before it the ring falls back out of sight.
    const cheek = open && Math.abs(ci) < 0.62 && si > 0;
    to[k] = x + w * (cheek ? 0.66 * Math.sign(ci) * Math.min(1, Math.abs(ci) / 0.62 + 0.35) : ci);
    to[k + 1] = h;
    to[k + 2] = at + (cheek ? 0.03 : si > 0 ? front * Math.min(1, 1.5 * si) : back * si);
  }, PART.wig);
}

/** The trunk from the waist to the neck, shoulders at `top`; `k` scales how deep the chest is. */
function torso(b: MeshBuilder, waist: number, top: number, z: number, wide: number): void {
  const at = (t: number): number => waist + (top - waist) * t;
  upright(b, [
    [at(-0.1), 0, z, 0.53 * wide, 0.049, 0.042], [at(0.32), 0, z, 0.58 * wide, 0.052, 0.045], [at(0.58), 0, z, 0.71 * wide, 0.058, 0.05], [at(0.73), 0, z, 0.83 * wide, 0.064, 0.052],
    [at(0.9), 0, z, wide, 0.053, 0.049], [at(1), 0, z, 0.94 * wide, 0.038, 0.041], [at(1.05), 0, z, 0.64 * wide, 0.03, 0.034], [at(1.08), 0, z, 0.36 * wide, 0.03, 0.032],
  ], 14, 2.5, PART.stone);
}

let man: BufferGeometry | undefined;
export function stridingForm(): BufferGeometry {
  if (man) return man;
  const b = new MeshBuilder();
  torso(b, 0.505, 0.688, -0.002, 0.143);
  head(b, 0.745, 0.012, SHORT);
  // The kilt flares to its hem, its front panel standing a little forward.
  upright(b, [[0.332, 0, 0.008, 0.116, 0.086, 0.07], [0.337, 0, 0.008, 0.119, 0.089, 0.072], [0.43, 0, 0.005, 0.105, 0.072, 0.063], [0.514, 0, 0.002, 0.086, 0.056, 0.051], [0.518, 0, 0, 0.07, 0.044, 0.04]], 16, 2.6, PART.kilt, (x, y) => (Math.abs(x) < 0.052 ? 0.007 * (1 - (y - 0.33) / 0.19) : 0));
  for (const side of [1, -1]) {
    const arm: readonly Ring[] = [
      [0.401, 0.139, 0.014, 0.019, 0.027, 0.023], [0.418, 0.139, 0.013, 0.0235, 0.033, 0.026], [0.442, 0.14, 0.008, 0.02, 0.024, 0.021], [0.5, 0.144, 0, 0.026, 0.028, 0.027],
      [0.585, 0.147, -0.005, 0.029, 0.031, 0.031], [0.655, 0.139, -0.003, 0.0325, 0.036, 0.035], [0.688, 0.123, -0.002, 0.028, 0.03, 0.03], [0.702, 0.1, -0.002, 0.012, 0.012, 0.012],
    ];
    upright(b, arm.map(([y, x, ...rest]) => [y, side * (x - 0.012), ...rest]), 8, 2.3, PART.stone);
    // The left leg is forward.
    const [hip, shin, foot] = side > 0 ? [0.028, 0.05, 0.062] : [-0.004, -0.026, -0.04];
    upright(b, [[0.1, side * 0.051, foot - 0.008, 0.026, 0.026, 0.03], [0.14, side * 0.051, foot - 0.008, 0.024, 0.024, 0.028], [0.2, side * 0.051, shin - 0.005, 0.033, 0.032, 0.037], [0.262, side * 0.051, shin + 0.004, 0.035, 0.038, 0.033], [0.36, side * 0.05, hip, 0.047, 0.047, 0.045]], 9, 2.2, PART.stone);
    lying(b, [[foot - 0.032, side * 0.051, 0.088, 0.13, 0.026], [foot + 0.004, side * 0.051, 0.088, 0.142, 0.027], [foot + 0.034, side * 0.052, 0.088, 0.126, 0.03], [foot + 0.066, side * 0.053, 0.088, 0.112, 0.033], [foot + 0.084, side * 0.053, 0.088, 0.104, 0.028]], 8, 2.6, PART.stone);
  }
  // Stone left standing between the legs and behind him, up to the shoulders.
  block(b, [0.046, 0.045], [0.08, 0.345], PART.ground, [0, -0.03], 0.004);
  block(b, [0.095, 0.03], [0.08, 0.7], PART.ground, [0, -0.08], 0.005);
  block(b, [STRIDING.w / 2 - 0.02, STRIDING.d / 2 - 0.03], [0, 0.096], PART.ground, [0, 0.012]);
  man = boxed(b, STRIDING.w, STRIDING.h, STRIDING.d);
  return man;
}

let sitter: BufferGeometry | undefined;
export function seatedForm(): BufferGeometry {
  if (sitter) return sitter;
  const b = new MeshBuilder();
  const z = -0.05;
  torso(b, 0.262, 0.43, z, 0.117);
  head(b, 0.452, z + 0.008, LONG);
  for (const side of [1, -1]) {
    // The upper arm hangs, the forearm lies along the thigh with a flat hand.
    upright(b, [[0.284, side * 0.112, z + 0.012, 0.018, 0.024, 0.021], [0.295, side * 0.115, z + 0.007, 0.026, 0.03, 0.027], [0.36, side * 0.117, z - 0.004, 0.0275, 0.029, 0.029], [0.413, side * 0.111, z - 0.003, 0.028, 0.032, 0.031], [0.435, side * 0.102, z - 0.002, 0.02, 0.022, 0.022], [0.441, side * 0.096, z - 0.002, 0.01, 0.011, 0.011]], 8, 2.3, PART.stone);
    const fore: Lying[] = [[z - 0.012, side * 0.114, 0.284, 0.325, 0.018], [z + 0.01, side * 0.112, 0.276, 0.326, 0.024], [z + 0.05, side * 0.096, 0.27, 0.312, 0.021], [z + 0.095, side * 0.071, 0.268, 0.297, 0.018], [z + 0.13, side * 0.058, 0.266, 0.288, 0.023], [z + 0.165, side * 0.055, 0.262, 0.281, 0.02]];
    lying(b, fore, 8, 2.5, PART.stone);
    // The shins, as far as they last.
    upright(b, [[0.045 + (side > 0 ? 0.028 : 0), side * 0.052, 0.112, 0.026, 0.024, 0.03], [0.07 + (side > 0 ? 0.02 : 0), side * 0.052, 0.112, 0.035, 0.035, 0.036], [0.14, side * 0.052, 0.112, 0.039, 0.037, 0.04], [0.215, side * 0.052, 0.112, 0.042, 0.038, 0.04]], 9, 2.3, PART.stone);
  }
  // The kilt over both thighs, drawn tight, with a shallow dip between them.
  lying(b, [[-0.1, 0, 0.19, 0.268, 0.102], [0, 0, 0.19, 0.277, 0.107], [0.1, 0, 0.186, 0.271, 0.104], [0.132, 0, 0.184, 0.262, 0.1], [0.146, 0, 0.19, 0.248, 0.093]], 16, 3.2, PART.kilt, (x, y) => (y > 0.24 ? -0.013 * Math.exp(-((x / 0.022) ** 2)) : 0));
  block(b, [SEATED.w / 2, 0.098], [0, 0.203], PART.ground, [0, -0.052], 0.006);
  block(b, [0.092, 0.024], [0.19, 0.5], PART.ground, [0, -0.126], 0.006);
  sitter = boxed(b, SEATED.w, SEATED.h, SEATED.d);
  return sitter;
}

const [STAND, SIT] = ['striding', 'seated'] as const;
/** The statues that take one of the two forms (their stones: ./works.ts). */
const POSES = new Map<number, typeof STAND | typeof SIT>([
  [543903, STAND], [552339, SIT],
  // Galleries 103, 110, 128, 130 and 137: Sahure, Nikare, Memi, Menkaure, Senwosret I, Sehetepibreankh, Tjahapimu, three men of his age, the king under Horus,
  // Yuny, and two men in Greek dress.
  [543882, SIT], [543901, SIT], [543899, STAND], [543935, SIT], [544185, SIT], [573446, SIT], [551806, STAND], [548360, STAND], [551807, STAND], [547693, STAND], [544887, STAND], [544741, SIT], [551892, STAND], [545872, STAND],
  // Hatshepsut in gallery 115: kneeling three times, seated twice and standing.
  [544447, SIT], [544448, SIT], [544449, SIT], [548519, SIT], [547761, SIT], [544446, STAND],
]);

export function statueOf(entry: PlaceholderEntry): { readonly entry: PlaceholderEntry; readonly form: BufferGeometry } | null {
  const pose = POSES.get(entry.id);
  if (!pose) return null;
  const of = pose === STAND ? STRIDING : SEATED;
  const k = entry.size.h / of.h;
  return { entry: { ...entry, size: { h: entry.size.h, w: of.w * k, d: of.d * k } }, form: pose === STAND ? stridingForm() : seatedForm() };
}
