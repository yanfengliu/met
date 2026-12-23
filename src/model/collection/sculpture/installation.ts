/** The centre of a statue's measured box need not be above its point of support.
 * All dimensions in metres. The Met lists the marble drum of Boy and Duck
 * separately. Its back duckling projects 55 mm beyond the bronze group. */
import { FROG_CENTRE } from '../../roche-north/plan.js';
import type { Size } from '../types.js';
import type { Built } from './out.js';
import { romanSize } from '../roman/index.js';

// The stated height of 06.311 excludes its low, oval marble bed.
// The catalogue gives the height of 03.12.17 both ways.
export const EIRENE_SLAB = .05;
export const DRUM_HEIGHT = .41275;
const BEHIND = .055;

export function installedSize(id: number, size: Size): Size {
  const roman = romanSize(id, size);
  if (roman) return roman;
  // The listed 28.101 width and depth fall inside the projected outline.
  // Include the arrow point and the extended toes at true figure scale.
  if (id === 11998) return { h: size.h, w: 1.5678, d: .4639 };
  // H. 838 mm of stone above two pins with approximately 68 mm of clear air.
  if (id === 250556) return { ...size, h: size.h + .068 };
  if (id === 247004) return { ...size, h: size.h + .05 };
  if (id === 247173) return { ...size, h: size.h + EIRENE_SLAB };
  // L.2023.5 includes its 11 cm dark base, made with the stand below.
  if (id === 856959) return { h: 1.87, w: .68, d: .53 };
  return id === 11477 ? { h: size.h + DRUM_HEIGHT, w: size.w, d: size.d + BEHIND } : size;
}

/** Barnard's figures stand obliquely on granite. Bacchante turns
 * 15 degrees from the east aisle on a square-set octagonal support. */
export const standAngle = (id: number): number => id === 10105 ? Math.PI / 36 : id === 11476 ? -Math.PI / 12 : 0;

/** Local displacement from pedestal axis to bounding box centre. */
export function offsetOf(id: number): readonly [number, number] {
  switch (id) {
    case 11951: return [-.002, .112];
    case 247004: return [.0185, .0655];
    case 250556: return [.0125, -.0167];
    case 247173: return [-.029, 0];
    case 856959: return [.014, 0];
    case 253373: return [-.045, 0];
    case 251838: return [.073, .006];
    case 251929: return [-.217, 0];
    case 10105: return [-.10, .01];
    case 12004: return [.139, .025];
    case 11476: return [.057, .082];
    case 11952: return [-.0106, 0];
    case 12547: return FROG_CENTRE;
    case 11477: return [.039, .019 - BEHIND * .5];
    default: return [0, 0];
  }
}

export type Sculpture = Pick<Built, 'mesh' | 'colour' | 'finish'>;

/** Keep the Siena marble column on its turned axis. Neither its size nor the
 * bronze's should depend on the spread of the other. The pair shares lighting
 * and forms one draw call at both distances. */
export function onDrum(figure: Sculpture, drum: Sculpture): Sculpture {
  const merge = (a: Float32Array, b: Float32Array): Float32Array => {
    const result = new Float32Array(a.length + b.length);
    result.set(a);
    result.set(b, a.length);
    return result;
  };
  const post = drum.mesh, top = figure.mesh;
  const position = merge(post.position, top.position);
  const [dx, dz] = offsetOf(11477);
  for (let i = 0; i < position.length; i += 3) {
    const onTop = i >= post.position.length;
    position[i] = (position[i] ?? 0) - (onTop ? 0 : dx);
    position[i + 1] = (position[i + 1] ?? 0) + (onTop ? DRUM_HEIGHT : 0);
    position[i + 2] = (position[i + 2] ?? 0) + (onTop ? BEHIND * .5 : -dz);
  }
  const index = new Uint32Array(post.index.length + top.index.length);
  index.set(post.index);
  const first = post.position.length / 3;
  for (let j = 0; j < top.index.length; j++) index[post.index.length + j] = first + (top.index[j] ?? 0);
  return {
    mesh: { position, normal: merge(post.normal, top.normal), index },
    colour: merge(drum.colour, figure.colour),
    finish: merge(drum.finish, figure.finish),
  };
}
