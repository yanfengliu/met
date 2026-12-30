/** The clothes: what each garment is cut to, on which body, and what is drawn on it. Sizes are ordinary ones for the two figures (../body/form.ts), chosen by eye. */
import { idAt } from './pattern.js';
import type { Sheet } from '../draw/atlas.js';
import { SLOT } from '../draw/mesh.js';
import { B, MAN } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import type { Weights } from '../rig/weights.js';
import { trousers } from './bottom.js';
import type { TrouserCut } from './bottom.js';
import { figureOf } from './figures.js';
import { TOP_FOLDS, TROUSER_FOLDS } from './fold-plans.js';
import { finish, skyLeft } from './finish.js';
import type { Part } from './finish.js';
import { finishTop } from './finish-top.js';
import type { TopLook } from './finish-top.js';
import { badge, bands, checks, flowers, pinstripes } from './paint-tops.js';
import type { Print } from './paint-tops.js';
import { chinoPaint, jeansPaint, skirtPaint } from './paint.js';
import { smooth } from './cut.js';
import { skirt } from './skirt.js';
import type { SkirtCut } from './skirt.js';
import { top } from './top.js';
import type { Hung, TopCut } from './top.js';
import { turnIn } from './trim.js';

const JERSEY = { stretch: 1, shear: 0.35, bend: 0.12 }, POPLIN = { stretch: 1, shear: 0.45, bend: 0.2 }, FLEECE = { stretch: 1, shear: 0.5, bend: 0.3 };
const DENIM = { stretch: 1, shear: 0.5, bend: 0.35 }, TWILL = { stretch: 1, shear: 0.45, bend: 0.25 }, CANVAS = { stretch: 1, shear: 0.6, bend: 0.45 }, FLOWING = { stretch: 1, shear: 0.3, bend: 0.06 };

interface TopRecipe {
  readonly body: 'man' | 'woman';
  readonly cut: TopCut;
  readonly look: TopLook;
  /** Prints it also comes in, by the name they add. */
  readonly prints?: Readonly<Record<string, Print>>;
}

// A ribbed cuff goes with the forearm. End it 8 mm before the wrist, over the first ring of the hand.
const RIBBED_SLEEVE = (MAN.offsets[B.forearm]?.[0] ?? 0) + (MAN.offsets[B.hand]?.[0] ?? 0) - 0.008;
const MAN_NECK = { neckFront: 1.434, neckSide: 1.482, neckBack: 1.5, neckWide: 0.067 }, WOMAN_NECK = { neckFront: 1.325, neckSide: 1.383, neckBack: 1.402, neckWide: 0.07 };

