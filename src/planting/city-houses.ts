/**
 * The kinds of house the Upper East Side is built of, each put up on a plot (./city-kit.ts). All of them are filler: right in kind, size, stuff and in what
 * stands on their roofs, but no house of the city's in particular. `detail` is 2 near the museum, 1 out to where a window is a pixel or two, 0 beyond.
 */
import { CUT, DRESSED, GROUND, LOT, SIDE, SLAB, STYLE, SLATE, COPPER, dim, pick, roofing } from './city-kit.js';
import type { Kit, Look, Plot, Rgb } from './city-kit.js';

export const LIMESTONE: Rgb = [0.475, 0.435, 0.375];
const STONES: readonly Rgb[] = [LIMESTONE, [0.43, 0.39, 0.325], [0.5, 0.46, 0.39]];
/** Brick, by how much of it stands on these avenues: buff and tan, brown, red, grey. */
const BUFFS: readonly Rgb[] = [[0.44, 0.345, 0.235], [0.39, 0.305, 0.21], [0.5, 0.42, 0.31], [0.36, 0.265, 0.17], [0.45, 0.3, 0.165]];
const BROWNS: readonly Rgb[] = [[0.2, 0.125, 0.085], [0.235, 0.155, 0.105], [0.16, 0.105, 0.078], [0.275, 0.19, 0.13]];
const REDS: readonly Rgb[] = [[0.29, 0.135, 0.085], [0.32, 0.175, 0.115], [0.235, 0.108, 0.07], [0.35, 0.2, 0.14]];
const GREYS: readonly Rgb[] = [[0.35, 0.335, 0.31], [0.28, 0.268, 0.25], [0.4, 0.375, 0.335]];
const WHITES: readonly Rgb[] = [[0.62, 0.605, 0.57], [0.56, 0.545, 0.51], [0.58, 0.54, 0.47]];
const BROWNSTONES: readonly Rgb[] = [[0.2, 0.125, 0.09], [0.235, 0.155, 0.115], [0.17, 0.11, 0.085]];
const PAINTED: readonly Rgb[] = [[0.55, 0.53, 0.48], [0.42, 0.42, 0.41], [0.5, 0.45, 0.34], [0.3, 0.32, 0.33]];
const GLASSES: readonly Rgb[] = [[0.15, 0.175, 0.195], [0.1, 0.115, 0.125], [0.21, 0.23, 0.24], [0.16, 0.13, 0.1], [0.12, 0.165, 0.2]];
const METAL: Rgb = [0.3, 0.305, 0.31];
const TAR: Rgb = [0.13, 0.125, 0.12];

type Mix = readonly (readonly [share: number, list: readonly Rgb[]])[];
const PREWAR: Mix = [[0.34, BUFFS], [0.19, BROWNS], [0.22, REDS], [0.11, STONES], [0.07, GREYS], [0.07, WHITES]];
const POSTWAR: Mix = [[0.33, WHITES], [0.2, BUFFS], [0.18, REDS], [0.15, BROWNS], [0.14, GREYS]];
const TOWN: Mix = [[0.27, STONES], [0.2, BROWNSTONES], [0.26, REDS], [0.12, BUFFS], [0.15, PAINTED]];
const TENEMENT: Mix = [[0.5, REDS], [0.2, BROWNS], [0.2, BUFFS], [0.1, PAINTED]];

/** A colour from a mix, each house a little lighter or darker than its neighbour. */
function tintOf({ random }: Kit, mix: Mix): Rgb {
  let r = random();
  const light = 0.88 + 0.24 * random();
  for (const [share, list] of mix) {
    if (r < share) return dim(pick(list, r / share, LIMESTONE), light);
    r -= share;
  }
  return dim(LIMESTONE, light);
}

/** What the small houses on a roof are built of: the house's own brick, more often stucco, white or grey paint, sheet metal or tar. */
function hutTint({ random }: Kit, own: Rgb): Rgb {
  const r = random();
  if (r < 0.36) return dim(own, 0.7 + 0.35 * random());
  if (r < 0.58) return dim(pick(WHITES, random(), LIMESTONE), 0.7 + 0.3 * random());
  if (r < 0.8) return dim(METAL, 0.55 + 0.6 * random());
  return r < 0.9 ? dim(TAR, 0.7) : dim(pick(REDS, random(), own), 0.9);
}

