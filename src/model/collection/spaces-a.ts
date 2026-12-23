/**
 * Collection steps of five spaces (docs/research/collection.md, Placements): the Temple of Dendur, the Leon Levy and Shelby White Court, the Arms and Armor
 * Court, the Medieval Sculpture Hall and the Engelhard Court. Positions are world metres read from the model's own sources (each named), never from the
 * floor map directly, so none needs the map's −3.1 m Z shift; src/model/collection/placement.test.ts checks each artwork stands on its floor or hangs on
 * its wall, clear of every other solid and 1 m clear of the walking routes, the Weston door's passage and the doors' swings.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import { cased, caseBase, onCherry } from '../mmw/armor-standing.js';
import { LEVEL_1 } from '../mmw/dims.js';
import { romanSlate } from '../mmw/roman-paint.js';
import { palette } from '../palette.js';
import { ARMOR_COURT } from '../mmw/wings.js';
import { COURT, COURT_AXIS_Z, DUCK_BASE, FROG_BASE, PLATFORM_Y, TERRACE_Y } from '../roche-north/plan.js';
import { MEDIEVAL_STATUES, pedestal } from '../core/medieval-statues.js';
import { collectionStep } from './place.js';
import type { CollectionStepDef, Placement } from './place.js';

const FACE = { north: Math.PI / 2, south: -Math.PI / 2, east: 0, west: Math.PI } as const;

// --- The Temple of Dendur (gallery 131; roche-north/plan.ts) ----------------------------------------------------------------------------------
// The sphinx before the back wall, south of the temple, its place and its black block's height met with the floor by the solved camera of interior-images.md #13; the crabs on the platform's south
// edge behind the terrace's plinth, as #16 shows them. No photograph in the records shows where the two capitals stand: they flank the sphinx here (a choice), in the
// hall's first view and out of the picture P4, which shows the platform before the temple bare.
const DENDUR: readonly Placement[] = [
  { id: 544442, x: 126.3, z: -91.2, floor: PLATFORM_Y, facing: FACE.east, plinth: 0.7 },
  { id: 551889, x: 124.0, z: -91.9, floor: PLATFORM_Y, facing: FACE.east },
  { id: 551890, x: 128.5, z: -91.9, floor: PLATFORM_Y, facing: FACE.east },
  { id: 551893, x: 121.2, z: -69.4, floor: PLATFORM_Y, facing: FACE.east },
  { id: 551894, x: 121.3, z: -70.5, floor: PLATFORM_Y, facing: FACE.east },
];

export const dendurSpace: CollectionStepDef = {
  id: 'collection-temple-of-dendur',
  chapter: 'roche-north-1980',
  year: '1978',
  title: 'Objects on view by the Temple of Dendur',
  detail: 'The Sphinx of Hatshepsut before the back wall between two column capitals, and the bronze crabs from the base of Cleopatra’s Needle, at their real size.',
  preset: 'int-dendur-se',
  space: 'temple-of-dendur',
  placements: DENDUR,
};
export const dendurCollectionStep = collectionStep(dendurSpace);

// --- The Leon Levy and Shelby White Court (gallery 162; mmw/greek-court.ts) ---------------------------------------------------------------------
// Where the works stand was solved from one photograph of the installation (docs/research/interior-images.md #114: its camera from the columns' known places), with
// the height and width of each one's slate block: the two Hercules between the columns of the long sides, Dionysos at the south end of the axis, Aphrodite, the old
// woman and the bronze boy round the basin. The other six are not in the pictures viewed; they take places of like works that are: Hermes the Three Graces', the youth
// a headless woman's, Pan a torso's in the west walk, Caligula and the two small torsos three heads' on tall shafts.
const FIELD = LEVEL_1 + 0.04;
const ROMAN: readonly Placement[] = [
  { id: 247000, x: -124.5, z: -25.5, floor: FIELD, facing: FACE.east, plinth: 0.35, block: [1.28, 1.28] },
  { id: 247001, x: -124.25, z: -10.53, floor: FIELD, facing: FACE.west, plinth: 0.5, block: [1.28, 1.28] },
  { id: 255973, x: -127.2, z: -17.75, floor: FIELD, facing: FACE.north, plinth: 1.2, block: [1.3, 0.95] },
  { id: 254925, x: -119.35, z: -22.7, floor: FIELD, facing: FACE.east, plinth: 0.8, block: [0.95, 0.85] },
  { id: 254697, x: -119.34, z: -12.98, floor: FIELD, facing: FACE.north, plinth: 0.78, block: [0.82, 0.82] },
  { id: 248132, x: -109.2, z: -22.6, floor: FIELD, facing: 0.5, plinth: 0.95, block: [0.8, 0.8] },
  { id: 252469, x: -112.0, z: -21.1, floor: FIELD, facing: FACE.north, plinth: 0.95, block: [0.72, 0.62] },
  { id: 248891, x: -112.07, z: -17.5, floor: FIELD, facing: FACE.north, plinth: 1.0, block: [0.93, 0.93] },
  { id: 256127, x: -110.2, z: -28.7, floor: FIELD, facing: FACE.east, plinth: 1.15, block: [0.5, 0.5] },
  { id: 248851, x: -106.7, z: -23.96, floor: FIELD, facing: Math.PI / 3, plinth: 1.62, block: [0.46, 0.42] },
  { id: 254608, x: -110.26, z: -23.95, floor: FIELD, facing: 1.2, plinth: 1.4, block: [0.36, 0.36] },
  { id: 255210, x: -123.5, z: -20.3, floor: FIELD, facing: FACE.north, plinth: 1.3, block: [0.42, 0.36] },
];

export const greekCourtSpace: CollectionStepDef = {
  id: 'collection-greek-roman-court',
  chapter: 'koch-plaza-2014',
  year: '2007',
  title: 'Set the Roman court’s marbles and bronzes',
  detail: 'Two Hercules, Dionysos leaning on a goddess, Aphrodite, an old market woman and a bronze boy stand round the basin on slate blocks, as reinstalled in 2007.',
  preset: 'int-greek-roman-court',
  space: 'greek-roman-court',
  placements: ROMAN,
  // interior-images.md #P6, #114: plain blocks of the floor's own blue-grey slate.
  plinth: romanSlate,
};
export const greekCourtCollectionStep = collectionStep(greekCourtSpace);

// --- The Arms and Armor Court (gallery 371; mmw/armor-court.ts) --------------------------------------------------------------------------------
// Four armours in cases all of glass beside the doors, as interior-images.md #P7, #104 and #105 show such cases (mmw/armor-standing.ts); the Italian armour
// for field and tilt, which the kit builds in full, free on the paving past the stage; the cantle plate on a cherry pedestal by the west middle door.
const [, ARMOR_Z0, , ARMOR_Z1] = ARMOR_COURT;
const ARMOR_FLOOR = LEVEL_1 + 0.03;
const ARMOR: readonly Placement[] = [
  { id: 24696, x: 64.45, z: ARMOR_Z0 + 2.1, floor: ARMOR_FLOOR, facing: FACE.east + 0.05, show: cased([1, 0.97, 0.92]) },
  { id: 35935, x: 90.75, z: ARMOR_Z0 + 1.95, floor: ARMOR_FLOOR, facing: FACE.east - 0.4, show: cased([1, 1, 1]) },
  { id: 22973, x: 79.4, z: ARMOR_Z0 + 3.4, floor: ARMOR_FLOOR, facing: FACE.east },
  { id: 851637, x: 67.35, z: ARMOR_Z1 - 1.95, floor: ARMOR_FLOOR, facing: FACE.west + 0.5, show: cased([0.3, 0.2, 0.14]) },
  { id: 22907, x: 67.42, z: ARMOR_Z0 + 2.25, floor: ARMOR_FLOOR, facing: FACE.east - 0.1, show: cased([0.62, 0.58, 0.54]) },
  { id: 22761, x: 76.82, z: ARMOR_Z0 + 1.58, floor: ARMOR_FLOOR, facing: FACE.east, show: onCherry },
];

export const armorSpace: CollectionStepDef = {
  id: 'collection-arms-and-armor-court',
  chapter: 'mckim-mead-white-1926',
  year: '1956',
  title: 'Stand armours either side of the parade',
  detail: 'Armours for field and tournament, among them the Earl of Cumberland’s garniture, stand facing the mounted procession, with a horse armour’s cantle plate in a case.',
  preset: 'int-arms-armor-court',
  space: 'arms-and-armor-court',
  placements: ARMOR,
  plinth: caseBase,
};
export const armorCollectionStep = collectionStep(armorSpace);

// --- The Medieval Sculpture Hall (gallery 305; core/constants.ts, core/medieval-hall.ts) --------------------------------------------------------
// Claus de Werve's Virgin in the nave before the choir screen, the others by the piers; each in a form of its own (core/medieval-statues.ts).
export const medievalSpace: CollectionStepDef = {
  id: 'collection-medieval-sculpture-hall',
  chapter: 'mckim-mead-white-1926',
  year: '1956',
  title: 'Set twelve Virgins and Child by the piers',
  detail: 'Statues in stone, wood and alabaster from about 1275 to 1525: Claus de Werve’s seated Virgin in the nave before the choir screen, the others in the arches.',
  preset: 'int-medieval-hall-east',
  space: 'medieval-sculpture-hall',
  placements: MEDIEVAL_STATUES,
  plinth: pedestal,
};
export const medievalCollectionStep = collectionStep(medievalSpace);

// --- The Charles Engelhard Court (gallery 700; roche-north/plan.ts, roche-north/engelhard.ts) ------------------------------------------------------
// Recovered from the axes, column lines and the foot of the planting
// beds in the 2019 overhead. See docs/research/court-sculpture.md.
const ENGELHARD: readonly Placement[] = [
  { id: 12004, x: 77.25, z: -120.05, floor: MAIN_FLOOR_Y, facing: FACE.south },
  { id: 11951, x: 88.15, z: COURT_AXIS_Z + 2.77, floor: TERRACE_Y, facing: FACE.south },
  { id: 10105, x: 79.7, z: -125.3, floor: MAIN_FLOOR_Y, facing: FACE.east },
  { id: 10912, x: COURT.minX + .443, z: COURT_AXIS_Z + 6.84, floor: MAIN_FLOOR_Y, facing: FACE.north },
  { id: 10909, x: COURT.minX + .49, z: COURT_AXIS_Z - 6.91, floor: MAIN_FLOOR_Y, facing: FACE.north },
  { id: 11476, x: 62.4, z: -102.5, floor: MAIN_FLOOR_Y, facing: Math.PI / 12 },
  { id: 11952, x: 88.15, z: COURT_AXIS_Z - 2.77, floor: TERRACE_Y, facing: FACE.south },
  DUCK_BASE,
  FROG_BASE,
];

export const engelhardSpace: CollectionStepDef = {
  id: 'collection-engelhard-court',
  chapter: 'roche-north-1980',
  year: '1980',
  title: 'Set the American sculpture round the court',
  detail: 'Barnard’s Struggle of the Two Natures in Man, French’s Angel of Death and Mourning Victory, Saint-Gaudens’s Hiawatha and Rogers’s Nydia and Ruth stand round the court; two bronzes play in the pool.',
  preset: 'int-engelhard-north',
  space: 'engelhard-court',
  placements: ENGELHARD,
  // interior-images.md #18: the court's marbles stand on grey stone pedestals, as the generic ones before them did.
  plinth: palette.granite,
};
export const engelhardCollectionStep = collectionStep(engelhardSpace);

/** This file's spaces, for the placement test. */
export const SPACES_A: readonly CollectionStepDef[] = [dendurSpace, greekCourtSpace, armorSpace, medievalSpace, engelhardSpace];