export const TOPS = {
  teeM: {
    body: 'man', cut: { chest: 0.016, hem: 0.014, bottom: 0.87, ...MAN_NECK, sleeve: 0.225, sleeveEase: 0.014, cuffEase: 0.02, over: 0, seed: 1, creased: 0.05, fabric: JERSEY },
    look: { slot: 'top', style: { armhole: 0.168, hem: 0.022, cuff: 0.02, binding: 0.014 }, band: { wide: 0.019, proud: 0.0022, gap: 0.0025 } },
    prints: { stripes: bands(0.045, 0.018, 0, 1.36), badge: badge(1.27, 0.07) },
  },
  shirtM: {
    body: 'man', cut: {
      chest: 0.028, hem: 0.022, bottom: 0.8, tail: 0.05, neckFront: 1.39, neckSide: 1.485, neckBack: 1.502, neckWide: 0.065, vee: 0.9,
      sleeve: 0.375, sleeveEase: 0.02, cuffEase: 0.012, over: 0, seed: 5, creased: 0.055, fabric: POPLIN,
    },
    look: { slot: 'top', style: { armhole: 0.176, hem: 0.008, cuff: 0.05, placket: 0.0165, chestPocket: 1.3 }, collar: { stand: [0.032, 0.022], leaf: [0.047, 0.072], from: 4, lean: 3, thick: 0.004 }, buttons: [0.025, 0.088, 6, 0] },
    prints: { checks: checks(0.055), pinstripes: pinstripes(0.02) },
  },
  sweatM: {
    body: 'man', cut: {
      chest: 0.036, hem: 0.03, bottom: 0.85, ...MAN_NECK, neckWide: 0.07, sleeve: RIBBED_SLEEVE, sleeveEase: 0.027, cuffEase: 0.022, grip: [0.055, 0.05], slack: 0.05, over: 0.004, seed: 7, creased: 0.05, fabric: FLEECE,
    },
    look: { slot: 'top', style: { armhole: 0.18, hem: 0.058, cuff: 0.055, rib: true }, band: { wide: 0.024, proud: 0.0032, gap: 0.003 } },
    prints: { badge: badge(1.265, 0.06) },
  },
  hoodieM: {
    body: 'man', cut: {
      chest: 0.038, hem: 0.032, bottom: 0.845, ...MAN_NECK, neckFront: 1.425, neckWide: 0.073, sleeve: RIBBED_SLEEVE, sleeveEase: 0.028, cuffEase: 0.023, grip: [0.055, 0.05], slack: 0.055, over: 0.004, seed: 8, creased: 0.05, fabric: FLEECE,
    },
    look: { slot: 'top', style: { armhole: 0.18, hem: 0.058, cuff: 0.055, rib: true, hipPocket: 1.12 }, hood: 3 },
  },
  jacketM: {
    body: 'man', cut: {
      chest: 0.036, hem: 0.026, bottom: 0.845, neckFront: 1.425, neckSide: 1.492, neckBack: 1.508, neckWide: 0.075, open: [0.045, 0.062, 0.085], sleeve: 0.605, sleeveEase: 0.028, cuffEase: 0.02, over: 0.013, seed: 11, creased: 0.05, fabric: CANVAS,
    },
    look: { slot: 'outer', style: { armhole: 0.186, hem: 0.045, cuff: 0.05, hipPocket: 1.07 }, collar: { stand: [0.03, 0.02], leaf: [0.06, 0.08], from: 0, lean: 1.5, thick: 0.006 } },
  },
  underM: {
    body: 'man', cut: { chest: 0.005, hem: 0.006, bottom: 0.885, ...MAN_NECK, shape: [0.006, 0.008, 0], sleeve: 0.17, sleeveEase: 0.006, cuffEase: 0.006, over: 0, seed: 2, creased: 0.04, fabric: JERSEY },
    look: { slot: 'top', under: { hem: 0.905, shut: false }, style: { armhole: 0.168, hem: 0.022, cuff: 0.02 }, band: { wide: 0.019, proud: 0.0022, gap: 0.0025 } },
    prints: { stripes: bands(0.04, 0.012, 0, 1.4) },
  },
  teeW: {
    body: 'woman', cut: { chest: 0.012, hem: 0.012, bottom: 0.8, ...WOMAN_NECK, sleeve: 0.165, sleeveEase: 0.009, cuffEase: 0.012, over: 0, seed: 12, creased: 0.045, fabric: JERSEY },
    look: { slot: 'top', style: { armhole: 0.146, hem: 0.02, cuff: 0.018, binding: 0.012 }, band: { wide: 0.013, proud: 0.0018, gap: 0.0025 } },
    prints: { stripes: bands(0.034, 0.013, 0, 1.27) },
  },
  // The hem sits inside the waistband. Taper the body of the tee into it from the ribs above.
  tuckedW: {
    body: 'woman', cut: { chest: 0.014, hem: 0.014, bottom: 0.965, ...WOMAN_NECK, neckFront: 1.31, vee: 0.5, sleeve: 0.15, sleeveEase: 0.013, cuffEase: 0.018, grip: [0.03, 0], tucked: true, shape: [0.019, 0.014, 0], slack: 0.045, over: 0, seed: 66, creased: 0.045, fabric: JERSEY },
    look: { slot: 'top', style: { armhole: 0.146, hem: 0, cuff: 0.018, binding: 0.012 }, band: { wide: 0.01, proud: 0.0016, gap: 0.0025 } },
    prints: { stripes: bands(0.034, 0.013, 0, 1.27) },
  },
  knitW: {
    body: 'woman', cut: { chest: 0.015, hem: 0.012, bottom: 0.815, neckFront: 1.33, neckSide: 1.385, neckBack: 1.405, neckWide: 0.072, sleeve: 0.56, sleeveEase: 0.014, cuffEase: 0.011, over: 0, seed: 2, creased: 0.05, fabric: JERSEY },
    look: { slot: 'top', style: { armhole: 0.147, hem: 0.03, cuff: 0.03, rib: true }, band: { wide: 0.015, proud: 0.0024, gap: 0.0025 } },
    prints: { stripes: bands(0.04, 0.02, 0, 1.3) },
  },
  shirtW: {
    body: 'woman', cut: {
      chest: 0.03, hem: 0.03, bottom: 0.745, tail: 0.05, neckFront: 1.265, neckSide: 1.386, neckBack: 1.404, neckWide: 0.066, vee: 0.9, sleeve: 0.35, sleeveEase: 0.022, cuffEase: 0.014, over: 0, seed: 14, creased: 0.055, fabric: POPLIN,
    },
    look: { slot: 'top', style: { armhole: 0.158, hem: 0.008, cuff: 0.045, placket: 0.015 }, collar: { stand: [0.028, 0.02], leaf: [0.043, 0.066], from: 5, lean: 3, thick: 0.004 }, buttons: [0.03, 0.08, 6, 0] },
    prints: { pinstripes: pinstripes(0.018) },
  },
  jacketW: {
    body: 'woman', cut: {
      chest: 0.026, hem: 0.018, bottom: 0.88, neckFront: 1.33, neckSide: 1.394, neckBack: 1.411, neckWide: 0.074, open: [0.04, 0.062, 0.085], sleeve: 0.555, sleeveEase: 0.02, cuffEase: 0.014, over: 0.011, seed: 15, creased: 0.05, fabric: CANVAS,
    },
    look: { slot: 'outer', style: { armhole: 0.158, hem: 0.036, cuff: 0.045, chestPocket: 1.2, yokeSeam: 1.235, thread: 0.7 }, collar: { stand: [0.026, 0.018], leaf: [0.055, 0.072], from: 0, lean: 1.5, thick: 0.005 } },
  },
  underW: {
    body: 'woman', cut: { chest: 0.004, hem: 0.006, bottom: 0.965, ...WOMAN_NECK, shape: [0.008, 0.008, 0], sleeve: 0.15, sleeveEase: 0.006, cuffEase: 0.006, grip: [0.03, 0], tucked: true, slack: 0.03, over: 0, seed: 16, creased: 0.04, fabric: JERSEY },
    look: { slot: 'top', under: { hem: 0.88, shut: false }, style: { armhole: 0.146, hem: 0, cuff: 0.018 }, band: { wide: 0.013, proud: 0.0018, gap: 0.0025 } },
    prints: { stripes: bands(0.034, 0.013, 0, 1.4) },
  },
  trenchW: {
    body: 'woman', cut: {
      chest: 0.028, hem: 0.03, bottom: 0.5, neckFront: 1.24, neckSide: 1.396, neckBack: 1.412, neckWide: 0.074, vee: 0.8, shape: [0.026, 0.024, 0.032], sleeve: 0.56, sleeveEase: 0.026, cuffEase: 0.026, over: 0.01, seed: 17, creased: 0.05, fabric: CANVAS,
    },
    look: { slot: 'outer', style: { armhole: 0.166, hem: 0.03, cuff: 0.05, flap: 0.075, hipPocket: 0.93 }, collar: { stand: [0.03, 0.012], leaf: [0.075, 0.11], from: 4, lean: 3.4, thick: 0.007, lapels: true }, buttons: [0.03, 0.115, 4, 0.062] },
  },
  dressW: {
    body: 'woman', cut: {
      chest: 0.01, hem: 0.02, bottom: 0.49, ...WOMAN_NECK, neckFront: 1.3, vee: 0.4, shape: [0.008, 0.02, 0.062], sleeve: 0.15, sleeveEase: 0.013, cuffEase: 0.022, over: 0, seed: 18, creased: 0.05, fabric: FLOWING,
    },
    look: { slot: 'top', style: { armhole: 0.146, hem: 0.012, cuff: 0.012, yokeSeam: 1.02, piping: 0.009 }, band: { wide: 0.008, proud: 0.0014, gap: 0.0025 } },
    prints: { flowers: flowers(0.04, 0.0085) },
  },
} as const satisfies Record<string, TopRecipe>;

