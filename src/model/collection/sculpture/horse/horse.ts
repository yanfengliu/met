/**
 * The horse under the Met's mounted armours, as a sculpture: a heavy horse of dark bronze-brown with a satin sheen, about 1.5 m at the withers,
 * in the armour kit's frame and pose (hooves on y = 0, facing +X, its right side at +Z) and inside the lofts its bard and saddle are laid on.
 * One pure function of the rig: `horseBody({ joints: horseJoints(pose), lofts: horseLofts(pose) }, 'near' | 'mid' | 'far')` gives one geometry with
 * `position`, `normal`, `color` and `finish`, its named parts' bounds (trunk, neck, head, tail, each leg, each hoof) and its triangle counts.
 */

import { EFFECT, Out } from '../out.js';
import type { Built, Palette } from '../out.js';
import { Beast } from './beast.js';
import { head } from './head.js';
import { foreleg, hindleg, legsOf } from './legs.js';
import type { Leg } from './legs.js';
import type { HorseRig } from './rig.js';
import { junctions, neck, tail, trunk } from './trunk.js';
import { horseWraps } from './wraps.js';

export type { HorseRig } from './rig.js';
export type Detail = 'near' | 'mid' | 'far';
/** The mid form's share of the near form's grids (../out.ts `density`): the armour kit's mid form, drawn from 3 m out (work unit 35). */
export const MID_DETAIL = 0.4;

/** The horse's roles: its coat, its hooves, the tail's hair and the eyes. */
export const HORSE_ROLES: Palette = {
  // A matte red-brown, as the court's photographs show the horses (gallery 371 _02, DP272451; work unit 35, the court-colour pass). Its light
  // and warmth against the wall's lie at the geometric middle of the two photographs', which disagree (R/B 1.53 and 3.24, G/B 1.08 and 1.64):
  // in the court's render R/B 2.19 to 2.21, G/B 1.31, 0.073 to 0.075 of the wall's light. Shading 1: a furrow's or a fold's shade takes the
  // colour down by up to 0.8 of itself.
  coat: { colour: '#765d4d', roughness: 0.85, metalness: 0, effect: EFFECT.patina, amount: 0.12, shading: 1 },
  hoof: { colour: '#4f443a', roughness: 0.4, metalness: 0.35, effect: EFFECT.patina, amount: 0.06, shading: 0.85 },
  hair: { colour: '#463c33', roughness: 0.5, metalness: 0.3, effect: EFFECT.patina, amount: 0.1, shading: 0.95 },
  eye: { colour: '#120e0b', roughness: 0.2, metalness: 0.3, shading: 0.6 },
};

/** The horse's masses alone, in their region fields: what the wraps draw, and what the bard's clearance is measured on. */
export function horseMasses(rig: HorseRig): { readonly beast: Beast; readonly legs: readonly Leg[] } {
  const legs = legsOf(rig);
  const b = new Beast(['trunk', 'neck', 'head', 'tail', ...legs.map((l) => l.region)], 1.2);
  const j = junctions(rig);
  trunk(b, rig, legs, j);
  neck(b, rig, j);
  head(b, rig, j);
  tail(b, rig, j);
  for (const leg of legs) (leg.hind ? hindleg : foreleg)(b, leg);
  return { beast: b, legs };
}

export function horseBody(rig: HorseRig, detail: Detail = 'near', roles: Palette = {}): Built {
  const out = new Out('coat', detail === 'far', detail === 'mid' ? MID_DETAIL : 1);
  let made: ReturnType<typeof horseMasses> | undefined;
  out.time('masses', () => {
    made = horseMasses(rig);
  });
  if (made === undefined) throw new Error('horseBody: no masses');
  const { beast, legs } = made;
  out.time('wraps', () => {
    horseWraps(out, beast, rig, legs);
  });
  return out.finish({ ...HORSE_ROLES, ...roles });
}
