/** The far forms with the vertices left out that no one misses from where they are drawn (src/model/lib/thin.ts). Worker-safe. */
import { kept, PIXEL, thin } from '../../lib/thin.js';
import type { Limits } from '../../lib/thin.js';
import type { Sculpture } from './installation.js';

/** Works whose far form is often drawn within their reach, because the detail layer's budget
 * went to the work beside them (src/viewer/detail-near.ts): metres to where they stand out then.
 * From all the places round them, 2 to 22 looks in a hundred find them so; at most 5 in a thousand, but for 14 at the goddess's head, 248268, find them nearer than this. */
const BESIDE: Readonly<Record<number, number>> = { 247004: 1.2, 856959: 1.7, 248268: .8, 250556: 1.7, 253373: 2, 248899: 2 };

/** Metres up from its foot that a work stays as it is, but for its flat faces: the hem of the Mourning Victory's robe folds on itself within a millimetre, and so do
 * the skins of three marbles of the Roman and the Petrie courts, which their own maker (../roman/untangle.ts) had thinned and untangled already. */
const WHOLE: Readonly<Record<number, number>> = { 10912: .36, 254697: 9, 256127: 9, 824469: 9 };

/** Where the works' faces are: a point of each and how far round it, in metres from the middle of the work's foot. A change in a face is noticed before any other. */
const FACES: Readonly<Record<number, readonly (readonly [number, number, number, number])[]>> = {
  12004: [[.02, 1.245, -.03, .125]],
  11951: [[-.08, 1.26, .435, .115]],
  11952: [[-.02, 1.045, .105, .115]],
  10105: [[-.15, 2.385, .135, .175], [.775, .97, -.065, .19]],
  10909: [[-.24, 1.9, .105, .16], [1.055, 1.805, .08, .185]],
  11476: [[.1, 1.745, .115, .14], [.215, 1.57, .145, .115]],
  11477: [[-.11, 1.01, .075, .11], [.105, 1.08, .135, .07]],
  12547: [[0, .885, .12, .1]],
  10912: [[.175, 2.51, .14, .14]],
  251929: [[.02, 2.045, .08, .165]],
  253373: [[-.105, 1.815, .13, .145]],
  251838: [[-.04, 1.695, .205, .15]],
  248899: [[-.445, 1.9, .055, .125], [.05, 1.555, .055, .12], [.395, 1.87, .055, .14]],
  248268: [[0, .41, .135, .135]],
  247967: [[-.01, .213, 0, .022]],
  11998: [[-.145, 1.855, .16, .145]],
  856959: [[.01, 1.72, .21, .16]],
  1000003: [[0, 2.45, -.28, .24]],
};
/** The part of the limits that holds there. */
const FACE = .4;

/** The works of polished metal, gilt or bronze. They show the room and its lights, not their own shade, so a highlight moves with a turn of a few degrees: the further, the less the
 * metal is curved there and the larger its triangles are. */
const POLISHED: ReadonlySet<number> = new Set([11476, 11477, 11998, 12547, 247967]);

/** What no one sees of a work from its reach on: a pixel less a twentieth, and over five pixels a turn of 38 degrees at one vertex, blended away on all sides of it;
 * of polished metal 14 degrees there, and less in proportion up to fifty pixels. */
export function limitsOf(id: number, reach: number): Limits {
  const pixel = (BESIDE[id] ?? reach) * PIXEL;
  return { move: .95 * pixel, tint: .13, size: 5 * pixel, under: .02, ...(POLISHED.has(id) ? { turn: .25, large: 10 } : { turn: .65 }) };
}

/** The thinned carving, the work `id` in metres on its foot. Its vertices are some of the given ones, in the same order. */
export function thinned({ mesh, colour, finish }: Sculpture, limits: Limits, id = 0): Sculpture {
  const count = mesh.position.length / 3;
  /** One number for colour and finish: a hollow is darker and duller at once. */
  const tone = new Float32Array(count);
  for (let i = 0; i < count; i++) tone[i] = Math.sqrt(Math.max(0, colour[3 * i + 1] ?? 0)) - (finish[2 * i] ?? 0) + (finish[2 * i + 1] ?? 0);
  const whole = WHOLE[id] ?? -1, faces = FACES[id] ?? [];
  const away = new Float32Array(count).fill(1);
  for (let i = 0; i < count; i++) {
    const x = mesh.position[3 * i] ?? 0, y = mesh.position[3 * i + 1] ?? 0, z = mesh.position[3 * i + 2] ?? 0;
    for (const [fx, fy, fz, r] of faces) if ((x - fx) * (x - fx) + (y - fy) * (y - fy) + (z - fz) * (z - fz) < r * r) away[i] = FACE;
    if (y < whole) away[i] = 1e-3;
  }
  const { index, pick } = kept(thin(mesh, limits, tone, away), count);
  return { mesh: { position: pick(mesh.position, 3), normal: pick(mesh.normal, 3), index }, colour: pick(colour, 3), finish: pick(finish, 2) };
}
