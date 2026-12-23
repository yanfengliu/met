/**
 * The museum's electric light, for the traced light field (scripts/light.ts): the page draws no lamp's light live. Lamps stand at world places in metres; a lamp
 * with `aim` throws its light in a cone of half-angle `angle` (radians) toward that place, any other one all round. Lumens are of the fitting as fixed.
 */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The light's colour, `#rrggbb`. */
  readonly colour: string;
  readonly lumens: number;
  /** The glowing part's radius. */
  readonly radius: number;
  readonly aim?: readonly [number, number, number];
  readonly angle?: number;
}

export const LAMPS: readonly Lamp[] = [
  // The two standard lamps' worth of light the hall's fit-out had as live lights, and the Medieval Hall's.
  { x: -13, y: 13.5, z: -17.625, colour: '#ffe2b8', lumens: 5100, radius: 0.3 },
  { x: 13, y: 13.5, z: -17.625, colour: '#ffe2b8', lumens: 5100, radius: 0.3 },
  { x: 0, y: 15.5, z: -100.475, colour: '#ffe6c4', lumens: 5300, radius: 0.3 },
];