const { front: F, rear: R, few: W, blind: B } = SIDE;

/** What is known of a house that was read from a photograph: its stuff, and the level of its roof. */
export interface Known {
  readonly tint: Rgb;
  readonly top: number;
}

/** Tubs and small trees along a terrace's parapet: a clump here and there, never a row. */
function planted(p: Plot, from: number, to: number, v: number, y: number): void {
  const { kit } = p;
  for (let u = from + kit.between(0.8, 5); u < to - 0.8; u += kit.between(4, 11)) {
    for (let k = 1 + Math.floor(kit.random() * 4); k > 0 && u < to - 0.8; k -= 1) {
      p.bush(u, v + kit.between(0.7, 1.3), y, kit.between(0.8, 2.6), kit.between(0.45, 1.1));
      u += kit.between(0.9, 2);
    }
  }
}

/** What stands on an apartment house's roof over u0..u1, v0..v1: a penthouse, the lift's and the stair's heads, a water tank, chimneys and fans. */
function crown(p: Plot, u0: number, u1: number, v0: number, v1: number, y: number, look: Look, detail: number, old: boolean): void {
  const { kit } = p;
  const { random } = kit;
  const [w, d] = [u1 - u0, v1 - v0];
  const brick = hutTint(kit, look.tint);
  let top = y;
  let [a, b, f, g] = [u0 + 1, u1 - 1, v0 + 2, v1 - 1];
  if (detail > 0 && w > 13 && d > 9 && random() < 0.62) {
    const [l, r] = [kit.between(1.8, 0.3 * w), kit.between(1.8, 0.3 * w)];
    [a, b, f, g] = [u0 + l, u1 - r, v0 + kit.between(2.6, 4.4), v1 - kit.between(0.4, 2.4)];
    const h = random() < 0.3 ? 6.3 : 3.3;
    p.box(a, b, f, g, y, h, random() < 0.45 ? { ...look, tint: dim(pick(PAINTED, random(), LIMESTONE), 0.8) } : look, [W, R, W, W]);
    top += h;
    if (detail > 1 && random() < 0.4) planted(p, u0, u1, v0, y);
  }
  // The lift's head, tall enough on the older houses to hold the water tank as well.
  const [hw, hd] = [Math.min(b - a, kit.between(3.8, 6.2)), Math.min(g - f, kit.between(3.8, 5.8))];
  const hu = a + (b - a - hw) * kit.between(0.15, 0.85);
  const hv = f + (g - f - hd) * kit.between(0.3, 1);
  const housed = old && random() < 0.3;
  const hh = housed ? kit.between(5.6, 8) : kit.between(2.8, 4.6);
  p.block(hu, hu + hw, hv, hv + hd, top, hh, brick);
  if (housed && random() < 0.3) p.box(hu - 0.2, hu + hw + 0.2, hv - 0.2, hv + hd + 0.2, top + hh, 2.2, roofing(random() < 0.3 ? COPPER : SLATE), [0, 0, 0, 0], 0, [hd * 0.46, hd * 0.46, hw * 0.46, hw * 0.46]);
  if (old && !housed && random() < 0.85) {
    const r = kit.between(1.75, 2.35);
    // Over the lift's head, or where there is room on a brick base of its own beside it, on the same roof. Where it is a few pixels at most, a box will do.
    const side = hu - a > b - hu - hw ? hu - r - 0.4 : hu + hw + r + 0.4;
    const over = (random() < 0.5 && Math.min(hw, hd) > 2 * r) || side - r < u0 - 0.5 || side + r > u1 + 0.5;
    const [cu, cv] = [over ? hu + hw / 2 : Math.min(b - r, Math.max(a + r, side)), hv + hd / 2];
    const base = over ? hh : kit.between(1.2, 4);
    // How far its middle is from the head's wall: a narrow roof pushes the two together, and then the tub has to clear the head.
    const beside = Math.abs(cu - hu - hw / 2) - hw / 2;
    if (detail === 0) p.block(cu - 0.85 * r, cu + 0.85 * r, cv - 0.85 * r, cv + 0.85 * r, top, base + 2.9 * r, [0.17, 0.115, 0.072]);
    else if (beside < 0) p.tank(cu, cv, top + hh - 0.1, r);
    else p.raisedTank(cu, cv, top, beside < r ? Math.max(base, hh - 1.5) : base, r, brick);
  }
  if (detail === 0) return;
  // The stair's head, and the boiler's chimney at a rear or side wall.
  const su = random() < 0.5 ? u0 + kit.between(0.8, 0.22 * w) : u1 - 3.2 - kit.between(0.8, 0.22 * w);
  p.block(su, su + 2.6, v1 - 5.2, v1 - 0.8, y, 2.8, hutTint(kit, look.tint));
  if (old) {
    const cu = random() < 0.5 ? u0 + 0.3 : u1 - 1.9;
    p.block(cu, cu + 1.6, v1 - 2.6, v1 - 0.3, y, kit.between(3.4, 7), brick);
  }
  if (detail < 2) return;
  for (let k = Math.floor(random() * 4); k > 0; k -= 1) {
    const [u, v] = [kit.between(u0 + 1.4, u1 - 3.4), kit.between(v0 + 1.4, v1 - 3)];
    p.block(u, u + kit.between(1.1, 2.3), v, v + kit.between(1, 1.9), y, kit.between(1, 1.9), dim(METAL, kit.between(0.7, 1.3)));
  }
}

