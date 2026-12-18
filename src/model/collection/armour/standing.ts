/**
 * The standing armours of the Arms and Armor Court, each as itself: one geometry in metres, origin at the centre of its base on the floor, facing +Z,
 * built to its catalogue height.
 */
import { Matrix4, Vector3 } from './vec.js';

import { ITALIAN_ARM } from './arm.js';
import { span } from './curve.js';
import { man, topOf } from './figure.js';
import type { Suit } from './figure.js';
import { ITALIAN_HELM } from './helmet.js';
import { ITALIAN_LEG } from './leg.js';
import { palette } from './roles.js';
import { standing } from './rig.js';
import type { Stance } from './rig.js';
import { Sculpt } from './sculpt.js';
import type { Built, Level, Palette } from './sculpt.js';
import { PEASCOD } from './torso.js';

export interface Standing {
  readonly id: number;
  readonly title: string;
  /** The armour's height as mounted, from the Met's record, in metres. */
  readonly height: number;
  readonly suit: Suit;
  readonly colours: Palette;
  readonly stance: Stance;
  /** The stand: a round disc of this radius, or a rectangular plinth of this width and depth; and its height. */
  readonly base: { readonly round?: number; readonly box?: readonly [number, number]; readonly height: number };
}

/** Bright steel worked all over with etched bands: satin rather than mirror. */
const SATIN: Palette = {};
/** As photographed: in its field pieces, the tilt's reinforces off. */
const ITALIAN: Suit = { trunk: PEASCOD, helm: ITALIAN_HELM, leftArm: ITALIAN_ARM, rightArm: ITALIAN_ARM, legs: ITALIAN_LEG };

export const STANDING: readonly Standing[] = [
  { id: 22973, title: 'Armor for Field and Tilt', height: 1.765, suit: ITALIAN, colours: SATIN, stance: { stride: 0.07, yaw: -0.1, pitch: 0.24, lean: 0.05 }, base: { round: 0.29, height: 0.035 } },
];

function stand(sc: Sculpt, base: Standing['base']): void {
  sc.part('base', () => {
    sc.as('base', () => {
      if (base.round !== undefined) {
        const r = base.round;
        const ring = (y: number, k: number): Vector3[] =>
          span(0, 2 * Math.PI, sc.level === 'far' ? 12 : 40)
            .slice(0, -1)
            .map((a) => new Vector3(Math.sin(a) * r * k, y, Math.cos(a) * r * k));
        sc.patch([ring(0, 1), ring(base.height - 0.004, 1), ring(base.height, 0.992)], { wrap: true });
        sc.cap(new Vector3(0, base.height, 0), ring(base.height, 0.992));
      } else if (base.box !== undefined) {
        const [w, d] = base.box;
        const h = base.height;
        const loop = (y: number, inset: number): Vector3[] => [
          new Vector3(-w / 2 + inset, y, d / 2 - inset),
          new Vector3(w / 2 - inset, y, d / 2 - inset),
          new Vector3(w / 2 - inset, y, -d / 2 + inset),
          new Vector3(-w / 2 + inset, y, -d / 2 + inset),
        ];
        const rings = [loop(0, 0), loop(h * 0.55, 0), loop(h * 0.55, 0.03), loop(h, 0.03)];
        for (let r = 0; r < 3; r++) {
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4;
            const [a, b, c, d2] = [rings[r]?.[i], rings[r]?.[j], rings[r + 1]?.[j], rings[r + 1]?.[i]];
            if (a !== undefined && b !== undefined && c !== undefined && d2 !== undefined) sc.polygon([a, b, c, d2]);
          }
        }
        sc.polygon(rings[3] ?? []);
      }
    });
  });
}

/** Builds one standing armour. */
export function standingArmour(piece: Standing, overrides: Palette = {}, level: Level = 'near'): Built {
  const figure = man(piece.suit, standing(piece.stance), level);
  const k = piece.height / topOf(piece.suit);
  const sc = new Sculpt('steel', level);
  stand(sc, piece.base);
  sc.merge(figure, new Matrix4().makeTranslation(0, piece.base.height, 0).multiply(new Matrix4().makeScale(k, k, k)));
  return sc.finish(palette({ ...piece.colours, ...overrides }));
}