interface TrouserRecipe {
  readonly body: 'man' | 'woman';
  readonly cut: TrouserCut;
  readonly paint: 'jeans' | 'chinos';
  readonly worn?: number;
  readonly crease?: number;
}

export const BOTTOMS = {
  jeansM: { body: 'man', paint: 'jeans', worn: 0.7, cut: { rise: 1.03, hip: 0.01, thigh: 0.012, knee: 0.017, hem: 0.025, bottom: 0.005, seed: 3, creased: 0.05, fabric: DENIM } },
  chinosM: { body: 'man', paint: 'chinos', crease: 0.35, cut: { rise: 1.03, hip: 0.013, thigh: 0.017, knee: 0.02, hem: 0.014, bottom: 0.025, seed: 21, creased: 0.05, fabric: TWILL } },
  shortsM: { body: 'man', paint: 'chinos', crease: 0, cut: { rise: 1.03, hip: 0.014, thigh: 0.026, knee: 0.034, hem: 0.034, bottom: 0.53, seed: 22, creased: 0.045, fabric: TWILL } },
  jeansW: { body: 'woman', paint: 'jeans', worn: 0.55, cut: { rise: 0.99, hip: 0.005, thigh: 0.004, knee: 0.008, hem: 0.014, bottom: 0.05, seed: 4, creased: 0.04, fabric: DENIM } },
  wideW: { body: 'woman', paint: 'chinos', crease: 0.8, cut: { rise: 1.02, hip: 0.012, thigh: 0.03, knee: 0.048, hem: 0.064, bottom: 0.03, seed: 23, creased: 0.05, fabric: FLOWING } },
} as const satisfies Record<string, TrouserRecipe>;