/** Cornices and belts that stand out from a street front: a box round the whole house, whose lid is hidden in it. `out` metres on each street side. */
export function collar(p: Plot, y: number, tall: number, out: number, left: boolean, right: boolean, tint: Rgb, back = 0.6): void {
  p.block(left ? -out : 0, p.wide + (right ? out : 0), -out, left || right ? p.deep : back, y, tall, tint);
}

/** A tier from a to b, widened to eight metres where the one under it, from `from` to `to`, has the room: nobody builds a floor narrower than a flat. */
function roomy(a: number, b: number, from: number, to: number): [number, number] {
  const short = Math.max(0, 8 - (b - a)) / 2;
  return [Math.max(from, a - short), Math.min(to, b + short)];
}

/**
 * An apartment house from before the war, `floors` over its ground floor: brick or stone round a court that opens to the rear, now and then stepped back over
 * the last floors, with a crowd on its roof. `left` and `right` say which of its ends face a street.
 */
export function prewar(p: Plot, floors: number, left: boolean, right: boolean, detail: number, known?: Known): void {
  const { kit, wide, deep, y } = p;
  const { random } = kit;
  const tint = known?.tint ?? tintOf(kit, PREWAR);
  const stone = tint[2] > 0.29 && tint[0] / tint[2] < 1.42;
  const cut = pick([CUT.mixed, CUT.mixed, CUT.even, CUT.paired, CUT.paired, CUT.corners, CUT.triple], random(), CUT.even);
  const look: Look = {
    style: stone ? STYLE.stone : STYLE.brick, tint, cut,
    bay: cut === CUT.paired ? kit.between(3.9, 4.9) : cut === CUT.triple ? kit.between(4.6, 5.6) : kit.between(2.7, 3.5), storey: known === undefined ? kit.between(3.05, 3.35) : (known.top - y - 5.9) / floors,
    wide: cut === CUT.paired ? 0.55 : cut === CUT.triple ? 0.58 : kit.between(0.37, 0.46), tall: kit.between(0.53, 0.61),
  };
  const tiers = floors > 9 && random() < 0.42 ? 1 + Math.floor(random() * 2.7) : 0;
  const body = 4.5 + (floors - tiers) * look.storey + 1.4;
  const [sl, sr] = [left ? F : W, right ? F : W];
  const bar = deep > 21 && wide > 14 ? Math.max(12.5, deep * kit.between(0.44, 0.58)) : deep;
  p.roof(y + body + tiers * look.storey);
  p.box(0, wide, 0, bar, y, body, look, [F, R, sl, sr], detail > 0 ? GROUND + DRESSED : GROUND);
  if (bar < deep) {
    const count = detail === 0 ? 1 : wide > 44 ? 3 : 2;
    const wing = (wide * kit.between(0.56, 0.72)) / count;
    for (let k = 0; k < count; k += 1) {
      const a = count === 1 ? 0.5 * (wide - wing) : (k * (wide - wing)) / (count - 1);
      const down = random() < 0.4 ? look.storey * (1 + Math.floor(random() * 4)) : 0;
      p.box(a, a + wing, bar, deep, y, body - down, look, [B, R, k === 0 ? sl : R, k === count - 1 ? sr : R], GROUND);
      if (detail > 1 && random() < 0.5) p.block(a + 0.3 * wing, a + 0.3 * wing + 3, deep - 6, deep - 2, y + body - down, kit.between(2.4, 4), dim(tint, 0.9));
    }
  }
  const trim = stone ? tint : dim(LIMESTONE, 0.95);
  if (detail > 0) collar(p, y + body - 1.55, detail > 1 ? 0.5 : 0.7, 0.62, left, right, random() < 0.16 ? dim(COPPER, 0.62) : trim, bar);
  let [a, b, f, g] = [0, wide, 0, bar];
  let level = y + body;
  for (let k = 0; k < tiers; k += 1) {
    const [was, from, to] = [f, a, b];
    f += kit.between(1.9, 3);
    a += left || random() < 0.4 ? kit.between(1.6, 2.8) : 0;
    b -= right || random() < 0.4 ? kit.between(1.6, 2.8) : 0;
    g -= k > 0 ? 1.2 : 0;
    [a, b] = roomy(a, b, from, to);
    p.box(a, b, f, g, level, look.storey, look, [F, R, sl, sr]);
    if (detail > 1 && random() < 0.3) planted(p, from, to, was, level);
    level += look.storey;
  }
  crown(p, a, b, f, g, level, look, detail, true);
}

