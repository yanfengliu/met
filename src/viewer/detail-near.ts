/**
 * The near set of the detail layer (docs/design/spec.md, Page: Detail layer): which objects with a detailed form the page draws by the layer, and in
 * which of their forms, as a pure function of the objects, the eye and its direction, the forms drawn now and the section cut.
 * - An object has a detailed form and may have a mid form, a coarser one with a longer reach (src/build/types.ts `DetailForm`). It is near within its
 *   outer reach of the eye, its mid form's or, with none, its detailed form's, measured to its cheap piece's world box (0 inside it); one drawn now
 *   stays near out to `hold` times that reach, so walking to and fro at its edge does not swap its forms each frame.
 * - Under the section cut an object whose cheap form the cut caps is not near while its box reaches over the cut: the cut passing through it, its
 *   cheap form keeps its cap. One whose cheap form the cut leaves open (`open`: a sheet, as an armour's far form is) is near while its box's bottom
 *   is under the cut. Wholly above it neither is near.
 * - The permanent sculpture and armour take their places first when close and in view. Gallery works carry one more point of rank. Within each group,
 *   rank is distance divided by reach plus the sculpture’s gaze penalty, times `keep` while drawn, ties by index. Each takes a first
 *   step, its mid form (its detailed form when it has none), one draw call; and one with a mid form that is within its detailed form's reach (out
 *   to `hold` times it while drawn in that form) takes a near step straight after, its detailed form for its mid form, no call more. Steps are
 *   taken while their triangles and draw calls fit the budget: the first first step that does not fit ends the run, and the first near step that
 *   does not fit stops every later near step while the first steps go on. So, in rank order, the objects drawn are a run that ends only at one
 *   whose first form does not fit after the forms before it, and from the stop on every object with a mid form is drawn in it, while one with none
 *   still takes its detailed form as its first step. Rank order is distance order only among objects that share their reaches, none of them
 *   drawn: a farther object can be drawn finer than a nearer one with a shorter mid reach, or not drawn, or with a mid form where it has none.
 * - Ahead: every form of an object within its lead (`leadOf`) that is neither wanted nor drawn now, in rank order, an object's mid form before its
 *   detailed one, so that the layer can build the forms before they are drawn, and has the mid form of an object drawn in detail. A form's lead is
 *   `lead` times its reach, or its reach and `leadSeconds` of walking at `speed`, whichever is farther: a walker reaches a form's reach no sooner
 *   than `leadSeconds` after it is asked for, so a form built and taken up within that is drawn from its reach on (follow-up 2 to work unit 35's
 *   third armour: 35739's detailed form, asked for at 1.4 times its 3 m reach, came 2.3 m off, after 0.95 s at a walk).
 *   On a direct approach to the largest two-tier objects allow four seconds for the second form. This affects only building ahead.
 * The budget is the layer's own share of the walking frame (docs/design/spec.md, Budgets): NEAR's 250,000 triangles and 32 draw calls.
 */
import type { DetailForm } from '../build/types.js';

/** A point or a corner, world metres. */
interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** What the rule reads of a form: its reach and its declared triangles. */
export interface NearForm {
  readonly reach: number;
  readonly triangles: number;
}

/**
 * What the rule reads of an object: its cheap piece's world box, its detailed form (its own reach and triangles), its mid form, if it has one, and
 * whether the section cut leaves its cheap form open, with no cap (src/viewer/section-cut.ts `opensUnderCut`; absent, it caps it).
 */
export interface NearObject extends NearForm {
  readonly box: { readonly min: Point; readonly max: Point };
  readonly sculpture?: boolean;
  readonly exhibit?: boolean;
  readonly mid?: NearForm;
  readonly open?: boolean;
}

/** True only if a whole exhibit lies behind an opaque partition. */
export type Screened = (box: NearObject['box'], eye: Point, radius?: number) => boolean;

