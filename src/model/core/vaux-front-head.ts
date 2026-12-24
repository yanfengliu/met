/**
 * The pointed head of an arch in the old west front (vaux-front.ts), measured in exterior-images.md #62 and #61: fifteen voussoirs from the impost band to
 * the crown, seven of them rock-faced dark granite standing out of the wall between eight smooth white ones; a soffit in which both turn in; a smooth
 * chamfered order; and, deep in it, a wall striped in brick and cream stone.
 * Drawn in a bay's own frame: u to the right of its middle as one sees it from the court, y in world metres, t in from the brick's face. A bay's two halves
 * mirror each other, so only its right half is drawn here, and vaux-front.ts mirrors it.
 */
import { skin } from '../roche-south/lehman-finish.js';
import type { Fit } from '../roche-south/lehman-fit.js';
import type { Run, Skin, V3 } from '../roche-south/lehman-run.js';
import type { P2 } from '../roche-south/poly.js';

export type C = readonly [u: number, y: number, t: number];

/** The springing, world Y: the impost band's top. */
export const FRONT_SPRING_Y = 10.4;
/** Half the opening in the brick, half the clear way between the jambs, and the chamfer between: how far in the smooth order stands and where it ends. */
export const HALF = 1.722;
export const CLEAR_HALF = 1.342;
export const CHAMFER = 0.1;
export const ORDER_T = 0.3;
/** The striped wall's depth. */
const BACK_T = 0.5;
/** Where the voussoirs' outer edge stands on the band. */
export const OUTER_HALF = 2.425;
/** Half a bay, and the brick's top under the cornice. */
export const BAY_HALF = 2.9;
export const BRICK_TOP_Y = 15.1;

/** The front's stones and its brick (true reflectances; exterior.md [C7] holds the photographs' ratios). */
export const FRONT = Object.freeze({
  brick: skin('brick', '#95533f'),
  stripes: skin('brick', '#95533f', 1),
  white: skin('dressed', '#cdc9c0'),
  band: skin('dressed', '#c2bcaf'),
  dark: skin('rock', '#757370'),
  plaster: skin('paint', '#dde5e6'),
});

/** One half of a two-centred arch: its centre lies `c` beyond the middle, `r` is its radius and `end` its angle at the crown. */
interface Curve {
  readonly c: number;
  readonly r: number;
  readonly end: number;
}
const curve = (half: number, rise: number): Curve => {
  const c = (rise * rise - half * half) / (2 * half);
  return { c, r: half + c, end: Math.atan2(rise, c) };
};
const within = (o: Curve, by: number): Curve => ({ c: o.c, r: o.r - by, end: Math.acos(o.c / (o.r - by)) });
/** The point a share f of the way from the springing to the crown. */
const on = (o: Curve, f: number, t: number): C => [o.r * Math.cos(f * o.end) - o.c, FRONT_SPRING_Y + o.r * Math.sin(f * o.end), t];

/** M (#62, enlarged twelve times): the arch's inner and outer edge, 1.722 m and 2.425 m from the middle at the springing, 2.03 m and 3.33 m over it at the crown. */
const INNER = curve(HALF, 2.03);
const OUTER = curve(OUTER_HALF, 3.33);
/** M: the joints from the springing up, as shares of each edge; the last stone, the dark key, runs over the crown. */
const IN_JOINTS = [0, 0.142, 0.26, 0.42, 0.535, 0.695, 0.813, 0.965] as const;
const OUT_JOINTS = [0, 0.12, 0.235, 0.366, 0.481, 0.62, 0.745, 0.897] as const;
/** The smooth order: a face 0.28 m wide, a chamfer, and the return to the striped wall. */
const ORDER = within(INNER, HALF - CLEAR_HALF - CHAMFER);
const ORDER_INNER = within(INNER, HALF - CLEAR_HALF);
/** How far the dark stones' broken faces stand out, and how far within their edges. */
const PROUD = 0.035;
const DRAFT = 0.032;

const middle = (a: number, b: number): number => (a + b) / 2;
/** Every stone's joints and its middle: the shares at which each curve is broken, one after another. */
const breaks = (joints: readonly number[]): number[] => joints.flatMap((f, k) => (k + 1 < joints.length ? [f, middle(f, joints[k + 1] ?? 1)] : [f, 1]));
const IN = breaks(IN_JOINTS);
const OUT = breaks(OUT_JOINTS);

