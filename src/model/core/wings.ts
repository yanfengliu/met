/**
 * Chapter `weston-tuckerman-1894`: the first wings (history.md section 3). Wing B (core-1888-b, X −49.7..−14.5), Theodore Weston with Arthur L.
 * Tuckerman, 1884-88, whose south front became the museum's entrance; wing C (core-1894-c, X 14.5..49.4), 1889-94, in the same manner. Steps follow
 * history.md's proposal in constructional order; the picture galleries and their skylights come last, as in the Vaux building.
 */
import type { StepDef } from '../../build/types.js';
import { galleryRoof, lightWellWalls, mainFloorWalls } from './galleries.js';
import { parkFront } from './park-front.js';
import { westonEndTrim, westonEndWalls } from './weston-ends.js';
import { westonOpenings, westonTrim, westonWalls } from './weston-facade.js';
import { westonPorch } from './weston-porch.js';
import { ELEVATIONS, elevationTrim, elevationWalls, elevationWindows, wingFloors, wingFoundations } from './wings-walls.js';

const CHAPTER = 'weston-tuckerman-1894';
const B = ELEVATIONS.filter((e) => e.block === 'b');
const C = ELEVATIONS.filter((e) => e.block === 'c');

export const westonTuckermanSteps: readonly StepDef[] = [
  {
    id: 'wing-b-foundations',
    chapter: CHAPTER,
    year: '1884',
    title: 'Lay the south wing foundations',
    detail: "Footings and the basement floor of Weston's south wing, against the south side of the 1880 building.",
    build: (kit) => {
      wingFoundations(kit, 'b');
    },
  },
  {
    id: 'wing-b-walls',
    chapter: CHAPTER,
    year: '1884–1888',
    title: 'Raise the south wing walls',
    detail: 'Brick walls on a stone base, bay by bay along the east side, with stone pilasters, a string course and a cornice; plain stone toward the park, as it stands today.',
    build: (kit) => {
      for (const e of B) {
        elevationWalls(kit, e);
        elevationTrim(kit, e);
      }
      parkFront(kit, 'b');
    },
  },
  {
    id: 'wing-b-south-facade',
    chapter: CHAPTER,
    year: '1888',
    title: "Build Weston's south facade",
    detail: 'The new main front: an entrance pavilion with its porch and balcony between arched bays, and two projecting end blocks on granite columns. It survives as the north wall of the Petrie Court.',
    build: (kit) => {
      westonWalls(kit);
      westonEndWalls(kit);
      westonTrim(kit);
      westonEndTrim(kit);
      westonPorch(kit);
    },
  },
  {
    id: 'wing-c-foundations',
    chapter: CHAPTER,
    year: '1889',
    title: 'Lay the north wing foundations',
    detail: "Footings and the basement floor of the north wing, against the 1880 building's north side.",
    build: (kit) => {
      wingFoundations(kit, 'c');
    },
  },
  {
    id: 'wing-c-walls',
    chapter: CHAPTER,
    year: '1889–1894',
    title: 'Raise the north wing walls',
    detail: 'The north wing repeats the south wing: brick bays on a stone base, pilasters, string course and cornice on its north and east sides, plain stone toward the park.',
    build: (kit) => {
      for (const e of C) {
        elevationWalls(kit, e);
        elevationTrim(kit, e);
      }
      parkFront(kit, 'c');
    },
  },
  {
    id: 'wings-floors',
    chapter: CHAPTER,
    title: 'Lay the wings’ main and second floors',
    detail: 'Floor plates for both wings round the two light wells, and the north wing’s main stair to the picture galleries.',
    build: wingFloors,
  },
  {
    id: 'wings-openings',
    chapter: CHAPTER,
    title: 'Glaze the windows and the south entrance',
    detail: 'Windows in both wings, the arched windows and the square-headed entrance door of the south front, and the copper railing of its porch’s balcony.',
    build: (kit) => {
      for (const e of ELEVATIONS) elevationWindows(kit, e);
      westonOpenings(kit);
    },
  },
  {
    id: 'wings-galleries',
    chapter: CHAPTER,
    title: 'Partition the main-floor rooms',
    detail: 'The main floor’s walls on the floor map’s grid, and the brick walls of the two light wells up through the picture galleries’ floor.',
    build: (kit) => {
      for (const block of ['b', 'c'] as const) mainFloorWalls(kit, block);
      lightWellWalls(kit);
    },
  },
  {
    id: 'wings-roofs',
    chapter: CHAPTER,
    title: 'Roof the wings’ picture galleries',
    detail: 'Flat roofs open over the laylight of each picture gallery and over the two light wells.',
    build: (kit) => {
      galleryRoof(kit, 'b');
      galleryRoof(kit, 'c');
    },
  },
];
