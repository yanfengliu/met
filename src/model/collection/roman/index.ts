/**
 * The twelve works of the Leon Levy and Shelby White Court and nine of the Petrie Court as carvings (../sculpture/form.ts): each a posed figure in its clothes, cut at
 * two grains, for the eye within a few steps and for across the court. Read from The Met's photographs of each work (docs/research/interior-images.md #125, #126
 * and #127). Worker-safe.
 */
import type { Size } from '../types.js';
import type { Built } from '../sculpture/out.js';
import { finishOfWork } from './stone.js';
import type { Tone } from './stone.js';
import { cut } from './work.js';
import type { Tier, Work } from './work.js';
import { whyBorn } from './works-bust.js';
import { perseus, ugolino } from './works-court.js';
import { bronzeBoy, dionysos, marketWoman } from './works-draped.js';
import { aphrodite, beardedHercules, hermes, youngHercules, youth } from './works-gods.js';
import { caligula, heraklesTorso, hermesTorso, pan } from './works-parts.js';
import { autumn, bather, crainte } from './works-petrie.js';
import { meleager, paris } from './works-youths.js';

interface Entry {
  readonly make: () => Work;
  readonly tone: Tone;
  /** Width and depth over height, as the figure stands: the records of most give the height alone. */
  readonly wide: number;
  readonly deep: number;
  /** The most triangles of its form for the eye within a few steps, and of the one for across the court. */
  readonly near: number;
  readonly far: number;
  /** From how far the near form shows, metres. */
  readonly reach: number;
}

const earth = '#8d7a5f';
const autumnal: Tone = { clean: '#d8cdb8', stain: '#97825f', amount: 0.24 };
const WORKS: Readonly<Record<number, Entry>> = {
  247000: { make: youngHercules, tone: { clean: '#d8ccb8', stain: earth, amount: 0.3 }, wide: 0.4511, deep: 0.331, near: 52_000, far: 3_600, reach: 8 },
  247001: { make: beardedHercules, tone: { clean: '#d1c8ba', stain: '#857663', amount: 0.32 }, wide: 0.3945, deep: 0.3268, near: 52_000, far: 3_600, reach: 8 },
  255973: { make: dionysos, tone: { clean: '#dccfb8', stain: '#94805f', amount: 0.3 }, wide: 0.5627, deep: 0.2806, near: 52_000, far: 3_600, reach: 8 },
  254925: { make: hermes, tone: { clean: '#dacfbc', stain: '#8f8069', amount: 0.24 }, wide: 0.3724, deep: 0.3039, near: 46_000, far: 3_400, reach: 8 },
  254697: { make: aphrodite, tone: { clean: '#d8cbb3', stain: '#93775a', amount: 0.42 }, wide: 0.293, deep: 0.2156, near: 40_000, far: 2_800, reach: 8 },
  248132: { make: marketWoman, tone: { clean: '#d4bf9c', stain: '#8f7350', amount: 0.34 }, wide: 0.4266, deep: 0.4256, near: 44_000, far: 3_400, reach: 8 },
  252469: { make: youth, tone: { clean: '#d3c6b1', stain: '#8c7657', amount: 0.36 }, wide: 0.3021, deep: 0.1912, near: 34_000, far: 2_600, reach: 8 },
  248891: { make: bronzeBoy, tone: { clean: '#5b4a30', stain: '#4c5a41', amount: 0.6 }, wide: 0.4444, deep: 0.361, near: 38_000, far: 2_800, reach: 8 },
  256127: { make: pan, tone: { clean: '#d2c3a9', stain: '#8d7450', amount: 0.4 }, wide: 0.417, deep: 0.3162, near: 36_000, far: 2_400, reach: 4 },
  248851: { make: caligula, tone: { clean: '#d9cab0', stain: '#978671', amount: 0.26 }, wide: 0.6384, deep: 0.3879, near: 26_000, far: 2_200, reach: 6 },
  254608: { make: heraklesTorso, tone: { clean: '#d6cab6', stain: '#927c5e', amount: 0.34 }, wide: 0.6143, deep: 0.343, near: 16_000, far: 1_200, reach: 4 },
  255210: { make: hermesTorso, tone: { clean: '#d8cebd', stain: '#8f7b60', amount: 0.3 }, wide: 0.4575, deep: 0.2505, near: 18_000, far: 1_400, reach: 4 },
  192714: { make: bather, tone: { clean: '#dfd8ca', stain: '#a3916f', amount: 0.18 }, wide: 0.7536, deep: 0.6419, near: 40_000, far: 2_800, reach: 13 },
  204804: { make: crainte, tone: { clean: '#d9cfbd', stain: '#917d5f', amount: 0.26 }, wide: 0.4819, deep: 0.2924, near: 44_000, far: 3_200, reach: 13 },
  204619: { make: autumn, tone: autumnal, wide: 0.7536, deep: 0.7535, near: 44_000, far: 2_600, reach: 13 },
  204620: { make: autumn, tone: autumnal, wide: 0.7536, deep: 0.7535, near: 44_000, far: 2_600, reach: 13 },
  204758: { make: perseus, tone: { clean: '#e0dacd', stain: '#a49374', amount: 0.14 }, wide: 0.8597, deep: 0.3266, near: 48_000, far: 3_400, reach: 13 },
  204812: { make: ugolino, tone: { clean: '#ddd6c8', stain: '#9b8a6c', amount: 0.16 }, wide: 0.8669, deep: 0.661, near: 52_000, far: 4_200, reach: 13 },
  211505: { make: paris, tone: { clean: '#ddd3c2', stain: '#a58c66', amount: 0.24 }, wide: 0.4608, deep: 0.2809, near: 44_000, far: 3_000, reach: 13 },
  208619: { make: meleager, tone: { clean: '#d9d0c1', stain: '#8f8069', amount: 0.24 }, wide: 0.3646, deep: 0.2481, near: 40_000, far: 3_000, reach: 13 },
  824469: { make: whyBorn, tone: { clean: '#e3dccf', stain: '#a8946f', amount: 0.2 }, wide: 0.7713, deep: 0.4677, near: 30_000, far: 2_200, reach: 8 },
};