/** The voussoirs' outer edge on the right, from the band to the crown: the brick round them ends on the same points. */
export const outerEdge = (): C[] => OUT.map((f) => on(OUTER, f, 0));

/** A bent face's corner: its place, the way the surface faces there (u, y, t), its place on the finish, and the share of the day's light it goes without. */
type Corner = readonly [at: C, way: C, place: P2, missed: number];

/** Draws pieces of the front about one bay's middle, `s` along the front's run. */
export class Bay {
  constructor(private readonly fit: Fit, private readonly run: Run, private readonly s: number) {}

  private world([u, y, t]: C): V3 {
    return this.run.at(this.s + u, y, -t);
  }

  /** A flat face, its corners counter-clockwise from its front, the first of which sees every other; `missed` says what light each goes without. */
  flat(own: Skin, corners: readonly C[], place: (c: C, along: number) => P2, missed?: (c: C) => number): void {
    this.fit.face(corners.map((c) => this.world(c)), corners.map((c) => place(c, this.s + c[0])), own, missed && corners.map(missed));
  }

  /** A bent face, its corners as in `flat`. */
  bent(own: Skin, corners: readonly Corner[]): void {
    const { ux, uz } = this.run;
    this.fit.bent(corners.map(([at, [u, y, t], place, missed]) => [this.world(at), [u * ux + t * uz, y, u * uz - t * ux], place, missed]), own);
  }
}

const tinted = (own: Skin, by: number): Skin => ({ ...own, rgb: [own.rgb[0] * by, own.rgb[1] * by, own.rgb[2] * by] });

/** A stone's outline from the front: the middle of its inner edge first, which sees every corner, then its corners from the lower inner one round. */
function outline(k: number, grow: number, t: number): C[] {
  const [i, o] = [within(INNER, -grow), within(OUTER, grow)];
  const share = (list: readonly number[], n: number, of: Curve): number => (list[n] ?? 1) + (n === 2 * k ? grow : n === 2 * k + 2 ? -grow : 0) / (of.r * of.end);
  const p = (list: readonly number[], n: number, of: Curve): C => on(of, share(list, n, of), t);
  return [p(IN, 2 * k + 1, i), p(IN, 2 * k, i), p(OUT, 2 * k, o), p(OUT, 2 * k + 1, o), p(OUT, 2 * k + 2, o), p(IN, 2 * k + 2, i)];
}

/** A dark stone's face: broken granite standing out of the wall, with slanting sides from the joints. `up` runs from the arch's edge, `along` round it. */
function rock(bay: Bay, k: number, round: readonly C[], face: readonly C[], seed: number): void {
  const own = { ...FRONT.dark, seed };
  const place = ([u, y]: C): P2 => {
    const x = u + INNER.c;
    const h = y - FRONT_SPRING_Y;
    return [Math.atan2(h, x) * INNER.r + k, Math.hypot(x, h) - INNER.r];
  };
  bay.flat(own, face, place);
  round.forEach((a, i) => {
    const n = (i + 1) % round.length;
    const [b, c, d] = [round[n] ?? a, face[n] ?? a, face[i] ?? a];
    bay.flat(own, [a, b, c, d], place);
  });
}