/** A slab from after the war: white, tan or red brick, wide windows, its last floors stepped back one after another, the machines boxed in at the top. */
export function postwar(p: Plot, floors: number, left: boolean, right: boolean, detail: number, known?: Known): void {
  const { kit, wide, deep, y } = p;
  const { random } = kit;
  const tint = known?.tint ?? tintOf(kit, POSTWAR);
  const cut = pick([SLAB.picture, SLAB.picture, SLAB.picture, SLAB.ribbon, SLAB.balcony, SLAB.balcony, SLAB.strips], random(), SLAB.picture);
  const look: Look = {
    style: STYLE.slab, tint, cut, bay: cut === SLAB.strips ? kit.between(2.6, 3.4) : kit.between(3.7, 5.2), storey: known === undefined ? 2.85 : (known.top - y - 5.5) / floors,
    wide: cut === SLAB.ribbon ? 0.92 : cut === SLAB.strips ? 0.5 : kit.between(0.52, 0.68), tall: kit.between(0.5, 0.58),
  };
  const steps = floors > 11 ? 1 + Math.floor(random() * 3.8) : random() < 0.5 ? 1 : 0;
  const each = random() < 0.35 ? 2 : 1;
  const body = 4.5 + (floors - steps * each) * look.storey + 1;
  const [sl, sr] = [left ? F : W, right ? F : W];
  const bar = deep > 25 ? Math.max(17, deep * kit.between(0.55, 0.7)) : deep;
  p.roof(y + body + steps * each * look.storey);
  p.box(0, wide, 0, bar, y, body, look, [F, R, sl, sr], GROUND);
  if (bar < deep) {
    const wing = wide * kit.between(0.35, 0.6);
    const a = random() < 0.5 ? 0 : wide - wing;
    p.box(a, a + wing, bar, deep, y, body * (random() < 0.5 ? 1 : 0.45), look, [B, R, a === 0 ? sl : R, a === 0 ? R : sr], GROUND);
  }
  let [a, b, f, g] = [0, wide, 0, bar];
  let level = y + body;
  for (let k = 0; k < steps; k += 1) {
    const [from, to] = [a, b];
    f += kit.between(2, 3.2);
    if (left || random() < 0.3) a += kit.between(2, 3.4);
    if (right || random() < 0.3) b -= kit.between(2, 3.4);
    if (random() < 0.5) g -= 1.4;
    [a, b] = roomy(a, b, from, to);
    p.box(a, b, f, g, level, each * look.storey, look, [F, R, F, F]);
    if (detail > 1 && random() < 0.25) planted(p, a, b, f - 1.9, level);
    level += each * look.storey;
  }
  machines(p, a, b, f, g, level, tint, detail);
}