/** The size a work of the court stands at: the record's height, and the width and depth its pose takes. */
export function romanSize(id: number, { h }: Size): Size | undefined {
  const entry = WORKS[id];
  return entry && { h, w: entry.wide * h, d: entry.deep * h };
}

/** How much coarser the far form is of a work whose near form shows from over 10 m: at 13 m a pixel of a desktop's screen is about a centimetre of it. */
const FAR_OFF = 1.35;

function built(id: number, tier: Tier): Built {
  const entry = WORKS[id];
  if (!entry) throw new Error(`Unknown marble ${String(id)}`);
  const work = entry.make();
  const mesh = cut(work, tier, entry[tier], tier === 'far' && entry.reach > 10 ? FAR_OFF : 1);
  const total = mesh.index.length / 3;
  return { mesh, ...finishOfWork(mesh, work, entry.tone), parts: {}, triangles: { stone: total }, partTriangles: { other: total }, partRanges: {}, total, evals: work.field.evals, phases: {} };
}

/**
 * As `CARVINGS` wants them. The detail layer draws at most 250,000 triangles of near forms (../../../viewer/detail-near.ts). Within these reaches the most at any one
 * place are 246,000 in the Roman court, whose whole figures stand close together, and 190,000 in the Petrie Court, whose works stand 6 m apart in a row and are seen
 * from farther off.
 */
export const ROMAN_CARVINGS = Object.fromEntries(Object.entries(WORKS).map(([key, { near, reach }]) => {
  const id = Number(key);
  return [id, { build: (close: boolean) => built(id, close ? 'near' : 'far'), triangles: near, reach }];
}));
