/**
 * The near set of the detail layer (docs/design/spec.md, Page: Detail layer): which objects with a detailed form the page draws in detail for an eye,
 * as a pure function of the objects, the eye, the objects drawn in detail now and the section cut.
 * - An object is near within its reach of the eye, measured to its cheap piece's world box (0 inside it); one drawn in detail now stays near out to
 *   `hold` times its reach, so walking to and fro at its edge does not swap its forms each frame.
 * - Under the section cut an object whose box reaches over the cut is not near: the cut passing through it, its cheap form keeps its cap; wholly over
 *   the cut, neither form is drawn.
 * - The near objects rank by their distance over their reach, a drawn one's times `keep`, ties by index; the layer draws the longest run of them in
 *   that order whose triangles and draw calls (one an object) fit the budget, so a nearer object is never left out for a farther one, and one that
 *   does not fit ends the run.
 * - Ahead: the objects within `lead` times their reach that are not drawn, in rank order, so the layer can build their forms before they are near.
 * The budget is the layer's own share of the walking frame (docs/design/spec.md, Budgets): NEAR's 250,000 triangles and 32 draw calls.
 */

/** A point or a corner, world metres. */
interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** What the rule reads of an object: its cheap piece's world box, its reach and its form's declared triangles. */
export interface NearObject {
  readonly box: { readonly min: Point; readonly max: Point };
  readonly reach: number;
  readonly triangles: number;
}

export interface NearRule {
  /** How far past its reach, as a multiple of it, an object drawn in detail stays near. */
  readonly hold: number;
  /** What a drawn object's rank is multiplied by. */
  readonly keep: number;
  /** How far ahead, as a multiple of its reach, an object's form is built before it is near. */
  readonly lead: number;
  /** The most triangles and draw calls the detailed forms drawn at once may have. */
  readonly triangles: number;
  readonly calls: number;
}

/** The page's rule (see the header). */
export const NEAR: NearRule = Object.freeze({ hold: 1.15, keep: 0.85, lead: 1.4, triangles: 250_000, calls: 32 });

export interface NearSet {
  /** The objects to draw in detail, by index, in rank order. */
  readonly wanted: readonly number[];
  /** The objects whose forms to build ahead, by index, in rank order. */
  readonly ahead: readonly number[];
  /** The triangles and draw calls of the wanted objects' forms. */
  readonly triangles: number;
  readonly calls: number;
}

/** Metres from `eye` to the box, 0 inside it. */
export function distanceTo(box: NearObject['box'], eye: Point): number {
  const dx = Math.max(box.min.x - eye.x, 0, eye.x - box.max.x);
  const dy = Math.max(box.min.y - eye.y, 0, eye.y - box.max.y);
  const dz = Math.max(box.min.z - eye.z, 0, eye.z - box.max.z);
  return Math.hypot(dx, dy, dz);
}

/** The near set of `objects` for `eye`, with `drawn` the objects drawn in detail now and `cut` the section cut's height, or null with no cut. */
export function nearSet(objects: readonly NearObject[], eye: Point, drawn: ReadonlySet<number>, cut: number | null, rule: NearRule = NEAR): NearSet {
  const near: { readonly index: number; readonly rank: number }[] = [];
  const further: { readonly index: number; readonly rank: number }[] = [];
  objects.forEach((object, index) => {
    if (cut !== null && object.box.max.y > cut) return;
    const distance = distanceTo(object.box, eye);
    const held = drawn.has(index);
    const rank = (distance / object.reach) * (held ? rule.keep : 1);
    if (distance <= object.reach * (held ? rule.hold : 1)) near.push({ index, rank });
    else if (distance <= object.reach * rule.lead) further.push({ index, rank });
  });
  const order = (a: { index: number; rank: number }, b: { index: number; rank: number }): number => a.rank - b.rank || a.index - b.index;
  near.sort(order);
  const wanted: number[] = [];
  let triangles = 0;
  for (const { index } of near) {
    const cost = objects[index]?.triangles ?? Infinity;
    if (triangles + cost > rule.triangles || wanted.length + 1 > rule.calls) break;
    wanted.push(index);
    triangles += cost;
  }
  const ahead = [...near.slice(wanted.length), ...further].sort(order).map(({ index }) => index).filter((index) => !drawn.has(index));
  return { wanted, ahead, triangles, calls: wanted.length };
}
