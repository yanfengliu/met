/**
 * The works of galleries 300 to 307 drawn as what they are (docs/research/interior.md, The medieval galleries). The galleries' step (../galleries/steps.ts)
 * keeps a plain box or a few of each, with its label, inside or under the form; the forms themselves, a drawing to each work at its recorded size, are one
 * mesh (./drawn.ts), which the walk passes and the look sees through to the label. Which part of a record's size is a frame's or a case's, and the
 * sizes of works shown open, are noted where they are set here.
 */
import type { PlaceholderEntry } from '../collection/types.js';
import { stuff } from './tones.js';
import { andiron, crib, fireback, foldingTable, ironDoor, ironStand, lectern, spitBracket } from './work-iron.js';
import { antioch, beaker, bowBrooch, bucket, casket, chasse, clawBeaker, coveredVessel, crossBase, crossbow, davidPlate, diadem, doubleCup, ewer, fishBowl, horseEwer, jasper, knight, maiolica, pelicanPlate, polycandelon, processionalCross, reliquaryCross, shard, stoneReliquary, strapEnd, sword, tabernacle, torque, yrieix } from './work-metal.js';
import { bead, book, christ, crozier, embriachi, folding, gameBoard, hatOrnament, icon, leaf, openingVirgin, plaque, staurotheke, targe, vincent, WINDOW } from './work-panels.js';
import { BLUE, FLESH, GILT, GREEN, IVORY, RED } from './work-parts.js';
import type { Draw, Size } from './work-parts.js';
import { carvedSlab, columnKing, constans, david, doorway, DOORWAY, flutedSarcophagus, friezeSarcophagus, george, jonah, keystone, ktisis, majesty, rosebuds, scrollBust, vineColumn } from './work-stone.js';
import { goblet, handledBowl } from './work-treasure.js';

/** A box in the work's own frame, metres: from its lower corner to its upper. */
type Core = readonly [number, number, number, number, number, number];
export interface Work {
  readonly draw: Draw;
  /** Where the work is shown at another size than its record's: open, framed, or in its light box. */
  readonly size?: Size;
  readonly display?: PlaceholderEntry['display'];
  /** The plain boxes within the form that carry the label. */
  readonly core?: readonly Core[];
}

const BOXWOOD = stuff('#8a5a30', 0.45, 'carved');
const PAINTED = stuff('#e8dcc0', 0.4, 'plaster');
const block = (x: number, y0: number, y1: number, z: number): readonly Core[] => [[-x, y0, -z, x, y1, z]];
const { half, jamb, block: wide, foot, head, lintel, spring } = DOORWAY;

