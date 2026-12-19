/**
 * A man in plate: the trunk's plates, the helmet, two arms and two legs for a pose, as one Sculpt in the figure's frame (feet on y = 0, facing +Z),
 * at the reference size. A `Suit` names the tables of each part; the piece that uses it scales the figure to its real height.
 */
import { Matrix4 } from './vec.js';

import { arm } from './arm.js';
import type { ArmStyle } from './arm.js';
import { closeHelmet } from './helmet.js';
import type { Helm } from './helmet.js';
import { leg } from './leg.js';
import type { LegStyle } from './leg.js';
import { trunkMatrix } from './rig.js';
import type { Pose } from './rig.js';
import { Sculpt } from './sculpt.js';
import type { Level } from './sculpt.js';
import { chest, hips } from './felt.js';
import { backplate, breastplate, fauld, gorget, grandguard, shoulderStraps } from './torso.js';
import type { Trunk } from './trunk.js';

export interface Suit {
  readonly trunk: Trunk;
  readonly helm: Helm;
  readonly leftArm: ArmStyle;
  readonly rightArm: ArmStyle;
  readonly legs: LegStyle;
  /** How far a plate's chord may bow off its surface in the near form, if not the kit's 0.6 mm (./loft.ts). */
  readonly sag?: number;
}

/** The top of the reference figure's helmet: its crown and the comb over it. */
export function topOf(suit: Suit): number {
  return suit.helm.crown + Math.max(...suit.helm.comb.map(([, h]) => h));
}

export function man(suit: Suit, pose: Pose, level: Level = 'near', meanBands = false): Sculpt {
  const sc = new Sculpt('steel', level);
  sc.meanBands = meanBands;
  if (suit.sag !== undefined) sc.sag = suit.sag;
  sc.as(suit.trunk.under ?? 'cloth', () => {
    hips(sc, suit.trunk);
  });
  // Everything above the waist leans with the trunk.
  const above = sc.vertexCount;
  sc.as('cloth', () => {
    chest(sc, suit.trunk);
  });
  sc.part('backplate', () => {
    backplate(sc, suit.trunk);
  });
  sc.part('gorget', () => {
    gorget(sc, suit.trunk);
  });
  sc.part('breastplate', () => {
    breastplate(sc, suit.trunk);
  });
  sc.part('fauld', () => {
    fauld(sc, suit.trunk);
  });
  shoulderStraps(sc, suit.trunk);
  // The head turns and nods about the top of the neck.
  const from = sc.vertexCount;
  closeHelmet(sc, suit.helm);
  const pivot = suit.helm.chin - 0.01;
  sc.transform(from, new Matrix4().makeTranslation(0, pivot, 0).multiply(new Matrix4().makeRotationY(pose.head.yaw)).multiply(new Matrix4().makeRotationX(pose.head.pitch)).multiply(new Matrix4().makeTranslation(0, -pivot, 0)));
  arm(sc, suit.leftArm, pose.left, false, 'left');
  arm(sc, suit.rightArm, pose.right, true, 'right');
  sc.part('grandguard', () => {
    grandguard(sc, suit.trunk);
  });
  if (pose.lean !== 0 || (pose.twist ?? 0) !== 0) sc.transform(above, trunkMatrix(pose, suit.trunk.waist));
  leg(sc, suit.legs, pose.left, false, 'left', pose.riding, suit.trunk);
  leg(sc, suit.legs, pose.right, true, 'right', pose.riding, suit.trunk);
  return sc;
}