/** Which form of an object the layer draws: 'near' its detailed form, 'mid' its mid form. */
export type NearTier = 'mid' | 'near';

/** One form of one object: the object's index and the form. */
export interface NearStep {
  readonly index: number;
  readonly tier: NearTier;
}

export interface NearRule {
  /** How far past its reach, as a multiple of it, a form drawn now stays near. */
  readonly hold: number;
  /** What a drawn object's rank is multiplied by. */
  readonly keep: number;
  /** How far ahead, as a multiple of its reach, a form is built before it is near. */
  readonly lead: number;
  /** And at least how many seconds ahead of its reach at `speed`, metres a second, the walker's walk (src/walk/walker.ts `MOTION`). */
  readonly leadSeconds: number;
  readonly speed: number;
  /** The most triangles and draw calls the forms the layer draws at once may have. */
  readonly triangles: number;
  readonly calls: number;
}

/**
 * The page's rule (see the header). Its `leadSeconds` covers a detailed form's time from its ask to its first frame on this machine, the build in the
 * worker and its upload, with half again for a slower one: 35739's, the largest, took 0.95 s from its ask to its first frame in detail.spec's walk.
 */
export const NEAR: NearRule = Object.freeze({ hold: 1.15, keep: 0.85, lead: 1.4, leadSeconds: 1.5, speed: 2, triangles: 250_000, calls: 32 });

/** How far from its object a form of reach `reach` is built ahead: `lead` times its reach, or its reach and `leadSeconds` at `speed`, the farther. */
export function leadOf(reach: number, rule: NearRule = NEAR): number {
  return Math.max(reach * rule.lead, reach + rule.speed * rule.leadSeconds);
}

