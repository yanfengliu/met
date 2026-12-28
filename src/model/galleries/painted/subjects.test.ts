/** Before these arrangements the portrait at the tea table was a bottle,
 * and multiple portraits, instruments and collages had the same composition. Read the dispatch by record,
 * then compare broad patches of a subject with the nearby canvas. No assertion on exact painted bytes. */
import { expect, it } from 'vitest';

import { LINEN, SHROUD } from '../../egypt/shroud.js';
import { paintedRows } from '../atlas.js';
import { Easel } from './easel.js';
import type { Rgb, V2 } from './easel.js';
import { picture } from './pictures.js';
import { paint } from './read.js';
import { shroud } from './shroud.js';

it('keeps the same torn edges at both resolutions of the painted linen', () => {
  const tears = (side: number) => {
    const cloth = new Easel(LINEN.w / LINEN.h, SHROUD, side);
    const paths: (readonly V2[])[] = [];
    const shape = cloth.shape.bind(cloth);
    cloth.shape = (points, colour, alpha) => {
      // The three longest polygons follow the frayed outside edge.
      if (points.length > 100) paths.push(points);
      return shape(points, colour, alpha);
    };
    shroud(cloth);
    return paths;
  };
  const plain = tears(128);
  expect(plain.length).toBeGreaterThan(2);
  expect(tears(384)).toEqual(plain);
});

const frames = paintedRows().flatMap((row) => row.briefs).filter((record) => record.framed);

function canvas(id: number) {
  const entry = frames.find((item) => item.id === id);
  if (entry === undefined) throw new Error('Missing painting ' + String(id));
  return paint(entry);
}

function samples(id: number) {
  const e = canvas(id);
  return (x: number, y: number): Rgb => {
    let r = 0, g = 0, b = 0;
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const c = e.seen((x + i * 0.012) * e.a, y + j * 0.012);
        r += c[0]; g += c[1]; b += c[2];
      }
    }
    return [r / 25, g / 25, b / 25];
  };
}

// These 72 catalogue numbers follow the independently credited inventory in docs/research/painted-works.md.
// Use the hung versions here. A new sample can retire the corresponding study and this expectation with it.
it('carries every credited study through the painting atlas exactly once', () => {
  const studies = [
    547287, // 138
    920555, // 209
    17289, 17130, // 690
    17061, 16386, 17187, // 691
    16762, 16400, 20417, 17131, 17288, 17065, 16980, 17313, // 692
    16401, 17120, 17108, 17411, 17412, 17499, 17115, // 692
    17098, 16468, 16758, 17363, // 693
    838178, // 756
    19265, 10688, 10906, // 758
    838176, // 765
    10391, 11036, // 766
    12477, // 771
    707486, 19303, 19316, 19339, 843724, // 772
    437108, 437105, // 818
    437121, 437124, 437119, // 819
    490586, 500410, 500389, 817649, 490578, 500390, 490581, 500438, 500391, 500439, 490587, // 828
    490561, 490567, 500392, 500443, 490562, 490615, 698757, 500444, 490614, 500451, // 829
    500488, 500194, 500432, 490565, 490627, 500382, // 830
    284672, // 850
  ];
  const expected = new Set(studies);
  expect(expected.size).toBe(studies.length);
  const rows = frames.filter((item) => expected.has(item.id));
  const actual = rows.map((item) => item.id);
  expect(actual.sort((a, b) => a - b)).toEqual(studies.sort((a, b) => a - b));

  // The catalogue can keep a row even when its drawing is missing. Ask the
  // same painter for an uncatalogued work with the same seed and description.
  // A multiple of six also preserves the generic recipes' choices by id % 2 and id % 3.
  for (const row of rows) {
    const study = paint(row);
    const fallback = new Easel(study.a, row.id);
    picture(fallback, { ...row, id: row.id + 6_000_000 });
    let changed = 0;
    for (let i = 0; i < study.px.length; i++) {
      if (Math.abs((study.px[i] ?? 0) - (fallback.px[i] ?? 0)) > 0.05) changed++;
    }
    expect(changed / study.px.length, 'independent drawing ' + String(row.id)).toBeGreaterThan(0.1);
  }
});

it('places the panpipes against the dark ground and the teapot against the black dress', () => {
  const musician = samples(920555), tea = samples(10391);
  expect(musician(0.627, 0.403)[1] - musician(0.74, 0.38)[1]).toBeGreaterThan(0.12);
  expect(tea(0.37, 0.67)[2] - tea(0.687, 0.535)[2]).toBeGreaterThan(0.25);
});

it('separates the paper study from the coloured half and the glass from the wood and velvet', () => {
  const stars = samples(16401), dome = samples(17120), velvet = samples(17108), ceiling = samples(17115);
  expect(stars(0.32, 0.185)[0] - stars(0.68, 0.185)[0]).toBeGreaterThan(0.05);
  expect(dome(0.54, 0.28)[2] - dome(0.24, 0.58)[2]).toBeGreaterThan(0.24);
  expect(velvet(0.16, 0.43)[0] - velvet(0.43, 0.69)[0]).toBeGreaterThan(0.24);
  expect(velvet(0.43, 0.69)[2] - velvet(0.16, 0.43)[2]).toBeGreaterThan(0.3);
  expect(ceiling(0.54, 0.85)[2] - ceiling(0.5, 0.5)[2]).toBeGreaterThan(0.4);
});

