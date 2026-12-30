/** Millimetres in the rest frame of a head. The rim and the clear lens use the same fit. */
import { facePoint } from '../body/face.js';
import type { Face } from '../body/face.js';

export const GLASSES = ['clear', 'dark', 'round'] as const;
export type GlassesName = (typeof GLASSES)[number];

// Slope of the bow through the centre of a clear lens. Leave the bottom
// just forward enough to keep the wire off a cheek lifted by a smile.
export const CLEAR_TILT = 0.018;

export function rimFit(name: GlassesName, face: Face): { wide: number; tall: number; power: number; middle: number; front: number } {
  // Row 24 passes 4.5 mm above the pupils, where the back of the bridge rests.
  // Allow room for the nose between the deeper sunglass rims. The rear of
  // the bridge sits 2.7 mm behind the frame, pressing in about 0.1 mm.
  const nose = new Float64Array(3);
  facePoint(24, 0, face, nose);
  return {
    wide: name === 'round' ? 22 : 25,
    tall: name === 'round' ? 21 : name === 'dark' ? 22 : 17.5,
    power: name === 'round' ? 2 : 3.2,
    middle: name === 'dark' ? 36.5 : 34.5,
    front: (nose[2] ?? 70) + 2.6,
  };
}
