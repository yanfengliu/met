/**
 * Where the Medieval Sculpture Hall's twelve Virgins and Child stand, and on what (../collection/spaces-a.ts). docs/research/interior-images.md #72 and #P8:
 * Claus de Werve's in the middle of the nave before the choir screen's gate, on a charcoal plinth 1.23 m high with its label on the front; others on tall
 * pale pedestals in the arches, close by the piers, those beside the screen turned to the nave. Which statue stands in which arch is a choice, but for the
 * larger ones by the nave's east end; the enthroned one, wide and shallow, stands under the hanging at the north aisle's east end.
 */
import { Color, Matrix4, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { unitBox } from '../collection/kinds.js';
import type { ArtPiece, Placement } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { hallStatue } from '../mmw/armor-relief.js';
import { HALL_PIER_X, L1, VAUX_HALL_EAST_Z } from './constants.js';
import { ARCADE, MIDDLES } from './medieval-dims.js';
import { bareVirgin, paintedVirgin, seatedVirgin, VIRGIN } from './medieval-virgins.js';

/** Painted wood, each pedestal's colour on its instance. */
export const pedestal = new MeshStandardMaterial({ name: 'core.hallPedestal', roughness: 0.6 });
const linear = (hex: string, by = 1): InstanceColour => { const { r, g, b } = new Color(hex); return [Math.min(1, by * r), Math.min(1, by * g), Math.min(1, by * b)]; };
const PALE = linear('#c9c4b8');
const CHARCOAL = linear('#2f302c');
const LABEL = linear('#f3ede6');
const CENTRE = 467594;

type Form = 'bare' | 'painted' | 'seated';
const MESH: Readonly<Record<Form, () => BufferGeometry>> = { bare: bareVirgin, painted: paintedVirgin, seated: seatedVirgin };

/** A statue at its record's size in its form, its colour times `tint`, on a pedestal `high`. */
const shown = (form: Form, tint: InstanceColour, high: number) => (entry: PlaceholderEntry, at: Placement): ArtPiece[] => {
  const { h, w, d } = entry.size;
  const own = form === 'seated' ? VIRGIN.seated : VIRGIN.standing;
  const turn = new Matrix4().makeRotationY(at.facing);
  const box = (y: number, bw: number, bh: number, bd: number, colour: InstanceColour, out = 0): ArtPiece => ({
    geometry: unitBox(), role: 'plinth', colour, matrix: turn.clone().setPosition(at.x + out * Math.sin(at.facing), at.floor + y, at.z + out * Math.cos(at.facing)).multiply(new Matrix4().makeScale(bw, bh, bd)),
  });
  const statue: ArtPiece = {
    geometry: MESH[form](), role: 'object', material: hallStatue, colour: tint,
    matrix: turn.clone().setPosition(at.x, at.floor + high, at.z).multiply(new Matrix4().makeScale(w / own.w, h, d / own.d)),
  };
  if (at.id === CENTRE) return [statue, box(0, 1.24, 0.16, 1.04, CHARCOAL), box(0.16, 1.2, high - 0.16, 1, CHARCOAL), box(high - 0.36, 0.2, 0.26, 0.012, LABEL, 0.5)];
  return [statue, box(0, Math.max(0.42, w + 0.08), high, Math.max(0.36, d + 0.1), PALE)];
};

/** A statue in the arch of bay `bay` from the west, on the north or the south side, by the pier at the arch's west end: it faces the visitor who comes from the Great Hall, or the nave. */
const inArch = (id: number, bay: number, side: 1 | -1, form: Form, colour: string, high: number, toNave = false): Placement => ({
  id, x: side * HALL_PIER_X, z: (MIDDLES[bay] ?? 0) - ARCADE.half + 0.42, floor: L1, facing: -side * (toNave ? 1.25 : 0.35), show: shown(form, linear(colour, 1.2), high),
});
export const MEDIEVAL_STATUES: readonly Placement[] = [
  { id: CENTRE, x: 0.05, z: -92.61, floor: L1, facing: 0, show: shown('seated', [1, 1, 1], 1.23) },
  { id: 463706, x: 10.8, z: VAUX_HALL_EAST_Z - 0.55, floor: L1, facing: Math.PI, show: shown('seated', [0.86, 0.72, 0.66], 0.6) },
  inArch(466144, 5, 1, 'painted', '#dcd2c2', 1.2), inArch(467992, 4, 1, 'bare', '#957861', 1.2), inArch(467996, 3, 1, 'painted', '#c0aa94', 1.3), inArch(468046, 2, 1, 'painted', '#d8c0a4', 1.4, true),
  inArch(467743, 5, -1, 'bare', '#a98a70', 1.2), inArch(474389, 4, -1, 'bare', '#9c8a69', 1.2), inArch(466582, 3, -1, 'bare', '#cbb699', 1.4), inArch(463969, 2, -1, 'bare', '#d4bfa6', 1.4, true),
  inArch(467508, 1, 1, 'painted', '#a88f78', 1.4), inArch(464593, 1, -1, 'bare', '#c8af92', 1.4),
];