export interface NearSet {
  /** The objects to draw by the layer, by index, in rank order, and the form each is drawn in, in the same order. */
  readonly wanted: readonly number[];
  readonly tiers: readonly NearTier[];
  /** The forms to build ahead, in rank order. */
  readonly ahead: readonly NearStep[];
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

/** An object's forms, its first one first: its mid form and its detailed form, or its detailed form alone. */
function formsOf(object: NearObject): readonly (readonly [NearTier, NearForm])[] {
  return object.mid === undefined ? [['near', object]] : [['mid', object.mid], ['near', object]];
}

/** What the rule reads of an object whose cheap piece's world box is `box`, declared detailed by `detail`, its cheap form left open by the cut or not. */
export function nearObject(box: NearObject['box'], detail: DetailForm, open = false): NearObject {
  const mid = detail.mid === undefined ? {} : { mid: { reach: detail.mid.reach, triangles: detail.mid.triangles } };
  return { box, reach: detail.reach, triangles: detail.triangles, ...mid, open, ...(detail.record['work'] === undefined ? {} : { exhibit: true }), sculpture: detail.record.kind === 'sculpture' };
}

/** In a court the visitor may stand closer to the figure behind them than to
 * the one they face. Count how far the gaze misses the latter's box at its
 * centre depth, relative to eye distance. This gives a wide plateau over the
 * figure and a smooth change as the visitor pans. The far side of a turn
 * costs more than the greatest distance rank even after the hold factor. */
function gazePenalty({ min, max }: NearObject['box'], eye: Point, forward: Point): number {
  const x = (max.x + min.x) * .5 - eye.x;
  const y = (max.y + min.y) * .5 - eye.y;
  const z = (max.z + min.z) * .5 - eye.z;
  const t = x * forward.x + y * forward.y + z * forward.z;
  const r = Math.hypot(x, y, z);
  if (r < 1e-6) return 0;
  const miss = distanceTo({ min, max }, { x: eye.x + t * forward.x, y: eye.y + t * forward.y, z: eye.z + t * forward.z });
  return 2 * Math.min(1, (miss + Math.max(0, -t)) / r);
}

/** Ask for expensive second forms sooner when a step closes most of its length on the object. Ignore cuts between cameras and tiny jitter.
 * The mounted armours took a second to build in Chrome. Allow for a queue on a busy machine. */
function closing(object: NearObject, eye: Point, previous: Point | undefined, distance: number, rule: NearRule): boolean {
  if (!previous || !object.mid || object.triangles < 100_000 || distance > object.reach + 4 * rule.speed) return false;
  const step = Math.hypot(previous.x - eye.x, previous.y - eye.y, previous.z - eye.z);
  return step > .001 && step < .5 && distanceTo(object.box, previous) - distance >= .8 * step;
}

/** The near set of `objects` for `eye`, with `drawn` the form each object drawn by the layer now is drawn in, and `cut` the section cut's height, or null. */
export function nearSet(objects: readonly NearObject[], eye: Point, drawn: ReadonlyMap<number, NearTier>, cut: number | null, rule: NearRule = NEAR, forward?: Point, screened?: Screened, previous?: Point, radius = 0): NearSet {
  interface Ranked {
    readonly index: number;
    readonly rank: number;
    readonly distance: number;
  }
  const near: Ranked[] = [];
  const candidates: Ranked[] = [];
  objects.forEach((object, index) => {
    if (cut !== null && (object.open === true ? object.box.min.y >= cut : object.box.max.y > cut)) return;
    const outer = (object.mid ?? object).reach;
    const lead = leadOf(outer, rule);
    const bound = Math.max(outer, outer * rule.hold, lead);
    const { min, max } = object.box;
    if (min.x - eye.x > bound || eye.x - max.x > bound || min.z - eye.z > bound || eye.z - max.z > bound) return;
    const distance = distanceTo(object.box, eye);
    const held = drawn.has(index);
    const isNear = distance <= outer * (held ? rule.hold : 1);
    if (!isNear && distance > lead) return;
    // A cut can expose a work behind a partition. On the whole building, let the walls hide it, even from the prefetch queue.
    if (object.exhibit && cut === null && screened?.(object.box, eye, radius)) return;
    const penalty = forward && object.sculpture ? gazePenalty(object.box, eye, forward) : 0;
    const ranked = { index, rank: (object.exhibit ? 1 : 0) + (distance / outer + penalty) * (held ? rule.keep : 1), distance };
    if (isNear) near.push(ranked);
    candidates.push(ranked);
  });
  const order = (a: Ranked, b: Ranked): number => a.rank - b.rank || a.index - b.index;
  near.sort(order);
  const wanted: number[] = [];
  const tiers: NearTier[] = [];
  let triangles = 0;
  let stopped = false;
  for (const { index, distance } of near) {
    const object = objects[index];
    if (object === undefined) continue;
    const first = object.mid ?? object;
    if (triangles + first.triangles > rule.triangles || wanted.length + 1 > rule.calls) break;
    wanted.push(index);
    tiers.push(object.mid === undefined ? 'near' : 'mid');
    triangles += first.triangles;
    if (object.mid === undefined || stopped || distance > object.reach * (drawn.get(index) === 'near' ? rule.hold : 1)) continue;
    const more = object.triangles - object.mid.triangles;
    if (triangles + more > rule.triangles) {
      stopped = true;
      continue;
    }
    tiers[tiers.length - 1] = 'near';
    triangles += more;
  }
  const chosen = new Map(wanted.map((index, k) => [index, tiers[k]]));
  const ahead: NearStep[] = [];
  for (const { index, distance } of candidates.sort(order)) {
    const object = objects[index];
    if (object === undefined) continue;
    for (const [tier, form] of formsOf(object)) {
      if (chosen.get(index) === tier || drawn.get(index) === tier) continue;
      if (distance <= leadOf(form.reach, rule) || (tier === 'near' && closing(object, eye, previous, distance, rule))) ahead.push({ index, tier });
    }
  }
  return { wanted, tiers, ahead, triangles, calls: wanted.length };
}
