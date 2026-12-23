/**
 * The choir screen from Valladolid Cathedral, about 1763, attributed to Rafael Amezúa (Met 56.234.1, object 201926): wrought iron, gilded and painted, on a
 * limestone base, 15.85 m high and 12.80 m wide (interior.md), set up in the Medieval Sculpture Hall in 1956. After the photographs interior-images.md #29,
 * #P8 and #72, the first a level view square to it whose full size was read row by row and scaled by the height from the floor to the cross: three tiers of turned iron
 * balusters (./choir-bars.ts), the lowest with an arched gate standing open (./choir-gate.ts), each tier under a gilded frieze (./choir-frieze.ts), and a gilded cresting a
 * third of the screen's height (./choir-crest.ts, ./choir-crest-sides.ts). Either half is the other turned round, but for the gate's leaves.
 */
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { artworkKit, FIT_OUT } from '../collection/fit-out.js';
import { sheet } from '../lib/index.js';
import { drawn, drawnOnce, Pen, tone } from '../mmw/armor-mesh.js';
import type { P2, P3 } from '../mmw/armor-mesh.js';
import { hallStone } from '../mmw/armor-relief.js';
import { balusters, barHeads } from './choir-bars.js';
import { middle } from './choir-crest.js';
import { end, side } from './choir-crest-sides.js';
import { friezes } from './choir-frieze.js';
import { gate, gateHead, lace, railing } from './choir-gate.js';
import { screenMetal } from './choir-metal.js';
import { L1, SCREEN_Z } from './constants.js';
import { placed } from './shapes.js';

export { GATE_CLEAR } from './choir-gate.js';

/** The base's limestone, weathered (#72: about 0.75 of the floor's value beside it), and its panels' fields. */
const STONE = tone('#9a9283');
const FIELD = tone('#857b69');
const PALE = tone('#aea696');
/** Half the base's depth, as its scrolled ends' in proportion; no photograph shows it from the side. */
const DEEP = 0.25;

/** A framed panel on both faces of a block: a raised moulding round a darker field. */
function panel(pen: Pen, x0: number, y0: number, x1: number, y1: number): void {
  for (const s of [-1, 1]) {
    const rect = (inset: number, z: number): P3[] => {
      const at: P3[] = [[x0 + inset, y0 + inset, s * z], [x1 - inset, y0 + inset, s * z], [x1 - inset, y1 - inset, s * z], [x0 + inset, y1 - inset, s * z]];
      return s > 0 ? at : at.reverse();
    };
    const rings = [rect(0, DEEP), rect(0.02, DEEP + 0.022), rect(0.045, DEEP + 0.004)];
    pen.use(PALE);
    for (let r = 0; r < 2; r += 1) {
      const [a = [], b = []] = [rings[r], rings[r + 1]];
      for (let k = 0; k < 4; k += 1) {
        const [p, q, u, v] = [a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]];
        if (p !== undefined && q !== undefined && u !== undefined && v !== undefined) pen.face([p, q, u, v]);
      }
    }
    pen.use(FIELD).face(rings[2] ?? []);
  }
}

/** The base's half: a block beside the gate and another at the end, their ends scrolled, a low wall between them, all on one course. */
const base = (): BufferGeometry => drawn('choir-base', (pen) => {
  const scrolled = (x: number, s: 1 | -1): P2[] => [[x, 0.44], [x, 0.55], [x - s * 0.02, 0.6], [x - s * 0.085, 0.66], [x - s * 0.075, 0.76], [x - s * 0.03, 0.82], [x - s * 0.01, 0.9]].map(([a = 0, b = 0]): P2 => [a, b]);
  const block = (x0: number, x1: number, plain: boolean): void => {
    const right: P2[] = plain ? [[x1, 0.17], [x1, 0.9]] : [[x1, 0.17], ...scrolled(x1, 1)];
    pen.use(STONE).board([...right, ...scrolled(x0, -1).reverse(), [x0, 0.17]], -DEEP, DEEP);
    pen.use(PALE).box(x0 - 0.01, 0.9, -DEEP - 0.03, x1 + 0.01, 0.98, DEEP + 0.03);
  };
  block(1.24, 2.63, false);
  block(4.37, 6.48, true);
  pen.use(STONE).box(2.63, 0.17, -DEEP + 0.03, 4.37, 0.44, DEEP - 0.03, 'xXy');
  pen.box(1.08, 0.17, -DEEP, 1.24, 0.44, DEEP, 'Xy');
  pen.box(1.08, 0, -DEEP - 0.03, 6.5, 0.17, DEEP + 0.03, 'y');
  panel(pen, 1.42, 0.25, 2.46, 0.8);
  panel(pen, 1.56, 0.35, 2.32, 0.7);
  panel(pen, 4.62, 0.25, 5.33, 0.8);
  panel(pen, 5.7, 0.25, 6.4, 0.8);
  pen.use(PALE);
  for (const z of [-DEEP - 0.015, DEEP]) pen.box(5.44, 0.17, z, 5.59, 0.9, z + 0.015, 'yY');
});

/** The friezes' and the cresting's half, in its metal. */
const crested = (): BufferGeometry => drawnOnce('choir-half', () => {
  const pen = new Pen();
  friezes(pen);
  barHeads(pen);
  lace(pen);
  gateHead(pen);
  railing(pen);
  middle(pen);
  side(pen);
  end(pen);
  return sheet(pen.arms());
});
const leaves = (): BufferGeometry => drawnOnce('choir-gate', () => {
  const pen = new Pen();
  gate(pen);
  return sheet(pen.arms());
});

export function choirScreen(plain: Kit): void {
  // The screen is one object of the collection (The Met's 201926): every piece of it, its base included, carries the artwork's tag, so a look or a click on
  // it shows its card.
  const kit = artworkKit(plain, FIT_OUT.choirScreen);
  for (const turn of [0, Math.PI]) {
    kit.add(crested(), screenMetal, placed(0, L1, SCREEN_Z, turn));
    kit.add(base(), hallStone, placed(0, L1, SCREEN_Z, turn));
  }
  kit.add(leaves(), screenMetal, placed(0, L1, SCREEN_Z));
  for (const { geometry, x, y, high } of balusters()) kit.add(geometry, screenMetal, placed(x, L1 + y, SCREEN_Z, 0, [1, high, 1]));
}
