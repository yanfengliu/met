/**
 * The three shaped canvases of gallery 600 (./canvas-shapes.ts) and their gilded frames. A frame follows its canvas's outline as in interior-images.md #42, where
 * it is 0.17 m wide in several stepped mouldings.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { vec } from '../lib/builder.js';
import { MeshBuilder, ProfilePen, sweep, type V2, type V3 } from '../lib/index.js';
import { SHAPES, type Shape } from './canvas-shapes.js';

/** The frame round a shaped canvas: how far it reaches out from the canvas's edge, over it, and out from the wall gap. */
const FRAME = { out: 0.165, over: 0.02, deep: 0.115 } as const;

/** The outline, from the foot's left end and round against the clock as a visitor sees it: metres, x from the middle and y from the catalogue's foot. */
function outline({ w, h, side, top, foot }: Shape): V2[] {
  const mirrored = (half: readonly V2[]): V2[] => [...half, ...half.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])];
  const low = mirrored(foot).map(([x, y]): V2 => [-x, y]);
  const shoulder = top[0]?.[1] ?? 1;
  const points: V2[] = [[-side, 0], ...low, [side, 0], [side, shoulder], ...mirrored(top), [-side, shoulder]];
  return points.map(([x, y]) => [x * w, y * h]);
}

const forms = new Map<string, BufferGeometry>();
function once(key: string, build: () => BufferGeometry): BufferGeometry {
  let made = forms.get(key);
  if (made === undefined) forms.set(key, (made = build()));
  return made;
}

/** The canvas as a closed solid in the unit box of its catalogue size, its painted face on z = 0.5, or undefined for a work that is not one of the three. */
export function shapedCanvas(id: number): BufferGeometry | undefined {
  const shape = SHAPES.get(id);
  if (shape === undefined) return undefined;
  return once(`canvas:${String(shape.h)}`, () => {
    const edge = outline(shape).map(([x, y]): V2 => [x / shape.w, y / shape.h]);
    const b = new MeshBuilder();
    b.planar(edge, [], vec(0, 0, 0.5), vec(1, 0, 0), vec(0, 1, 0));
    b.planar(edge.map(([x, y]): V2 => [-x, y]).reverse(), [], vec(0, 0, -0.5), vec(-1, 0, 0), vec(0, 1, 0));
    edge.forEach(([x0, y0], k) => {
      const [x1, y1] = edge[(k + 1) % edge.length] ?? [0, 0];
      b.polygon([vec(x0, y0, -0.5), vec(x1, y1, -0.5), vec(x1, y1, 0.5), vec(x0, y0, 0.5)]);
    });
    return b.build();
  });
}

/**
 * The frame's section: d out from the canvas's edge, y out from the wall gap. From the outside in (#42): a broad band rounded over its outer edge, a deep
 * hollow that stands in shadow, and a second band that slopes down to the picture (the depths are estimates).
 */
const HOLLOW = [0.092, 0.058] as const;
const SECTION = new ProfilePen(FRAME.out, 0)
  .to(FRAME.out, 0.066)
  .quarter(-0.036, 0.049, true, 5)
  .to(0.112, 0.113)
  .quarter(-0.02, -0.022, true, 3)
  .to(0.087, 0.057)
  .to(0.064, 0.05)
  .to(HOLLOW[1], 0.076)
  .quarter(-0.014, 0.014, true, 3)
  .to(0.028, 0.087)
  .to(-0.006, 0.062)
  .to(-FRAME.over, 0.054)
  .to(-FRAME.over, 0)
  .close();
/** How far across the section, along its surface from the outside of the frame at the wall, the place `d` out from the canvas's edge lies. */
function acrossTo(d: number): number {
  let across = 0;
  let from: V2 = [FRAME.out, 0];
  for (const to of SECTION.points) {
    if (from[0] <= d + 1e-6) break;
    across += Math.hypot(to[0] - from[0], to[1] - from[1]);
    from = to;
  }
  return across;
}
/** Across the section (./frames.ts): where the hollow begins and ends, whose leaf is brown with dirt; the outer band's crest; the inner band's edge on the canvas. */
export const HOLLOW_ACROSS: readonly number[] = HOLLOW.map(acrossTo);
export const CREST_ACROSS = acrossTo(0.112);
export const INNER_ACROSS = acrossTo(-FRAME.over);

export interface ShapedFrame {
  /** In the unit box of the frame's own outer size. */
  readonly geometry: BufferGeometry;
  readonly size: V3;
  /** The frame's foot under the catalogue's foot of the canvas, metres. */
  readonly under: number;
}

const frames = new Map<Shape, ShapedFrame>();
/** The frame that follows a shaped canvas, one piece all round, its texture coordinates in metres along it and across its section. */
export function shapedFrame(id: number): ShapedFrame | undefined {
  const shape = SHAPES.get(id);
  if (shape === undefined) return undefined;
  let frame = frames.get(shape);
  if (frame !== undefined) return frame;
  const path = outline(shape).map(([x, y]): V3 => [x, y, 0]);
  const swept = sweep(SECTION, path, { closed: true, up: [0, 0, 1], profileCreaseDeg: 40 });
  const { min, max } = swept.boundingBox ?? { min: vec(0, 0, 0), max: vec(1, 1, 1) };
  const size: V3 = [2 * Math.max(max.x, -min.x), max.y - min.y, max.z - min.z];
  const b = new MeshBuilder();
  b.append(swept, new Matrix4().makeScale(1 / size[0], 1 / size[1], 1 / size[2]).multiply(new Matrix4().makeTranslation(0, -min.y, -(min.z + max.z) / 2)));
  frame = { geometry: b.build(), size, under: -min.y };
  frames.set(shape, frame);
  return frame;
}
