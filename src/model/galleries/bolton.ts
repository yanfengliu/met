/**
 * William Jay and John Bolton, Jubal and Miriam, 2019.569. The dark upright frame divides the three lights and runs
 * into the tracery round the instruments. Coordinates read from DP214425, straightened to 240 by 432, down from
 * the apex and across from the centre. The recorded metres are applied by piecesOf. See docs/research/galleries.md.
 */
import { BufferGeometry, Vector3 } from 'three';

import { MeshBuilder } from '../lib/builder.js';
import type { V2 } from '../lib/builder.js';
import { capWithSheets, sheet } from '../lib/sheet.js';

export const BOLTON = 7874;
type Loop = readonly V2[];
const rise: Loop = [[120, 432], [120, 191], [118, 164], [113, 138], [104, 111], [92, 86], [77, 63], [58, 41], [32, 19]];
const reflected = (arc: Loop): Loop => arc.map(([x, y]): V2 => [-x, y]).reverse();
const pointed = (arc: Loop, top: number): Loop => [...arc, [0, top], ...reflected(arc)];
const outside = pointed(rise, 0);
const lancet = pointed([[34, 421], [34, 233], [30, 222], [14, 216], [20, 204]], 184);

/** Openings in order of the pane numbers used for the vitreous paint in bolton-glass.ts. */
const openings: Loop[] = [-78, 0, 78].map((cx) => lancet.map(([x, y]): V2 => [cx + x, y]));
for (const arch of [
  [[39, 207], [64, 188], [72, 174], [71, 157], [62, 142], [39, 121], [13, 142], [5, 154], [6, 175], [14, 188]],
  [[79, 144], [88, 118], [85, 94], [69, 70], [51, 53], [43, 86], [47, 108], [62, 126]],
  [[92, 187], [104, 197], [112, 187], [109, 155], [95, 113], [81, 152], [82, 173]],
  [[40, 78], [46, 57], [45, 42], [37, 31], [24, 27], [13, 30], [5, 41], [6, 53], [15, 65]],
] as const) openings.push(reflected(arch), arch);
openings.push(pointed([[12, 126], [30, 113], [35, 88], [26, 77], [8, 69]], 60), [[0, 30], [17, 23], [0, 12], [-17, 23]]);

const placed = (loop: Loop, z: number): Vector3[] => loop.map(([x, y]) => new Vector3(x / 240, 1 - y / 432, z));

/** The splay of each opening narrows to a leaded light 2 cm thick. The two sides share its perimeter
 * at the rebate, so the frame and the glazing enclose one solid with no hidden overlapping parts. */
export function boltonWindow(): BufferGeometry {
  const b = new MeshBuilder();
  const tags: number[] = [];
  const mark = (part: number): void => { while (tags.length < b.vertexCount) tags.push(part); };
  const narrow = openings.map((loop, i) => {
    const mean = (k: 0 | 1): number => loop.reduce((s, p) => s + p[k], 0) / loop.length;
    const x0 = mean(0), y0 = i < 3 ? 300 : mean(1);
    return loop.map(([x, y]): V2 => [x0 + (x - x0) * .943, y0 + (y - y0) * (i < 3 ? .98 : .938)]);
  });
  const rebate = .0625;
  b.grid([placed(outside, -.5), placed(outside, .5)], { flat: true, wrapU: true });
  mark(-1);
  for (const side of [1, -1] as const) {
    const plane = (edge: Loop, holes: readonly Loop[], depth: number): void => {
      const points = (ring: Loop): V2[] => ring.map(([x, y]): V2 => [side * x / 240, 1 - y / 432]);
      b.planar(points(edge), holes.map(points), new Vector3(0, 0, side * depth), new Vector3(side, 0, 0), new Vector3(0, 1, 0));
    };
    plane(outside, openings, .5);
    mark(0);
    narrow.forEach((pane, i) => {
      const edge = openings[i];
      if (!edge) throw new Error('Missing Bolton tracery');
      b.grid([placed(edge, side * .5), placed(pane, side * rebate)], { flat: true, wrapU: true, flip: side < 0 });
      mark(-2);
      plane(pane, [], rebate);
      mark(i + 1);
    });
  }
  const form = b.build();
  form.name = 'bolton-704';
  const uv = form.getAttribute('uv');
  tags.forEach((part, i) => uv.setXY(i, part, 0));
  return form;
}

/** Only the two upright painted faces of each outer lancet stand apart. Keep the reveals in the
 * frame, whose crossings along vertical lines are unchanged. All three share the original vertices. */
export function boltonPanels(): Record<'whole' | 'frame' | 'jubal' | 'miriam', BufferGeometry> {
  const whole = boltonWindow();
  const { index } = whole;
  if (!index) throw new Error('Missing window triangles.');
  const pane = whole.getAttribute('uv');
  const part = (panel: 1 | 2 | 3): BufferGeometry => {
    const form = new BufferGeometry();
    form.name = whole.name + '-' + String(panel);
    for (const key of ['position', 'normal', 'uv']) form.setAttribute(key, whole.getAttribute(key));
    const corners: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const id = pane.getX(index.getX(i));
      if ((id === 1 || id === 3 ? id : 2) === panel) corners.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    }
    return form.setIndex(corners);
  };
  const frame = part(2);
  capWithSheets(frame, whole);
  return { whole, frame, jubal: sheet(part(1)), miriam: sheet(part(3)) };
}