export const WORKS: Readonly<Record<number, Work>> = {
  // Gallery 300. The doorway's boxes leave its way through as wide as the passage behind it.
  468207: { draw: doorway, display: 'floor', core: [[-wide + 0.02, 0, -0.05, -jamb, foot - 0.02, 0.02], [jamb, 0, -0.05, wide - 0.02, foot - 0.02, 0.02], [-jamb + 0.02, head + 0.03, -0.05, jamb - 0.02, lintel - 0.02, 0.01], [-0.98, lintel + 0.02, -0.05, -half - 0.04, spring - 0.02, 0.02], [half + 0.04, lintel + 0.02, -0.05, 0.98, spring - 0.02, 0.02], [-0.5, lintel + 0.02, -0.05, 0.5, spring + 0.2, -0.04]] },
  466220: { draw: friezeSarcophagus, core: [[-1.03, 0.01, -0.29, 1.03, 0.46, 0.2]] },
  468268: { draw: flutedSarcophagus, core: [[-0.28, 0.01, -1.05, 0.22, 0.34, 1.05]] },
  466803: { draw: keystone, core: [[-0.14, 0.01, -0.33, 0.14, 0.58, 0.24]] },
  468759: { draw: jonah, core: [[-0.12, 0, -0.09, 0.12, 0.35, 0.09], [-0.2, 0.2, -0.05, 0.2, 0.34, 0.05]] },
  468346: { draw: antioch }, 468539: { draw: leaf(4) }, 473100: { draw: fishBowl }, 473288: { draw: stoneReliquary }, 447106: { draw: book(1), size: { w: 0.27, h: 0.05, d: 0.17 } },
  464239: { draw: casket }, 477148: { draw: leaf(1) }, 464237: { draw: casket }, 468751: { draw: carvedSlab }, 474236: { draw: book(2), size: { w: 0.31, h: 0.21, d: 0.21 } },
  // Gallery 301. The bathhouse floor's depth is its record's third number, not the panel's.
  468716: { draw: scrollBust }, 468762: { draw: clawBeaker }, 464377: { draw: davidPlate }, 466286: { draw: crossbow }, 469961: { draw: bowBrooch }, 468181: { draw: bowBrooch }, 470298: { draw: sword },
  469960: { draw: ktisis, size: { w: 1.997, h: 1.511, d: 0.06 }, core: [[-0.97, 0.01, -0.025, 0.97, 1.49, 0.02]] },
  476552: { draw: torque }, 470267: { draw: rosebuds, size: { w: 2.642, h: 2.743, d: 0.08 }, core: [[-1.3, 0.01, -0.035, 1.3, 2.72, 0.015]] },
  466333: { draw: vineColumn, core: [[-0.06, 0.05, -0.06, 0.06, 1.8, 0.06]] }, 466332: { draw: vineColumn, core: [[-0.06, 0.05, -0.06, 0.06, 1.83, 0.06]] },
  473292: { draw: polycandelon }, 472836: { draw: diadem }, 468717: { draw: constans },
  // Gallery 303: the icons on the screen's shelves, the treasures in the case before it.
  477499: { draw: book(3), size: { w: 0.52, h: 0.37, d: 0.34 } },
  437855: { draw: icon(1), display: 'floor', core: [[-0.26, 0, -0.02, 0.26, 0.68, 0.008]] }, 435828: { draw: icon(4), display: 'floor', core: [[-0.2, 0, -0.02, 0.2, 0.43, 0.008]] },
  464428: { draw: plaque(IVORY, [IVORY], IVORY, 1, 3), display: 'floor' }, 466112: { draw: shard },
  464114: { draw: handledBowl('silver'), display: 'floor' }, 464117: { draw: handledBowl('round'), display: 'floor' }, 464116: { draw: handledBowl('wide'), display: 'floor' }, 464115: { draw: bucket, display: 'floor' },
  464113: { draw: ewer, display: 'floor' }, 464119: { draw: goblet('cities'), display: 'floor' }, 464121: { draw: goblet('open'), display: 'floor' }, 464120: { draw: goblet('covered'), display: 'floor' }, 464084: { draw: strapEnd, display: 'floor' }, 468588: { draw: crossBase, display: 'floor' },
  // Gallery 304. The window in its light box; the tabernacle with its wings open.
  466580: { draw: vincent, display: 'floor', size: { w: WINDOW.box, h: WINDOW.high, d: WINDOW.deep }, core: [[-0.7, 0, -0.11, 0.7, 0.85, 0.11], [-0.7, 0.85, -0.11, 0.7, 4.8, -0.03]] },
  463795: { draw: majesty, core: [[-0.09, 0.05, -0.06, 0.09, 0.62, 0.06]] }, 464604: { draw: tabernacle, size: { w: 0.96, h: 0.838, d: 0.5 }, core: [[-0.2, 0.08, -0.124, 0.2, 0.5, -0.12]] },
  464333: { draw: yrieix }, 466311: { draw: columnKing, core: [[-0.05, 0.02, -0.06, 0.05, 1.05, 0.04]] }, 467647: { draw: david }, 468633: { draw: knight }, 466251: { draw: processionalCross }, 464023: { draw: processionalCross },
  464142: { draw: openingVirgin }, 472562: { draw: staurotheke }, 464559: { draw: chasse }, 464490: { draw: chasse }, 466045: { draw: christ }, 464443: { draw: plaque(IVORY, [IVORY], IVORY, 2, 3) },
  // Gallery 306.
  465966: { draw: crib }, 464156: { draw: plaque(IVORY, [IVORY], IVORY, 1, 5) }, 464453: { draw: embriachi, core: [[-0.7, 0.02, -0.02, 0.7, 0.9, -0.013]] },
  469047: { draw: leaf(0), size: { w: 0.508, h: 0.716, d: 0.36 }, core: block(0.13, 0.005, 0.02, 0.05) },
  464463: { draw: reliquaryCross, core: [[-0.004, 0, -0.004, 0.004, 0.55, 0.004]] }, 463384: { draw: horseEwer }, 464504: { draw: doubleCup }, 473280: { draw: jasper }, 464300: { draw: bead },
  464439: { draw: folding({ wide: [1, 2, 1], rows: 2, people: 2, back: BOXWOOD, robes: [BOXWOOD], flesh: BOXWOOD, frame: BOXWOOD, turn: 0.5, gable: 0.3 }), size: { w: 0.11, h: 0.15, d: 0.032 } }, 464709: { draw: hatOrnament },
  464161: { draw: folding({ wide: [0.7, 1.4, 0.7], rows: 2, people: 2, back: IVORY, robes: [IVORY], flesh: IVORY, frame: IVORY, turn: 0.6, gable: 0.25 }), size: { w: 0.2, h: 0.239, d: 0.05 } },
  464349: { draw: folding({ wide: [1, 2, 1], rows: 1, people: 5, back: BLUE, robes: [PAINTED, RED, GILT, GREEN], flesh: FLESH, frame: GILT, turn: 0.35, gable: 0.25 }) }, 464047: { draw: crozier },
  468339: { draw: folding({ wide: [1, 1], rows: 2, people: 3, back: IVORY, robes: [IVORY], flesh: IVORY, frame: IVORY, turn: 0.2, gable: 0.2 }), size: { w: 0.2, h: 0.203, d: 0.022 } },
  // Gallery 307.
  463708: { draw: maiolica(false) }, 467634: { draw: maiolica(true) }, 468639: { draw: pelicanPlate }, 462875: { draw: beaker }, 463787: { draw: george, core: [[-0.16, 0.005, -0.13, 0.16, 0.07, 0.13], [-0.03, 0.7, -0.02, 0.03, 0.98, 0.02]] },
  34012: { draw: fireback, size: { w: 0.772, h: 0.918, d: 0.06 }, core: [[-0.35, 0.03, -0.01, 0.35, 0.62, 0.003]] },
  467708: { draw: foldingTable, display: 'floor', size: { w: 1.118, h: 0.743, d: 0.64 }, core: [[-0.54, 0.7, -0.3, 0.54, 0.735, 0.3], [-0.46, 0, -0.3, -0.42, 0.06, 0.3], [0.42, 0, -0.3, 0.46, 0.06, 0.3]] },
  468494: { draw: andiron, core: [[-0.012, 0, -0.38, 0.012, 0.13, 0.28], [-0.012, 0.13, 0.28, 0.012, 0.9, 0.3]] }, 26884: { draw: targe, core: [[-0.05, 0.22, 0, 0.05, 0.4, -0.055]] },
  841757: { draw: ironStand, core: [[-0.24, 0.04, -0.24, 0.24, 0.075, 0.24], [-0.24, 0.955, -0.24, 0.24, 0.99, 0.24]] }, 469715: { draw: gameBoard }, 468549: { draw: spitBracket }, 466302: { draw: ironDoor }, 468242: { draw: lectern }, 468665: { draw: coveredVessel },
};

/** Deck heights over the floor: the shelves of the screen in gallery 303 and the tables in the case before it (./byzantine.ts). */
export const DECK = { shelf: 1, table: 0.98 } as const;
/** The works that stand on them, by their object numbers. */
export const ON_SHELF = [437855, 435828, 464428] as const;
export const ON_TABLE = [464114, 464117, 464116, 464115, 464113, 464119, 464121, 464120, 464084, 468588] as const;

/** The Tabernacle of Cherves, which has a glass case over its pedestal under the ciborium. */
export const CHERVES = 464604;
/** What the marked routes pass and yet do not: the doorway from San Gemini, which stands round the way itself, and what is under the Grand Staircase's head. */
export const PASSED: readonly number[] = [468207, CHERVES, ...ON_TABLE];

/** The drawing of a work, in the frame of the place it stands at. */
export function drawWork(entry: PlaceholderEntry): { readonly draw: Draw; readonly size: Size } | null {
  const work = WORKS[entry.id];
  return work === undefined ? null : { draw: work.draw, size: work.size ?? entry.size };
}