export const SKIRTS = {
  skirtW: { rise: 1.02, bottom: 0.45, hip: 0.012, hem: 0.055, pleats: 0, deep: 0, seed: 24, creased: 0.05, fabric: FLOWING },
  pleatedW: { rise: 1.02, bottom: 0.44, hip: 0.014, hem: 0.03, pleats: 20, deep: 0.009, seed: 25, creased: 0.03, fabric: TWILL },
} as const satisfies Record<string, SkirtCut>;

export type TopName = keyof typeof TOPS;
export type BottomName = keyof typeof BOTTOMS;
export type SkirtName = keyof typeof SKIRTS;

/** Settles a top once; `part` then finishes it plain or with one of its prints. The sheet of the first serves the others: they differ in their print alone. */
export function makeTop(name: TopName): { readonly hung: Hung; readonly part: (layer: number, print?: string) => Part } {
  const { body: figure, cut, look, prints }: TopRecipe = TOPS[name], { body, weights } = figureOf(figure), hung = top(body, cut, TOP_FOLDS[name]);
  let first: Sheet | undefined;
  return {
    hung,
    part: (layer, print) => {
      // `neck` keeps only what a buttoned coat leaves to be seen of a shirt.
      const made = finishTop(body, weights, hung, cut, print === 'neck' && look.under !== undefined ? { ...look, under: { ...look.under, shut: true } } : look, layer, print === undefined ? undefined : prints?.[print], first);
      first ??= made.sheet;
      return made;
    },
  };
}

/**
 * Height over the floor from which a top that is not tucked in hides the trousers: a little over the highest hem there is, as it hangs. Cloth that blouses pulls its hem up by as much
 * as 5 cm from where it was cut. From 11 cm under it the trousers draw in, by a few millimetres first, and from `UNDER` over it
 * they are left out: a body that walks moves the one against the other.
 */
const COVERED = { man: 0.93, woman: 0.88 } as const, UNDER = 0.05;

