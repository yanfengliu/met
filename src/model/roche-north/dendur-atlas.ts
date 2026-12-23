/**
 * Where each carved face of the Temple of Dendur and its gate lies in the one drawing of their relief (./dendur-scenes.ts paints it, ./relief.ts reads it): a square of
 * SIDE pixels, some 310 to the metre, so a line cut a centimetre wide is three pixels. Metres are the monuments' own (./dendur-frame.ts, ./dendur-gate.ts).
 */
export const SIDE = 2048;

/** A sheet: `a` runs from `from` over `width` metres across `w` pixels from `x`, and heights run down from `top` over `tall` metres across `h` pixels from `y`. */
export interface Sheet {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly from: number;
  readonly width: number;
  readonly top: number;
  readonly tall: number;
}

export const SHEETS = {
  /** The south wall's lower register from the corner to past the side door, and its upper register over two groups of scenes. The rear repeats both (./relief.ts). */
  lower: { x: 0, y: 0, w: 1332, h: 716, from: -4.3, width: 4.3, top: 2.312, tall: 2.312 },
  upper: { x: 0, y: 1360, w: 1504, h: 608, from: -4.86, width: 4.86, top: 4.272, tall: 1.96 },
  /** An anta from its outer corner in; both have the one drawing. */
  anta: { x: 1336, y: 0, w: 378, h: 1196, from: 0, width: 1.22, top: 3.86, tall: 3.86 },
  /** One pier of the gate from its jamb out, a column's upper part unrolled, an abacus, a pair of the frieze's signs, the porch's winged disk, the gate's lintel and cornice. */
  pier: { x: 1718, y: 0, w: 328, h: 1356, from: 0.78, width: 1.027, top: 4.327, tall: 4.327 },
  lintel: { x: 0, y: 720, w: 1120, h: 230, from: -1.805, width: 3.61, top: 5.068, tall: 0.741 },
  wings: { x: 0, y: 954, w: 1152, h: 254, from: -1.86, width: 3.72, top: 6.18, tall: 0.82 },
  disk: { x: 0, y: 1212, w: 700, h: 141, from: 2.19, width: 2.05, top: 4.272, tall: 0.412 },
  column: { x: 1510, y: 1360, w: 536, h: 380, from: -Math.PI, width: 2 * Math.PI, top: 2.96, tall: 1.23 },
  signs: { x: 1124, y: 720, w: 206, h: 194, from: 0, width: 0.44, top: 4.272, tall: 0.412 },
  abacus: { x: 1156, y: 918, w: 176, h: 82, from: -0.2825, width: 0.565, top: 3.86, tall: 0.258 },
  /** A strip of the piers beside the columns: a post of lotus, a serpent, a ribboned roll. */
  jamb: { x: 1156, y: 1004, w: 176, h: 354, from: 0, width: 0.55, top: 1.1, tall: 1.1 },
} as const satisfies Record<string, Sheet>;

export type SheetName = keyof typeof SHEETS;

/** The rear of the long walls shows the front's scenes again, moved west by these: the lower register's between its corner and the door, the upper's two groups. */
export const REPEATS = { lower: { from: -2.95, to: -0.2 }, upper: { from: -4.86, to: -0.33 } } as const;
