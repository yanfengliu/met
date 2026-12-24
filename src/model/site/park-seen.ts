/**
 * The trees west and north of the museum as they stand in the architects' photograph from the air (docs/research/exterior-images.md #74). Each crown's outline
 * there, with the solved camera and the ground's height, gives its place to a metre or two, its breadth and its height; a trunk whose place fell on a path
 * or against a wall is moved off it by up to 3 m. Crowns that hide each other were told apart by their tones.
 */
import { ELM, MAPLE, OAK, OPEN, PINE, SHRUB } from '../../planting/park-kinds.js';
import type { ToneName } from '../../planting/park-tones.js';

/** X, Z, the kind, the crown's breadth, the tree's height, both metres, its tone, and how light it is against that tone as the photograph has it, 1 where nothing is said. */
export type SeenTree = readonly [x: number, z: number, kind: number, across: number, tall: number, tone: ToneName, light?: number];

export const SEEN: readonly SeenTree[] = [
  // North of the American Wing, along the path round it.
  [160.9, -110.3, MAPLE, 8.8, 19, 'bright', 0.9], [165.8, -126.4, OPEN, 9.5, 17, 'gold', 0.8], [160.6, -163, PINE, 12.5, 19.5, 'pine'], [153.2, -162.6, PINE, 13, 20.5, 'pine'],
  [146.8, -163.6, PINE, 12, 19, 'pine', 0.85], [153.4, -168.6, PINE, 11.5, 14, 'pine', 0.7],
  [171.2, -148.9, OAK, 10.5, 20.5, 'bright', 1.15], [159.9, -184.5, OPEN, 14, 19.5, 'russet'], [156.9, -179.2, SHRUB, 9.5, 7.3, 'sage'], [148, -186.3, SHRUB, 11, 6.4, 'sage'],
  [137.3, -192.9, ELM, 17, 15.5, 'olive'],
  // West of the American Wing: the great tree by the path, white-flowering bushes at the wall's foot, crabapples across the path.
  [119.4, -194.1, OAK, 22.5, 20, 'goldOlive', 0.6], [132.7, -178.5, OPEN, 10, 11.5, 'sage', 1.1], [109.6, -163.6, SHRUB, 4.4, 4.6, 'olive', 1.05], [104.7, -163.6, SHRUB, 4.4, 5, 'middle'],
  [100.6, -163.8, SHRUB, 4.4, 5.2, 'middle', 1.05], [111, -175, SHRUB, 7.3, 6.6, 'mauve'], [103.4, -178.9, SHRUB, 11, 7.2, 'mauve'], [91.9, -198.4, SHRUB, 2.6, 2.6, 'middle'],
  // Before the courtyard's glass and the Lehman Wing's north side.
  [91.2, -168.3, MAPLE, 6.6, 13.5, 'bright', 1.25], [84.8, -170.4, MAPLE, 6.6, 18.5, 'deep'], [72.5, -152.8, ELM, 16.5, 12.8, 'light', 0.65], [79, -168.8, MAPLE, 10, 19, 'middle', 1.25],
  [71.6, -171.2, MAPLE, 8.8, 17.5, 'yellow', 1.25], [62.4, -176.4, OAK, 16.5, 19.5, 'middle', 1.2], [58.6, -152.9, SHRUB, 8.4, 6, 'blue'], [48.4, -177, ELM, 12.4, 16, 'middle', 1.05],
  [36, -177.4, MAPLE, 7.2, 13, 'deep', 1.25], [41.8, -164.4, OAK, 16.4, 20, 'blue', 1.05], [37.6, -146.2, ELM, 12.6, 13.2, 'bright', 0.85], [33.6, -154, MAPLE, 8, 19.5, 'light'],
  // Between the path behind the museum and East Drive.
  [87.6, -192.6, ELM, 17.4, 18.5, 'middle', 0.6], [84.5, -202.6, ELM, 10.2, 18, 'yellow', 0.65], [75, -198.2, OAK, 12.5, 11, 'olive', 0.6], [70.8, -202.4, MAPLE, 9.7, 16.4, 'yellow', 0.85],
  [60.3, -219.5, OPEN, 10.7, 19.5, 'bare'], [49, -200, ELM, 21, 19.5, 'middle', 0.6], [31.4, -199.6, ELM, 14, 20, 'olive'], [18.6, -199.4, OAK, 17.5, 16.5, 'olive', 0.7],
  [-18.8, -194.4, OAK, 21, 20.5, 'olive', 0.9],
  // Before the Kravis and Wallace wings: one broad dome, and dark bushes under it along the drive.
  [-78, -191.5, OAK, 27, 23, 'olive', 1.15], [-95.5, -193, MAPLE, 11.5, 15, 'light'], [-73.4, -195.6, SHRUB, 7.6, 3.4, 'deep'], [-81.4, -196, SHRUB, 8.2, 4, 'deep'], [-88.8, -196, SHRUB, 7.6, 3.4, 'deep'],
  [-52.6, -190.6, SHRUB, 8.6, 7.6, 'deep', 1.2], [-58, -186.6, SHRUB, 6.4, 6, 'deep'],
  // Before the Lehman Wing's west front, and south of it a mass of old trees whose crowns have grown into one.
  [31.7, -186.7, OAK, 14.4, 19, 'middle', 0.95], [18.3, -186.8, SHRUB, 5.4, 4.6, 'light'], [9.5, -188.4, OAK, 15.5, 19, 'light', 0.7], [-4.4, -189.8, OAK, 16, 17, 'light'],
  [-38, -147.6, OPEN, 12, 21, 'olive'], [-52.4, -152.6, ELM, 18.5, 22.5, 'olive'], [-41.6, -162, OAK, 20.5, 22.5, 'olive'], [-56.4, -166, ELM, 20, 23, 'light'],
  [-29.4, -172, ELM, 17.5, 19.5, 'light', 0.8], [-49.4, -184.2, ELM, 23, 23, 'light'], [-34.6, -191, ELM, 17, 19.5, 'olive'],
  // Pines and planes by the Wallace Wing, and on toward the south-west corner.
  [-97.7, -166.6, PINE, 10.5, 20.5, 'pine'], [-109.5, -165.6, PINE, 9, 19.5, 'pine'], [-124.3, -166, PINE, 7.8, 14.5, 'pine'], [-117.6, -176.4, PINE, 13, 21.5, 'pine', 1.25],
  [-130.8, -193.4, OPEN, 17, 16.5, 'bare'], [-150.8, -178.9, ELM, 16.5, 21, 'middle', 0.9], [-149.8, -150.6, MAPLE, 12, 19, 'middle'], [-147.6, -164.4, MAPLE, 9.5, 19.5, 'middle'],
  // Past the drive.
  [-92.4, -215, PINE, 14, 19, 'deep', 0.9], [-105, -217.4, PINE, 13, 17, 'deep'], [30.8, -222.8, OAK, 17.2, 14, 'goldOlive', 0.6], [50.5, -228.4, OAK, 17.7, 17, 'olive'], [33.2, -235.8, OAK, 17.2, 17, 'goldOlive'],
  [11.6, -222.3, MAPLE, 14.5, 9.5, 'bright', 0.6], [8.1, -231.3, SHRUB, 12.5, 7, 'sage'], [19.3, -241.8, OAK, 14, 15.3, 'bronze'], [1.2, -249.8, OAK, 19, 18, 'bronze'],
  [-10.4, -235.7, ELM, 17, 11.5, 'middle', 0.6], [-21, -243.4, MAPLE, 14, 14.4, 'middle', 0.6], [-32.8, -223.7, OPEN, 15, 16, 'olive', 0.65], [-31.6, -233, OPEN, 11.7, 19.5, 'sage'],
  [-22.6, -226.8, SHRUB, 8, 3.8, 'deep'], [-18.3, -219, SHRUB, 4.7, 4.4, 'middle'], [-29.6, -215.4, SHRUB, 5.6, 3.6, 'deep'],
  // Round Cleopatra's Needle.
  [-71.8, -217, MAPLE, 7.4, 13.5, 'yellow'], [-77, -223.6, MAPLE, 6.7, 12, 'yellow'], [-57.6, -246, ELM, 14, 10.5, 'gold', 0.85], [-40.4, -240.4, SHRUB, 13, 7, 'sage', 0.8], [-44.4, -243.4, SHRUB, 11, 8, 'sage', 0.8],
  // Before the Rockefeller Wing, along the path from 79th Street.
  // The first stands close by the camera of exterior-images.md #6, a trunk a metre thick at the picture's left edge.
  [-198.6, -107.6, OAK, 19, 22, 'middle'],
  [-154.6, -110.4, OPEN, 8.5, 18.5, 'light'], [-171.4, -112.6, OAK, 16.5, 21, 'deep', 0.75], [-187.2, -83.6, ELM, 21, 21.5, 'deep'], [-180, -60, ELM, 21, 17.5, 'bright'],
  [-188.6, -70.6, ELM, 15, 21, 'middle'], [-175.4, -36.4, OPEN, 16, 19, 'sage'], [-198.4, -128.6, ELM, 20, 21, 'olive'],
];

/** Those that stand past the site's west edge, where src/planting/crowns-far.ts plants them. */
export const SEEN_BEYOND: readonly SeenTree[] = [
  [-21, -262.6, OAK, 23, 16.5, 'bright', 0.7], [-41.5, -262.4, OAK, 15, 19.5, 'olive', 0.9], [-9.6, -263.4, ELM, 17, 11, 'yellow', 0.7],
];