/** Half a head: its voussoirs, their soffits, the order and the striped wall. */
export function halfHead(bay: Bay): void {
  const white = (k: number): Skin => tinted(FRONT.white, 1 + 0.05 * Math.sin(7 * k));
  for (let k = 0; k < 8; k++) {
    const dark = k % 2 === 1;
    const flat = outline(k, 0, 0);
    // The key is one stone over both halves: this one's side of it is open at the middle.
    if (k === 7) key(bay, k);
    else if (dark) rock(bay, k, flat, outline(k, DRAFT, -PROUD), k);
    else bay.flat(white(k), flat, ([u, y]) => [u + k, y - (k === 0 ? FRONT_SPRING_Y : 3)]);
    // The soffit: both stones turn in to the smooth order.
    for (const n of k === 7 ? [14] : [2 * k, 2 * k + 1]) {
      const [f, g] = [IN[n] ?? 0, IN[n + 1] ?? 1];
      const corner = (share: number, t: number): Corner => {
        const a = share * INNER.end;
        // Rays find more light here than the field, whose steps are wider than the wall is deep: a seventh more by the springing, two fifths by the crown.
        return [on(INNER, share, t), [-Math.cos(a), -Math.sin(a), 0], [a * INNER.r + k, dark ? -t : 0.4 + t], (t === 0 ? -0.3 : 0) - 0.3 * share];
      };
      bay.bent(dark ? { ...FRONT.dark, seed: k } : white(k), [corner(f, ORDER_T), corner(f, 0), corner(g, 0), corner(g, ORDER_T)]);
    }
  }
  // The order's face and the striped wall stand under the arch: the light from the glass overhead misses them the more, the nearer the crown (M: in #60 the order's
  // face has 0.65 of the white stones' brightness at the springing and 0.13 at the crown, the lowest cream stripe 0.7 and the highest 0.4; rays agree).
  const long = INNER.r * INNER.end;
  for (let n = 0; n < 15; n++) {
    const [f, g] = [IN[n] ?? 0, IN[n + 1] ?? 1];
    const at = (o: Curve, share: number, t: number, radial: number, front: number, up: number): Corner => {
      const a = share * o.end;
      return [on(o, share, t), [-Math.cos(a) * radial, -Math.sin(a) * radial, -front], [share * long, up], radial === 0 ? 0.2 + 0.63 * share : 0.15];
    };
    const slant = Math.SQRT1_2;
    bay.bent(FRONT.band, [at(ORDER, f, ORDER_T, 0, 1, 3.1), at(INNER, f, ORDER_T, 0, 1, 3.38), at(INNER, g, ORDER_T, 0, 1, 3.38), at(ORDER, g, ORDER_T, 0, 1, 3.1)]);
    const inner = ORDER_T + CHAMFER;
    bay.bent(FRONT.band, [at(ORDER_INNER, f, inner, slant, slant, 2.96), at(ORDER, f, ORDER_T, slant, slant, 3.1), at(ORDER, g, ORDER_T, slant, slant, 3.1), at(ORDER_INNER, g, inner, slant, slant, 2.96)]);
    bay.bent(FRONT.band, [at(ORDER_INNER, f, BACK_T, 1, 0, 2.86), at(ORDER_INNER, f, inner, 1, 0, 2.96), at(ORDER_INNER, g, inner, 1, 0, 2.96), at(ORDER_INNER, g, BACK_T, 1, 0, 2.86)]);
  }
  const upright = ([, y]: C, along: number): P2 => [along, y - FRONT_SPRING_Y];
  bay.flat(FRONT.stripes, [[0, FRONT_SPRING_Y, BACK_T], ...IN.map((f) => on(ORDER_INNER, f, BACK_T))], upright, ([u, y]) => (u === 0 && y === FRONT_SPRING_Y ? 0.1 : 0.3 + 0.17 * (y - FRONT_SPRING_Y)));
}

/** Half the key: the dark stone over the crown, its flat outline and its broken face each cut off at the middle. */
function key(bay: Bay, seed: number): void {
  const [f, g] = [IN[14] ?? 0, OUT[14] ?? 0];
  const [i, o] = [within(INNER, -DRAFT), within(OUTER, DRAFT)];
  const round: C[] = [on(INNER, 1, 0), on(INNER, f, 0), on(OUTER, g, 0), on(OUTER, 1, 0)];
  const face: C[] = [on(i, 1, -PROUD), on(i, f + DRAFT / (i.r * i.end), -PROUD), on(o, g + DRAFT / (o.r * o.end), -PROUD), on(o, 1, -PROUD)];
  const own = { ...FRONT.dark, seed };
  const place = ([, y]: C, along: number): P2 => [along, y - FRONT_SPRING_Y - 2.03];
  bay.flat(own, face, place);
  for (let k = 0; k < 3; k++) {
    const [a, b, c, d] = [round[k], round[k + 1], face[k + 1], face[k]];
    if (a && b && c && d) bay.flat(own, [a, b, c, d], place);
  }
}
