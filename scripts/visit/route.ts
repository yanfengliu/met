/**
 * The visit that `npm run visit` replays (docs/work/36_first-steps-inside/plan.md, The moment): up the last of the front steps to the shut middle doors, E, in, and
 * to a stand under the central dome. Every input is a key or a drag of the mouse at a time of the page's own clock. No imports: Node reads this file as it is.
 */
export const SIZE = { width: 1600, height: 900 } as const;
export const DOOR = 'hunt-entrance-middle';
/** Where the eye passes the shut leaves' plane. */
export const DOOR_Z = -1.72;
export const SECONDS = 14;
export const FILM_FPS = 30;
export const SEED = 71629;
/** Match the page's seed range (src/viewer/query.ts). Either of the usual crowds can serve as the control for the other. */
export function visitSeeds(value: string): { seed: number; otherSeed: number } {
  if (!/^\d{1,9}$/.test(value)) throw new Error('--seed takes a whole number from 0 to 999999999.');
  const seed = Number(value);
  return { seed, otherSeed: seed === 9509 ? SEED : 9509 };
}
export const START = 'walk=1&noui=1&spawn=0,3.63,6.45,0,5.54,-1.65';

/** Seconds, what the key does, and the key. */
export const KEYS = [
  [0.5, 'down', 'w'], [4.7, 'up', 'w'],
  [5.1, 'press', 'e'],
  [6.1, 'down', 'w'], [11.2, 'up', 'w'],
] as const;
/** When E sets the leaves going, how long they swing, and how far. */
export const OPENS = { at: 5.1, takes: 0.7, to: 90 } as const;
/** Drags of the free mouse, in seconds and pixels: down to the pulls, up to the vault as the leaves part, and round to the hall's north end. */
export const DRAGS = [
  { from: 3.1, to: 4.5, x: [800, 800], y: [210, 732] },
  { from: 4.9, to: 6.3, x: [800, 800], y: [732, 112] },
  { from: 11.6, to: 13.4, x: [1100, 420], y: [450, 520] },
] as const;

/** Where a drag is at `t` seconds, eased at both ends; null when none is on. `starts` and `ends` say when the button goes down and up. */
export function dragAt(t: number, tick: number): { x: number; y: number; starts: boolean; ends: boolean } | null {
  for (const { from, to, x, y } of DRAGS) {
    if (t < from - tick / 2 || t > to + tick / 2) continue;
    const share = Math.min(1, Math.max(0, (t - from) / (to - from)));
    const eased = share * share * (3 - 2 * share);
    return { x: Math.round(x[0] + (x[1] - x[0]) * eased), y: Math.round(y[0] + (y[1] - y[0]) * eased), starts: t < from + tick / 2, ends: t > to - tick / 2 };
  }
  return null;
}

type Patch = readonly [x0: number, y0: number, x1: number, y1: number];
export interface Still {
  readonly name: string;
  readonly query: string;
  /** Rectangles of the 1600 × 900 picture whose light is reported, the first of them the one the others are divided by. */
  readonly patches?: Readonly<Record<string, Patch>>;
}

/**
 * The two fixed views, the hall's, the views that the other checks need, and the ones kept out of tuning. The front's door glass is read on the south door's leaves,
 * as in the photograph: the pane over them mirrors the sky toward this camera, and houses toward the photographer's, who stood higher and farther off.
 */
export const STILLS: readonly Still[] = [
  { name: 'front', query: 'view=ref-front-axis', patches: { attic: [720, 240, 880, 285], frieze: [700, 325, 790, 332], lunette: [780, 410, 820, 460], doorGlass: [738, 614, 745, 634], niche: [590, 480, 615, 500] } },
  { name: 'landing', query: 'cam=2.2,5.6,8,0,6.2,-1.2' },
  { name: 'hall-north', query: 'view=int-great-hall-floor-north', patches: { wallTop: [380, 455, 520, 490], endLunette: [879, 253, 1090, 358], litArch: [1380, 42, 1446, 187], behindScreen: [714, 582, 747, 661] } },
  { name: 'doors-shut', query: 'cam=1.4,5.71,-9.5,0,5.1,-1.7&doors=closed' },
  { name: 'doors-open', query: 'cam=1.4,5.71,-9.5,0,5.1,-1.7&doors=open' },
  { name: 'under-the-dome', query: 'cam=3.5,5.71,-12.2,-3,9.5,-24' },
  { name: 'kept-balcony', query: 'view=int-great-hall-balcony-south' },
  { name: 'kept-way-out', query: 'cam=-2.4,5.71,-14,0.4,5.6,0&doors=open' },
];

/** What the photographs of the same two views show, and the bounds this work set itself (the plan's success signs 2 and 3), as shares of the first patch's light. */
export const PHOTOGRAPHS: Readonly<Record<string, { readonly photo: number; readonly least?: number; readonly most?: number }>> = {
  'front frieze': { photo: 0.16, most: 0.3 },
  'front lunette': { photo: 0.16, most: 0.25 },
  'front doorGlass': { photo: 0.09, most: 0.3 },
  'front niche': { photo: 0.53, least: 0.4, most: 0.7 },
  'hall-north endLunette': { photo: 0.44, least: 0.25, most: 0.6 },
  // On the photograph's October day the windows gave 2.25 times this day's light (the plan's round 13).
  'hall-north litArch': { photo: 2.2, least: 0.9 },
  'hall-north behindScreen': { photo: 0.09, most: 0.45 },
};