/** The box round a modern house's machines, and a cooling tower beside it. */
function machines(p: Plot, u0: number, u1: number, v0: number, v1: number, y: number, tint: Rgb, detail: number): void {
  const { kit } = p;
  const { random } = kit;
  const [w, d] = [u1 - u0, v1 - v0];
  const [bw, bd] = [Math.min(w - 1, w * kit.between(0.34, 0.62)), Math.min(d - 1, d * kit.between(0.42, 0.68))];
  const [u, v] = [u0 + (w - bw) * kit.between(0.25, 0.75), v0 + (d - bd) * kit.between(0.35, 0.85)];
  const h = kit.between(4.4, 7.4);
  p.block(u, u + bw, v, v + bd, y, h, random() < 0.5 ? dim(tint, 0.9) : hutTint(kit, tint));
  if (random() < 0.5) p.block(u + bw * 0.2, u + bw * 0.62, v + bd * 0.2, v + bd * 0.8, y + h, kit.between(1.8, 3.4), hutTint(kit, tint));
  if (detail > 0 && w > 14) {
    const cu = u - u0 > u1 - u - bw ? kit.between(u0 + 0.6, Math.max(u0 + 0.7, u - 4)) : kit.between(u + bw + 0.6, Math.max(u + bw + 0.7, u1 - 4));
    p.block(cu, cu + kit.between(2.4, 3.6), v + 0.5, v + kit.between(3, 5), y, kit.between(2.2, 3.4), dim(METAL, kit.between(0.55, 1)));
  }
}

/** A tower of `floors` over a low base, brick with balconies or strips, or a curtain wall. */
export function tower(p: Plot, floors: number, left: boolean, right: boolean, detail: number): void {
  const { kit, wide, deep, y } = p;
  const { random } = kit;
  const glass = random() < 0.3;
  const tint = glass ? dim(pick(GLASSES, random(), LIMESTONE), kit.between(0.85, 1.2)) : tintOf(kit, POSTWAR);
  const cut = pick([SLAB.balcony, SLAB.balcony, SLAB.strips, SLAB.strips, SLAB.picture, SLAB.ribbon], random(), SLAB.balcony);
  const look: Look = glass
    ? { style: STYLE.glass, tint, cut: 0, bay: 1.55, storey: 3.4, wide: 0.92, tall: 0.78 }
    : { style: STYLE.slab, tint, cut, bay: cut === SLAB.strips ? kit.between(2.4, 3.6) : kit.between(3.8, 5.4), storey: 2.85, wide: cut === SLAB.ribbon ? 0.92 : cut === SLAB.strips ? 0.55 : 0.6, tall: 0.55 };
  const h = 5 + floors * look.storey;
  p.roof(y + h);
  const base = random() < 0.7 ? kit.between(5, 11) : 0;
  if (base > 0) p.box(0, wide, 0, deep, y, base, { ...look, tint: dim(tint, 0.9) }, [F, R, left ? F : W, right ? F : W], GROUND);
  const [w, d] = [Math.min(wide, kit.between(20, 34)), Math.min(deep, kit.between(18, 32))];
  const a = (wide - w) * random();
  const f = Math.min(deep - d, kit.between(0, 5));
  const crownFloors = random() < 0.45 ? 2 + Math.floor(random() * 4) : 0;
  const cutBack = kit.between(2.2, 4);
  const main = h - crownFloors * look.storey;
  p.box(a, a + w, f, f + d, base > 0 ? y + base - 0.5 : y, main - (base > 0 ? base - 0.5 : 0), look, [F, F, F, F], base > 0 ? 0 : GROUND);
  if (crownFloors > 0) p.box(a + cutBack, a + w - cutBack, f + cutBack, f + d - cutBack, y + main, crownFloors * look.storey, look, [F, F, F, F]);
  const inset = crownFloors > 0 ? cutBack : 0;
  if (detail > 0 && random() < 0.4) p.box(a - 1.5, a + 0.3 * w, f + 0.2 * d, f + 0.8 * d, y + base, main * kit.between(0.55, 0.9) - base, look, [F, F, F, F]);
  machines(p, a + inset, a + w - inset, f + inset, f + d - inset, y + h, glass ? [0.2, 0.2, 0.2] : tint, detail);
}