/** Settles trousers or shorts once; `low` then leaves out what a top that is not tucked in covers. */
export function makeBottom(name: BottomName, layer: number): (low: boolean) => Part {
  const made = trousers(figureOf(BOTTOMS[name].body).body, BOTTOMS[name].cut, TROUSER_FOLDS[name]);
  let first: Sheet | undefined;
  return (low) => {
    const part = bottomPart(BOTTOMS[name], { ...made, x: made.x.slice(), folds: { ...made.folds, settled: made.folds.settled.slice() } }, layer, low, first);
    first ??= part.sheet;
    return part;
  };
}

function bottomPart(r: TrouserRecipe, { garment, x, seat, legs, folds }: ReturnType<typeof trousers>, layer: number, low: boolean, like?: Sheet): Part {
  const { body, weights } = figureOf(r.body);
  if (low) {
    // What a top hides draws in, so that nothing shows through it.
    for (const at of [x, folds.settled]) for (const id of new Set(seat.ids)) {
      const y = (at[id * 3 + 1] ?? 0) - COVERED[r.body], by = 1 - 0.03 * smooth(-0.11, -0.04, y) - 0.07 * smooth(-0.01, 0.035, y);
      at[id * 3] = (at[id * 3] ?? 0) * by;
      at[id * 3 + 2] = (at[id * 3 + 2] ?? 0) * by;
    }
  }
  const paint = r.paint === 'jeans' ? jeansPaint(garment, seat, legs[0], { rise: r.cut.rise, worn: r.worn ?? 0.5, thread: 0.8 }) : chinoPaint(garment, seat, legs[0], { rise: r.cut.rise, crease: r.crease ?? 0 });
  const solids = [body.trunk, ...body.thigh, ...body.shin], hold = (p: V3): ReturnType<Weights['leg']> => weights.leg(p), shade = (p: V3, n: V3): number => skyLeft(solids, p, n);
  // The other leg moves. Its standing shadow would blacken the inside
  // of the thigh even when a seated visitor draws one knee into the sun.
  // The posed limbs supply that shade in draw/shade.ts.
  const own = (side: 0 | 1) => {
    const leg = [body.thigh[side], body.shin[side]];
    return (p: V3, n: V3): number => skyLeft(leg, p, n);
  };
  const holds = [(p: V3): ReturnType<Weights['leg']> => weights.leg(p, false, 0), (p: V3): ReturnType<Weights['leg']> => weights.leg(p, false, 1)] as const;
  return finish(garment, x, folds, SLOT.bottom, layer, [
    { strip: seat, rect: { x: 0, y: 0, w: 512, h: 64 }, paint: paint.seat, hold, shade, hangs: true, ...(low ? { skip: (_i: number, j: number, toRow: number, toCol: number) => [j, toCol].every((c) => (x[idAt(seat, toRow, c) * 3 + 1] ?? 0) > COVERED[r.body] + UNDER) } : {}) },
    { strip: legs[0], rect: { x: 0, y: 64, w: 256, h: 192 }, paint: paint.leg, hold: holds[0], shade: own(0), hangs: true },
    { strip: legs[1], rect: { x: 256, y: 64, w: 256, h: 192 }, paint: paint.leg, hold: holds[1], shade: own(1), hangs: true },
  ], (out, step, n, before) => {
    if (step === 1) legs.forEach((s, k) => { turnIn(out, s, x, n, before, holds[k === 0 ? 0 : 1], SLOT.bottom, layer, { thick: 0.0035 }); });
  }, like);
}

export function makeSkirt(name: SkirtName, layer: number, print?: Print): Part {
  const cut: SkirtCut = SKIRTS[name], { body, weights } = figureOf('woman'), { garment, x, strip, folds } = skirt(body, cut);
  const solids = [body.trunk, ...body.thigh], hold = (p: V3): ReturnType<Weights['top']> => weights.top(p, false, true);
  const rect = { x: 0, y: 0, w: 512, h: 256 };
  return finish(garment, x, folds, SLOT.bottom, layer, [{ strip, rect, paint: skirtPaint(garment, strip, cut.rise, print), hold, shade: (p, n) => skyLeft(solids, p, n) }], (out, step, n, before) => {
    if (step === 1) turnIn(out, strip, x, n, before, hold, SLOT.bottom, layer, { thick: 0.0025, ...(print === undefined ? {} : { print: rect }) });
  });
}