it('recognises Tiffany drawings that include photographs on the sheet', () => {
  const doors = samples(17313), chapel = samples(17130), glass = canvas(17187);
  // Gilt door panels, the white altar below the relief and the blue panes between the flower heads.
  for (const x of [0.39, 0.61]) {
    const panel = doors(x, 0.68);
    expect.soft(panel[0] - panel[2]).toBeGreaterThan(0.19);
  }
  expect.soft(chapel(0.5, 0.691)[1] - chapel(0.46, 0.445)[1]).toBeGreaterThan(0.32);
  // Averages across the tiny panes would include the leading and gold flowers.
  let blue = 0;
  for (let y = 40; y < 85; y++) {
    for (let x = 23; x < 77; x++) {
      const [r, , b] = glass.seen(x * glass.a / 100, y / 100);
      if (b - r > 0.12) blue++;
    }
  }
  expect.soft(blue).toBeGreaterThan(100);
});

it('separates the page from the dress, the pearls from the cheek and the curtain from the arm', () => {
  const book = samples(500410), mother = samples(490615), raised = samples(500438);
  expect(book(0.31, 0.799)[2] - book(0.43, 0.545)[2]).toBeGreaterThan(0.21);
  expect(mother(0.237, 0.387)[1] - mother(0.3, 0.458)[1]).toBeGreaterThan(0.19);
  expect(raised(0.521, 0.45)[0] - raised(0.887, 0.3)[0]).toBeGreaterThan(0.16);
});

it('gives the two Léger figures a red pipe and a typographer’s lettering in different places', () => {
  const smoker = samples(490565), worker = samples(500432);
  expect(smoker(0.197, 0.46)[1]).toBeLessThan(0.4);
  for (const [x, y] of [[0.253, 0.482], [0.327, 0.460], [0.401, 0.438]] as const) {
    const [red, green, blue] = smoker(x, y);
    expect.soft(red - Math.max(green, blue)).toBeGreaterThan(0.16);
  }
  expect(worker(0.752, 0.054)[2]).toBeGreaterThan(0.65);
});

it('shows the knight, the mill, the metronome and the white candle', () => {
  const board = samples(500444), river = samples(500439), beat = samples(490581), light = samples(490561);
  expect(board(0.29, 0.34)[1] - board(0.63, 0.42)[1]).toBeGreaterThan(0.35);
  expect(river(0.19, 0.41)[0] - river(0.075, 0.41)[0]).toBeGreaterThan(0.25);
  expect(beat(0.195, 0.414)[0] - beat(0.195, 0.49)[0]).toBeGreaterThan(0.2);
  expect(light(0.774, 0.166)[1] - light(0.84, 0.166)[1]).toBeGreaterThan(0.2);
});

it('sets three faces at different heights above the pale silk in the Wyndham portrait', () => {
  const sisters = samples(12477);
  for (const [x, y] of [[0.35, 0.34], [0.5, 0.52], [0.72, 0.44]] as const) {
    const [red, , blue] = sisters(x, y);
    expect(red - blue).toBeGreaterThan(0.11);
  }
  expect(sisters(0.31, 0.83)[1] - sisters(0.12, 0.16)[1]).toBeGreaterThan(0.32);
});

it('sets the white cap against the hair and the pinafore against the sleeve', () => {
  const light = samples(19303);
  expect(light(0.49, 0.122)[1] - light(0.49, 0.201)[1]).toBeGreaterThan(0.4);
  expect(light(0.817, 0.279)[2] - light(0.88, 0.165)[2]).toBeGreaterThan(0.35);
  expect(light(0.44, 0.778)[0] - light(0.102, 0.778)[0]).toBeGreaterThan(0.1);
});

it('distinguishes the baseball, mittens and brass lamp from three identical dark coats', () => {
  const boy = samples(19316), child = samples(843724), car = samples(707486);
  expect(boy(0.51, 0.805)[0] - boy(0.69, 0.6)[0]).toBeGreaterThan(0.33);
  for (const [x, y] of [[0.188, 0.617], [0.818, 0.511]] as const) {
    const [red, green] = child(x, y);
    expect(red - green).toBeGreaterThan(0.38);
  }
  const [red, , blue] = car(0.096, 0.757);
  expect(red - blue).toBeGreaterThan(0.25);
  expect(red - car(0.333, 0.873)[0]).toBeGreaterThan(0.32);
});

it('keeps the empty seat and water tank light against the back of the booth', () => {
  const game = samples(284672);
  expect(game(0.475, 0.43)[0] - game(0.243, 0.43)[0]).toBeGreaterThan(0.34);
  expect(game(0.238, 0.8)[0] - game(0.552, 0.8)[0]).toBeGreaterThan(0.35);
});