/** A town house of four or five floors between party walls, some under a mansard, each with a lower wing in its yard and chimneys at the wall. */
export function townHouse(p: Plot, deep: number, detail: number): void {
  const { kit, wide, y } = p;
  const { random } = kit;
  const tint = tintOf(kit, TOWN);
  const floors = random() < 0.62 ? 4 : random() < 0.6 ? 3 : 5;
  const look: Look = { style: STYLE.house, tint, cut: CUT.even, bay: wide / Math.max(2, Math.round(wide / 2.35)), storey: kit.between(3.3, 3.8), wide: kit.between(0.43, 0.52), tall: kit.between(0.58, 0.66) };
  const h = 3.7 + floors * look.storey + kit.between(0.6, 1.2);
  const attic = random() < 0.24;
  p.roof(y + h);
  p.box(0, wide, 0, deep, y, h, look, [F, R, B, B], GROUND);
  if (attic) p.box(0, wide, 0.3, deep - 1, y + h, 3, roofing(random() < 0.2 ? dim(COPPER, kit.between(0.55, 1)) : random() < 0.8 ? SLATE : [0.2, 0.12, 0.09]), [0, 0, 0, 0], 0, [1.5, 0.6, 0, 0]);
  const top = y + h + (attic ? 3 : 0);
  if (detail > 1) {
    collar(p, y + h - 0.85, 0.42, 0.4, false, false, random() < 0.4 ? dim(tint, 0.7) : tint);
    if (random() < 0.75) {
      const ell = wide * kit.between(0.5, 0.72);
      const a = random() < 0.5 ? 0 : wide - ell;
      p.box(a, a + ell, deep, deep + kit.between(2.4, 6), y, h * kit.between(0.3, 0.72), { ...look, style: STYLE.brick, tint: dim(pick(REDS, random(), tint), 0.9) }, [B, R, W, W], GROUND);
    }
  }
  const cu = random() < 0.5 ? 0 : wide - 0.8;
  p.block(cu, cu + 0.8, deep * 0.3, deep * 0.3 + kit.between(1.4, 2.6), top - 0.2, kit.between(1.3, 2.4), dim(pick(REDS, random(), tint), 0.8));
  if (random() < 0.75) p.block(0.25 * wide, 0.25 * wide + kit.between(1.8, 2.6), deep * 0.55, deep * 0.55 + kit.between(2.4, 3.6), top, kit.between(1.8, 2.7), random() < 0.5 ? dim(METAL, 0.7) : TAR);
  if (detail > 1 && random() < 0.35) for (let k = 0; k < 3; k += 1) p.bush(kit.between(0.8, wide - 0.8), kit.between(deep * 0.6, deep - 0.8), top, kit.between(0.9, 1.8), kit.between(0.5, 0.9));
}

/** Town houses or walk-ups in a row, painted on one box, with the heads of their stairs. `along` says that they follow each other along an avenue. */
export function row(p: Plot, deep: number, tall: number, walkUps: boolean, detail: number, left: boolean, right: boolean, extra: number): void {
  const { kit, wide, y } = p;
  const { random } = kit;
  const look: Look = { style: STYLE.row, tint: tintOf(kit, walkUps ? TENEMENT : TOWN), cut: walkUps ? 1 : 0, bay: LOT / 3, storey: walkUps ? 3.1 : 3.5, wide: walkUps ? 0.42 : 0.47, tall: walkUps ? 0.54 : 0.6 };
  p.roof(y + tall);
  p.box(0, wide, 0, deep, y, tall, look, [F, R, left ? F : W, right ? F : W], GROUND + extra);
  const heads = detail > 0 ? Math.round(wide / 11) : wide > 26 && random() < 0.5 ? 1 : 0;
  for (let k = 0; k < heads; k += 1) {
    const u = ((k + 0.2 + 0.5 * random()) * wide) / heads;
    const v = deep * kit.between(0.2, 0.66);
    p.block(Math.min(u, wide - 2.6), Math.min(u + 2.4, wide), v, v + kit.between(2.6, 4.6), y + tall, kit.between(2.2, 3.2), random() < 0.5 ? dim(look.tint, 0.85) : TAR);
  }
}
